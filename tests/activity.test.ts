// The activity of a space and the cap of messages to its agents (alta-activity-0.1, RFC 0034): what a message is, the
// count of the owner's day, the document and its words, the check, the schema, `[activity]` of system.toml, the engine
// holding a message back (a step of a flow, a turn of a thread) and the routes. Everything runs in a temporary home.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildActivity, capCheck, capProblems, checkActivity, messageTo, messagesOn, nextDay, type ActivityEvent } from "../core/activity/activity";
import { checkEvent } from "../core/events/events";
import * as sdk from "../packages/sdk/src/index";
import { launchServer, ROOT, sandboxEnv, startServer, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-activity-"));
Object.assign(process.env, sandboxEnv(HOME), { ALTA_EVENTS_HOME: join(HOME, "events") });
const act = await import("../server/activity/activity.mjs" as any);
const { doAgent } = await import("../server/flows/doers.mjs" as any);
const { createThreads } = await import("../server/threads/relay.mjs" as any);
const { instanceOf } = await import("../server/threads/index.mjs" as any);
const S = await import("../server/threads/store.mjs" as any);

const DEMO = JSON.parse(readFileSync(join(ROOT, "content/demo/activity.demo.json"), "utf8"));
const ev = (name: string, at: string, data: Record<string, string | number | boolean>, space?: string): ActivityEvent => ({ name, at, data, ...(space ? { space } : {}) });
const asked = (agent: string, at: string, space = "bakery", chart = "mm") => ev("agent.asked", at, { agent, via: "flow", chart, run: "r1", flow: "f", step: "s" }, space);
const journal = (events: object[]) => {
  mkdirSync(join(HOME, "events"), { recursive: true });
  writeFileSync(join(HOME, "events", "events.jsonl"), events.map(e => JSON.stringify({ schema: "alta.event/0.1", id: `evt-${Math.random().toString(36).slice(2, 12)}`, source: "flows", ...e })).join("\n") + "\n");
};
const journalNames = () => readFileSync(join(HOME, "events", "events.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
const servers: Running[] = [];
afterAll(() => { for (const s of servers) s.stop(); });

describe("a message to an agent", () => {
  it("is work a flow or a mission gives it, or a turn of a thread after the first", () => {
    expect(messageTo(asked("writer", "2026-12-14T08:00:00Z"))).toEqual({ agent: "mm/writer", via: "flow" });
    expect(messageTo(ev("agent.asked", "2026-12-14T08:00:00Z", { agent: "main", via: "mission", mission: "m1" }))).toEqual({ agent: "main", via: "mission" });
    expect(messageTo(ev("thread.answered", "2026-12-14T08:00:00Z", { thread: "th-a", by: "mm/writer", turn: 2 }))).toEqual({ agent: "mm/writer", via: "thread" });
    // The first turn is the opener's own words; an answer, a failure and the rest are not messages.
    expect(messageTo(ev("thread.answered", "2026-12-14T08:00:00Z", { thread: "th-a", by: "lead/director", turn: 1 }))).toBeNull();
    expect(messageTo(ev("agent.answered", "2026-12-14T08:00:00Z", { agent: "writer", via: "flow", chart: "mm" }))).toBeNull();
    expect(messageTo(ev("flow.run.started", "2026-12-14T08:00:00Z", { run: "r", flow: "f" }))).toBeNull();
  });

  it("is counted on the owner's day, in its scope", () => {
    const events = [asked("writer", "2026-12-14T08:00:00Z"), asked("writer", "2026-12-14T23:30:00Z"), asked("writer", "2026-12-14T09:00:00Z", "other"), ev("agent.asked", "2026-12-14T09:00:00Z", { agent: "main", via: "mission" })];
    expect(messagesOn(events, { space: "bakery", day: "2026-12-14", tz: "UTC" })).toEqual({ perAgent: { "mm/writer": 2 }, total: 2 });
    // 23:30 UTC is the next day in Bangkok.
    expect(messagesOn(events, { space: "bakery", day: "2026-12-14", tz: "Asia/Bangkok" })).toEqual({ perAgent: { "mm/writer": 1 }, total: 1 });
    expect(messagesOn(events, { day: "2026-12-14", tz: "UTC" })).toEqual({ perAgent: { main: 1 }, total: 1 });
  });
});

describe("the cap", () => {
  const now = "2026-12-14T12:00:00Z";
  const three = [asked("writer", "2026-12-14T08:00:00Z"), asked("writer", "2026-12-14T09:00:00Z"), asked("editor", "2026-12-14T10:00:00Z")];
  it("holds back the message that would pass the agent's cap, or the space's", () => {
    expect(capCheck(three, { space: "bakery", agent: "mm/writer", now, tz: "UTC", settings: { perAgent: 3 } })).toEqual({ ok: true, used: 2 });
    expect(capCheck(three, { space: "bakery", agent: "mm/writer", now, tz: "UTC", settings: { perAgent: 2 } })).toEqual({ ok: false, over: "agent", cap: 2, used: 2 });
    // A message already journaled (a step's agent.asked) is left out of its own count.
    expect(capCheck(three, { space: "bakery", agent: "mm/writer", now, tz: "UTC", settings: { perAgent: 2 }, counted: true })).toMatchObject({ ok: true, used: 1 });
    expect(capCheck(three, { space: "bakery", agent: "mm/new", now, tz: "UTC", settings: { perSpace: 3 } })).toEqual({ ok: false, over: "space", cap: 3, used: 3 });
    expect(capCheck(three, { space: "other", agent: "mm/writer", now, tz: "UTC", settings: { perAgent: 1 } }).ok).toBe(true);
    expect(capCheck(three, { space: "bakery", agent: "mm/writer", now: "2026-12-15T12:00:00Z", tz: "UTC", settings: { perAgent: 1 } }).ok).toBe(true);
  });

  it("is written in [activity] of system.toml, nothing else of the file touched", () => {
    expect(capProblems({ perAgent: 10, perSpace: 0 })).toEqual([]);
    expect(capProblems({ perAgent: -1, perDay: 3 })).toEqual(["perDay: unknown key", "perAgent: a whole number, 0 to 10000"]);
    const toml = join(HOME, ".config/alta/system.toml");
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(toml, '[notify]\nper_day = 4\n\n[activity]\nper_agent = 50 # mine\n\n[other]\nx = "y"\n');
    expect(act.readCap(HOME)).toEqual({ settings: { perAgent: 50, perSpace: 1000 }, problems: [] });
    expect(act.writeCap({ perSpace: 300 }, HOME)).toEqual({ settings: { perAgent: 50, perSpace: 300 } });
    expect(readFileSync(toml, "utf8")).toBe('[notify]\nper_day = 4\n\n[activity]\nper_agent = 50 # mine\nper_space = 300\n\n[other]\nx = "y"\n');
    expect(act.writeCap({ perAgent: "many" }, HOME).problems).toEqual(["perAgent: a whole number, 0 to 10000"]);
    expect(act.parseCap("[activity]\nper_agent = lots\n")).toEqual({ settings: {}, problems: ["perAgent: a whole number, 0 to 10000"] });
    writeFileSync(toml, "");
  });
});

describe("the document", () => {
  it("says per agent its messages, its work and its threads, per chart its runs and decisions", () => {
    const a = buildActivity(DEMO.events, { space: "bakery", day: DEMO.day, tz: "UTC", at: "2026-12-14T18:00:00.000Z", team: DEMO.teams.bakery });
    expect(checkActivity(a)).toEqual([]);
    expect(sdk.validateSchema(sdk.schemaFor(a.schema)!, a)).toEqual([]);
    expect(a.cap).toEqual({ perAgent: 200, perSpace: 1000, used: 9, reached: false });
    expect(a.agents[0]).toMatchObject({ agent: "marketing-machine/marketer", chart: "marketing-machine", messages: 2, asked: 1, answered: 1, threads: { opened: 1, turns: 2 } });
    expect(a.agents.find(x => x.agent === "team-lead/director")).toMatchObject({ messages: 1, asked: 0, threads: { opened: 1, turns: 2 } });
    // The team is shown even when it did nothing.
    expect(a.agents.at(-1)).toMatchObject({ agent: "marketing-machine/designer", messages: 0, capped: false });
    expect(a.agents.at(-1)!.last).toBeUndefined();
    // A run's chart comes from the agents' events of its flow.
    expect(a.charts).toEqual([{ chart: "marketing-machine", runs: { started: 3, done: 3, failed: 0, cancelled: 0 }, decisions: { opened: 2, closed: 0 } }]);
    expect(a.events).toBe(DEMO.events.length);
    expect(a.recent[0]).toMatchObject({ name: "thread.answered", agent: "marketing-machine/marketer", thread: "th-p7w2n5c8r4ze" });
    expect(a.words).toEqual({ en: "9 messages to 6 agents.", fr: "9 messages à 6 agents." });
    // Facts only: no words of a turn or a message.
    expect(JSON.stringify(a)).not.toMatch(/text|body|note/);
  });

  it("says the cap reached, addressing nobody, in English and French", () => {
    const events = [asked("writer", "2026-12-14T08:00:00Z"), asked("writer", "2026-12-14T09:00:00Z")];
    const a = buildActivity(events, { space: "bakery", day: "2026-12-14", at: "2026-12-14T12:00:00Z", settings: { perAgent: 2 } });
    expect(a.agents[0].capped).toBe(true);
    expect(a.words).toEqual({ en: "2 messages to 1 agent. 1 agent reached its cap.", fr: "2 messages à 1 agent. 1 agent a atteint son plafond." });
    const full = buildActivity(events, { space: "bakery", day: "2026-12-14", at: "2026-12-14T12:00:00Z", settings: { perSpace: 2 } });
    expect(full.words).toEqual({ en: "2 messages to 1 agent. The space reached its cap.", fr: "2 messages à 1 agent. L'espace a atteint son plafond." });
    expect(buildActivity([], { day: "2026-12-14", at: "2026-12-14T12:00:00Z" }).words).toEqual({ en: "No message to an agent.", fr: "Aucun message à un agent." });
    expect(checkActivity({ schema: "alta.activity/0.1" })).toContain("words: { en, fr }");
  });

  it("keeps the decision of an event, and how a closed one ended, so that a page names it", () => {
    const events = [
      ev("decision.opened", "2026-12-14T08:00:00Z", { decision: "todo:bakery/team-lead:part-agent", kind: "todo", ask: "card", chart: "team-lead" }, "bakery"),
      ev("decision.closed", "2026-12-14T08:05:00Z", { decision: "todo:bakery/team-lead:part-agent", kind: "todo", outcome: "done", by: "engine", chart: "team-lead" }, "bakery"),
    ];
    const a = buildActivity(events, { space: "bakery", day: "2026-12-14", at: "2026-12-14T12:00:00Z" });
    expect(a.recent[0]).toEqual({ at: "2026-12-14T08:05:00Z", name: "decision.closed", chart: "team-lead", decision: "todo:bakery/team-lead:part-agent", outcome: "done", by: "engine" });
    expect(a.recent[1]).toEqual({ at: "2026-12-14T08:00:00Z", name: "decision.opened", chart: "team-lead", decision: "todo:bakery/team-lead:part-agent" });
    expect(checkActivity(a)).toEqual([]);
  });
});

describe("the owner's next day", () => {
  it("begins at their midnight, on the days the clocks change too", () => {
    expect(nextDay("2026-12-25T11:51:00Z", "Asia/Bangkok")).toBe("2026-12-25T17:00:00.000Z");
    expect(nextDay("2026-12-25T17:00:00Z", "Asia/Bangkok")).toBe("2026-12-26T17:00:00.000Z");
    expect(nextDay("2026-10-24T22:00:00Z", "Europe/Paris")).toBe("2026-10-25T23:00:00.000Z");
    expect(nextDay("2026-03-28T23:00:00Z", "Europe/Paris")).toBe("2026-03-29T22:00:00.000Z");
  });
});

describe("a message held back", () => {
  it("is not counted: the space's cap is left to the messages an agent got", () => {
    const at = "2026-12-14T10:00:00.000Z", settings = { perAgent: 5, perSpace: 20 };
    const events: ActivityEvent[] = [];
    for (let i = 0; i < 20; i++) {
      const step = { agent: "watch", via: "flow", chart: "shop", run: "r1", flow: "f", step: "s", item: `i${i}`, attempt: 1 };
      events.push(ev("agent.asked", at, step, "bakery"));
      const c = capCheck(events, { space: "bakery", agent: "shop/watch", now: at, settings, counted: true });
      if (!c.ok) events.push(ev("agent.capped", at, { ...step, cap: c.cap, over: c.over, used: c.used }, "bakery"));
    }
    expect(messagesOn(events, { space: "bakery", day: "2026-12-14" })).toEqual({ perAgent: { "shop/watch": 5 }, total: 5 });
    expect(capCheck(events, { space: "bakery", agent: "shop/director", now: at, settings })).toMatchObject({ ok: true, used: 0 });
    const doc = buildActivity(events, { space: "bakery", day: "2026-12-14", at, settings });
    expect(doc.cap).toMatchObject({ used: 5, reached: false });
    expect(doc.agents[0]).toMatchObject({ messages: 5, asked: 5, capped: true });
    // The same step tried again and given counts.
    events.push(ev("agent.asked", at, { agent: "watch", via: "flow", chart: "shop", run: "r1", flow: "f", step: "s", item: "i19", attempt: 2 }, "bakery"));
    expect(messagesOn(events, { space: "bakery", day: "2026-12-14" }).total).toBe(6);
  });
});

describe("the engine holds a message back", () => {
  const today = () => new Date().toISOString();

  it("a step of a flow: the agent is not reached, the step waits for the owner's next day, agent.capped is said", async () => {
    writeFileSync(join(HOME, ".config/alta/system.toml"), "[activity]\nper_agent = 2\n");
    // Two messages today, and the step's own agent.asked, journaled when it began.
    journal([1, 2, 3].map(() => ({ name: "agent.asked", at: today(), space: "default", data: { agent: "writer", via: "flow", chart: "mm", run: "r1", flow: "f", step: "draft" } })));
    let reached = 0;
    const dir = mkdtempSync(join(tmpdir(), "alta-activity-run-"));
    const r = await doAgent({ via: async () => { reached++; return { ok: true, reply: "done" }; }, chart: "mm", step: { id: "draft", agent: "writer" },
      input: { dir, space: "default", run: "r1", item: "page-1", flow: { id: "f", version: "1.0.0" } }, attempt: 2, text: "Write.", parse: (t: string) => ({ ok: true, reply: t }) });
    expect(reached).toBe(0);
    expect(r.ok).toBe(false);
    expect(r.final).toBeUndefined();
    expect(Date.parse(r.until)).toBeGreaterThan(Date.now());
    expect(Date.parse(r.until) - Date.now()).toBeLessThanOrEqual(25 * 3_600_000);
    expect(r.error.en).toContain("mm/writer reached its cap of 2 messages today in the space default");
    const capped = journalNames().at(-1);
    expect(capped).toMatchObject({ name: "agent.capped", space: "default", source: "activity", data: { agent: "writer", chart: "mm", via: "flow", cap: 2, over: "agent", used: 2, run: "r1", flow: "f", step: "draft", item: "page-1", attempt: 2 } });
    expect(checkEvent(capped)).toEqual([]);
    // No day lifts a cap of 0: the step fails.
    writeFileSync(join(HOME, ".config/alta/system.toml"), "[activity]\nper_agent = 0\n");
    const never = await doAgent({ via: async () => { reached++; return { ok: true, reply: "done" }; }, chart: "mm", step: { id: "draft", agent: "writer" },
      input: { dir, space: "default", run: "r1", flow: { id: "f", version: "1.0.0" } }, text: "Write.", parse: (t: string) => ({ ok: true, reply: t }) });
    expect(never).toMatchObject({ ok: false, final: true });
    expect(never.until).toBeUndefined();
    // Under the cap, the agent is reached.
    writeFileSync(join(HOME, ".config/alta/system.toml"), "[activity]\nper_agent = 3\n");
    const ok = await doAgent({ via: async () => { reached++; return { ok: true, reply: "done" }; }, chart: "mm", step: { id: "draft", agent: "writer" },
      input: { dir, space: "default", run: "r1", flow: { id: "f", version: "1.0.0" } }, text: "Write.", parse: (t: string) => ({ ok: true, reply: t }) });
    expect(reached).toBe(1);
    expect(ok.ok).toBe(true);
    writeFileSync(join(HOME, ".config/alta/system.toml"), "");
  });

  it("a turn of a thread: not sent, the thread stops with the cap as its reason", async () => {
    const chartOf = (p: string) => chartAt(join(ROOT, p, "chart.json"));
    const home = mkdtempSync(join(tmpdir(), "alta-activity-threads-"));
    const sent: unknown[] = [];
    const relay = createThreads({
      home, caps: { ask: true }, instancesOf: () => [instanceOf(chartOf("examples/threads/lead")), instanceOf(chartOf("examples/threads/writer"))],
      send: async (x: unknown) => { sent.push(x); return { ok: true, reply: "ok" }; }, locate: () => null, emit: () => {},
      hold: (space: string, agent: string) => (agent === "writer/writer" ? `${agent} reached its cap` : null), msOf: () => 2000, graceMs: 50,
    });
    const { thread } = relay.open({ space: "default", chart: "lead", instance: "default/lead", agent: null }, { to: "writer", subject: "Bread", text: "Which bread?" });
    await relay.idle();
    expect(sent).toEqual([]);
    expect(S.readThread("default", thread, home)).toMatchObject({ state: "closed", result: { state: "stopped", note: "writer/writer reached its cap" } });
  });
});

describe("the routes", () => {
  it("serve the demo's document and refuse to write the cap in demo", async () => {
    const srv = await startServer([]);
    servers.push(srv);
    const H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
    expect((await fetch(`${srv.base}/api/activity`)).status).toBe(403);
    const r = await fetch(`${srv.base}/api/activity?space=bakery`, { headers: H });
    expect(r.status).toBe(200);
    const a = await r.json();
    expect(checkActivity(a)).toEqual([]);
    expect(a).toMatchObject({ space: "bakery", day: "2026-12-14", cap: { used: 9 } });
    expect((await fetch(`${srv.base}/api/activity?space=Bad`, { headers: H })).status).toBe(400);
    expect((await fetch(`${srv.base}/api/activity?day=14-12-2026`, { headers: H })).status).toBe(400);
    expect((await fetch(`${srv.base}/api/activity/cap`, { method: "POST", headers: H, body: JSON.stringify({ perAgent: 5 }) })).status).toBe(403);
  });

  it("on a machine: the space's document of today, 404 for a space it does not have, the cap written", async () => {
    const e = sandboxEnv(undefined, { ALTA_EVENTS_HOME: mkdtempSync(join(tmpdir(), "alta-activity-events-")) });
    const srv = await launchServer([], { env: e, home: e.ALTA_USER_HOME });
    servers.push(srv);
    const H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
    const r = await fetch(`${srv.base}/api/activity?space=default`, { headers: H });
    expect(r.status).toBe(200);
    const a = await r.json();
    expect(checkActivity(a)).toEqual([]);
    expect(a).toMatchObject({ space: "default", cap: { perAgent: 200, perSpace: 1000, used: 0 }, words: { en: "No message to an agent." } });
    expect(await (await fetch(`${srv.base}/api/activity?space=nowhere`, { headers: H })).json()).toMatchObject({ reason: "NoSpace" });
    const w = await fetch(`${srv.base}/api/activity/cap`, { method: "POST", headers: H, body: JSON.stringify({ perAgent: 20 }) });
    expect(await w.json()).toEqual({ cap: { perAgent: 20, perSpace: 1000 } });
    expect(await (await fetch(`${srv.base}/api/activity/cap`, { headers: H })).json()).toEqual({ cap: { perAgent: 20, perSpace: 1000 }, problems: [] });
    expect((await fetch(`${srv.base}/api/activity/cap`, { method: "POST", headers: H, body: JSON.stringify({ perAgent: 20000 }) })).status).toBe(400);
  });
});
