// A flow as an Inngest function (docs/standards/alta-flow-0.1.md §8.2). The run's rules are core/flows/run.ts, the
// steps are done by server/flows/execute.mjs: this file only maps them onto Inngest's durable steps, so a run survives
// a restart of the worker or of the machine, and waits days for a person without holding a process.
//
// One function per flow, `alta-flow-<flow id>` (`<flow key>`: `<space>--<id>` for a flow of a space, RFC 0020 §7), triggered by `alta/flow.start` { run } once the run's folder is
// prepared (store.mjs prepareRun + saveRun). As on the local engine, each agent or script step runs on its own and the
// first thing that happens moves the run. Each turn of the loop:
//   1. the instances ready to start begin; the run is saved (a single writer: the `save-*` steps). A step that failed
//      and may retry first waits its `retry.wait` as an Inngest sleep, beside the others, never a busy wait;
//   2. answers already given by people are taken (`peek-*`), and again a few seconds after a wait for a person is
//      armed (`ask-look-*`): an answer sent just before Inngest armed the wait is an event lost, its file is not;
//   3. every running agent or script step is one `step.run`, started once and kept until it ends; while a person is
//      asked, one `step.waitForEvent("alta/flow.answer")` waits beside them;
//   4. the first of them to end (a step, a person's answer, the end of a retry's wait) is settled and saved, and the
//      loop turns: a step that became ready starts at once, while the slower ones go on.
// Step ids carry the instance and its attempt (alta.run `attempt`), so a step that runs again (sent back by a verdict,
// or tried again) is a new Inngest step, never the memoized answer of the earlier one.
// A step of a service with a limit (`limit.atOnce`, alta-flow-0.1 §4) is not done in the flow's function: it is one
// `step.invoke` of the service's own function, `alta-flow-<flow id>-service-<service id>`, whose concurrency is the
// limit. Inngest then holds the limit over every run of the flow, and a step's timeout starts when its turn comes.
// The service's function also keeps what the step gave in the run's ledger (`outcomes/`), and the flow's function looks
// there from time to time while it waits: Inngest tells the caller that an invoked function ended with an event, and
// that event is lost when Inngest stops at that very moment (seen: its queue restarted while two steps ended; the run
// waited for ever). With the file, the run goes on at the next look, and a step that ended is never done twice.
// Both functions are tried again by Inngest when a call to the worker fails (the worker restarts, the machine sleeps):
// a step that was running runs again, as on the local engine, so a step must be safe to run twice. When the flow's
// function fails for good, the run is marked failed on disk (`stopped`): never a run left "running" with nothing behind.
// A flow that names events in `on` (alta-flow-0.1 §3.1) has one more function per event, `alta-flow-<flow id>-on-<n>`,
// triggered by `alta/<event name>`: it prepares a run as a start by a person does, then sends `alta/flow.start`.
// A verdict is also written as a score on the Inngest run when the client has scores (score.mjs): nothing of the run
// depends on it.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { answerOf, doStep, F, R, settled } from "../../server/flows/execute.mjs";
import { keyOf, ledgerDir, loadEngineRef, loadRun, newRunId, runDir, runFlow, saveEngineRef, saveRun, takeAnswers, takeRetry } from "../../server/flows/store.mjs";
import { SCHEDULE, startFromEvent } from "../../server/flows/triggers.mjs";
import { scoreVerdict } from "./score.mjs";
import { waitingBlocks } from "../../server/knowledge/requires.mjs";
import { core } from "../../server/lib/core.mjs";

const { saidEn } = await core("flows/said.ts");

export const START = "alta/flow.start";
export const ANSWER = "alta/flow.answer";
export const CANCEL = "alta/flow.cancel";
export const SERVICE = "alta/flow.service";
/** What wakes a step held for blocks of its space (alta-knowledge-0.1 §7): a block confirmed, or proposed. */
export const BLOCK_EVENTS = ["alta/knowledge.block.confirmed", "alta/knowledge.block.proposed"];
const TERMINAL = ["done", "failed", "cancelled"];
const iso = t => new Date(t ?? Date.now()).toISOString();

// What a step of a limited service gave, kept in the run's ledger (store.mjs): outcomes/<key>#<attempt>.json.
const outcomeFile = (id, key, attempt) => join(ledgerDir(id), "outcomes", `${key}#${attempt}.json`);
/** The outcome kept for this attempt of the instance, or null. */
export function keptOutcome(id, key, attempt) {
  try { return JSON.parse(readFileSync(outcomeFile(id, key, attempt), "utf8")); } catch { return null; }
}
function keepOutcome(id, key, attempt, done) {
  const file = outcomeFile(id, key, attempt);
  mkdirSync(join(ledgerDir(id), "outcomes"), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(done));
  renameSync(`${file}.tmp`, file);
}
// How long the flow's function waits between two looks at the outcomes: 1, 2, 5, then 10 minutes.
const LOOK_S = Number(process.env.ALTA_FLOW_LOOK) > 0 ? Number(process.env.ALTA_FLOW_LOOK) : 60;
const lookAfter = i => LOOK_S * 1000 * [1, 2, 5, 10][Math.min(i, 3)];

/**
 * The blocks of a space the instances of a run wait for (alta-knowledge-0.1 §7): `release`, the held instances whose
 * blocks now hold; `hold`, the ready instances (`ready`) whose step requires blocks that do not hold, with them. Read
 * in a step of its own, so that a replay of the function sees what was read then. Exported for tests.
 */
export function blockStates(flow, run, ready) {
  const release = [], hold = {};
  for (const k of Object.keys(run.steps).filter(x => R.heldForBlocks(run.steps[x]))) {
    const waiting = waitingBlocks(flow.chart, R.stepRequires(flow, k, run), { space: run.space });
    // Released once every block holds; held again when the first block it waits for is another one (its note).
    if (!waiting.length || run.steps[k].block !== waiting[0]) release.push(k);
    if (waiting.length && run.steps[k].block !== waiting[0]) hold[k] = waiting;
  }
  for (const k of ready) {
    const req = R.stepRequires(flow, k, run);
    const waiting = req ? waitingBlocks(flow.chart, req, { space: run.space }) : [];
    if (waiting.length) hold[k] = waiting;
  }
  return { release, hold };
}

// When the flow's function looks at answers/ again after it starts to wait for a person: 1 s, 5 s, 30 s.
const ASK_LOOKS = [1000, 5000, 30000];

/** The handler of a limited service's function: does one instance of a step, as the flow's function would. Exported for tests. */
export function serviceHandler({ agents } = {}) {
  return async ({ event, step }) => step.run("do", async () => {
    const { run: id, key } = event.data;
    const run = loadRun(id);
    if (!run || TERMINAL.includes(run.state) || run.steps[key]?.state !== "running") return { key, outcome: { ok: false, error: `${key} is not running in run ${id}` }, at: iso() };
    const attempt = run.steps[key].attempt;
    // tried again by Inngest after the step ended (the answer did not reach it): what it gave is kept, it is not done twice
    const kept = keptOutcome(id, key, attempt);
    if (kept) return kept;
    const { flow, dir: flowDir } = runFlow(id);
    const outcome = await doStep({ flow, flowDir, dir: runDir(id), run, key, agents });
    const done = { key, outcome, at: iso() };
    keepOutcome(id, key, attempt, done);
    return done;
  });
}

/**
 * The handler of the function of a flow; `agents`: how agents are reached (doers.mjs); `services`: the function of
 * each service that has a limit, by service id. Exported for tests.
 */
export function handler({ agents, services = {}, failed } = {}) {
  return async ({ event, step, group }) => {
    const id = event.data.run;
    let run = await step.run("load", () => loadRun(id));
    if (!run) throw new Error(`no run ${id}`);
    const { flow, dir: flowDir } = runFlow(id);
    const dir = runDir(id);
    const stepOf = key => flow.steps.find(s => s.id === run.steps[key].step);
    const inflight = new Map();   // what is going on: "do:<key>" a step, "wake:<key>" the wait of a retry
    const rested = new Set();     // "<key>#<attempt>": the wait of this retry is over
    let waiter = null;            // the wait for a person's answer, kept from turn to turn
    let n = 0;                    // names the save, peek and answer steps
    // a look, later, at what a step of a limited service left in the run's ledger (see the top of this file)
    const look = (key, attempt, i) => inflight.set(`look:${key}`, step.sleep(`look-${key}#${attempt}-${i}`, lookAfter(i)).then(() => ({ look: key, attempt, i })));
    // A run cancelled on disk while Inngest did not hear of it stays cancelled: its state is taken, never written over.
    const cancelledNow = () => { const now = loadRun(id); return now?.state === "cancelled" ? now : null; };
    const save = async what => { run = await step.run(`save-${what}-${++n}`, () => cancelledNow() ?? saveRun(run)); };
    const settle = async (key, outcome, at) => {
      run = settled(flow, run, key, outcome, at, dir);
      await scoreVerdict(step, flow, run, key, outcome);
    };
    // The whole loop runs inside `group.parallel` in race mode: Inngest then calls the function again as soon as any
    // step ends. Without it (the SDK's default), steps found together are waited for together, so a step that ends
    // while a person is asked would move nothing until that person answers. Every step is in that mode, the saves
    // too: one found beside the wait for a person would be held back like the others.
    const loop = async () => {
    while (!TERMINAL.includes(run.state)) {
      // 0. A step that requires blocks of its space waits for them (alta-knowledge-0.1 §7): held, or released.
      const readyNow = R.ready(flow, run);
      if (readyNow.some(k => R.stepRequires(flow, k, run)) || Object.values(run.steps).some(R.heldForBlocks)) {
        const b = await step.run(`blocks-${++n}`, () => blockStates(flow, run, readyNow));
        if (b.release.length || Object.keys(b.hold).length) {
          const at = await step.run(`clock-${++n}`, () => iso());
          for (const k of b.release) run = R.releaseBlocks(flow, run, k);
          for (const [k, waiting] of Object.entries(b.hold)) run = R.holdForBlocks(flow, run, k, waiting, at);
          await save("blocks");
          continue;
        }
      }
      // 1. Begin what is ready. A step that failed and may retry first waits its `retry.wait`, beside the others.
      const begun = [], sleeps = [];
      for (const key of R.ready(flow, run)) {
        // Sent back while it ran: it begins again once that attempt ends (its outcome is of the refused work, ignored).
        if (inflight.has(`do:${key}`)) continue;
        const r = run.steps[key];
        const mark = `${key}#${r.attempt}`;
        if ((r.tries > 0 || r.until) && !rested.has(mark)) {
          const ms = R.retryAfter(flow, run, key) ?? 0;
          if (ms > 0) { if (!inflight.has(`wake:${key}`)) sleeps.push({ key, mark, ms, until: r.until && new Date(Date.parse(r.endedAt) + ms).toISOString(), attempt: r.attempt }); continue; }
        }
        inflight.delete(`wake:${key}`);   // its account answers again: the longer wait is left behind
        begun.push(key);
      }
      if (begun.length) {
        const at = await step.run(`clock-${++n}`, () => iso());
        for (const key of begun) run = R.begin(flow, run, key, at);
        await save("begin");
        if (TERMINAL.includes(run.state)) break;
      }
      const asking = Object.keys(run.steps).filter(k => run.steps[k].state === "asking" && !R.heldForBlocks(run.steps[k]));
      const held = Object.keys(run.steps).some(k => R.heldForBlocks(run.steps[k]));
      // 2. Answers already there.
      if (asking.length) {
        // A person took the run up again while others are asked (alta-flow retry): its failed steps wait again.
        const { ended, again, given } = await step.run(`peek-${++n}`, () => { const ended = cancelledNow(); return ended ? { ended } : { again: takeRetry(id), given: takeAnswers(id, asking) }; });
        if (ended) { run = ended; break; }
        if (again) run = R.retryRun(flow, run);
        let took = again;
        for (const a of given) if (run.steps[a.key]?.state === "asking") { await settle(a.key, answerOf(stepOf(a.key), a.answer), a.at); took = true; }
        if (took) { await save("peek"); continue; }
      }
      // 3. Every running agent or script step, once; one wait for people while someone is asked.
      const starting = Object.keys(run.steps).filter(k => run.steps[k].state === "running" && !inflight.has(`do:${k}`));
      const snapshot = run;
      {
        for (const w of sleeps) inflight.set(`wake:${w.key}`, (w.until ? step.sleepUntil(`wait-${w.key}#${w.attempt}`, w.until) : step.sleep(`wait-${w.key}#${w.attempt}`, w.ms)).then(() => ({ wake: w.key, mark: w.mark })));
        for (const key of starting) {
          const name = `do-${key}#${snapshot.steps[key].attempt}`;
          const service = stepOf(key).service;
          const limited = service && F.serviceLimit(flow, service) !== null ? services[service] : null;
          const doing = limited
            // Its turn comes when the service has a place; a call that could not be made at all fails the step.
            ? step.invoke(name, { function: limited, data: { run: id, flow: flow.key ?? flow.id, service, key }, timeout: "30d" })
              .catch(e => ({ key, outcome: { ok: false, error: String(e?.message ?? e) } }))
            : step.run(name, async () => {
              if (cancelledNow()) return { key, outcome: { ok: false, final: true, error: "the run is cancelled" }, at: iso() };
              const outcome = await doStep({ flow, flowDir, dir, run: snapshot, key, agents });
              return { key, outcome, at: iso() };
            });
          inflight.set(`do:${key}`, doing.then(done => ({ done })));
          if (limited) look(key, snapshot.steps[key].attempt, 0);
        }
        if (asking.length && !waiter) {
          const w = ++n;
          waiter = step.waitForEvent(`answer-${w}`, { event: ANSWER, timeout: "30d", if: `async.data.run == "${id}"` }).then(answer => ({ answer }));
          // An answer sent between the peek above and the moment Inngest arms this wait is an event nobody waits for;
          // its file is in answers/. A few looks once the wait is armed take it (an early answer is never lost).
          ASK_LOOKS.forEach((ms, i) => inflight.set(`asklook:${w}:${i}`, step.sleep(`ask-look-${w}-${i}`, ms).then(() => ({ askLook: `asklook:${w}:${i}` }))));
        }
        // A held step: a block confirmed or proposed wakes the loop, which reads the profile again (at most a week apart).
        if (held && !inflight.has("block:0")) BLOCK_EVENTS.forEach((event, i) => {
          const w = ++n;
          inflight.set(`block:${i}`, step.waitForEvent(`block-${w}`, { event, timeout: "7d" }).then(() => ({ block: `block:${i}` })));
        });
      }
      const going = [...inflight.values(), ...(asking.length && waiter ? [waiter] : [])];
      if (!going.length) break;
      // 4. The first to end moves the run.
      const first = await Promise.race(going);
      if (first.askLook) { inflight.delete(first.askLook); continue; }   // the next turn peeks at answers/
      if (first.block) { inflight.delete("block:0"); inflight.delete("block:1"); continue; }   // the next turn reads the profile
      if (first.wake) { inflight.delete(`wake:${first.wake}`); rested.add(first.mark); continue; }
      if (first.look) {
        const { look: key, attempt, i } = first;
        inflight.delete(`look:${key}`);
        if (!inflight.has(`do:${key}`)) continue;
        const kept = await step.run(`seen-${key}#${attempt}-${i}`, () => keptOutcome(id, key, attempt));
        if (!kept) { look(key, attempt, i + 1); continue; }
        // the step ended and Inngest never said so: its outcome is taken from the file, the invocation is left behind
        inflight.delete(`do:${key}`);
        if (run.steps[key]?.state !== "running") continue;   // sent back meanwhile: it begins again
        await settle(key, kept.outcome, kept.at);
        await save("step");
        continue;
      }
      if (first.done) {
        const { key, outcome } = first.done;
        inflight.delete(`do:${key}`);
        inflight.delete(`look:${key}`);
        if (run.steps[key]?.state === "running") {
          const at = first.done.at ?? await step.run(`clock-${++n}`, () => iso());
          await settle(key, outcome, at);
          await save("step");
        }
        continue;
      }
      waiter = null;
      const key = first.answer?.data?.key;
      if (!key) continue;   // the wait ended with no answer (30 days): wait again
      if (key === "_retry") continue;   // the next turn's peek takes it
      const given = await step.run(`take-${++n}`, () => takeAnswers(id, [key]));
      let took = false;
      for (const a of given) if (run.steps[a.key]?.state === "asking") { await settle(a.key, answerOf(stepOf(a.key), a.answer), a.at); took = true; }
      if (took) await save("answer");
    }
    };
    if (typeof group?.parallel === "function") await group.parallel({ mode: "race" }, loop);
    else await loop();
    // A run that failed is a function that failed, so that Inngest's own interface says so (`failed` makes the error
    // Inngest does not try again; the run file already says why).
    if (run.state === "failed" && failed) throw failed(run.error ? saidEn(R.runError(run)) : "the run failed");
    return { run: id, state: run.state, ...(run.error ? { error: run.error } : {}) };
  };
}

/**
 * The Inngest functions of a flow, for the client `inngest` (an `Inngest` of the SDK v4): one per service that has a
 * limit, then the flow's own.
 */
export function flowFunctions(inngest, flow, opts = {}) {
  const services = {};
  for (const sv of flow.services ?? []) {
    const atOnce = F.serviceLimit(flow, sv.id);
    if (atOnce === null) continue;
    services[sv.id] = inngest.createFunction(
      {
        id: `alta-flow-${flow.key ?? flow.id}-service-${sv.id}`,
        name: `${flow.title?.en ?? flow.id}: ${sv.title?.en ?? sv.id}`,
        retries: RETRIES,
        concurrency: { limit: atOnce },
        triggers: [{ event: SERVICE, if: `event.data.flow == "${flow.key ?? flow.id}" && event.data.service == "${sv.id}"` }],
        cancelOn: [{ event: CANCEL, if: "async.data.run == event.data.run" }],
      },
      serviceHandler(opts),
    );
  }
  return [...Object.values(services), flowFunction(inngest, flow, { ...opts, services }), ...triggerFunctions(inngest, flow, opts)];
}

/** The expression Inngest filters a trigger's events with: every fact of `when`, equal. Keys and values are checked by the flow's rules. */
export const whenExpression = when => Object.entries(when ?? {}).map(([k, v]) => `event.data.${k} == ${JSON.stringify(v)}`).join(" && ");

/**
 * The handler of the function of one trigger of a flow: prepares the run, then starts it. `folderOf(flow id)`: where
 * the flow is (default: the flows of this machine). Exported for tests.
 */
export function triggerHandler(flowId, index, { folderOf, schedule = false } = {}) {
  return async ({ event, events, step }) => {
    const runId = await step.run("id", () => newRunId());
    // With a batch, Inngest gives every event of it in `events`; without, the one event. A schedule's tick carries
    // nothing of ours: it is told as the event `schedule`, with no fact.
    const all = schedule ? [{ id: `schedule-${runId}`, name: SCHEDULE, data: {} }]
      : (Array.isArray(events) && events.length ? events : [event]).map(e => ({ id: e.id, name: String(e.name ?? "").replace(/^alta\//, ""), data: e.data }));
    const r = await step.run("prepare", () => startFromEvent({ flowId, ...(folderOf ? { folder: folderOf(flowId) } : {}), index, events: all, runId }));
    if (!r.started) return r;
    const sent = await step.sendEvent("start", { name: START, data: { run: runId, flow: flowId } });
    const first = sent?.ids?.[0];
    if (first) await step.run("ref", () => { saveEngineRef(runId, { engine: "inngest", event: first }); return first; });
    return r;
  };
}

/**
 * What Inngest is told of one trigger of a flow (alta-flow-0.1 §3.1, §8.2): its trigger (an event with the `when`
 * filter, or a cron), and how its starts are paced. `quiet` is Inngest's debounce, `limit` its throttle (the events
 * beyond wait) or its rate limit (they start nothing), `key` the key of each. Pure; exported for tests.
 */
export function triggerOptions(t, space) {
  if (t.schedule !== undefined) return { triggers: [{ cron: t.tz ? `TZ=${t.tz} ${t.schedule}` : t.schedule }] };
  // A flow of a space other than default hears only the events of its space (RFC 0020 §7).
  const expr = [whenExpression(t.when), space ? `event.data.space == ${JSON.stringify(space)}` : ""].filter(Boolean).join(" && ");
  const key = t.key ? { key: `event.data.${t.key}` } : {};
  const over = t.limit?.over ?? "wait";
  return {
    triggers: [{ event: `alta/${t.event}`, ...(expr ? { if: expr } : {}) }],
    ...(t.batch ? { batchEvents: { maxSize: t.batch.max, timeout: t.batch.wait, ...key } } : {}),
    ...(t.quiet ? { debounce: { period: t.quiet, ...key } } : {}),
    ...(t.limit ? { [over === "drop" ? "rateLimit" : "throttle"]: { limit: t.limit.runs, period: t.limit.per, ...key } } : {}),
  };
}

/** One Inngest function per event or schedule the flow starts on. */
export function triggerFunctions(inngest, flow, opts = {}) {
  return (flow.on ?? []).map((t, i) => inngest.createFunction(
    {
      id: `alta-flow-${flow.key ?? flow.id}-on-${i + 1}`,
      name: `${flow.title?.en ?? flow.id}: ${t.schedule !== undefined ? `at ${t.schedule}` : `on ${t.event}`}`,
      retries: RETRIES,
      ...triggerOptions(t, flow.key ? keyOf(flow.key).space : undefined),
    },
    triggerHandler(flow.key ?? flow.id, i, { ...opts, schedule: t.schedule !== undefined }),
  ));
}

/** The Inngest function of a flow alone (its limited services' functions are `opts.services`). */
export function flowFunction(inngest, flow, opts = {}) {
  return inngest.createFunction(
    {
      id: `alta-flow-${flow.key ?? flow.id}`,
      name: flow.title?.en ?? flow.id,
      retries: RETRIES,
      // `event.data.event` is the start event of the function that failed
      onFailure: async ({ event, error }) => { stopped(event?.data?.event?.data?.run, error ?? event?.data?.error, event?.data?.event?.id); },
      triggers: [{ event: START, if: `event.data.flow == "${flow.key ?? flow.id}"` }],
      cancelOn: [{ event: CANCEL, if: "async.data.run == event.data.run" }],
    },
    handler(opts),
  );
}

/**
 * Marks a run failed on disk when its Inngest function failed for good (the function's `onFailure`). `eventId`: the start
 * event of that function; a run a newer function holds (taken up again since, alta-flow §8.2) is left as it is.
 */
export function stopped(id, error, eventId) {
  const run = id ? loadRun(id) : null;
  const holder = id ? loadEngineRef(id)?.event : null;
  if (eventId && holder && holder !== eventId) return null;
  return run ? saveRun(R.stop(run, String(error?.message ?? error ?? "the Inngest function failed"), iso())) : null;
}

/** How many times Inngest calls a function again when a call to the worker fails. */
export const RETRIES = 3;

/** Marks a run cancelled on disk (the Inngest function is stopped by the `alta/flow.cancel` event). */
export function cancelled(id) {
  const run = loadRun(id);
  return run ? saveRun(R.cancel(run, iso())) : null;
}
