// Events of the machine (docs/standards/alta-event-0.1.md): the catalog, what a run says as it moves, the journal and
// the send to Inngest, the command, and a flow that starts on an event (`on`, alta-flow-0.1 §3.1).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkEvent, checkEventData, EVENT_NAMES, EVENTS, eventMatches, isEventName } from "../core/events/events";
import { checkFlow } from "../core/flows/flow";
import { fromEvent, fromEvents, parseAnswer, settle, startRun, begin } from "../core/flows/run";

const CLI = join(__dirname, "../server/events/cli.mjs");
const KEYS = ["ALTA_FLOWS_HOME", "ALTA_EVENTS_HOME", "ALTA_EVENTS", "INNGEST_EVENT_KEY", "INNGEST_BASE_URL", "INNGEST_DEV"];
const kept = Object.fromEntries(KEYS.map(k => [k, process.env[k]]));
afterEach(() => { for (const k of KEYS) if (kept[k] === undefined) delete process.env[k]; else process.env[k] = kept[k]; });

// The home of the machine for the tests that say events in this process: read once by server/lib/paths.mjs.
const MACHINE = mkdtempSync(join(tmpdir(), "alta-ev-machine-"));
process.env.ALTA_USER_HOME = MACHINE;
const journal = (home: string) => readFileSync(join(home, "flows/events/events.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));

/** A small flow: an agent drafts, an agent checks (may send back), a person approves. */
function smallFlow(home: string, extra: Record<string, unknown> = {}) {
  const folder = join(home, "small");
  mkdirSync(join(folder, "briefs"), { recursive: true });
  writeFileSync(join(folder, "briefs/draft.md"), "Write the draft.\n");
  const flow = {
    schema: "alta.flow/0.1", id: "small", version: "0.1.0", title: { en: "Small" }, chart: "my-team",
    inputs: { topic: { kind: "text", label: { en: "Topic" } }, memo: { kind: "file", required: false, label: { en: "Memo" } } },
    steps: [
      { id: "draft", title: { en: "Draft" }, by: "agent", agent: "architect", brief: "briefs/draft.md", writes: ["draft"], timeout: "1m", retry: { times: 1 } },
      { id: "check", title: { en: "Check" }, by: "agent", agent: "reviewer", brief: "briefs/draft.md", after: ["draft"], reads: ["draft"], verdict: { back: "draft" }, timeout: "1m" },
      { id: "approve", title: { en: "Approve" }, by: "human", ask: "review", after: ["check"], reads: ["draft"], verdict: { back: "draft" } },
    ],
    outputs: ["draft"],
    ...extra,
  };
  writeFileSync(join(folder, "flow.json"), JSON.stringify(flow));
  return { folder, flow: flow as any };
}

describe("the catalog", () => {
  it("names what an agent, a person, a run, a step and a recording do, each with its facts, in English and French", () => {
    for (const n of ["agent.asked", "agent.answered", "agent.failed", "agent.refused", "person.asked", "person.answered", "flow.run.started", "flow.run.done", "flow.run.failed", "flow.run.cancelled", "flow.step.started", "flow.step.done", "flow.step.failed", "audio.received", "audio.transcribed"]) expect(EVENT_NAMES).toContain(n);
    for (const k of Object.values(EVENTS)) { expect(k.title.en).toBeTruthy(); expect(k.title.fr).toBeTruthy(); expect(k.needs.length).toBeGreaterThan(0); }
    expect(isEventName("custom.bank.paid")).toBe(true);
    expect(isEventName("bank.paid")).toBe(false);
    expect(isEventName("custom.")).toBe(false);
  });

  it("takes plain facts only: the keys of the name, short texts, numbers, true or false", () => {
    expect(checkEventData("audio.received", { audio: "a1", from: "telegram", seconds: 12 })).toEqual([]);
    expect(checkEventData("audio.received", { from: "telegram" })).toEqual(["data.audio: audio.received says it"]);
    expect(checkEventData("audio.received", { audio: "a1", words: "hello" })[0]).toMatch(/data\.words: not a fact of audio\.received/);
    expect(checkEventData("audio.transcribed", { audio: "a1", text: "what was said" })[0]).toMatch(/not a fact/);
    expect(checkEventData("custom.shop.sold", { anything: { nested: 1 } })[0]).toMatch(/a text of 500 characters at most/);
    expect(checkEventData("custom.shop.sold", { note: "x".repeat(501) }).length).toBe(1);
    expect(checkEventData("shop.sold", {})[0]).toMatch(/not an event name/);
    expect(checkEvent({ schema: "alta.event/0.1", id: "evt-20261211-abc", name: "custom.shop.sold", at: "2026-12-11T10:00:00.000Z", source: "shop", data: { total: 3 } })).toEqual([]);
    expect(checkEvent({ schema: "alta.event/0.1", id: "x", name: "custom.shop.sold", at: "then", source: "Shop!", data: {}, more: 1 }).length).toBe(4);
    expect(eventMatches({ lang: "fr", seconds: 3 }, { lang: "fr" })).toBe(true);
    expect(eventMatches({ lang: "en" }, { lang: "fr" })).toBe(false);
  });
});

describe("a refusal", () => {
  it("is the last line {\"refused\":\"why\"}: the step fails at once, never tried again, and the run says why", () => {
    expect(parseAnswer('I will not.\n{"refused":"this file is not mine to change"}', false)).toEqual({ ok: false, refused: true, error: "this file is not mine to change" });
    expect(parseAnswer('{"refused":"no"}', true)).toMatchObject({ ok: false, refused: true });
    const { flow } = smallFlow(mkdtempSync(join(tmpdir(), "alta-ev-")));
    let run = startRun(flow, "20261211-aaaaaa", { topic: "x" }, "2026-12-11T10:00:00.000Z");
    run = begin(flow, run, "draft", "2026-12-11T10:00:01.000Z");
    run = settle(flow, run, "draft", parseAnswer('{"refused":"not allowed"}', false), "2026-12-11T10:00:02.000Z");
    expect(run.state).toBe("failed");
    expect(run.steps.draft).toMatchObject({ state: "failed", refused: true, error: "not allowed", tries: 1 });
  });
});

describe("what a run says as it moves", () => {
  it("on the local engine: asked, answered, a no, a failed try, a refusal, the person, the run's end", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-run-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const { folder } = smallFlow(home);
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    let n = 0;
    const agent = async (id: string, _text: string, ctx: any) => {
      n++;
      if (id === "reviewer") return { ok: true, reply: n === 3 ? '{"verdict":"no","comment":"shorter"}' : '{"verdict":"yes"}' };
      if (n === 1) return { ok: false, error: "the model is busy" };
      if (n === 6) return { ok: true, reply: '{"refused":"this is not my work"}' };
      writeFileSync(join(ctx.input.writes.draft, "text.md"), "words");
      return { ok: true, reply: '{"note":"written"}' };
    };
    const engine = createLocalEngine({ agents: agent });
    const run = engine.start({ folder, inputs: { topic: "safety" }, id: "20261211-bbbbbb" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("asking");
    await engine.answer(run.id, "approve", { decision: "no", comment: "redo the ending" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("failed");

    const events = journal(home);
    expect(events.every((e: any) => checkEvent(e).length === 0)).toBe(true);
    expect(new Set(events.map((e: any) => e.id)).size).toBe(events.length);
    expect(events.every((e: any) => e.source === "flows" && e.data.run === run.id && e.data.flow === "small")).toBe(true);
    const agents = events.filter((e: any) => e.name.startsWith("agent.") || e.name.startsWith("person.") || e.name.startsWith("flow.run.")).map((e: any) => [e.name, e.data.agent ?? e.data.ask ?? "", e.data.verdict ?? e.data.error ?? e.data.reason ?? ""].filter(Boolean).join(" "));
    // A refusal names where the agent's whole answer is kept (alta-flow §5.3): the file's name carries the time.
    const kept = (x: string) => x.replace(/ \(whole answer: logs\/draft\.r3\.agent\.\d+\.log\)$/, " (whole answer: logs/draft.r3.agent.<ms>.log)");
    expect(agents.map(kept)).toEqual([
      "flow.run.started",
      "agent.asked architect", "agent.failed architect the model is busy",
      "agent.asked architect", "agent.answered architect",
      "agent.asked reviewer", "agent.answered reviewer no",
      "agent.asked architect", "agent.answered architect",
      "agent.asked reviewer", "agent.answered reviewer yes",
      "person.asked review", "person.answered review no",
      "agent.asked architect", "agent.refused architect this is not my work (whole answer: logs/draft.r3.agent.<ms>.log)",
      "flow.run.failed draft refused: this is not my work (whole answer: logs/draft.r3.agent.<ms>.log)",
    ]);
    const failedTry = events.find((e: any) => e.name === "agent.failed");
    expect(failedTry.data).toMatchObject({ again: true, via: "flow", step: "draft", attempt: 1, chart: "my-team" });
    expect(events.filter((e: any) => e.name === "flow.step.failed").map((e: any) => e.data.again)).toEqual([true, false]);
    expect(events.find((e: any) => e.name === "agent.answered" && e.data.agent === "reviewer").data.ms).toBeGreaterThanOrEqual(0);
    // never the words: no event holds the brief, the reply or the comment
    expect(/Write the draft|shorter|written|redo the ending/.test(JSON.stringify(events))).toBe(false); 
    expect(statSync(join(home, "flows/events/events.jsonl")).mode & 0o777).toBe(0o600);
  });

  it("ALTA_EVENTS=0 says nothing", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-off-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    process.env.ALTA_EVENTS = "0";
    const { emit } = await import("../server/events/emit.mjs" as any);
    expect(emit("custom.test.one", {}).kept).toBe(false);
    expect(existsSync(join(home, "flows/events"))).toBe(false);
  });
});

describe("the send to Inngest", () => {
  it("gives each event once under alta/<name> with its id; what Inngest did not take waits and goes later", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-send-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    process.env.INNGEST_EVENT_KEY = "k1";
    const got: any[] = [];
    let up = false;
    const server = http.createServer((req, res) => {
      let body = "";
      req.on("data", c => (body += c));
      req.on("end", () => {
        if (!up) { res.writeHead(503); return res.end("down"); }
        got.push({ url: req.url, ...JSON.parse(body) });
        res.writeHead(200, { "content-type": "application/json" }); res.end('{"ids":["01X"],"status":200}');
      });
    });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", r));
    process.env.INNGEST_BASE_URL = `http://127.0.0.1:${(server.address() as any).port}`;
    try {
      const { emit, flush } = await import("../server/events/emit.mjs" as any);
      const a = emit("audio.received", { audio: "a1", from: "telegram" }, { source: "voice" });
      expect(a.ok).toBe(true);
      expect(emit("audio.received", { nope: 1 }).ok).toBe(false);
      await flush();
      expect(got).toEqual([]);
      expect(readdirSync(join(home, "flows/events/outbox")).length).toBe(1);
      up = true;
      emit("audio.transcribed", { audio: "a1", chars: 120, lang: "fr" }, { source: "voice", id: "audio-a1.transcribed" });
      for (let i = 0; i < 50 && got.length < 2; i++) { await flush(); await new Promise(r => setTimeout(r, 20)); }
      expect(got.map(g => [g.url, g.name, g.id])).toEqual([["/e/k1", "alta/audio.received", a.event.id], ["/e/k1", "alta/audio.transcribed", "audio-a1.transcribed"]]);
      expect(got[1].data).toEqual({ audio: "a1", chars: 120, lang: "fr", source: "voice" });
      expect(typeof got[1].ts).toBe("number");
      expect(readdirSync(join(home, "flows/events/outbox"))).toEqual([]);
    } finally { server.close(); }
  });

  it("a send waits for a slow Inngest: 20 seconds unless ALTA_INNGEST_TIMEOUT says otherwise", async () => {
    const server = http.createServer((req: any, res: any) => {
      req.resume();
      req.on("end", () => setTimeout(() => { res.writeHead(200, { "content-type": "application/json" }); res.end('{"ids":["01SLOW"]}'); }, 300));
    });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", r));
    const before = { base: process.env.INNGEST_BASE_URL, wait: process.env.ALTA_INNGEST_TIMEOUT };
    process.env.INNGEST_BASE_URL = `http://127.0.0.1:${(server.address() as any).port}`;
    try {
      const { sendEvent, sendTimeoutMs } = await import("../server/flows/inngest.mjs" as any);
      delete process.env.ALTA_INNGEST_TIMEOUT;
      expect(sendTimeoutMs()).toBe(20_000);
      expect(await sendEvent("alta/custom.slow", {})).toEqual(["01SLOW"]);
      process.env.ALTA_INNGEST_TIMEOUT = "0.1";
      await expect(sendEvent("alta/custom.slow", {})).rejects.toThrow();
      for (const bad of ["0", "-3", "soon"]) { process.env.ALTA_INNGEST_TIMEOUT = bad; expect(sendTimeoutMs()).toBe(20_000); }
      process.env.ALTA_INNGEST_TIMEOUT = "900";
      expect(sendTimeoutMs()).toBe(120_000);
    } finally {
      server.close();
      for (const [k, v] of [["INNGEST_BASE_URL", before.base], ["ALTA_INNGEST_TIMEOUT", before.wait]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    }
  });
});

describe("alta-event", () => {
  it("emit | list | names: a program of the owner says its own events", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-cli-"));
    const env: Record<string, string> = { ...(process.env as Record<string, string>), ALTA_EVENTS_HOME: join(home, "events"), ALTA_USER_HOME: home };
    for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_FLOWS_HOME"]) delete env[k];
    const cli = (...a: string[]) => spawnSync(process.execPath, [CLI, ...a], { env, encoding: "utf8" });
    const one = cli("emit", "audio.received", "audio=memo-12", "from=telegram", "seconds=42", "--source", "voice");
    expect(one.status).toBe(0);
    expect(one.stdout).toMatch(/audio\.received\s+audio=memo-12 from=telegram seconds=42 {2}\(voice\)/);
    const bad = cli("emit", "audio.received", "password=x");
    expect(bad.status).toBe(1);
    expect(bad.stderr).toMatch(/not a fact of audio\.received/);
    expect(cli("emit", "custom.shop.sold", "total=3", "paid=true", "--json").stdout).toMatch(/"data":\{"total":3,"paid":true\}/);
    const list = JSON.parse(cli("list", "--json").stdout);
    expect(list.map((e: any) => e.name)).toEqual(["audio.received", "custom.shop.sold"]);
    expect(list[0].data.seconds).toBe(42);
    expect(JSON.parse(cli("list", "audio", "--json").stdout).length).toBe(1);
    expect(cli("names").stdout).toMatch(/agent\.refused\s+An agent refused its work/);
    expect(cli("flush").stdout).toMatch(/not installed/);
  });
});

describe("a flow that starts on an event (on)", () => {
  const on = [{ event: "audio.transcribed", when: { lang: "fr" }, inputs: { topic: "a voice memo", memo: { from: "file" } } }];

  it("is checked: the event's name, the facts of when and from, every required input given", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-on-"));
    const { flow } = smallFlow(home, { on });
    const files = ["briefs/draft.md"];
    expect(checkFlow(flow, { files })).toEqual([]);
    const bad = (o: unknown) => checkFlow({ ...flow, on: o }, { files }).filter(p => /flow\.on|unknown-key/.test(p));
    expect(bad([])[0]).toMatch(/a list of 1 to 8/);
    expect(bad([{ event: "audio.heard", inputs: { topic: "x" } }])[0]).toMatch(/event must be a name of the catalog/);
    expect(bad([{ event: "audio.transcribed", when: { words: "x" }, inputs: { topic: "x" } }])[0]).toMatch(/when\.words: must be a fact of audio\.transcribed/);
    expect(bad([{ event: "audio.transcribed", inputs: { topic: { from: "nothing" } } }])[0]).toMatch(/inputs\.topic: a value, or \{ "from"/);
    expect(bad([{ event: "audio.transcribed" }])[0]).toMatch(/the input topic is required/);
    expect(bad([{ event: "audio.transcribed", inputs: { topic: "x", memo: "/etc/passwd" } }])[0]).toMatch(/a file comes from the event/);
    expect(bad([{ event: "audio.transcribed", inputs: { topic: "x", other: "y" } }])[0]).toMatch(/not an input of the flow/);
    expect(bad([{ event: "custom.shop.sold", when: { total: 3 }, inputs: { topic: { from: "label" } }, then: 1 }])).toEqual(["on.1.then: unknown key (flow.unknown-key)"]);
  });

  it("starts with what the event gives; not for its own events, not past five runs deep, not when `when` does not hold", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-from-"));
    const { flow } = smallFlow(home, { on });
    expect(fromEvent(flow, on[0], { audio: "a1", lang: "fr", file: "/tmp/a1.md" })).toEqual({ inputs: { topic: "a voice memo", memo: "/tmp/a1.md" }, depth: 1, events: 1 });
    expect(fromEvent(flow, on[0], { audio: "a1", lang: "fr" })).toEqual({ inputs: { topic: "a voice memo" }, depth: 1, events: 1 });
    expect(fromEvent(flow, on[0], { audio: "a1", lang: "en" })).toMatchObject({ skip: expect.stringMatching(/when/) });
    expect(fromEvent(flow, on[0], { audio: "a1", lang: "fr", flow: "small" })).toMatchObject({ skip: expect.stringMatching(/this flow/) });
    expect(fromEvent(flow, on[0], { audio: "a1", lang: "fr", depth: 4 })).toMatchObject({ depth: 5 });
    expect(fromEvent(flow, on[0], { audio: "a1", lang: "fr", depth: 5 })).toMatchObject({ skip: expect.stringMatching(/5 runs/) });
    expect(fromEvent(flow, { event: "custom.x", inputs: { topic: { from: "label" } } }, {})).toMatchObject({ skip: "inputs: topic: required" });
  });

  it("batch: one run for the events that came together; an input of several files gets the file of each", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-batch-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const batched = [{ event: "audio.received", when: { kind: "voice" }, batch: { max: 10, wait: "30s" }, inputs: { topic: "voice notes", notes: { from: "file" } } }];
    const { folder, flow } = smallFlow(home, { on: batched });
    flow.inputs.notes = { kind: "files", required: false, label: { en: "Notes" } };
    writeFileSync(join(folder, "flow.json"), JSON.stringify(flow));
    const files = ["briefs/draft.md"];
    expect(checkFlow(flow, { files })).toEqual([]);
    for (const batch of [{ max: 1, wait: "30s" }, { max: 101, wait: "30s" }, { max: 5, wait: "2m" }, { max: 5 }, { max: 5, wait: "10s", key: "x" }])
      expect(checkFlow({ ...flow, on: [{ ...batched[0], batch }] }, { files })[0]).toMatch(/batch is \{ max: 2 to 100, wait: 1s to 60s \} \(flow\.on\)/);
    const notes = ["n1.md", "n2.md", "n3.md"].map(n => { const p = join(home, n); writeFileSync(p, n); return p; });
    expect(fromEvents(flow, batched[0], [
      { audio: "a1", kind: "voice", file: notes[0] }, { audio: "a2", kind: "voice", file: notes[1], depth: 2 }, { audio: "a3", kind: "other", file: notes[2] },
      { audio: "a1", kind: "voice", file: notes[0] }, { audio: "a4", kind: "voice", file: notes[2], flow: "small" },
    ])).toEqual({ inputs: { topic: "voice notes", notes: [notes[0], notes[1]] }, depth: 3, events: 3 });
    expect(fromEvents(flow, batched[0], [{ audio: "a3", kind: "other" }])).toMatchObject({ skip: expect.stringMatching(/when/) });

    const store = await import("../server/flows/store.mjs" as any);
    const { triggerHandler, triggerFunctions } = await import("../runners/inngest/function.mjs" as any);
    store.approve(folder);
    const step = { run: async (_id: string, fn: () => unknown) => fn(), sendEvent: async () => ({ ids: ["01START"] }) };
    const events = notes.slice(0, 2).map((file, i) => ({ id: `01EV${i}`, name: "alta/audio.received", data: { audio: `a${i}`, kind: "voice", file } }));
    const r = await triggerHandler("small", 0, { folderOf: () => folder })({ event: events[0], events, step });
    expect(r.started).toBe(true);
    const run = store.loadRun(r.run);
    expect(run.cause).toEqual({ event: "audio.received", id: "01EV0", depth: 1, events: 2 });
    expect(run.inputs.notes.map((p: string) => readFileSync(p, "utf8"))).toEqual(["n1.md", "n2.md"]);
    const made: any[] = [];
    triggerFunctions({ createFunction: (o: any) => (made.push(o), o) }, flow);
    expect(made[0].batchEvents).toEqual({ maxSize: 10, timeout: "30s" });
  });

  it("asks the owner's approval even with no script, and the Inngest function of the trigger starts one run", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-trig-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const { folder } = smallFlow(home, { on });
    const store = await import("../server/flows/store.mjs" as any);
    const { flowProblems } = await import("../server/flows/local.mjs" as any);
    const { triggerHandler, triggerFunctions, whenExpression } = await import("../runners/inngest/function.mjs" as any);
    const memo = join(home, "a1.md");
    writeFileSync(memo, "what was said");
    const sent: any[] = [];
    const call = async (event: any) => {
      const done = new Map<string, unknown>();
      const step = {
        run: async (id: string, fn: () => unknown) => { if (!done.has(id)) done.set(id, await fn()); return done.get(id); },
        sendEvent: async (id: string, e: any) => { if (!done.has(id)) { sent.push(e); done.set(id, { ids: ["01START"] }); } return done.get(id); },
      };
      const handler = triggerHandler("small", 0, { folderOf: () => folder });
      const first = await handler({ event, step });
      expect(await handler({ event, step })).toEqual(first);   // replayed: the same run, not a second one
      return first;
    };
    const event = { id: "01EVENT", name: "alta/audio.transcribed", data: { audio: "a1", lang: "fr", file: memo, source: "voice" } };
    expect((await call(event)).why).toMatch(/not approved as it is now/);
    expect(sent).toEqual([]);
    store.approve(folder);
    expect(flowProblems(folder)).toEqual([]);
    const r = await call(event);
    expect(r.started).toBe(true);
    const run = store.loadRun(r.run);
    expect(run).toMatchObject({ engine: "inngest", state: "running", cause: { event: "audio.transcribed", id: "01EVENT", depth: 1 }, inputs: { topic: "a voice memo" } });
    expect(readFileSync(run.inputs.memo, "utf8")).toBe("what was said");
    expect(sent.filter(s => s.data.run === r.run)).toEqual([{ name: "alta/flow.start", data: { run: r.run, flow: "small" } }]);
    expect(store.loadEngineRef(r.run)).toEqual({ engine: "inngest", event: "01START" });
    expect((await call({ ...event, data: { ...event.data, lang: "en" } })).started).toBe(false);
    expect(store.listRuns().length).toBe(1);
    // the run it started says where it comes from, so that a chain of runs ends
    const started = journal(home).find((e: any) => e.name === "flow.run.started");
    expect(started.data).toMatchObject({ run: r.run, cause: "audio.transcribed", depth: 1 });

    const made: any[] = [];
    triggerFunctions({ createFunction: (o: any) => (made.push(o), o) }, store.readFlowFolder(folder).flow);
    expect(made.map(m => [m.id, m.triggers])).toEqual([["alta-flow-small-on-1", [{ event: "alta/audio.transcribed", if: 'event.data.lang == "fr"' }]]]);
    expect(whenExpression({ seconds: 3, ok: true, note: 'a "b"' })).toBe('event.data.seconds == 3 && event.data.ok == true && event.data.note == "a \\"b\\""');
    expect(whenExpression(undefined)).toBe("");
  });

  it("only an engine that says start.event listens: Inngest does, the local engine does not", async () => {
    const { checkEngine } = await import("../core/flows/engine");
    const local = JSON.parse(readFileSync(join(__dirname, "../server/flows/engine.json"), "utf8"));
    const inngest = JSON.parse(readFileSync(join(__dirname, "../runners/inngest/engine.json"), "utf8"));
    expect(checkEngine(local)).toEqual([]);
    expect(checkEngine(inngest)).toEqual([]);
    expect([local.capabilities["start.event"], inngest.capabilities["start.event"]]).toEqual([false, true]);
  });
});

const chart = (more: Record<string, unknown> = {}) => ({
  schema: "alta.chart/0.1", id: "shop-team", version: "0.1.0", kind: "agent", capabilities: [], parts: [], proofs: { ready: [] },
  agents: [{ id: "a", name: { en: "A", fr: "A" }, files: [], model: { id: "ollama/x" }, permissions: { tools: { allow: [], deny: [] } } }],
  events: [{ name: "order.paid", title: { en: "An order was paid", fr: "Une commande a été payée" }, needs: ["order"], may: ["total", "file"] }],
  ...more,
});

describe("events a chart declares (alta-chart-0.1 §9, events)", () => {

  it("the chart lists names and facts: checked by the chart's rules, never code", async () => {
    const { chartProblems } = await import("../core/charts/chart");
    const rules = (c: unknown) => chartProblems(c as any, {}).filter(p => p.field.startsWith("events")).map(p => `${p.field}: ${p.rule}`);
    expect(rules(chart())).toEqual([]);
    expect(rules(chart({ events: [] }))).toEqual(["events: chart.events"]);
    expect(rules(chart({ events: [{ name: "Order Paid", title: { en: "x", fr: "x" } }] }))).toEqual(["events[0].name: chart.events"]);
    expect(rules(chart({ events: [{ name: "a.b.c.d", title: { en: "x", fr: "x" } }] }))).toEqual(["events[0].name: chart.events"]);
    expect(rules(chart({ events: [{ name: "order.paid", title: { en: "x" }, needs: ["Order"], run: "x.sh" }] }))).toEqual(["events[0].run: chart.unknown-key", "events[0].title: chart.texts", "events[0].needs: chart.events"]);
    expect(rules(chart({ events: [{ name: "x", title: { en: "x", fr: "x" }, needs: ["id"], may: ["id"] }, { name: "x", title: { en: "x", fr: "x" } }] }))).toEqual(["events[0].may: chart.events", "events[1].name: chart.events"]);
    const { declaredBy, checkEventData: check, isEventName: isName, chartOfEvent } = await import("../core/events/events");
    const declared = declaredBy(chart());
    expect(Object.keys(declared)).toEqual(["chart.shop-team.order.paid"]);
    expect(isName("chart.shop-team.order.paid")).toBe(true);
    expect(chartOfEvent("chart.shop-team.order.paid")).toBe("shop-team");
    expect(check("chart.shop-team.order.paid", { order: "o-12", total: 30 }, declared)).toEqual([]);
    expect(check("chart.shop-team.order.paid", { total: 30 }, declared)).toEqual(["data.order: chart.shop-team.order.paid says it"]);
    expect(check("chart.shop-team.order.paid", { order: "o-12", card: "4242" }, declared)[0]).toMatch(/data\.card: not a fact of chart\.shop-team\.order\.paid/);
    expect(check("chart.shop-team.order.lost", { order: "o-12" }, declared)[0]).toMatch(/no chart installed on this machine declares this event/);
    // the example chart declares its own
    const studio = JSON.parse(readFileSync(join(__dirname, "../examples/chart-team/studio/chart.json"), "utf8"));
    expect(Object.keys(declaredBy(studio))).toEqual(["chart.studio.draft.ready", "chart.studio.review.done"]);
  });

  it("on the machine: only an installed chart's declared events are said; a flow starts on one", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-chart-"));
    const env: Record<string, string> = { ...(process.env as Record<string, string>), ALTA_USER_HOME: home };
    for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_FLOWS_HOME", "ALTA_EVENTS_HOME"]) delete env[k];
    const cli = (...a: string[]) => spawnSync(process.execPath, [CLI, ...a], { env, encoding: "utf8" });
    const refused = cli("emit", "chart.shop-team.order.paid", "order=o-12");
    expect(refused.status).toBe(1);
    expect(refused.stderr).toMatch(/no chart installed on this machine declares this event/);
    // the chart is installed: its release names its folder
    const folder = join(home, "charts/shop-team");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "chart.json"), JSON.stringify(chart()));
    mkdirSync(join(home, ".local/state/alta/charts/shop-team"), { recursive: true });
    writeFileSync(join(home, ".local/state/alta/charts/shop-team/release.json"), JSON.stringify({ chart: "shop-team", version: "0.1.0", folder }));
    const said = cli("emit", "chart.shop-team.order.paid", "order=o-12", "total=30", "--source", "shop-team", "--json");
    expect(said.status).toBe(0);
    expect(JSON.parse(said.stdout)).toMatchObject({ name: "chart.shop-team.order.paid", source: "shop-team", data: { order: "o-12", total: 30 } });
    expect(cli("emit", "chart.shop-team.order.paid", "total=30").stderr).toMatch(/data\.order/);
    expect(cli("emit", "chart.shop-team.order.lost", "order=o-12").status).toBe(1);
    expect(cli("names").stdout).toMatch(/chart\.shop-team\.order\.paid An order was paid\n\s+order {2}\[total, file\]/);
    // the machine has one journal, whatever names the flows home
    expect(existsSync(join(home, ".local/state/alta/events/events.jsonl"))).toBe(true);
    expect(spawnSync(process.execPath, [CLI, "list", "--json"], { env: { ...env, ALTA_FLOWS_HOME: join(home, ".local/state/alta/flows") }, encoding: "utf8" }).stdout).toMatch(/chart\.shop-team\.order\.paid/);

    const { flow } = smallFlow(home, { on: [{ event: "chart.shop-team.order.paid", when: { total: 30 }, inputs: { topic: { from: "order" } } }] });
    expect(checkFlow(flow, { files: ["briefs/draft.md"] })).toEqual([]);
    expect(fromEvent(flow, flow.on[0], { order: "o-12", total: 30 })).toMatchObject({ inputs: { topic: "o-12" } });
  });
});

describe("saying an event from code: the route and the SDK", () => {
  it("POST /api/events says what an installed chart declares; the SDK's emit calls it", async () => {
    const { launchServer, sandboxEnv, startServer } = await import("./helpers/server");
    const { emit: say } = await import("../packages/sdk/src/node");
    const env = sandboxEnv();
    const home = env.ALTA_USER_HOME;
    const folder = join(home, "charts/shop-team");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "chart.json"), JSON.stringify(chart()));
    mkdirSync(join(home, ".local/state/alta/charts/shop-team"), { recursive: true });
    writeFileSync(join(home, ".local/state/alta/charts/shop-team/release.json"), JSON.stringify({ chart: "shop-team", version: "0.1.0", folder }));
    const s = await launchServer([], { env, home });
    try {
      const H = { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" };
      const post = async (body: unknown, headers: Record<string, string> = H) => { const r = await fetch(`${s.base}/api/events`, { method: "POST", headers, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => null) as any }; };
      // without the token, nothing
      expect((await post({ name: "custom.test.ping" }, { Origin: s.base, "Content-Type": "application/json" })).status).toBeGreaterThanOrEqual(401);
      const ok = await post({ name: "chart.shop-team.order.paid", data: { order: "o-12", total: 30 }, id: "order-o-12.paid" });
      expect(ok.status).toBe(201);
      expect(ok.body).toMatchObject({ sent: null, event: { schema: "alta.event/0.1", id: "order-o-12.paid", name: "chart.shop-team.order.paid", source: "shop-team", data: { order: "o-12", total: 30 } } });
      // what the chart does not declare, a fact it does not list, the engine's own events, an unknown key
      expect((await post({ name: "chart.shop-team.order.lost", data: { order: "o-12" } })).status).toBe(400);
      expect((await post({ name: "chart.shop-team.order.paid", data: { order: "o-12", card: "x" } })).body.problems.join()).toMatch(/card/);
      expect((await post({ name: "flow.run.done", data: { run: "r", flow: "f" } })).status).toBe(403);
      expect((await post({ name: "agent.refused", data: { agent: "a" } })).status).toBe(403);
      expect((await post({ name: "custom.test.ping", argv: ["x"] })).status).toBe(400);
      expect((await post({ name: "custom.test.ping", data: { kind: "go" }, source: "my-program" })).body.event.source).toBe("my-program");

      // the SDK finds the server of this machine by itself (its handshake file), and never throws
      // (a sandboxed server writes no handshake file: the test writes the one a real server keeps)
      mkdirSync(join(home, ".local/share/alta"), { recursive: true });
      writeFileSync(join(home, ".local/share/alta/server.json"), JSON.stringify({ schema: "alta.server/0.1", url: s.base, token: "test-token", pid: s.proc.pid }), { mode: 0o600 });
      const before = { t: process.env.ALTA_TOKEN, u: process.env.ALTA_SERVER };
      delete process.env.ALTA_TOKEN; delete process.env.ALTA_SERVER;
      const said = await say("order.paid", { order: "o-13" }, { chart: "shop-team", home });
      expect(said).toMatchObject({ ok: true, sent: null, event: { name: "chart.shop-team.order.paid", source: "shop-team", data: { order: "o-13" } } });
      const bad = await say("order.lost", { order: "o-13" }, { chart: "shop-team", home });
      expect(bad).toMatchObject({ ok: false, status: 400 });
      expect((bad as any).problems.join()).toMatch(/no chart installed on this machine declares this event/);
      expect(JSON.stringify([said, bad])).not.toContain("test-token");
      expect(await say("custom.test.ping", {}, { home: mkdtempSync(join(tmpdir(), "alta-ev-none-")) })).toMatchObject({ ok: false, error: expect.stringMatching(/no server of this machine is running/) });

      // or is told where: ALTA_SERVER and ALTA_TOKEN
      Object.assign(process.env, { ALTA_SERVER: s.base, ALTA_TOKEN: "test-token" });
      expect(await say("custom.test.ping", { kind: "go" }, { home: "/nowhere", id: "ping-000001" })).toMatchObject({ ok: true, event: { id: "ping-000001", source: "api" } });
      for (const [k, v] of [["ALTA_TOKEN", before.t], ["ALTA_SERVER", before.u]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
      const list = await (await fetch(`${s.base}/api/events?name=chart.shop-team&n=5`, { headers: H })).json() as any;
      expect(list.events.map((e: any) => e.data.order)).toEqual(["o-12", "o-13"]);
      const names = await (await fetch(`${s.base}/api/events/names`, { headers: H })).json() as any;
      expect(names.events["chart.shop-team.order.paid"]).toMatchObject({ needs: ["order"], chart: "shop-team" });
      expect(names.events["audio.received"]).toBeTruthy();
      expect(readFileSync(join(home, ".local/state/alta/events/events.jsonl"), "utf8").trim().split("\n")).toHaveLength(4);
    } finally { s.stop(); }

    // a demo says nothing and keeps nothing
    const d = await startServer();
    try {
      const r = await fetch(`${d.base}/api/events`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: d.base, "Content-Type": "application/json" }, body: JSON.stringify({ name: "custom.test.ping" }) });
      expect(r.status).toBe(403);
      expect(existsSync(join(d.home, ".local/state/alta/events"))).toBe(false);
    } finally { d.stop(); }
  });
});

describe("a step says an event when it is done (emits)", () => {
  const steps = (emits: unknown, more: Record<string, unknown> = {}) => [
    { id: "draft", title: { en: "Draft" }, by: "agent", agent: "architect", brief: "briefs/draft.md", writes: ["draft"], timeout: "1m", emits, ...more },
  ];
  it("the validator and the schema: a chart's or a custom event, short facts, from a text or choice input", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-emits-"));
    const ok = smallFlow(home, { steps: steps([{ event: "chart.shop-team.order.paid", data: { order: { from: "topic" }, total: 30 } }, { event: "custom.small.done" }]) }).flow;
    expect(checkFlow(ok, { files: ["briefs/draft.md"] })).toEqual([]);
    const sdk = await import("../packages/sdk/src/index");
    const validateSchema = (_n: string, doc: unknown) => sdk.validateSchema(sdk.schemaFor("alta.flow/0.1")!, doc);
    expect(validateSchema("alta.flow", ok)).toEqual([]);
    // a chart's event in `on` passes the schema too
    expect(validateSchema("alta.flow", { ...ok, on: [{ event: "chart.shop-team.order.paid", inputs: { topic: { from: "order" } } }] })).toEqual([]);
    const bad = (emits: unknown) => checkFlow(smallFlow(home, { steps: steps(emits) }).flow, { files: ["briefs/draft.md"] }).join("\n");
    expect(bad([{ event: "flow.run.done" }])).toMatch(/said by the engine \(flow\.emits\)/);
    expect(bad([{ event: "audio.received", data: { audio: "x" } }])).toMatch(/flow\.emits/);
    expect(bad([{ event: "custom.small.done", data: { run: "x" } }])).toMatch(/run is a fact the engine adds itself/);
    expect(bad([{ event: "custom.small.done", data: { memo: { from: "memo" } } }])).toMatch(/never a file/);
    expect(bad([{ event: "custom.small.done", data: { what: { from: "nothing" } } }])).toMatch(/an input of the flow/);
    expect(bad([{ event: "custom.small.done", data: { text: "x".repeat(501) } }])).toMatch(/500 characters/);
    expect(bad([{ event: "custom.small.done", argv: [] }])).toMatch(/unknown key argv/);
    expect(bad([])).toMatch(/1 to 4 events/);
    expect(validateSchema("alta.flow", smallFlow(home, { steps: steps([{ event: "flow.run.done" }]) }).flow).length).toBeGreaterThan(0);
  });

  it("on the local engine: said once when the step is done, with where it comes from; not when it fails", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-emits-run-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    // the chart that declares the event is installed on this machine
    const cf = join(MACHINE, "charts/shop-team");
    mkdirSync(cf, { recursive: true });
    writeFileSync(join(cf, "chart.json"), JSON.stringify(chart()));
    mkdirSync(join(MACHINE, ".local/state/alta/charts/shop-team"), { recursive: true });
    writeFileSync(join(MACHINE, ".local/state/alta/charts/shop-team/release.json"), JSON.stringify({ chart: "shop-team", version: "0.1.0", folder: cf }));
    const emits = [{ event: "chart.shop-team.order.paid", data: { order: { from: "topic" }, total: 30 } }, { event: "chart.shop-team.order.lost" }, { event: "custom.small.done", data: { kind: "draft" } }];
    const { folder, flow } = smallFlow(home, { steps: steps(emits, { retry: { times: 1 } }) });
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    let n = 0;
    const engine = createLocalEngine({ agents: async (_id: string, _t: string, ctx: any) => {
      if (++n === 1) return { ok: false, error: "busy" };
      writeFileSync(join(ctx.input.writes.draft, "text.md"), "words");
      return { ok: true, reply: "{}" };
    } });
    const run = engine.start({ folder, inputs: { topic: "o-77" }, id: "20261211-cccccc" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("done");
    const said = journal(home).filter((e: any) => /^(chart|custom)\./.test(e.name));
    // the failed try said nothing; the event no chart declares was not kept; the run went on
    expect(said.map((e: any) => [e.name, e.id, e.source])).toEqual([
      ["chart.shop-team.order.paid", "20261211-cccccc.draft#2.emit-0", "flows"],
      ["custom.small.done", "20261211-cccccc.draft#2.emit-2", "flows"],
    ]);
    expect(said[0].data).toEqual({ order: "o-77", total: 30, run: run.id, flow: "small", step: "draft" });
    // a flow that starts on it is never the one that said it
    const again = { ...flow, on: [{ event: "custom.small.done", inputs: { topic: "x" } }] };
    expect(fromEvent(again, again.on[0], said[1].data)).toMatchObject({ skip: expect.stringMatching(/does not start it again/) });
    expect(fromEvent({ ...again, id: "other" }, again.on[0], said[1].data)).toMatchObject({ depth: 1 });
  });
});

describe("how a flow's starts are paced, and a start at a time (on: quiet, limit, key, schedule)", () => {
  const home = mkdtempSync(join(tmpdir(), "alta-ev-pace-"));
  const check = (on: unknown) => checkFlow(smallFlow(home, { on: [on] }).flow, { files: ["briefs/draft.md"] }).join("\n");
  const ev = { event: "custom.shop.order", inputs: { topic: { from: "order" } } };
  it("the validator: what goes together, and the ranges the engines hold", async () => {
    for (const ok of [
      { ...ev, quiet: "30m" }, { ...ev, quiet: "7d", key: "customer" }, { ...ev, limit: { runs: 10, per: "1h" } },
      { ...ev, limit: { runs: 1, per: "24h", over: "drop" }, key: "customer" }, { ...ev, batch: { max: 5, wait: "10s" }, key: "customer", limit: { runs: 2, per: "1m" } },
      { schedule: "0 8 * * 1-5", tz: "Europe/Paris", inputs: { topic: "the morning" } }, { schedule: "*/15 * * * *", inputs: { topic: "x" } }, { schedule: "0 9 1 jan,jul mon", inputs: { topic: "x" } },
    ]) expect(check(ok), JSON.stringify(ok)).toBe("");
    expect(check({ ...ev, quiet: "8d" })).toMatch(/1s to 7d \(flow\.on-pace\)/);
    expect(check({ ...ev, quiet: "30m", batch: { max: 5, wait: "10s" } })).toMatch(/one or the other/);
    expect(check({ ...ev, limit: { runs: 0, per: "1h" } })).toMatch(/flow\.on-pace/);
    expect(check({ ...ev, limit: { runs: 1, per: "2d", over: "drop" } })).toMatch(/24h with over: drop/);
    expect(check({ ...ev, limit: { runs: 1, per: "1h", over: "drop" }, batch: { max: 5, wait: "10s" } })).toMatch(/never drops/);
    expect(check({ ...ev, limit: { runs: 1, per: "1h", burst: 3 } })).toMatch(/flow\.on-pace/);
    expect(check({ ...ev, key: "customer" })).toMatch(/key goes with quiet, limit or batch/);
    expect(check({ event: "audio.received", inputs: { topic: { from: "audio" } }, quiet: "1m", key: "nothing" })).toMatch(/key must be a fact of audio\.received/);
    expect(check({ schedule: "0 8 * *", inputs: { topic: "x" } })).toMatch(/five cron fields/);
    expect(check({ schedule: "0 8 * * *; rm", inputs: { topic: "x" } })).toMatch(/five cron fields/);
    expect(check({ schedule: "0 8 * * *", tz: "TZ=x 1", inputs: { topic: "x" } })).toMatch(/time zone name/);
    expect(check({ schedule: "0 8 * * *", event: "custom.shop.order", inputs: { topic: "x" } })).toMatch(/not both/);
    expect(check({ schedule: "0 8 * * *", quiet: "1m", inputs: { topic: "x" } })).toMatch(/quiet is for a start on an event/);
    expect(check({ schedule: "0 8 * * *", inputs: { topic: { from: "order" } } })).toMatch(/a schedule carries no fact/);
    expect(check({ schedule: "0 8 * * *" })).toMatch(/the input topic is required/);
    expect(check({ ...ev, tz: "Europe/Paris" })).toMatch(/tz is for a schedule/);
    const sdk = await import("../packages/sdk/src/index");
    const schema = (on: unknown) => sdk.validateSchema(sdk.schemaFor("alta.flow/0.1")!, smallFlow(home, { on: [on] }).flow);
    expect(schema({ ...ev, quiet: "30m", key: "customer", limit: { runs: 3, per: "1h", over: "drop" } })).toEqual([]);
    expect(schema({ schedule: "0 8 * * 1-5", tz: "Europe/Paris", inputs: { topic: "x" } })).toEqual([]);
    expect(schema({ inputs: { topic: "x" } }).length).toBeGreaterThan(0);
    expect(schema({ ...ev, limit: { runs: 3 } }).length).toBeGreaterThan(0);
  });

  it("what Inngest is told: debounce, throttle or rate limit, each with the key; a cron with its time zone", async () => {
    const { triggerOptions } = await import("../runners/inngest/function.mjs" as any);
    expect(triggerOptions({ event: "custom.shop.order", when: { paid: true }, quiet: "30m", key: "customer" })).toEqual({
      triggers: [{ event: "alta/custom.shop.order", if: "event.data.paid == true" }], debounce: { period: "30m", key: "event.data.customer" },
    });
    expect(triggerOptions({ event: "custom.shop.order", limit: { runs: 10, per: "1h" } })).toEqual({ triggers: [{ event: "alta/custom.shop.order" }], throttle: { limit: 10, period: "1h" } });
    expect(triggerOptions({ event: "custom.shop.order", limit: { runs: 1, per: "24h", over: "drop" }, key: "customer" })).toEqual({ triggers: [{ event: "alta/custom.shop.order" }], rateLimit: { limit: 1, period: "24h", key: "event.data.customer" } });
    expect(triggerOptions({ event: "audio.received", batch: { max: 5, wait: "10s" }, key: "from" })).toEqual({ triggers: [{ event: "alta/audio.received" }], batchEvents: { maxSize: 5, timeout: "10s", key: "event.data.from" } });
    expect(triggerOptions({ schedule: "0 8 * * 1-5", tz: "Europe/Paris" })).toEqual({ triggers: [{ cron: "TZ=Europe/Paris 0 8 * * 1-5" }] });
    expect(triggerOptions({ schedule: "0 8 * * 1-5" })).toEqual({ triggers: [{ cron: "0 8 * * 1-5" }] });
  });

  it("a start at a time prepares a run with the values of the flow, and says its cause", async () => {
    const h = mkdtempSync(join(tmpdir(), "alta-ev-sched-"));
    process.env.ALTA_FLOWS_HOME = join(h, "flows");
    const { folder } = smallFlow(h, { on: [{ schedule: "0 8 * * 1-5", inputs: { topic: "the morning" } }] });
    const { startFromEvent, SCHEDULE } = await import("../server/flows/triggers.mjs" as any);
    const { approve, loadRun } = await import("../server/flows/store.mjs" as any);
    expect(startFromEvent({ flowId: "small", folder, index: 0, events: [{ id: "schedule-1", name: SCHEDULE, data: {} }], runId: "20261211-dddddd" })).toMatchObject({ started: false });   // not approved yet
    approve(folder);
    expect(startFromEvent({ flowId: "small", folder, index: 0, events: [{ id: "schedule-1", name: SCHEDULE, data: {} }], runId: "20261211-dddddd" })).toEqual({ started: true, run: "20261211-dddddd" });
    expect(loadRun("20261211-dddddd")).toMatchObject({ inputs: { topic: "the morning" }, cause: { event: "schedule", depth: 1 } });
    // an event never starts the trigger of a schedule
    expect(startFromEvent({ flowId: "small", folder, index: 0, events: [{ id: "e-000001", name: "custom.shop.order", data: {} }], runId: "20261211-eeeeee" })).toMatchObject({ started: false });
  });
});

describe("an agent says an event with a tool (alta-event mcp)", () => {
  it("event_emit says a chart's or a custom event and refuses the engine's; event_names lists what is declared", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-ev-mcp-"));
    const folder = join(home, "charts/shop-team");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "chart.json"), JSON.stringify(chart()));
    mkdirSync(join(home, ".local/state/alta/charts/shop-team"), { recursive: true });
    writeFileSync(join(home, ".local/state/alta/charts/shop-team/release.json"), JSON.stringify({ chart: "shop-team", version: "0.1.0", folder }));
    const env: Record<string, string> = { ...(process.env as Record<string, string>), ALTA_USER_HOME: home };
    for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_FLOWS_HOME", "ALTA_EVENTS_HOME"]) delete env[k];
    const call = (id: number, name: string, args: unknown) => JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } });
    const input = [
      JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } }),
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
      call(3, "event_emit", { name: "chart.shop-team.order.paid", data: { order: "o-9", total: 12 }, id: "order-o-9.paid" }),
      call(4, "event_emit", { name: "chart.shop-team.order.paid", data: { order: "o-9", card: "4242" } }),
      call(5, "event_emit", { name: "chart.shop-team.order.lost", data: {} }),
      call(6, "event_emit", { name: "flow.run.done", data: { run: "r", flow: "f" } }),
      call(7, "event_emit", { name: "audio.received", data: { audio: "a" } }),
      call(8, "event_emit", { name: "custom.shop.ping", data: {}, argv: ["x"] }),
      call(9, "event_names", {}),
    ].join("\n") + "\n";
    const r = spawnSync(process.execPath, [CLI, "mcp", "--source", "scribe"], { env, input, encoding: "utf8" });
    const out = Object.fromEntries(r.stdout.trim().split("\n").map(l => JSON.parse(l)).map(m => [m.id, m.result]));
    expect(out[1].serverInfo.name).toBe("alta-events");
    expect(out[2].tools.map((t: any) => t.name)).toEqual(["event_emit", "event_names"]);
    expect(out[2].tools[0].description).toMatch(/Never give the words of a message, the content of a file, or a secret/);
    expect(out[3]).toMatchObject({ isError: false, structuredContent: { id: "order-o-9.paid", name: "chart.shop-team.order.paid", sent: null } });
    expect(out[4].isError).toBe(true);
    expect(JSON.stringify(out[4])).toMatch(/data\.card/);
    expect(JSON.stringify(out[5])).toMatch(/no chart installed on this machine declares this event/);
    for (const n of [6, 7]) { expect(out[n].isError).toBe(true); expect(out[n].content[0].text).toMatch(/said by the engine/); }
    expect(out[8].isError).toBe(true);
    expect(out[9].structuredContent.events).toEqual([{ name: "chart.shop-team.order.paid", title: "An order was paid", needs: ["order"], may: ["total", "file"] }]);
    const kept = readFileSync(join(home, ".local/state/alta/events/events.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    expect(kept.map((e: any) => [e.name, e.source, e.id])).toEqual([["chart.shop-team.order.paid", "scribe", "order-o-9.paid"]]);
  });
});
