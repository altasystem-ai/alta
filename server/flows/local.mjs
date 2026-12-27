// The local engine (docs/standards/alta-flow-0.1.md §8): runs flows in this process, keeps every run on disk
// (store.mjs), and starts each step as soon as what it waits for is done. No dependency: it is the engine of a Mac
// without Inngest, and the reference the Inngest runner is tested against. A process that stops leaves its runs on
// disk; `resume()` picks them up (a step that was running is tried again: steps must be safe to run twice).

import { join, resolve } from "node:path";
import { answerOf, answerProblem, doStep, F, keepAnswer, R, settled } from "./execute.mjs";
import { claudeProblems, secretProblems } from "./doers.mjs";
import { chartAgentIds, heldElsewhere, holdRun, libraryDir, loadRun, newRunId, prepareRun, readFlowFolder, runDir, runFlow, saveRun, unapproved, listRuns } from "./store.mjs";
import { flowWaitLines, waitingBlocks } from "../knowledge/requires.mjs";
import { flowSpace } from "../lib/charts.mjs";

const now = () => new Date().toISOString();
/** The longest a timer waits (beyond, it would fire at once): the loop then looks again. */
const MAX_TIMER_MS = 2 ** 31 - 1;
/** While steps run, how often the run is read again: another process may have cancelled it. */
const LOOK_MS = 2000;
/** How often a run another process moves is looked at again, to go on with it if that process stops. */
const HELD_LOOK_MS = 10_000;

/** Problems that keep a flow folder from running here: the flow's rules, then the scripts the owner has not approved. */
export function flowProblems(folder) {
  const { flow, files } = readFlowFolder(folder);
  const p = F.checkFlow(flow, { files, agents: chartAgentIds(folder, flow) ?? undefined });
  if (process.env.ALTA_FLOW_AGENTS === "claude") p.push(...claudeProblems(folder, flow).map(x => `${x} (flow.agent)`));
  if (!p.length) for (const s of unapproved(folder, flow)) p.push(`${s}: not approved as it is now (${approveHint(folder, flow)}) (flow.approve)`);
  return p;
}

/** The command that approves a flow: `alta flow approve <id>` for a flow of the machine, else the developer's command on its folder. */
export function approveHint(folder, flow) {
  const lib = libraryDir(flow?.id);
  return lib && resolve(lib) === resolve(folder) ? `alta flow approve ${flow.id}, or npx alta-flow approve ${flow.id} in the clone without Alta OS` : `npx alta-flow approve ${folder}`;
}

/**
 * The blocks of a space a step waits for (alta-knowledge-0.1 §7): a held instance whose blocks now hold waits again; a
 * ready instance (`keys`) whose step requires blocks that do not hold is held (asking, note `block:<key>`). Returns the
 * run, saved when it changed.
 */
export function heldByBlocks(flow, run, keys = []) {
  let next = run;
  for (const [k, r] of Object.entries(run.steps)) {
    if (!R.heldForBlocks(r)) continue;
    const waiting = waitingBlocks(flow.chart, R.stepRequires(flow, k, run), { space: run.space });
    // Released once every block holds; the note names the first block it still waits for.
    if (!waiting.length) next = R.releaseBlocks(flow, next, k);
    else if (r.note !== `block:${waiting[0]}`) next = R.holdForBlocks(flow, R.releaseBlocks(flow, next, k), k, waiting, now());
  }
  for (const k of keys) {
    const req = R.stepRequires(flow, k, next);
    if (!req || next.steps[k]?.state !== "waiting") continue;
    const waiting = waitingBlocks(flow.chart, req, { space: next.space });
    if (waiting.length) next = R.holdForBlocks(flow, next, k, waiting, now());
  }
  return next === run ? run : saveRun(next);
}

/**
 * @param {{ agents?: string | Function }} [opts]  how agents are reached (doers.mjs `doAgent` `via`)
 */
export function createLocalEngine({ agents } = {}) {
  const loops = new Map();
  const controllers = new Map();
  /** How to make a loop that waits look at its run again, by run. */
  const nudges = new Map();
  // A service's `limit.atOnce` (alta-flow-0.1 §4): how many of its steps run now, over every run of the flow this
  // engine holds, and who waits for a place. Kept per flow and service: a service's id is the flow's own.
  const busy = new Map();
  const freed = new Map();
  const place = (flow, step) => { const n = F.serviceLimit(flow, step?.service); return n === null ? null : { at: `${flow.id}/${step.service}`, n }; };
  const leave = at => { busy.set(at, (busy.get(at) ?? 1) - 1); for (const wake of freed.get(at) ?? []) wake(); freed.delete(at); };
  const whenFree = at => new Promise(res => freed.set(at, [...(freed.get(at) ?? []), res]));

  function loop(id) {
    // A loop that goes on looks at its run again: an answer may have made steps ready beside one that is running.
    if (loops.has(id)) { nudges.get(id)?.(); return loops.get(id); }
    // The run leaves the table in the same breath as its loop ends: an answer given right after starts a new loop.
    let over = false;
    const p = (async () => {
      let letGo = () => {};
      try {
        letGo = holdRun(id);
        const { flow, dir: flowDir } = runFlow(id);
        const dir = runDir(id);
        const inflight = new Map();
        const ctl = new AbortController();
        controllers.set(id, ctl);
        let run;
        for (;;) {
          run = loadRun(id);
          // Ended from another process (`alta-flow cancel`): what still runs here stops too.
          if (["done", "failed", "cancelled"].includes(run.state)) { if (inflight.size) ctl.abort(); break; }
          // A step that requires blocks of its space starts only once they hold (alta-knowledge-0.1 §7).
          run = heldByBlocks(flow, run, R.ready(flow, run).filter(k => !inflight.has(k)));
          let started = false;
          let wait = null;
          const held = new Set();   // services with a ready step and no place left
          for (const key of R.ready(flow, run)) {
            if (inflight.has(key)) continue;
            const r = run.steps[key];
            if (r.tries > 0 || r.until) {
              const ms = R.retryAfter(flow, run, key) ?? 0;
              const since = Date.parse(r.endedAt ?? 0);
              if (Date.now() < since + ms) { wait = Math.min(wait ?? Infinity, since + ms - Date.now()); continue; }
            }
            const spot = place(flow, flow.steps.find(s => s.id === r.step));
            if (spot && (busy.get(spot.at) ?? 0) >= spot.n) { held.add(spot.at); continue; }
            run = saveRun(R.begin(flow, run, key, now()));
            started = true;
            if (run.steps[key].state === "asking") continue;
            const snapshot = run;
            if (spot) busy.set(spot.at, (busy.get(spot.at) ?? 0) + 1);
            inflight.set(key, doStep({ flow, flowDir, dir, run: snapshot, key, agents, signal: ctl.signal })
              .finally(() => { if (spot) leave(spot.at); })
              .then(outcome => ({ key, outcome })));
          }
          // What moves the run next, whichever comes first: a step that ends, a place free for a step held by its
          // service's limit (in this run, or in another run of the flow), the wait of a retry, an answer, a cancel.
          if (inflight.size || held.size || wait !== null) {
            let timer;
            const next = await Promise.race([
              ...inflight.values(),
              ...[...held].map(at => whenFree(at).then(() => null)),
              new Promise(res => { nudges.set(id, () => res(null)); timer = setTimeout(() => res(null), Math.min(inflight.size ? LOOK_MS : MAX_TIMER_MS, Math.max(10, wait ?? LOOK_MS))); }),
            ]);
            clearTimeout(timer);
            if (!next) continue;
            inflight.delete(next.key);
            saveRun(settled(flow, loadRun(id), next.key, next.outcome, now(), dir));
            continue;
          }
          if (!started) break;
        }
      } catch (e) {
        // What the loop cannot go on with (its copy of the flow gone or unreadable, a full disk) stops this run, with
        // its reason, never the server: the other runs go on, and this one can be taken up again.
        const why = String(e?.message ?? e);
        console.error(`flows: the run ${id} stopped: ${why}`);
        controllers.get(id)?.abort();
        try { const run = loadRun(id); if (run) saveRun(R.stop(run, why, now())); } catch { /* it cannot be written either: said above */ }
      } finally { over = true; letGo(); controllers.delete(id); nudges.delete(id); loops.delete(id); }
    })();
    if (!over) loops.set(id, p);
    return p;
  }

  return {
    /** Starts a run of the flow in `folder` with `inputs` (and a `title`); returns the run as saved (its steps then move by themselves). */
    /** @param {{ folder: string, inputs?: object, id?: string, title?: string, space?: string }} opts */
    start({ folder, inputs = {}, id = newRunId(), title, space }) {
      const problems = flowProblems(folder);
      if (problems.length) throw new Error(problems.join("\n"));
      const { flow } = readFlowFolder(folder);
      const missing = secretProblems(flow, space ?? flowSpace(flow, folder));
      if (missing.length) throw new Error(missing.join("\n"));
      // A flow whose `requires` does not hold does not start: one line per block (alta-knowledge-0.1 §7).
      // The run's space: the one given, else the space of the instance that added the flow (RFC 0020 §7).
      const at = space ?? flowSpace(flow, folder);
      const waits = flowWaitLines(flow, { space: at });
      if (waits.length) throw new Error(waits.map(l => l.en).join("\n"));
      const p = R.checkInputs(flow, inputs);
      if (p.length) throw new Error(`inputs: ${p.join("; ")}`);
      const tp = R.titleProblem(title);
      if (tp) throw new Error(tp);
      const given = prepareRun(id, folder, flow, inputs);
      const run = saveRun({ ...R.startRun(flow, id, given, now(), { title, ...(at ? { space: at } : {}) }), engine: "local" });
      loop(id);
      return run;
    },
    /** A person answers an `asking` step (core/flows/run.ts `answerOf`). */
    async answer(id, key, answer) {
      const run = loadRun(id);
      if (!run) throw new Error(`no run ${id}`);
      const { flow } = runFlow(id);
      if (["done", "failed", "cancelled"].includes(run.state)) throw new Error(`the run is ${run.state}: an answer is no longer taken`);
      const r = run.steps[key];
      if (!r || r.state !== "asking") throw new Error(`${key} is not waiting for an answer`);
      if (R.heldForBlocks(r)) throw new Error(`${key} waits for blocks of its space, not for an answer (${r.note})`);
      const step = flow.steps.find(s => s.id === r.step);
      const problem = answerProblem(step, answer);
      if (problem) throw new Error(problem);
      // No wait from the run read to the run saved: a step that ends meanwhile would lose its outcome.
      keepAnswer({ flow, run, key, dir: runDir(id), answer });
      const next = saveRun(settled(flow, run, key, answerOf(step, answer), now(), runDir(id)));
      loop(id);
      return next;
    },
    /** Takes a run up again from the steps that failed (core/flows/run.ts `retryRun`); its steps then move by themselves. */
    retry(id) {
      const run = loadRun(id);
      if (!run) throw new Error(`no run ${id}`);
      const problem = R.retryProblem(run);
      if (problem) throw new Error(problem);
      const { flow } = runFlow(id);
      const next = saveRun(R.retryRun(flow, run));
      if ((run.engine ?? "local") === "local") loop(id);
      return next;
    },
    cancel(id) {
      const run = loadRun(id);
      if (!run) throw new Error(`no run ${id}`);
      const next = saveRun(R.cancel(run, now()));
      controllers.get(id)?.abort();
      nudges.get(id)?.();
      return next;
    },
    get: id => loadRun(id),
    list: () => listRuns(),
    /**
     * Picks up the runs a stopped process left: a running step goes back to waiting, then the loop goes on. A run
     * another process moves (a terminal, a server about to stop) is left to it, and looked at again until it lets go.
     */
    resume(ids = listRuns().map(r => r.id)) {
      const held = [];
      for (const id of ids) {
        const run = loadRun(id);
        if (!run || ["done", "failed", "cancelled"].includes(run.state) || (run.engine ?? "local") !== "local") continue;
        if (heldElsewhere(id)) { held.push(id); continue; }
        if (loops.has(id)) continue;   // moved here since (an answer)
        const steps = Object.fromEntries(Object.entries(run.steps).map(([k, x]) => [k, x.state === "running" ? { ...x, state: "waiting" } : x]));
        saveRun({ ...run, steps });
        loop(id);
      }
      if (held.length) setTimeout(() => this.resume(held), HELD_LOOK_MS).unref();
    },
    /** The runs with a step held for blocks look at the profile again (a block changed). */
    wakeHeld() {
      for (const run of listRuns()) {
        if (["done", "failed", "cancelled"].includes(run.state) || (run.engine ?? "local") !== "local") continue;
        if (Object.values(run.steps).some(R.heldForBlocks)) loop(run.id);
      }
    },
    /** Resolves when the run's loop has nothing left to do by itself (done, failed, or waiting for a person). */
    idle: id => loops.get(id) ?? Promise.resolve(),
    dirOf: id => runDir(id),
    file: (id, rel) => join(runDir(id), rel),
  };
}
