// The run flow of the UI library (packages/ui-core/src/flows/run.ts): the transition table row by row, every state
// reachable and left, the views each component reads, and each scenario of the fake client played end to end.
import { describe, expect, it } from "vitest";
import { phasePercent } from "../core/runs/card";
import { trace } from "../packages/ui-core/src/machine";
import {
  POLL, RUN_STATES, activity, activityPhrase, agreementState, createRunStore, failLines, planCardState, planProblems, progressState, runMachine, runNow,
  type RunE, type RunPhase, type RunS,
} from "../packages/ui-core/src/flows/run";
import { BASE_CARD, createFakeClient, type Scenario } from "../packages/ui-core/src/testing/fake-client";
import type { Plan, RunView } from "../packages/ui-core/src/client";
import { manualClock } from "./helpers/ui-clock";

const target = { quest: "core.wake", step: "base", values: {} };
const S0 = runMachine.initial({ target });
const plan = (card = BASE_CARD): Plan => ({ planId: "p1", executor: "setup.base", card });
const at = (state: RunPhase, more: Partial<RunS> = {}): RunS => ({ ...S0, state, plan: plan(), ...more });
const v = (state: RunView["state"], more: Partial<RunView> = {}): RunView => ({ id: "r1", executor: "setup.base", state, ...more });
const step = (s: RunS, e: RunE) => runMachine.reduce(s, e);

it("try again starts the action again by itself; not when the card changed, a secret was typed, or it was undone", () => {
  const agreedTo = JSON.stringify(target);
  const again = (s: RunS, card = BASE_CARD) => step(step(s, { type: "retry" }).s, { type: "planned", plan: plan(card) });
  for (const st of ["refused", "failed", "cancelled"] as const) expect(again(at(st, { run: v("failed"), agreedTo }))).toMatchObject({ s: { state: "agreeing" }, fx: [{ type: "agree" }] });
  // Agreed to in the tool's own window: started again there, never in the page.
  expect(again(at("failed", { run: v("failed"), agreedTo, way: "terminal" })).fx).toMatchObject([{ type: "agree", way: "terminal" }]);
  expect(again(at("failed", { run: v("failed"), agreedTo }), { ...BASE_CARD, command: "another" }).s.state).toBe("planned");
  expect(again(at("failed", { run: v("failed"), agreedTo: "another" })).s.state).toBe("planned");
  expect(again(at("failed", { run: v("failed"), agreedTo, typed: true })).s.state).toBe("planned");
  expect(again(at("undone", { run: v("ok"), agreedTo })).s.state).toBe("planned");
});

it("queued names the action it waits for; leaving the queue shows the card again; its turn come, it runs", () => {
  const holder = { run: "r9", title: { en: "Install the voice", fr: "Installer la voix" } };
  const queued = step(at("agreeing"), { type: "busy", holder }).s;
  expect(queued).toMatchObject({ state: "queued", holder });
  expect(step(queued, { type: "stop" })).toMatchObject({ s: { state: "planned", holder: undefined }, fx: [{ type: "leave-queue" }] });
  expect(step(queued, { type: "agreed", run: v("running") }).s).toMatchObject({ state: "running", holder: undefined });
});

it("what is left to do in the service: the card is read again by itself until it is done, then the action is offered", () => {
  const todo = (done: boolean) => plan({ ...BASE_CARD, ...(done ? {} : { blocked: "left to do" }), todo: [{ id: "group", done, title: "Create a group" }] });
  const left = step(at("planning"), { type: "planned", plan: todo(false) });
  expect(left).toMatchObject({ s: { state: "blocked" }, fx: [{ type: "look", target, afterMs: POLL.look }] });
  expect(step(left.s, { type: "looked", target, plan: todo(false) })).toMatchObject({ s: { state: "blocked" }, fx: [{ type: "look" }] });
  // Not read this time: the card stays and is read again. An answer for other values changes nothing.
  expect(step(left.s, { type: "looked", target })).toMatchObject({ s: { state: "blocked" }, fx: [{ type: "look" }] });
  expect(step(left.s, { type: "looked", target: { ...target, values: { a: 1 } } as never, plan: todo(true) })).toEqual({ s: left.s });
  expect(step(left.s, { type: "looked", target, plan: todo(true) })).toMatchObject({ s: { state: "planned" }, fx: [] });
});

describe("a plan that could not be prepared: its problems, readable", () => {
  it("the first line of each, trimmed, without repeats or empties; nothing outside plan-error", () => {
    const problems = ["name is required", "  spawn ENOENT: python3\n    at Process.spawn (node:internal)\n    at x.js:1:1", "", "name is required"];
    expect(planProblems(at("plan-error", { error: "bad values", problems }))).toEqual(["name is required", "spawn ENOENT: python3"]);
    expect(planProblems(at("plan-error", { error: "plan failed" }))).toEqual([]);
    expect(planProblems(at("planned", { problems }))).toEqual([]);
  });
  it("a very long line is cut, and only the first few are kept", () => {
    const long = "x".repeat(400);
    const [one] = planProblems(at("plan-error", { problems: [long] }));
    expect(one.length).toBeLessThanOrEqual(200);
    expect(one.endsWith("…")).toBe(true);
    expect(planProblems(at("plan-error", { problems: ["a", "b", "c", "d", "e", "f", "g"] }))).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("run flow: the transition table", () => {
  const rows: [string, RunS, RunE, RunPhase, string[]][] = [
    ["plan from idle", S0, { type: "plan" }, "planning", ["plan"]],
    ["a plain card", at("planning", { plan: undefined }), { type: "planned", plan: plan() }, "planned", []],
    ["a blocked card", at("planning"), { type: "planned", plan: plan({ ...BASE_CARD, blocked: "no disk" }) }, "blocked", []],
    ["a program missing", at("planning"), { type: "planned", plan: plan({ ...BASE_CARD, missing: { executor: "pkg.install", args: { pkg: "codex" } } }) }, "missing", []],
    ["the Alta install's own `missing` list is not a program", at("planning"), { type: "planned", plan: plan({ ...BASE_CARD, missing: ["mind"] as never }) }, "planned", []],
    ["already done", at("planning"), { type: "planned", plan: plan({ ...BASE_CARD, already: true }) }, "already", []],
    ["a run of this executor still going: followed, never a silent card", at("planning"), { type: "planned", plan: plan({ ...BASE_CARD, blocked: "already running", following: "r9" }) }, "running", ["poll"]],
    ["not in this version", at("planning"), { type: "plan-failed", status: 404, code: "not in this version" }, "unavailable", []],
    ["turned off by the owner: its own state, never \"unavailable\"", at("planning"), { type: "plan-failed", status: 403, code: "turned off" }, "off", []],
    ["another 403 (a token, an origin) is not \"turned off\"", at("planning"), { type: "plan-failed", status: 403, code: "origin" }, "plan-error", []],
    ["problems with the values", at("planning"), { type: "plan-failed", status: 400, code: "bad values", problems: ["name is required"] }, "plan-error", []],
    ["a value changed", at("planned"), { type: "values", values: { name: "x" } }, "stale", []],
    ["stale is planned again", at("stale"), { type: "plan" }, "planning", ["plan"]],
    ["stale cannot be agreed", at("stale"), { type: "agree" }, "stale", []],
    ["install first", at("missing", { plan: plan({ ...BASE_CARD, missing: { executor: "pkg.install", args: { pkg: "codex" } } }) }), { type: "install-first" }, "planning", ["plan"]],
    ["not now", at("planned"), { type: "decline" }, "declined", []],
    ["agree", at("planned"), { type: "agree" }, "agreeing", ["agree"]],
    ["agree when already done (it checks)", at("already"), { type: "agree" }, "agreeing", ["agree"]],
    ["blocked cannot be agreed", at("blocked"), { type: "agree" }, "blocked", []],
    ["agreed, running", at("agreeing"), { type: "agreed", run: v("running") }, "running", ["poll"]],
    ["agreed, a Terminal window", at("agreeing"), { type: "agreed", run: v("running", { result: { window: "w", windowOpen: true } }) }, "waiting", ["poll"]],
    ["agreed and done at once", at("agreeing"), { type: "agreed", run: v("ok", { result: { ok: true } }) }, "proving", ["prove"]],
    ["older server: secrets are not in this version", at("agreeing"), { type: "agree-failed", status: 400, code: "secrets are not in this version" }, "planned", []],
    ["the plan expired", at("agreeing"), { type: "agree-failed", status: 410, code: "plan expired" }, "planning", ["plan"]],
    ["the plan was forgotten (the card stayed open past its time)", at("agreeing"), { type: "agree-failed", status: 404, code: "unknown plan" }, "planning", ["plan"]],
    ["the plan was used", at("agreeing"), { type: "agree-failed", status: 409, code: "plan already used" }, "planning", ["plan"]],
    ["another action goes first", at("agreeing"), { type: "busy", holder: {} }, "queued", []],
    ["still waiting for its turn", at("queued"), { type: "busy", holder: {} }, "queued", []],
    ["its turn", at("queued"), { type: "agreed", run: v("running") }, "running", ["poll"]],
    ["not waited for any more", at("queued"), { type: "stop" }, "planned", ["leave-queue"]],
    ["another refusal", at("agreeing"), { type: "agree-failed", status: 409, code: "unsupported" }, "refused", []],
    ["capability refused", at("agreeing"), { type: "agree-failed", status: 403, code: "turned off" }, "refused", []],
    ["blocked, planned again (the machine changed)", at("blocked"), { type: "plan" }, "planning", ["plan"]],
    ["unavailable, asked again", at("unavailable"), { type: "plan" }, "planning", ["plan"]],
    ["turned off, asked again (the owner turned it on)", at("off"), { type: "plan" }, "planning", ["plan"]],
    ["a plan that failed, asked again", at("plan-error"), { type: "plan" }, "planning", ["plan"]],
    ["already done, planned again", at("already"), { type: "plan" }, "planning", ["plan"]],
    ["refused, planned again", at("refused"), { type: "plan" }, "planning", ["plan"]],
    ["running goes on", at("running", { run: v("running") }), { type: "view", run: v("running", { progress: { percent: 40 } }) }, "running", ["poll"]],
    ["running ends well", at("running", { run: v("running") }), { type: "view", run: v("ok", { result: { ok: true } }) }, "proving", ["prove"]],
    ["ok but result.ok false is a failure", at("running", { run: v("running") }), { type: "view", run: v("ok", { result: { ok: false } }) }, "failed", []],
    ["running fails", at("running", { run: v("running") }), { type: "view", run: v("failed") }, "failed", []],
    ["a job goes on after the answer", at("running", { run: v("running") }), { type: "view", run: v("ok", { result: { ok: true, job: "j", running: true } }) }, "running", ["poll"]],
    ["the job ends", at("running", { run: v("ok"), job: true }), { type: "view", run: v("ok", { result: { ok: true, job: "j", running: false } }) }, "proving", ["prove"]],
    ["the job is lost at a restart", at("running", { run: v("running"), job: true }), { type: "job-lost" }, "lost", ["prove"]],
    ["a system dialog", at("running", { run: v("running") }), { type: "dialog", on: true }, "waiting", []],
    ["the dialog is gone", at("waiting", { run: v("running"), wait: "dialog" }), { type: "dialog", on: false }, "running", []],
    ["stop", at("running", { run: v("running") }), { type: "stop" }, "stopping", ["cancel"]],
    ["stopped", at("stopping", { run: v("running") }), { type: "view", run: v("cancelled") }, "cancelled", []],
    ["proof passes", at("proving", { run: v("ok") }), { type: "proof", result: "pass" }, "done", []],
    ["proof not yet", at("proving", { run: v("ok") }), { type: "proof", result: "fail" }, "proving", ["prove"]],
    ["lost, the proof passes", at("lost", { run: v("ok") }), { type: "proof", result: "pass" }, "done", []],
    ["check again", at("proving", { run: v("ok"), proof: "late" }), { type: "recheck" }, "proving", ["prove"]],
    // A check that cannot be read yet (the program it asks was just restarted by the run): read again, a few times.
    ["the proof cannot be read yet: read again", at("proving", { run: v("ok") }), { type: "proof", result: "unverifiable" }, "proving", ["prove"]],
    ["check again after a proof that could not be read", at("proving", { run: v("ok"), proof: "unverifiable" }), { type: "recheck" }, "proving", ["prove"]],
    ["undo", at("done", { run: v("ok", { undo: { how: "auto", available: true } }) }), { type: "undo" }, "undoing", ["undo"]],
    ["no undo when it cannot be undone", at("done", { run: v("ok", { undo: { how: "none", available: false } }) }), { type: "undo" }, "done", []],
    ["undone", at("undoing", { run: v("ok") }), { type: "view", run: v("ok", { id: "u1", result: { ok: true } }) }, "undone", []],
    ["undo failed", at("undoing", { run: v("ok") }), { type: "view", run: v("failed", { id: "u1" }) }, "done", []],
    ["try again after a failure", at("failed", { run: v("failed") }), { type: "retry" }, "planning", ["plan"]],
    ["try again after a cancel", at("cancelled", { run: v("cancelled") }), { type: "retry" }, "planning", ["plan"]],
    ["start again after undone", at("undone", { run: v("ok") }), { type: "retry" }, "planning", ["plan"]],
    // A run that ended by opening a Terminal window: proven while its program runs there, the window watched.
    ["ended in a Terminal window still open", at("running", { run: v("running") }), { type: "view", run: v("ok", { result: { ok: true, window: "w", windowOpen: true } }) }, "proving", ["prove", "poll"]],
    ["the window watched goes on", at("proving", { run: v("ok", { result: { ok: true, window: "w", windowOpen: true } }), wait: "window" }), { type: "view", run: v("ok", { result: { ok: true, window: "w", windowOpen: true } }) }, "proving", ["poll"]],
    ["the window stopped: no more watching", at("proving", { run: v("ok", { result: { ok: true, window: "w", windowOpen: true } }), wait: "window" }), { type: "view", run: v("ok", { result: { ok: true, window: "w", windowOpen: false } }) }, "proving", []],
    ["the window stopped, two proofs fail: late at once", at("proving", { run: v("ok", { result: { ok: true, window: "w", windowOpen: false } }), proofTries: 1 }), { type: "proof", result: "fail" }, "proving", []],
    ["a stopped window opened again", at("proving", { run: v("ok", { result: { ok: true, window: "w", windowOpen: false } }), proof: "late" }), { type: "retry" }, "planning", ["plan"]],
    ["a view of another run is ignored", at("running", { run: v("running") }), { type: "view", run: v("ok", { id: "other" }) }, "running", []],
    ["a late answer to a plan is ignored", at("planned"), { type: "planned", plan: plan({ ...BASE_CARD, blocked: "x" }) }, "planned", []],
  ];
  for (const [name, from, e, to, fx] of rows) {
    it(name, () => {
      const r = step(from, e);
      expect(r.s.state).toBe(to);
      expect((r.fx ?? []).map(x => x.type)).toEqual(fx);
    });
  }
  it("every state of the closed list is reached by a row and left by a row", () => {
    const reached = new Set<string>(["idle", ...rows.map(r => r[3])]);
    const left = new Set(rows.filter(r => r[3] !== r[1].state).map(r => r[1].state));
    expect(RUN_STATES.filter(s => !reached.has(s))).toEqual([]);
    // done, undone and declined are left by retry/undo/plan; every other state is left by some row.
    expect(RUN_STATES.filter(s => !left.has(s) && !["declined"].includes(s))).toEqual([]);
    expect(step(at("declined"), { type: "plan" }).s.state).toBe("planning");
  });
  it("a progress bar never goes back; a secret field travels only as a handle in the agree effect", () => {
    const s1 = step(at("running", { run: v("running") }), { type: "view", run: v("running", { progress: { percent: 60 } }) }).s;
    const s2 = step(s1, { type: "view", run: v("running", { progress: { percent: 30 } }) }).s;
    expect(s2.percent).toBe(60);
    const handle = {};
    const r = step(at("planned"), { type: "agree", secretsFrom: { token: handle } });
    expect(r.fx?.[0]).toMatchObject({ type: "agree", planId: "p1", secretsFrom: { token: handle } });
    expect(JSON.stringify(r.s)).not.toContain("secretsFrom");
    // Another way (a Terminal window) never sends what was typed.
    expect(step(at("planned"), { type: "agree", way: "terminal", secretsFrom: { token: handle } }).fx?.[0]).not.toHaveProperty("secretsFrom");
  });
  it("the proof is late after 40 tries, and says so", () => {
    let s = at("proving", { run: v("ok") });
    for (let i = 0; i < 40; i++) s = step(s, { type: "proof", result: "fail" }).s;
    expect([s.state, s.proof]).toEqual(["proving", "late"]);
  });
  it("a proof that cannot be read is read again, then said as such (with Check again), never left checking", () => {
    let s = at("proving", { run: v("ok") });
    s = step(s, { type: "proof", result: "unverifiable" }).s;
    expect([s.state, s.proof]).toEqual(["proving", "checking"]);
    for (let i = 1; i < POLL.unverifiableTries; i++) s = step(s, { type: "proof", result: "unverifiable" }).s;
    expect([s.state, s.proof]).toEqual(["proving", "unverifiable"]);
    expect(step(s, { type: "proof", result: "unverifiable" }).fx ?? []).toEqual([]);
    // Check again: read at once, and a pass ends it.
    const again = step(s, { type: "recheck" });
    expect([again.s.proof, again.fx?.map(x => x.type)]).toEqual(["checking", ["prove"]]);
    expect(step(again.s, { type: "proof", result: "pass" }).s.state).toBe("done");
    // Unread once, then a pass: done.
    expect(step(step(at("proving", { run: v("ok") }), { type: "proof", result: "unverifiable" }).s, { type: "proof", result: "pass" }).s.state).toBe("done");
  });
  it("a form not right yet: the one button says what to fill, before any plan and while the plan follows the fields", () => {
    expect(agreementState(S0, true)).toBe("invalid");
    expect(agreementState(at("stale"), true)).toBe("invalid");
    expect(agreementState(at("planning"), true)).toBe("invalid");
    expect(agreementState(at("stale"))).toBe("disabled");
    expect(agreementState(at("planning"))).toBe("disabled");
    // Blocked for an argument this machine needs typed (`fill`): the button says it; blocked for anything else, it waits.
    const blocked = (fill?: string[]) => at("blocked", { plan: plan({ ...BASE_CARD, blocked: "x", ...(fill ? { fill } : {}) }) });
    expect([agreementState(blocked(["email"]), true), agreementState(blocked([]), true), agreementState(blocked(), true)]).toEqual(["invalid", "disabled", "disabled"]);
  });
  it("each component reads its own word from the same state", () => {
    const words = (s: RunS) => [planCardState(s), agreementState(s), progressState(s), s.proof];
    expect(words(S0)).toEqual(["idle", "idle", "idle", "unread"]);
    expect(words(at("planned"))).toEqual(["planned", "ready", "idle", "unread"]);
    expect(agreementState(at("planned"), true)).toBe("invalid");
    expect(words(at("agreeing"))).toEqual(["planned", "agreeing", "starting", "unread"]);
    expect(words(at("proving", { proof: "checking" }))).toEqual(["planned", "agreed", "proving", "checking"]);
    expect(words(at("plan-error"))).toEqual(["error", "disabled", "idle", "unread"]);
    expect(words(at("off"))).toEqual(["off", "disabled", "idle", "unread"]);
    expect(trace(runMachine, S0, [{ type: "plan" }]).at(-1)!.s.state).toBe("planning");
  });
});

/** Plays a scenario until the flow rests (or the clock has run long enough). */
async function play(name: string | Scenario, events: (s: RunS) => RunE | null, o: { proof?: "word"; ms?: number } = {}) {
  const clock = manualClock();
  const client = createFakeClient(name, { page: "http://127.0.0.1/" });
  const store = createRunStore({ client, target, auto: true, proof: o.proof, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
  const seen: string[] = [store.get().state];
  store.subscribe(s => { if (seen.at(-1) !== s.state) seen.push(s.state); });
  for (let i = 0; i < 200; i++) {
    await clock.advance(1000);
    const e = events(store.get());
    if (e) store.send(e);
    if (["done", "failed", "cancelled", "blocked", "unavailable", "off", "refused", "undone"].includes(store.get().state) && !events(store.get())) break;
    if ((o.ms ?? 60000) < i * 1000) break;
  }
  store.stop();
  return { seen, s: store.get(), client, clock };
}
const agreeWhenReady = (s: RunS): RunE | null => (s.state === "planned" || s.state === "already" ? { type: "agree" } : null);

describe("run flow: the fake client's scenarios end to end", () => {
  it("plan → agree → running 0 → 40 → 80 % → ok → proof pass", async () => {
    const r = await play("ok", agreeWhenReady);
    expect(r.seen).toEqual(["planning", "planned", "agreeing", "running", "proving", "done"]);
    expect(r.s.proof).toBe("pass");
    expect(r.client.requests.filter(q => q.method === "GET" && q.path.startsWith("/api/runs/run-")).length).toBe(3);
  });
  it("blocked, already done, an older server", async () => {
    expect((await play("blocked", () => null)).s.state).toBe("blocked");
    expect((await play("already", agreeWhenReady)).seen).toEqual(["planning", "already", "agreeing", "proving", "done"]);
    expect((await play("old-server", () => null)).s.state).toBe("unavailable");
    expect((await play("turned-off", () => null)).s.state).toBe("off");
  });
  it("a program missing: its own card first, then the step's card again, then done", async () => {
    const r = await play("missing", s => (s.state === "missing" ? { type: "install-first" } : agreeWhenReady(s)));
    expect(r.seen).toEqual(["planning", "missing", "planning", "planned", "agreeing", "running", "planning", "planned", "agreeing", "running", "proving", "done"]);
    const plans = r.client.requests.filter(q => q.path === "/api/runs/plan").map(q => q.body);
    expect(plans[1]).toEqual({ executor: "pkg.install", args: { pkg: "codex" } });
    expect(plans[2]).toEqual(target);
  });
  it("a failure keeps its FAIL lines; try again plans again", async () => {
    const r = await play("fail", agreeWhenReady);
    expect(r.s.state).toBe("failed");
    expect(failLines(r.s.run)).toEqual(["Homebrew could not install node: the download stopped. Check the network, then run this command again.", "Node is missing: OpenClaw cannot start without it."]);
    expect(runMachine.reduce(r.s, { type: "retry" }).s.state).toBe("planning");
  });
  it("cancel", async () => {
    const r = await play("cancel", s => (s.state === "planned" ? { type: "agree" } : s.state === "running" && (s.percent ?? 0) >= 30 ? { type: "stop" } : null));
    expect(r.seen.slice(-2)).toEqual(["stopping", "cancelled"]);
    expect(r.client.requests.some(q => q.path === "/api/runs/cancel")).toBe(true);
  });
  it("undo", async () => {
    const r = await play("undo", s => (s.state === "done" && s.run?.undo?.available ? { type: "undo" } : agreeWhenReady(s)));
    expect(r.seen.slice(-3)).toEqual(["done", "undoing", "undone"]);
  });
  it("a job: running → done in the background → proven; failed; lost at a restart", async () => {
    const job = await play("job", agreeWhenReady);
    expect(job.seen).toEqual(["planning", "planned", "agreeing", "running", "proving", "done"]);
    const failed = await play("job-failed", agreeWhenReady);
    expect(failed.s.state).toBe("failed");
    expect(failLines(failed.s.run)).toEqual(["Only 12 GB free on the disk, 20 GB needed."]);
    const lost = await play("job-lost", agreeWhenReady);
    expect(lost.seen.slice(-2)).toEqual(["lost", "done"]);
  });
  it("the server away for a while during a run: the run is followed again when it answers, never taken for lost", async () => {
    const r = await play({ views: (n, id) => (n < 1 ? v("running", { id }) : n < 6 ? { status: 503, json: { error: "restarting" } } : v("ok", { id, result: { ok: true } })), proofs: ["pass"] }, agreeWhenReady);
    expect(r.seen).toEqual(["planning", "planned", "agreeing", "running", "proving", "done"]);
  });
  it("a Terminal window, a system dialog", async () => {
    const w = await play("window", agreeWhenReady);
    expect(w.seen).toContain("waiting");
    expect(w.s.state).toBe("done");
    const d = await play("dialog", agreeWhenReady);
    expect(d.seen.filter(x => x === "waiting").length).toBeGreaterThanOrEqual(1);
    expect(d.s.state).toBe("done");
  });
  it("older server for secrets, busy, an expired plan, a late proof, the owner's word", async () => {
    const old = await play("secrets-old", s => (s.state === "planned" && !s.secretsComing ? { type: "agree" } : null), { ms: 5000 });
    expect([old.s.state, old.s.secretsComing]).toEqual(["planned", true]);
    const busy = await play("busy", agreeWhenReady);
    expect(busy.seen).toEqual(["planning", "planned", "agreeing", "queued", "proving", "done"]);
    // One plan, one yes: the same agreement is sent again until its turn comes.
    expect(busy.client.requests.filter(q => q.path === "/api/runs/plan").length).toBe(1);
    expect(new Set(busy.client.requests.filter(q => q.path === "/api/runs/run").map(q => q.body.planId)).size).toBe(1);
    const exp = await play("expired", agreeWhenReady);
    expect(exp.seen).toEqual(["planning", "planned", "agreeing", "planning", "planned", "agreeing", "running", "proving", "done"]);
    const late = await play("proof-late", agreeWhenReady, { ms: 200000 });
    expect([late.s.state, late.s.proof]).toEqual(["proving", "late"]);
    const word = await play("ok", agreeWhenReady, { proof: "word" });
    expect([word.s.state, word.s.proof]).toEqual(["done", "word"]);
  });
  it("stop() ends every timer", async () => {
    const clock = manualClock();
    const store = createRunStore({ client: createFakeClient("cancel"), target, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
    await clock.advance(10);
    store.send({ type: "agree" });
    await clock.advance(10);
    expect(clock.pending).toBeGreaterThan(0);
    store.stop();
    expect(clock.pending).toBe(0);
  });
});

describe("the activity sentence", () => {
  it("says the log's last engine line in words", () => {
    const raw = "OK    H2 power         pmset -c sleep 0";
    expect(activity({ state: "running", log: [{ msg: raw }] } as unknown as RunView)).toBe("Pmset -c sleep 0");
    expect(activity({ state: "running", log: [] } as unknown as RunView)).toBe("");
    // A program's line is English: a French page says its own words instead.
    expect(activity({ state: "running", log: [{ msg: raw }] } as unknown as RunView, "fr")).toBe("");
  });
  it("a known activity is a phrase of the reader's language, with the program's own percentage", () => {
    const at = (msg: string) => activityPhrase({ state: "running", log: [{ msg }] } as unknown as RunView);
    expect(at("downloading the local model qwen3:4b: 45%")).toEqual({ key: "run.doing.model.pct", vars: { n: 45 } });
    expect(at("waiting for qwen3:4b to finish downloading")).toEqual({ key: "run.doing.model" });
    expect(at("==> Downloading https://example.com/x")).toBeNull();
    expect(at("Installing Node")).toBeNull();
  });
  it("is only a fallback: once the run names its phase, the phase says it", () => {
    const log = [{ msg: "downloading the local model qwen3:4b: 45%" }];
    expect(activityPhrase({ state: "running", log, progress: { phase: "provider", percent: 40 } } as unknown as RunView)).toBeNull();
  });
});

describe("the run's one state: the phase going and the percent", () => {
  const phases = [
    { id: "download", title: { en: "Downloading", fr: "Téléchargement" }, weight: 2 },
    { id: "install", title: { en: "Installing", fr: "Installation" } },
  ];
  const s = (progress?: unknown, percent?: number) => ({ plan: { card: { title: "x", phases } }, run: { state: "running", log: [], progress }, percent }) as unknown as RunS;
  it("the title of the phase in the reader's language, with the percent of the whole run", () => {
    expect(runNow(s({ phase: "install", percent: 80 }, 80), "fr")).toEqual({ phase: "install", title: "Installation", percent: 80 });
    expect(runNow(s({ phase: "download", percent: 10 }, 10))).toEqual({ phase: "download", title: "Downloading", percent: 10 });
  });
  it("no phase yet, or one the card does not list: the percent alone (the page falls back to the activity)", () => {
    expect(runNow(s(undefined, 0))).toEqual({ percent: 0 });
    expect(runNow(s({ phase: "nope", percent: 5 }, 5))).toEqual({ percent: 5 });
    expect(runNow(undefined)).toEqual({});
  });
  it("percent of the whole run from the phase weights and the share done in the phase", () => {
    expect(phasePercent(phases, "download", 0)).toBe(0);
    expect(phasePercent(phases, "download", 75)).toBe(50);
    expect(phasePercent(phases, "install", 0)).toBe(67);
    expect(phasePercent(phases, "install", 100)).toBe(100);
    expect(phasePercent(phases, "install", 250)).toBe(100);
    expect(phasePercent(phases, "nope", 10)).toBeNull();
  });
});

describe("what a run printed (a step's details)", () => {
  it("its command, its last lines, then why it failed: never empty for a failed run", async () => {
    const { runPrinted } = await import("../packages/ui-core/src/flows/run");
    expect(runPrinted(undefined, "en")).toEqual([]);
    const failed = at("failed", { run: v("failed", { log: [{ at: "", msg: "installing the agents" }], result: { ok: false, error: "the runtime did not answer" } as never }) });
    const out = runPrinted(failed, "en");
    expect(out[0]).toMatch(/^\$ /);
    expect(out.slice(1)).toEqual(["Installing the agents", "The runtime did not answer"]);
    // A run that printed nothing still says why it failed.
    const silent = runPrinted(at("failed", { plan: { ...plan(), card: { ...BASE_CARD, command: undefined } as never }, run: v("failed", { result: { ok: false, error: "the runtime did not answer" } as never }) }), "en");
    expect(silent).toEqual(["The runtime did not answer"]);
  });
});
