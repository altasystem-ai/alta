// A flow as an Inngest function (docs/standards/alta-flow-0.1.md §8.2). The run's rules are core/flows/run.ts, the
// steps are done by server/flows/execute.mjs: this file only maps them onto Inngest's durable steps, so a run survives
// a restart of the worker or of the machine, and waits days for a person without holding a process.
//
// One function per flow, `alta-flow-<flow id>`, triggered by `alta/flow.start` { run } once the run's folder is
// prepared (store.mjs prepareRun + saveRun). Each turn of the loop:
//   1. the instances ready to start begin; the run is saved (a single writer: the `save-*` steps);
//   2. answers already given by people are taken (`peek-*`);
//   3. if agents or scripts are running, each is one `step.run` (retries are Inngest sleeps, never a busy wait),
//      done in parallel, and the run is settled with their outcomes;
//   4. else the run waits for the next answer of a person to this run: `step.waitForEvent("alta/flow.answer")`.
// Step ids carry the instance and its attempt (alta.run `attempt`), so a step that runs again (sent back by a verdict,
// or tried again) is a new Inngest step, never the memoized answer of the earlier one.

import { answerOf, doStep, R } from "../../server/flows/execute.mjs";
import { loadRun, runDir, runFlow, saveRun, takeAnswers } from "../../server/flows/store.mjs";

export const START = "alta/flow.start";
export const ANSWER = "alta/flow.answer";
export const CANCEL = "alta/flow.cancel";
const TERMINAL = ["done", "failed", "cancelled"];
const iso = t => new Date(t ?? Date.now()).toISOString();

/** The handler of the function of `flowId`; `agents`: how agents are reached (doers.mjs). Exported for tests. */
export function handler({ agents } = {}) {
  return async ({ event, step }) => {
    const id = event.data.run;
    let run = await step.run("load", () => loadRun(id));
    if (!run) throw new Error(`no run ${id}`);
    const { flow, dir: flowDir } = runFlow(id);
    const dir = runDir(id);
    const stepOf = key => flow.steps.find(s => s.id === run.steps[key].step);
    let turn = 0;
    while (!TERMINAL.includes(run.state)) {
      turn++;
      // 1. Begin what is ready. A step that failed and may retry first waits its `retry.wait`.
      const keys = R.ready(flow, run);
      for (const key of keys) {
        const r = run.steps[key];
        if (r.tries > 0) { const ms = R.retryAfter(flow, run, key) ?? 0; if (ms > 0) await step.sleep(`wait-${key}#${r.attempt}`, ms); }
      }
      if (keys.length) {
        const at = await step.run(`clock-${turn}`, () => iso());
        for (const key of keys) run = R.begin(flow, run, key, at);
        run = await step.run(`save-begin-${turn}`, () => saveRun(run));
      }
      const asking = Object.keys(run.steps).filter(k => run.steps[k].state === "asking");
      const running = Object.keys(run.steps).filter(k => run.steps[k].state === "running");
      // 2. Answers already there.
      if (asking.length) {
        const given = await step.run(`peek-${turn}`, () => takeAnswers(id, asking));
        for (const a of given) if (run.steps[a.key]?.state === "asking") run = R.settle(flow, run, a.key, answerOf(stepOf(a.key), a.answer), a.at);
        if (given.length) { run = await step.run(`save-peek-${turn}`, () => saveRun(run)); continue; }
      }
      // 3. Agents and scripts, in parallel.
      if (running.length) {
        const snapshot = run;
        const results = await Promise.all(running.map(key => {
          const r = snapshot.steps[key];
          return step.run(`do-${key}#${r.attempt}`, async () => {
            const outcome = await doStep({ flow, flowDir, dir, run: snapshot, key, agents });
            return { key, outcome, at: iso() };
          });
        }));
        for (const { key, outcome, at } of results) run = R.settle(flow, run, key, outcome, at);
        run = await step.run(`save-${turn}`, () => saveRun(run));
        continue;
      }
      // 4. Only people are left: wait for the next answer to this run.
      if (asking.length) {
        const ev = await step.waitForEvent(`answer-${turn}`, { event: ANSWER, timeout: "30d", if: `async.data.run == "${id}"` });
        if (!ev) continue;
        const given = await step.run(`take-${turn}`, () => takeAnswers(id, [ev.data.key]));
        for (const a of given) if (run.steps[a.key]?.state === "asking") run = R.settle(flow, run, a.key, answerOf(stepOf(a.key), a.answer), a.at);
        run = await step.run(`save-answer-${turn}`, () => saveRun(run));
        continue;
      }
      break;
    }
    return { run: id, state: run.state, ...(run.error ? { error: run.error } : {}) };
  };
}

/** The Inngest function of a flow, for the client `inngest` (an `Inngest` of the SDK v4). */
export function flowFunction(inngest, flow, opts = {}) {
  return inngest.createFunction(
    {
      id: `alta-flow-${flow.id}`,
      name: flow.title?.en ?? flow.id,
      retries: 0,
      triggers: [{ event: START, if: `event.data.flow == "${flow.id}"` }],
      cancelOn: [{ event: CANCEL, if: "async.data.run == event.data.run" }],
    },
    handler(opts),
  );
}

/** Marks a run cancelled on disk (the Inngest function is stopped by the `alta/flow.cancel` event). */
export function cancelled(id) {
  const run = loadRun(id);
  return run ? saveRun(R.cancel(run, iso())) : null;
}
