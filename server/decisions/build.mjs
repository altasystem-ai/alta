// The owner's queue of decisions, built on this machine (docs/standards/alta-decisions-0.1.md §1): its sources read
// from disk, the standing agreements applied, the queue built with core's one function (`buildDecisions`), written to
// ~/.local/state/alta/decisions.json (mode 600, atomically), its events said, and a digest sent when the budget allows.
// The route serves the file as written, never recomputed.
//
// When it is built: at the server's start, when a source moves in this process (a run saved, the machine's document
// written, an answer, an agreement given or taken back, the budget changed: `queueSoon`, once per burst within a
// second; a run the worker saved: `watchRuns`), and every minute (a digest whose time came). One build at a time.
//
// Sources: the people asked by flows (the runs of the flows home, `askingRows`), the todos of the machine's document
// (alta-system-1 §6), and the profile blocks that wait for the owner, given by `blocks()` (the knowledge store: a
// parameter, empty until it is wired). An agent never closes an item: only an answer, a todo's own cause, or the owner's
// gesture on a block.

import { mkdirSync, watch } from "node:fs";
import { basename, join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { readTarget } from "../lib/target.mjs";
import { emit } from "../events/emit.mjs";
import { pickItemsOf, R } from "../flows/execute.mjs";
import { flowsHome, heldAnswers, listRuns, loadRun, onRunSaved, runDir, runFlow } from "../flows/store.mjs";
import { askingRows } from "../flows/views.mjs";
import { systemPath } from "../system/document.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { A, flowOf, readAgreements, usesOf } from "./agreements.mjs";
import { maybeTell, readNotify } from "./notify.mjs";
import { journal, journalLines, keepAnswered, queuePath, readJson, takeAnswered, writePrivate } from "./store.mjs";

const Q = await core("decisions/queue.ts");
export { Q };

const TERMINAL = ["done", "failed", "cancelled"];

/** The flow a run started with (its own copy), or null. */
const runFlowOf = id => { try { return runFlow(id).flow; } catch { return null; } };

/** The people asked by flows, as the queue's step sources: with the run's space, the flow's chart, a pick's count. */
export function stepSources(runs = listRuns()) {
  const pairs = runs.filter(r => !TERMINAL.includes(r.state)).map(run => ({ run, flow: runFlowOf(run.id) }));
  const flows = new Map(pairs.map(p => [p.run.id, p]));
  const countOf = (run, key) => pickItemsOf(flows.get(run.id).flow, run, key, runDir(run.id))?.length;
  return askingRows(pairs, { countOf, heldOf: heldAnswers }).map(row => {
    const { run, flow } = flows.get(row.run);
    const step = flow.steps.find(s => s.id === row.step);
    const block = run.steps[row.key]?.block;
    return {
      run: row.run, key: row.key, flow: row.flow, step: row.step, title: row.title, ask: /** @type {{ ask?: string }} */ (row).ask, since: row.since,
      ...(row.runTitle ? { runTitle: row.runTitle } : {}), ...(flow.chart ? { chart: flow.chart } : {}), ...(row.space ? { space: row.space } : {}),
      ...(row.count !== undefined ? { count: row.count } : {}), ...(step?.agreeable === true ? { agreeable: true } : {}),
      ...(block !== undefined ? { waitsForBlock: block } : {}),
    };
  });
}

/** The todos of the machine's document, as the queue's todo sources. */
export function todoSources(path = systemPath()) {
  const doc = readJson(path, null);
  return (Array.isArray(doc?.todo) ? doc.todo : []).filter(t => t && typeof t.chart === "string" && typeof t.step === "string")
    .map(t => ({ space: t.space, chart: t.chart, step: t.step, title: t.title, needs: t.needs }));
}

/**
 * The standing agreements applied to the step sources (alta-decisions-0.1 §3): each step a due agreement may answer is
 * answered yes through `answer(run, key, answer, by)` and the use journaled. Returns how each was settled. A use
 * over the limit, a void and an end are journaled once each.
 */
export async function applyAgreements(steps, { now, answer, home = HOME }) {
  const answered = [];
  if (!answer) return answered;
  const { doc, problems } = readAgreements(home);
  if (problems.length || !doc.agreements.length) return answered;
  const lines = journalLines(home);
  const once = (result, a, extra = {}) => {
    const seen = lines.some(l => l.agreement === a.id && l.result === result && Date.parse(l.at) >= Date.parse(a.givenAt) && (extra.run === undefined || (l.run === extra.run && l.key === extra.key)));
    if (!seen) { journal(result, a, { ...extra, at: now }, home); lines.push({ agreement: a.id, result, at: now, ...extra }); }
  };
  for (const s of steps) {
    if (s.ask !== "review" || !s.agreeable) continue;
    const a = doc.agreements.find(x => (x.space ?? undefined) === (s.space ?? undefined) && x.chart === s.chart && x.flow === s.flow && x.step === s.step);
    if (!a) continue;
    const here = flowOf(a.space, a.chart, a.flow);
    const run = loadRun(s.run);
    const its = run && runFlowOf(s.run);
    if (!its || !run.steps[s.key]) continue;
    // Answered already: an engine elsewhere has the answer and has not taken it yet (one use, never one per build).
    if (lines.some(l => l.agreement === a.id && l.result === "used" && l.run === s.run && l.key === s.key)) continue;
    const state = A.agreementDue(a, { uses: usesOf(a.id, lines), now, digest: here?.digest ?? "", paused: doc.paused });
    if (!state.due) {
      if (state.why === "over") once("over", a, { run: s.run, key: s.key });
      else if (state.why === "void" || state.why === "ended") once(state.why, a);
      continue;
    }
    // The run must be of the flow as it was agreed: an older version's run is asked as usual.
    if (run.flow?.version !== here.flow.version) continue;
    const problems = A.agreementProblems({ agreement: a, item: { kind: "step", space: s.space, chart: s.chart, flow: s.flow, step: s.step, again: R.askedAgain(its, run, s.key) }, flow: here.flow });
    if (problems.length) continue;
    const r = await answer(s.run, s.key, { decision: "yes" }, "agreement").catch(e => ({ status: 500, body: { error: String(e?.message ?? e) } }));
    if (r?.status !== 200) continue;
    journal("used", a, { run: s.run, key: s.key, at: now }, home);
    lines.push({ agreement: a.id, result: "used", at: now, run: s.run, key: s.key });
    answered.push({ id: Q.stepDecisionId(s.run, s.key), outcome: "yes", by: "agreement", agreement: a.id, at: now });
  }
  return answered;
}

/** The queue as last written, or null before the first build (or when it cannot be read). */
export const readQueue = (home = HOME) => readJson(queuePath(home), null);

/**
 * One build. `deps`: `answer(run, key, answer, by)` (the flows route's, to answer under an agreement), `send(text)` (the
 * owner's channel; none: nothing leaves), `blocks()` (the profile blocks that wait), `say(event)` (the events: emit by
 * default), `tz`, `lang` (values, or functions read at each build). Returns the queue written, or null when it could not be built.
 */
export async function buildOnce(deps = {}, now = new Date().toISOString(), home = HOME) {
  // The answers taken for this build are given back whole when it writes no queue: the next one closes their items.
  const taken = takeAnswered(home);
  let queue = null;
  try { return (queue = await buildWith(taken, deps, now, home)); } finally { if (!queue) keepAnswered(taken, home); }
}
async function buildWith(taken, deps, now, home) {
  const previous = readQueue(home);
  const target = readTarget(home).target ?? previous?.target ?? "local-machine";
  // A source of a space no longer on the machine is gone (RFC 0020 §10): its item closes as `gone`, even when the
  // removal of an instance of it did not close it (a run of the space still waiting, a todo or a block left behind).
  const here = new Set(listSpaces(home).map(s => s.id));
  const onMachine = x => x?.space === undefined || x.space === null || x.space === "machine" || here.has(x.space);
  const steps = stepSources().filter(onMachine);
  const todos = todoSources().filter(onMachine);
  let blocks = [];
  try { blocks = ((await deps.blocks?.()) ?? []).filter(onMachine); } catch { /* the blocks cannot be read: none listed this time */ }
  const { settings } = readNotify(home);
  const blank = { perDay: settings.perDay, gap: settings.gap, used: 0 };

  // First the queue as the sources say it, then without the steps an agreement answered: an item an agreement answered
  // at first sight still opens and closes, so its events and its closed line are said.
  const first = Q.buildDecisions({ target, steps, todos, blocks, settled: taken, notify: blank }, previous, now);
  const agreed = await applyAgreements(steps, { now, answer: deps.answer, home });
  let second = { queue: first.queue, events: [] };
  if (agreed.length) {
    const done = new Set(agreed.map(x => x.id));
    second = Q.buildDecisions({ target, steps: steps.filter(s => !done.has(Q.stepDecisionId(s.run, s.key))), todos, blocks, settled: agreed, notify: blank }, first.queue, now);
  }
  const val = v => (typeof v === "function" ? v() : v);
  const queue = maybeTell(second.queue, { now, send: deps.send ?? null, tz: val(deps.tz), lang: val(deps.lang), settings, home });
  const problems = Q.checkDecisions(queue);
  if (problems.length) { console.error(`decisions: the queue was not written: ${problems.slice(0, 3).join("; ")}`); return null; }
  writePrivate(queuePath(home), queue);
  if (first.events.length || second.events.length) { try { deps.changed?.(); } catch { /* a device hears of it at the next change */ } }
  // An answer whose item is still open (an engine elsewhere has not taken it yet) waits for the next build, a day at most.
  const open = new Set(second.queue.open.map(d => d.id));
  keepAnswered(taken.filter(t => open.has(t.id) && Date.parse(now) - Date.parse(t.at) < 86_400_000), home);
  const say = deps.say ?? (e => emit(e.name, e.data, { source: e.source, ...(e.space ? { space: e.space } : {}) }));
  for (const e of [...first.events, ...second.events]) { try { say(e); } catch { /* an event is best effort: the build stands */ } }
  return queue;
}

// ---------------------------------------------------------------- the server's builds

let deps = {};
let chain = Promise.resolve();
/**
 * Runs `f` alone: no build and no change of the queue at the same time (a later put aside never lost).
 * @param {() => any} f
 * @returns {Promise<any>}
 */
export function exclusive(f) {
  const p = chain.then(f, f);
  chain = p.catch(() => {});
  return p;
}
/** A build now, after the one running. */
export const buildNow = (now) => exclusive(() => buildOnce(deps, now ?? new Date().toISOString()).catch(e => { console.error(`decisions: ${e?.message ?? e}`); return null; }));

let timer = null, due = 0;
/**
 * A build once for a burst: calls within `ms` of the first make one, and a call that wants it sooner (an answer) brings
 * it forward. Never in the command line's process.
 */
export function queueSoon(ms = 1000) {
  const at = Date.now() + ms;
  if (!started || (timer && due <= at)) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(() => { timer = null; void buildNow(); }, ms);
  timer.unref?.();
}

let started = false;
/**
 * Calls `f` when the run record of any run is written, by whichever process: the worker saves the runs it plays, and a
 * step it asks would wait for the minute's build. Where the system cannot watch a folder, the minute's build stands.
 * @param {() => void} f @returns {() => void} stops watching
 */
export function watchRuns(f) {
  try {
    const dir = join(flowsHome(), "ledger");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const w = watch(dir, { recursive: true, persistent: false }, (_, name) => { if (!name || basename(String(name)).startsWith("run.json")) f(); });
    w.on("error", () => { /* the minute's build stands */ });
    return () => w.close();
  } catch { return () => {}; }
}
/** Starts the server's builds (once it listens): one now, then every minute and when a source moves. */
export function startDecisions(given = {}) {
  deps = given;
  started = true;
  onRunSaved(() => queueSoon());
  watchRuns(() => queueSoon(2000));
  void buildNow();
  const every = setInterval(() => void buildNow(), 60_000);
  every.unref?.();
}
