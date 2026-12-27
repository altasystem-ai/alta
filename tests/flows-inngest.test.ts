// The Inngest runner (runners/inngest/function.mjs) without Inngest: its handler is driven by a fake `step` that
// behaves as Inngest's does for this code. Each step id runs once and is memoized; every call replays the handler from
// the top, and what is memoized comes back in the order it first ended (so a `Promise.race` picks the same winner at
// every replay); steps started together run together; a wait for an event stays pending until the event comes. The
// run must end as the local engine's does.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const EXAMPLE = join(__dirname, "../examples/flow/translate-review");
const tick = () => new Promise<void>(r => setImmediate(r));

/**
 * A fake Inngest: `invoke()` replays the handler until it returns or only waits for an event (and for the steps named
 * in `leave`, which take long: they go on, and a later call finds them); `send()` delivers an event to the waiting step. `scores` gives the handler a `step.score` and keeps what it wrote.
 */
function fakeInngest(handler: (ctx: any) => Promise<any>, event: any, opts: { scores?: boolean; onWait?: () => void; asleep?: (at: string) => boolean } = {}) {
  const memo = new Map<string, { v: unknown; seq: number }>();
  const ran: string[] = [];
  const scores: { id: string; name: string; value: number | boolean }[] = [];
  const invoked: { id: string; data: any }[] = [];
  const until: { id: string; at: string }[] = [];
  const modes: (string | undefined)[] = [];   // the mode of each `group.parallel` the handler opened
  let seq = 0;
  let waiting: { id: string; event: string } | null = null;
  const running = new Map<string, Promise<void>>();   // steps that run now, across calls: a step is never started twice
  return {
    ran, memo, scores, modes, invoked, until,
    async invoke(leave: string[] = []) {
      const ids = new Set<string>();
      const asked = new Map<string, (v: unknown) => void>();   // memoized steps the handler asked for, not given back yet
      const given = new Set<string>();
      const pending = new Set<string>();                       // new steps this call waits for
      let alive = true;                                        // false once this call is over: its handler goes no further
      waiting = null;
      const once = (id: string) => { if (ids.has(id)) throw new Error(`step id used twice in one call: ${id}`); ids.add(id); };
      const replayed = (id: string) => new Promise(res => asked.set(id, res));
      const fresh = async (id: string, fn: () => unknown) => {
        if (!running.has(id)) running.set(id, (async () => {
          const v = JSON.parse(JSON.stringify((await fn()) ?? null));
          memo.set(id, { v, seq: ++seq }); ran.push(id);
        })().finally(() => running.delete(id)));
        pending.add(id);
        try { await running.get(id); } finally { pending.delete(id); }
        given.add(id);
        return alive ? memo.get(id)!.v : new Promise(() => {});
      };
      const step: any = {
        run: (id: string, fn: () => unknown) => { once(id); return memo.has(id) ? replayed(id) : fresh(id, fn); },
        // As `step.invoke`: the other function runs on its own (its one step, run here) and its result comes back.
        invoke: (id: string, o: { function: (ctx: any) => Promise<unknown>; data: unknown }) => {
          once(id);
          if (memo.has(id)) return replayed(id);
          invoked.push({ id, data: o.data });
          return fresh(id, () => o.function({ event: { data: o.data }, step: { run: (_: string, fn: () => unknown) => fn() } }));
        },
        sleep: (id: string) => { once(id); return memo.has(id) ? replayed(id) : fresh(id, () => null); },
        sleepUntil: (id: string, at: string) => { once(id); if (opts.asleep?.(at)) return new Promise(() => {}); return memo.has(id) ? replayed(id) : fresh(id, () => { until.push({ id, at }); return null; }); },
        waitForEvent: (id: string, o: { event: string }) => {
          once(id);
          if (memo.has(id)) return replayed(id);
          waiting = { id, event: o.event };
          opts.onWait?.();
          return new Promise(() => {});
        },
      };
      if (opts.scores) step.score = (id: string, o: { name: string; value: number | boolean }) => step.run(id, () => { scores.push({ id, ...o }); return null; });
      let out: { done: true; result: unknown } | { error: unknown } | null = null;
      // As the SDK's: runs the callback; the steps made inside are raced (the server calls again when any of them ends).
      const group = { parallel: async (o: any, cb?: () => Promise<unknown>) => { modes.push(typeof o === "function" ? "race" : o?.mode); return (typeof o === "function" ? o : cb!)(); } };
      handler({ event, step, group }).then(result => { out = { done: true, result }; }, error => { out = { error }; });
      // Gives the memoized steps back one at a time, in the order they first ended.
      for (let idle = 0; !out;) {
        await tick();
        const next = [...memo.entries()].filter(([id]) => !given.has(id) && ids.has(id)).sort((a, b) => a[1].seq - b[1].seq)[0];
        const first = [...memo.entries()].filter(([id]) => !given.has(id)).sort((a, b) => a[1].seq - b[1].seq)[0];
        if (next && first && next[0] === first[0] && asked.has(next[0])) { given.add(next[0]); asked.get(next[0])!(next[1].v); idle = 0; continue; }
        if ([...pending].some(id => !leave.includes(id))) { idle = 0; continue; }
        if (++idle < 20) continue;
        // Nothing moved for a while: every step asked for is given back, and the call only waits (for an event, or
        // for a step that takes long: Inngest calls again when it ends).
        alive = false;
        if (next) throw new Error(`replay diverged: ${next[0]} is asked for before ${first![0]}, which ended first`);
        if (waiting || pending.size) return { done: false as const };
        throw new Error("the handler waits for nothing");
      }
      alive = false;
      if ("error" in out!) throw (out as { error: unknown }).error;
      return out as { done: true; result: unknown };
    },
    send(data: any) {
      if (!waiting) throw new Error("nothing waits");
      memo.set(waiting.id, { v: { name: waiting.event, data }, seq: ++seq });
      waiting = null;
    },
  };
}

describe("the Inngest runner", () => {
  it("runs the example to the end with the same rules: loop back, people, join", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    store.approve(EXAMPLE);
    const { flow } = store.readFlowFolder(EXAMPLE);
    const src = join(home, "t.md");
    writeFileSync(src, "one two three\n");
    const id = "20261209-inngst";
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: src, languages: ["en", "nl"] }), "2026-12-09T00:00:00.000Z"), engine: "inngest" });

    let checks = 0;
    const agents = async (agent: string, _text: string, ctx: any) => {
      if (agent === "translator") { writeFileSync(join(ctx.input.writes.draft, "text.md"), `${ctx.input.item} r${ctx.input.round}`); return { ok: true, reply: '{"note":"ok"}' }; }
      checks++;
      return { ok: true, reply: ctx.input.item === "en" && checks <= 2 ? '{"verdict":"no","comment":"redo"}' : '{"verdict":"yes"}' };
    };
    const inngest = fakeInngest(handler({ agents }), { data: { run: id, flow: flow.id } });
    expect((await inngest.invoke()).done).toBe(false);
    expect(store.loadRun(id).state).toBe("asking");
    // A step that runs again is a new Inngest step: its id carries the attempt.
    expect(inngest.ran.filter((s: string) => s.startsWith("do-translate@en#"))).toEqual(["do-translate@en#1", "do-translate@en#2"]);

    // An answer given before the runner waits is taken first (answers/), then the event wakes it.
    store.writeAnswer(id, "approve@nl", { decision: "yes" });
    inngest.send({ run: id, key: "approve@nl" });
    expect((await inngest.invoke()).done).toBe(false);
    expect(store.loadRun(id).steps["approve@nl"].state).toBe("done");

    store.writeAnswer(id, "approve@en", { decision: "yes" });
    inngest.send({ run: id, key: "approve@en" });
    const end = await inngest.invoke();
    expect(end).toEqual({ done: true, result: { run: id, state: "done" } });
    const run = store.loadRun(id);
    expect(run.steps["translate@en"].round).toBe(2);
    expect(run.steps.bundle.note).toEqual({ en: "2 languages", fr: "2 langues" });
  });

  it("an account at its limit: the step sleeps until the limit ends, then begins again, and no try is counted", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-limit-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    store.approve(EXAMPLE);
    const { flow } = store.readFlowFolder(EXAMPLE);
    const src = join(home, "t.md");
    writeFileSync(src, "one two three\n");
    const id = "20261224-limited", until = new Date(Date.now() + 600_000).toISOString();
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: src, languages: ["en"] }), "2026-12-24T10:00:00.000Z"), engine: "inngest" });
    let calls = 0;
    const agents = async (agent: string, _text: string, ctx: any) => {
      if (agent !== "translator") return { ok: true, reply: '{"verdict":"yes"}' };
      if (++calls <= 3) return { ok: false, error: "You've hit your 5-hour limit", until };   // more times than the step may retry
      writeFileSync(join(ctx.input.writes.draft, "text.md"), "en");
      return { ok: true, reply: '{"note":"ok"}' };
    };
    const inngest = fakeInngest(handler({ agents }), { data: { run: id, flow: flow.id } });
    expect((await inngest.invoke()).done).toBe(false);
    const run = store.loadRun(id);
    expect(run.steps["approve@en"].state).toBe("asking");
    expect(run.error).toBeUndefined();
    expect(inngest.until).toEqual([1, 2, 3].map(n => ({ id: `wait-translate@en#${n}`, at: until })));
  });

  it("a limit lifted before the end it announced: one step asks sooner, and the others begin as soon as it worked", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-lifted-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    store.approve(EXAMPLE);
    const { flow } = store.readFlowFolder(EXAMPLE);
    const src = join(home, "t.md");
    writeFileSync(src, "one two three\n");
    const id = "20261224-lifted", until = new Date(Date.now() + 4 * 3_600_000).toISOString();
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: src, languages: ["en", "nl"] }), "2026-12-24T10:00:00.000Z"), engine: "inngest" });
    let calls = 0;
    const agents = async (agent: string, _text: string, ctx: any) => {
      if (agent !== "translator") return { ok: true, reply: '{"verdict":"yes"}' };
      if (++calls <= 2) return { ok: false, error: "You've hit your 5-hour limit", until };
      writeFileSync(join(ctx.input.writes.draft, "text.md"), "en");
      return { ok: true, reply: '{"note":"ok"}' };
    };
    // The end announced never comes: only the sooner try can move the run.
    const inngest = fakeInngest(handler({ agents }), { data: { run: id, flow: flow.id } }, { asleep: at => at === until });
    await inngest.invoke();
    const run = store.loadRun(id);
    expect([run.steps["approve@en"].state, run.steps["approve@nl"].state]).toEqual(["asking", "asking"]);
    expect(Date.parse(inngest.until[0].at) - Date.now()).toBeLessThan(31 * 60_000);
  });

  it("moves on the first thing that ends: a fast branch goes on while a slow step runs, a person is heard meanwhile, a retry waits beside", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-race-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    store.approve(EXAMPLE);
    const { flow } = store.readFlowFolder(EXAMPLE);
    const src = join(home, "t.md");
    writeFileSync(src, "one two three\n");
    const id = "20261210-racing";
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: src, languages: ["en", "nl"] }), "2026-12-10T00:00:00.000Z"), engine: "inngest" });

    // The Dutch translation is slow: it ends only when the test lets it. Its first try fails (retry: 1 time, 30 s).
    let release: () => void = () => {};
    const slow = new Promise<void>(r => { release = r; });
    let nlTries = 0;
    const order: string[] = [];
    const agents = async (agent: string, _text: string, ctx: any) => {
      const item = ctx.input.item;
      if (agent === "translator") {
        if (item === "nl") { if (++nlTries === 1) return { ok: false, error: "the model did not answer" }; await slow; }
        writeFileSync(join(ctx.input.writes.draft, "text.md"), `${item}`);
        order.push(`translate@${item}`);
        return { ok: true, reply: '{"note":"ok"}' };
      }
      order.push(`check@${item}`);
      return { ok: true, reply: '{"verdict":"yes"}' };
    };
    const inngest = fakeInngest(handler({ agents }), { data: { run: id, flow: flow.id } }, { scores: true });

    // English is translated, checked and waits for its person while Dutch still runs: the runner waits for an answer.
    const SLOW = ["do-translate@nl#2"];
    expect((await inngest.invoke(SLOW)).done).toBe(false);
    let run = store.loadRun(id);
    expect(run.steps["approve@en"].state).toBe("asking");
    expect(run.steps["translate@nl"].state).toBe("running");
    expect(order).toEqual(["translate@en", "check@en"]);
    // The failed try waited as a sleep, beside the English branch; the second try is a new Inngest step.
    expect(inngest.memo.has("wait-translate@nl#1")).toBe(true);
    expect(inngest.ran).toContain("do-translate@nl#1");

    // The person answers for English while Dutch still runs: the answer is taken at once.
    store.writeAnswer(id, "approve@en", { decision: "yes" });
    inngest.send({ run: id, key: "approve@en" });
    expect((await inngest.invoke(SLOW)).done).toBe(false);
    run = store.loadRun(id);
    expect(run.steps["approve@en"].state).toBe("done");
    expect(run.steps["translate@nl"].state).toBe("running");

    // Dutch ends: its check, then its person.
    release();
    for (let i = 0; i < 500 && !inngest.memo.has("do-translate@nl#2"); i++) await tick();
    expect((await inngest.invoke()).done).toBe(false);
    expect(nlTries).toBe(2);
    run = store.loadRun(id);
    expect(run.steps["approve@nl"].state).toBe("asking");
    store.writeAnswer(id, "approve@nl", { decision: "yes" });
    inngest.send({ run: id, key: "approve@nl" });
    expect(await inngest.invoke()).toEqual({ done: true, result: { run: id, state: "done" } });

    // The whole loop asked Inngest for race semantics, at every call: without it a step that ends while a person is
    // asked would move nothing until the person answers (seen on a real Inngest 1.53 with the SDK 4.27).
    expect(inngest.modes.length).toBeGreaterThan(0);
    expect(new Set(inngest.modes)).toEqual(new Set(["race"]));

    // Each verdict is a score; a yes also says how many rounds the item took. A replay writes none twice.
    const names = inngest.scores.map((s: { name: string; value: unknown }) => `${s.name}=${s.value}`).sort();
    expect(names).toEqual(["approve.rounds=1", "approve.rounds=1", "approve.yes=true", "approve.yes=true", "check.rounds=1", "check.rounds=1", "check.yes=true", "check.yes=true"]);
  });

  it("writes a no as a score, and the rounds of the item on its yes", async () => {
    const { scoreVerdict } = await import("../runners/inngest/score.mjs" as any);
    const wrote: unknown[] = [];
    const step = { score: async (id: string, o: unknown) => { wrote.push([id, o]); } };
    const flow = { steps: [{ id: "translate" }, { id: "check", verdict: { back: "translate" } }] };
    const run = { steps: { "translate@en": { step: "translate", item: "en", round: 3 }, "check@en": { step: "check", item: "en", attempt: 3 } } };
    await scoreVerdict(step, flow, run, "check@en", { ok: true, verdict: "no", comment: "redo" });
    await scoreVerdict(step, flow, run, "check@en", { ok: true, verdict: "yes" });
    expect(wrote).toEqual([
      ["score-check@en#3", { name: "check.yes", value: false }],
      ["score-check@en#3", { name: "check.yes", value: true }],
      ["rounds-check@en#3", { name: "check.rounds", value: 3 }],
    ]);
    // No scores on the client, a step without a verdict, a failed step, a score that throws: nothing, and no error.
    await scoreVerdict({}, flow, run, "check@en", { ok: true, verdict: "yes" });
    await scoreVerdict(step, flow, run, "translate@en", { ok: true, verdict: "yes" });
    await scoreVerdict(step, flow, run, "check@en", { ok: false, error: "x" });
    await scoreVerdict({ score: async () => { throw new Error("no such API"); } }, flow, run, "check@en", { ok: true, verdict: "yes" });
    expect(wrote).toHaveLength(3);
  });
});

describe("an answer given as the runner starts to wait", () => {
  it("is taken from answers/ even when its event came before the wait was armed", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-early-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    store.approve(EXAMPLE);
    const { flow } = store.readFlowFolder(EXAMPLE);
    const src = join(home, "t.md");
    writeFileSync(src, "one two three\n");
    const id = "20261212-earlya";
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: src, languages: ["en"] }), "2026-12-12T00:00:00.000Z"), engine: "inngest" });
    const agents = async (agent: string, _text: string, ctx: any) => {
      if (agent === "translator") { writeFileSync(join(ctx.input.writes.draft, "text.md"), "en"); return { ok: true, reply: '{"note":"ok"}' }; }
      return { ok: true, reply: '{"verdict":"yes"}' };
    };
    // The answer's file is written after the peek, as the wait is armed; its event was sent before: nobody gets it.
    let given = false;
    const onWait = () => { if (!given) { given = true; store.writeAnswer(id, "approve@en", { decision: "yes" }); } };
    const inngest = fakeInngest(handler({ agents }), { data: { run: id, flow: flow.id } }, { onWait });
    const end = await inngest.invoke();
    expect(given).toBe(true);
    expect(end).toEqual({ done: true, result: { run: id, state: "done" } });
    expect(store.loadRun(id).steps["approve@en"]).toMatchObject({ state: "done", verdict: "yes" });
    expect(inngest.ran.some((s: string) => s.startsWith("ask-look-"))).toBe(true);
  });
});

describe("a service's limit on Inngest", () => {
  it("its steps are invocations of the service's function, whose concurrency is the limit", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-limit-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler, serviceHandler, flowFunctions, keptOutcome, SERVICE, CANCEL } = await import("../runners/inngest/function.mjs" as any);
    const folder = join(home, "limited");
    mkdirSync(join(folder, "briefs"), { recursive: true });
    writeFileSync(join(folder, "briefs/call.md"), "Call the service.\n");
    const flow = {
      schema: "alta.flow/0.1", id: "limited", version: "0.1.0", title: { en: "Limited" }, chart: "my-team",
      inputs: { langs: { kind: "choices", label: { en: "Languages" }, choices: ["en", "fr"].map(id => ({ id, label: { en: id } })) } },
      services: [
        { id: "voice", title: { en: "Voice" }, hosts: ["api.example.com"], data: ["prompts"], limit: { atOnce: 2 } },
        { id: "open", title: { en: "Open" }, hosts: ["open.example.com"], data: ["prompts"] },
      ],
      steps: [
        { id: "call", title: { en: "Call" }, by: "agent", agent: "main", brief: "briefs/call.md", each: "langs", service: "voice", timeout: "1m" },
        { id: "other", title: { en: "Other" }, by: "agent", agent: "main", brief: "briefs/call.md", service: "open", timeout: "1m" },
      ],
    };
    writeFileSync(join(folder, "flow.json"), JSON.stringify(flow));

    // The functions the worker serves: the limited service's, then the flow's. A service without a limit has none.
    const made = flowFunctions({ createFunction: (cfg: any, h: any) => ({ cfg, h }) }, flow, {});
    expect(made.map((f: any) => f.cfg.id)).toEqual(["alta-flow-limited-service-voice", "alta-flow-limited"]);
    expect(made[0].cfg).toMatchObject({ retries: 3, concurrency: { limit: 2 }, triggers: [{ event: SERVICE }], cancelOn: [{ event: CANCEL }] });
    expect(made[1].cfg.concurrency).toBeUndefined();
    // Inngest calls both again when a call to the worker fails (the worker restarts); the flow's has an onFailure.
    expect(made.map((f: any) => f.cfg.retries)).toEqual([3, 3]);
    expect(typeof made[1].cfg.onFailure).toBe("function");

    const id = "20261210-limit1";
    const given = store.prepareRun(id, folder, flow, { langs: ["en", "fr"] });
    store.saveRun({ ...R.startRun(flow, id, given, "2026-12-10T00:00:00.000Z"), engine: "inngest" });
    const did: string[] = [];
    const agents = async (_a: string, _t: string, ctx: any) => { did.push(`${ctx.input.step}@${ctx.input.item ?? ""}`); return { ok: true, reply: "done" }; };
    const inngest = fakeInngest(handler({ agents, services: { voice: serviceHandler({ agents }) } }), { data: { run: id, flow: flow.id } });
    expect(await inngest.invoke()).toEqual({ done: true, result: { run: id, state: "done" } });
    expect(inngest.invoked.map(i => i.id).sort()).toEqual(["do-call@en#1", "do-call@fr#1"]);
    expect(inngest.invoked[0].data).toEqual({ run: id, flow: "limited", service: "voice", key: inngest.invoked[0].id.slice(3, -2) });
    expect(did.sort()).toEqual(["call@en", "call@fr", "other@"]);
    expect(inngest.ran).toContain("do-other#1");

    // Inngest never says that the invoked function ended (its event was lost while it restarted): the step's outcome
    // is in the run's folder, and the flow's function finds it at its next look. The step is done once.
    const id4 = "20261210-limit4";
    store.saveRun({ ...R.startRun(flow, id4, store.prepareRun(id4, folder, flow, { langs: ["en", "fr"] }), "2026-12-10T00:00:00.000Z"), engine: "inngest" });
    did.length = 0;
    const mute = serviceHandler({ agents });
    const lost = fakeInngest(handler({ agents, services: { voice: async (ctx: any) => { await mute(ctx); return new Promise(() => {}); } } }), { data: { run: id4, flow: flow.id } });
    expect(await lost.invoke(["do-call@en#1", "do-call@fr#1"])).toEqual({ done: true, result: { run: id4, state: "done" } });
    expect(lost.ran.filter((s: string) => s.startsWith("seen-")).length).toBeGreaterThanOrEqual(2);
    expect(did.filter(d => d.startsWith("call@")).sort()).toEqual(["call@en", "call@fr"]);
    expect(keptOutcome(id4, "call@en", 1)).toMatchObject({ key: "call@en", outcome: { ok: true } });
    // A call that cannot be made fails the step, and so the run: never a run left waiting.
    const id2 = "20261210-limit2";
    store.saveRun({ ...R.startRun(flow, id2, store.prepareRun(id2, folder, flow, { langs: ["en"] }), "2026-12-10T00:00:00.000Z"), engine: "inngest" });
    const broken = fakeInngest(handler({ agents, services: { voice: async () => { throw new Error("function not found"); } } }), { data: { run: id2, flow: flow.id } });
    expect(await broken.invoke()).toMatchObject({ done: true, result: { run: id2, state: "failed" } });
    expect(store.loadRun(id2).steps["call@en"].error).toMatch(/function not found/);

    // The flow's function failed for good: its run ends failed on disk, never left running.
    const id3 = "20261210-limit3";
    store.saveRun({ ...R.startRun(flow, id3, store.prepareRun(id3, folder, flow, { langs: ["en"] }), "2026-12-10T00:00:00.000Z"), engine: "inngest" });
    await made[1].cfg.onFailure({ event: { data: { event: { data: { run: id3, flow: flow.id } } } }, error: new Error("Unable to reach SDK URL") });
    expect(store.loadRun(id3)).toMatchObject({ state: "failed", error: { en: "the engine stopped: Unable to reach SDK URL" } });
    await made[1].cfg.onFailure({ event: { data: {} }, error: new Error("x") });   // no run named: nothing, no throw
    // A function that failed after its run was taken up again by a newer one leaves the run to that one.
    const id6 = "20261210-limit6";
    store.saveRun({ ...R.startRun(flow, id6, store.prepareRun(id6, folder, flow, { langs: ["en"] }), "2026-12-10T00:00:00.000Z"), engine: "inngest" });
    store.saveEngineRef(id6, { engine: "inngest", event: "ev-newer1" });
    await made[1].cfg.onFailure({ event: { data: { event: { id: "ev-older1", data: { run: id6, flow: flow.id } } } }, error: new Error("Unable to reach SDK URL") });
    expect(store.loadRun(id6).state).not.toBe("failed");
    await made[1].cfg.onFailure({ event: { data: { event: { id: "ev-newer1", data: { run: id6, flow: flow.id } } } }, error: new Error("Unable to reach SDK URL") });
    expect(store.loadRun(id6).state).toBe("failed");

    // A run that failed is a function that failed in Inngest's own interface: the handler throws what the worker makes
    // (the SDK's NonRetriableError), after the run file said why.
    const id5 = "20261210-limit5";
    store.saveRun({ ...R.startRun(flow, id5, store.prepareRun(id5, folder, flow, { langs: ["en"] }), "2026-12-10T00:00:00.000Z"), engine: "inngest" });
    const refuses = async () => ({ ok: false, error: "the agent did not answer: OAuth session expired" });
    const failing = fakeInngest(handler({ agents: refuses, failed: (m: string) => new Error(`fatal: ${m}`) }), { data: { run: id5, flow: flow.id } });
    await expect(failing.invoke()).rejects.toThrow(/^fatal: call@en: the agent did not answer: OAuth session expired/);
    expect(store.loadRun(id5)).toMatchObject({ state: "failed" });
  });
});

describe("what moves while the runner is busy", () => {
  const agent = (id: string, o: any) => ({ id, title: { en: id }, by: "agent", agent: "architect", brief: "briefs/a.md", timeout: "1m", ...o });
  const put = (c: any, text: string) => { for (const d of Object.values(c.input.writes)) writeFileSync(join(d as string, "x.md"), text); };
  const setup = async (id: string, steps: any[]) => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-busy-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    const folder = join(home, "busy");
    mkdirSync(join(folder, "briefs"), { recursive: true });
    writeFileSync(join(folder, "briefs/a.md"), "Do it.\n");
    writeFileSync(join(folder, "flow.json"), JSON.stringify({ schema: "alta.flow/0.1", id: "busy", version: "0.1.0", title: { en: "B" }, chart: "my-team", inputs: {}, steps }));
    const { flow } = store.readFlowFolder(folder);
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, folder, flow, {}), "2026-12-25T00:00:00.000Z"), engine: "inngest" });
    return { store, handler, data: { run: id, flow: flow.id } };
  };

  it("a step sent back while it runs is done again on the corrected work", async () => {
    const { store, handler, data } = await setup("20261225-stale1", [agent("draft", { writes: ["text"] }),
      agent("check", { after: ["draft"], reads: ["text"], verdict: { back: "draft" } }), agent("slow", { after: ["draft"], reads: ["text"], writes: ["out"] })]);
    let release = () => {};
    const gate = new Promise<void>(r => { release = r; });
    const agents = async (_a: string, _t: string, c: any) => {
      if (c.input.step === "draft") { put(c, `round ${c.input.round}`); return { ok: true, reply: "{}" }; }
      const text = readFileSync(join(c.input.reads.text, "x.md"), "utf8");
      if (c.input.step === "check") return { ok: true, reply: text === "round 1" ? '{"verdict":"no","comment":"wrong price"}' : '{"verdict":"yes"}' };
      await gate;
      put(c, `made from ${text}`);
      return { ok: true, reply: "{}" };
    };
    const inngest = fakeInngest(handler({ agents }), { data });
    await inngest.invoke(["do-slow#1"]);
    expect(store.loadRun(data.run).steps).toMatchObject({ draft: { round: 2, state: "done" }, slow: { state: "waiting", attempt: 1 } });
    release();
    expect(await inngest.invoke()).toMatchObject({ done: true, result: { state: "done" } });
    expect(inngest.ran.filter(s => s.startsWith("do-slow"))).toEqual(["do-slow#1", "do-slow#2"]);
    expect(readFileSync(join(store.runDir(data.run), "work/out/x.md"), "utf8")).toBe("made from round 2");
  });

  it("a run cancelled while Inngest did not hear of it stays cancelled, and starts nothing more", async () => {
    const { store, handler, data } = await setup("20261225-cancel", [agent("one", { writes: ["a"] }), agent("publish", { after: ["one"], reads: ["a"], writes: ["out"] })]);
    const { cancelled } = await import("../runners/inngest/function.mjs" as any);
    let release = () => {};
    const gate = new Promise<void>(r => { release = r; }), did: string[] = [];
    const agents = async (_a: string, _t: string, c: any) => { did.push(c.input.step); await gate; put(c, "x"); return { ok: true, reply: "{}" }; };
    const inngest = fakeInngest(handler({ agents }), { data });
    await inngest.invoke(["do-one#1"]);
    cancelled(data.run);
    release();
    expect(await inngest.invoke()).toMatchObject({ done: true, result: { state: "cancelled" } });
    expect(store.loadRun(data.run).state).toBe("cancelled");
    expect(did).toEqual(["one"]);
  });

  it("an answer given twice counts for the version it was given for, never for the next one", async () => {
    const { store, handler, data } = await setup("20261225-double", [agent("draft", { writes: ["text"] }),
      { id: "approve", title: { en: "A" }, by: "human", ask: "review", after: ["draft"], reads: ["text"], verdict: { back: "draft" } }]);
    const no = () => store.writeAnswer(data.run, "approve", { decision: "no", comment: "change the title" });
    const run = handler({ agents: async (_a: string, _t: string, c: any) => { put(c, `r${c.input.round}`); return { ok: true, reply: "{}" }; } });
    let twice = false;
    // the second click comes once the first answer is taken, before the run is saved
    const inngest = fakeInngest(ctx => run({ ...ctx, step: { ...ctx.step, run: (id: string, fn: any) => ctx.step.run(id, () => {
      const v = fn();
      if (!twice && /^(take|peek)-/.test(id) && (Array.isArray(v) ? v : v.given ?? []).length) { twice = true; no(); }
      return v;
    }) } }), { data });
    await inngest.invoke();
    no();
    inngest.send({ run: data.run, key: "approve" });
    await inngest.invoke();
    expect(twice).toBe(true);
    expect(store.loadRun(data.run).steps).toMatchObject({ draft: { round: 2, comments: [{ text: "change the title" }] }, approve: { state: "asking", attempt: 2 } });
  });
});
