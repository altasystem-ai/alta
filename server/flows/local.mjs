// The local engine (docs/standards/alta-flow-0.1.md §8): runs flows in this process, keeps every run on disk
// (store.mjs), and starts each step as soon as what it waits for is done. No dependency: it is the engine of a Mac
// without Inngest, and the reference the Inngest runner is tested against. A process that stops leaves its runs on
// disk; `resume()` picks them up (a step that was running is tried again: steps must be safe to run twice).

import { join } from "node:path";
import { answerOf, answerProblem, doStep, F, keepAnswer, R } from "./execute.mjs";
import { loadRun, newRunId, prepareRun, readFlowFolder, runDir, runFlow, saveRun, unapproved, listRuns } from "./store.mjs";

const now = () => new Date().toISOString();

/** Problems that keep a flow folder from running here: the flow's rules, then the scripts the owner has not approved. */
export function flowProblems(folder) {
  const { flow, files } = readFlowFolder(folder);
  const p = F.checkFlow(flow, { files });
  if (!p.length) for (const s of unapproved(folder, flow)) p.push(`${s}: not approved as it is now (alta-flow approve ${folder}) (flow.approve)`);
  return p;
}

/**
 * @param {{ agents?: string | Function }} [opts]  how agents are reached (doers.mjs `doAgent` `via`)
 */
export function createLocalEngine({ agents } = {}) {
  const loops = new Map();
  const controllers = new Map();

  function loop(id) {
    if (loops.has(id)) return loops.get(id);
    const p = (async () => {
      const { flow, dir: flowDir } = runFlow(id);
      const dir = runDir(id);
      const inflight = new Map();
      const ctl = new AbortController();
      controllers.set(id, ctl);
      let run = loadRun(id);
      for (;;) {
        run = loadRun(id);
        if (["done", "failed", "cancelled"].includes(run.state)) break;
        let started = false;
        let wait = null;
        for (const key of R.ready(flow, run)) {
          if (inflight.has(key)) continue;
          const r = run.steps[key];
          if (r.tries > 0) {
            const ms = R.retryAfter(flow, run, key) ?? 0;
            const since = Date.parse(r.endedAt ?? 0);
            if (Date.now() < since + ms) { wait = Math.min(wait ?? Infinity, since + ms - Date.now()); continue; }
          }
          run = saveRun(R.begin(flow, run, key, now()));
          started = true;
          if (run.steps[key].state === "asking") continue;
          const snapshot = run;
          inflight.set(key, doStep({ flow, flowDir, dir, run: snapshot, key, agents, signal: ctl.signal }).then(outcome => ({ key, outcome })));
        }
        if (inflight.size) {
          const { key, outcome } = await Promise.race(inflight.values());
          inflight.delete(key);
          saveRun(R.settle(flow, loadRun(id), key, outcome, now()));
          continue;
        }
        if (wait !== null) { await new Promise(res => setTimeout(res, Math.max(10, wait))); continue; }
        if (!started) break;
      }
      controllers.delete(id);
    })().finally(() => loops.delete(id));
    loops.set(id, p);
    return p;
  }

  return {
    /** Starts a run of the flow in `folder` with `inputs` (and a `title`); returns the run as saved (its steps then move by themselves). */
    start({ folder, inputs = {}, id = newRunId(), title }) {
      const problems = flowProblems(folder);
      if (problems.length) throw new Error(problems.join("\n"));
      const { flow } = readFlowFolder(folder);
      const p = R.checkInputs(flow, inputs);
      if (p.length) throw new Error(`inputs: ${p.join("; ")}`);
      const tp = R.titleProblem(title);
      if (tp) throw new Error(tp);
      const given = prepareRun(id, folder, flow, inputs);
      const run = saveRun({ ...R.startRun(flow, id, given, now(), { title }), engine: "local" });
      loop(id);
      return run;
    },
    /** A person answers an `asking` step (core/flows/run.ts `answerOf`). */
    async answer(id, key, answer) {
      const run = loadRun(id);
      if (!run) throw new Error(`no run ${id}`);
      const { flow } = runFlow(id);
      const r = run.steps[key];
      if (!r || r.state !== "asking") throw new Error(`${key} is not waiting for an answer`);
      const step = flow.steps.find(s => s.id === r.step);
      const problem = answerProblem(step, answer);
      if (problem) throw new Error(problem);
      await keepAnswer({ flow, run, key, dir: runDir(id), answer });
      const next = saveRun(R.settle(flow, run, key, answerOf(step, answer), now()));
      loop(id);
      return next;
    },
    cancel(id) {
      const run = loadRun(id);
      if (!run) throw new Error(`no run ${id}`);
      controllers.get(id)?.abort();
      return saveRun(R.cancel(run, now()));
    },
    get: id => loadRun(id),
    list: () => listRuns(),
    /** Picks up the runs a stopped process left: a running step goes back to waiting, then the loop goes on. */
    resume() {
      for (const run of listRuns()) {
        if (["done", "failed", "cancelled"].includes(run.state) || (run.engine ?? "local") !== "local") continue;
        const steps = Object.fromEntries(Object.entries(run.steps).map(([k, x]) => [k, x.state === "running" ? { ...x, state: "waiting" } : x]));
        saveRun({ ...run, steps });
        loop(run.id);
      }
    },
    /** Resolves when the run's loop has nothing left to do by itself (done, failed, or waiting for a person). */
    idle: id => loops.get(id) ?? Promise.resolve(),
    dirOf: id => runDir(id),
    file: (id, rel) => join(runDir(id), rel),
  };
}
