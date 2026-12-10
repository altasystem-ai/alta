// A flow as an Inngest function (docs/standards/alta-flow-0.1.md §8.2). The run's rules are core/flows/run.ts, the
// steps are done by server/flows/execute.mjs: this file only maps them onto Inngest's durable steps, so a run survives
// a restart of the worker or of the machine, and waits days for a person without holding a process.
//
// One function per flow, `alta-flow-<flow id>`, triggered by `alta/flow.start` { run } once the run's folder is
// prepared (store.mjs prepareRun + saveRun). As on the local engine, each agent or script step runs on its own and the
// first thing that happens moves the run. Each turn of the loop:
//   1. the instances ready to start begin; the run is saved (a single writer: the `save-*` steps). A step that failed
//      and may retry first waits its `retry.wait` as an Inngest sleep, beside the others, never a busy wait;
//   2. answers already given by people are taken (`peek-*`);
//   3. every running agent or script step is one `step.run`, started once and kept until it ends; while a person is
//      asked, one `step.waitForEvent("alta/flow.answer")` waits beside them;
//   4. the first of them to end (a step, a person's answer, the end of a retry's wait) is settled and saved, and the
//      loop turns: a step that became ready starts at once, while the slower ones go on.
// Step ids carry the instance and its attempt (alta.run `attempt`), so a step that runs again (sent back by a verdict,
// or tried again) is a new Inngest step, never the memoized answer of the earlier one.
// A verdict is also written as a score on the Inngest run when the client has scores (score.mjs): nothing of the run
// depends on it.

import { answerOf, doStep, R } from "../../server/flows/execute.mjs";
import { loadRun, runDir, runFlow, saveRun, takeAnswers } from "../../server/flows/store.mjs";
import { scoreVerdict } from "./score.mjs";

export const START = "alta/flow.start";
export const ANSWER = "alta/flow.answer";
export const CANCEL = "alta/flow.cancel";
const TERMINAL = ["done", "failed", "cancelled"];
const iso = t => new Date(t ?? Date.now()).toISOString();

/** The handler of the function of `flowId`; `agents`: how agents are reached (doers.mjs). Exported for tests. */
export function handler({ agents } = {}) {
  return async ({ event, step, group }) => {
    const id = event.data.run;
    let run = await step.run("load", () => loadRun(id));
    if (!run) throw new Error(`no run ${id}`);
    const { flow, dir: flowDir } = runFlow(id);
    const dir = runDir(id);
    const stepOf = key => flow.steps.find(s => s.id === run.steps[key].step);
    const inflight = new Map();   // what is going on: "do:<key>" a step, "wake:<key>" the wait of a retry
    const rested = new Set();     // "<key>#<tries>": the wait of this retry is over
    let waiter = null;            // the wait for a person's answer, kept from turn to turn
    let n = 0;                    // names the save, peek and answer steps
    const save = async what => { run = await step.run(`save-${what}-${++n}`, () => saveRun(run)); };
    const settle = async (key, outcome, at) => {
      run = R.settle(flow, run, key, outcome, at);
      await scoreVerdict(step, flow, run, key, outcome);
    };
    // The whole loop runs inside `group.parallel` in race mode: Inngest then calls the function again as soon as any
    // step ends. Without it (the SDK's default), steps found together are waited for together, so a step that ends
    // while a person is asked would move nothing until that person answers. Every step is in that mode, the saves
    // too: one found beside the wait for a person would be held back like the others.
    const loop = async () => {
    while (!TERMINAL.includes(run.state)) {
      // 1. Begin what is ready. A step that failed and may retry first waits its `retry.wait`, beside the others.
      const begun = [], sleeps = [];
      for (const key of R.ready(flow, run)) {
        const r = run.steps[key];
        const mark = `${key}#${r.tries}`;
        if (r.tries > 0 && !rested.has(mark)) {
          const ms = R.retryAfter(flow, run, key) ?? 0;
          if (ms > 0) { if (!inflight.has(`wake:${key}`)) sleeps.push({ key, mark, ms, attempt: r.attempt }); continue; }
        }
        begun.push(key);
      }
      if (begun.length) {
        const at = await step.run(`clock-${++n}`, () => iso());
        for (const key of begun) run = R.begin(flow, run, key, at);
        await save("begin");
      }
      const asking = Object.keys(run.steps).filter(k => run.steps[k].state === "asking");
      // 2. Answers already there.
      if (asking.length) {
        const given = await step.run(`peek-${++n}`, () => takeAnswers(id, asking));
        let took = false;
        for (const a of given) if (run.steps[a.key]?.state === "asking") { await settle(a.key, answerOf(stepOf(a.key), a.answer), a.at); took = true; }
        if (took) { await save("peek"); continue; }
      }
      // 3. Every running agent or script step, once; one wait for people while someone is asked.
      const starting = Object.keys(run.steps).filter(k => run.steps[k].state === "running" && !inflight.has(`do:${k}`));
      const snapshot = run;
      {
        for (const w of sleeps) inflight.set(`wake:${w.key}`, step.sleep(`wait-${w.key}#${w.attempt}`, w.ms).then(() => ({ wake: w.key, mark: w.mark })));
        for (const key of starting) inflight.set(`do:${key}`, step.run(`do-${key}#${snapshot.steps[key].attempt}`, async () => {
          const outcome = await doStep({ flow, flowDir, dir, run: snapshot, key, agents });
          return { key, outcome, at: iso() };
        }).then(done => ({ done })));
        if (asking.length && !waiter) waiter = step.waitForEvent(`answer-${++n}`, { event: ANSWER, timeout: "30d", if: `async.data.run == "${id}"` }).then(answer => ({ answer }));
      }
      const going = [...inflight.values(), ...(asking.length && waiter ? [waiter] : [])];
      if (!going.length) break;
      // 4. The first to end moves the run.
      const first = await Promise.race(going);
      if (first.wake) { inflight.delete(`wake:${first.wake}`); rested.add(first.mark); continue; }
      if (first.done) {
        const { key, outcome, at } = first.done;
        inflight.delete(`do:${key}`);
        if (run.steps[key]?.state === "running") { await settle(key, outcome, at); await save("step"); }
        continue;
      }
      waiter = null;
      const key = first.answer?.data?.key;
      if (!key) continue;   // the wait ended with no answer (30 days): wait again
      const given = await step.run(`take-${++n}`, () => takeAnswers(id, [key]));
      let took = false;
      for (const a of given) if (run.steps[a.key]?.state === "asking") { await settle(a.key, answerOf(stepOf(a.key), a.answer), a.at); took = true; }
      if (took) await save("answer");
    }
    };
    if (typeof group?.parallel === "function") await group.parallel({ mode: "race" }, loop);
    else await loop();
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
