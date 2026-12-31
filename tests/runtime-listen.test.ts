// The engine listens to the runtime (docs/standards/alta-runtime-0.1.md §3.7, RFC 0048): the plugin `alta-link` of the
// adapter openclaw, played on a fake of OpenClaw's plugin API; the verbs `events` and `limits.set`; the check
// `runtime { state: "linked" }` with its repair and the guard round that joins them; the server's listener. Everything
// runs in a temporary home on the fake openclaw. The events given to the plugin have the shape a real OpenClaw
// 2026.12.17 gave them.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { runtimeEvent } from "../core/runtimes/listen";
import { limitsFor, toEvent } from "../core/activity/runtime";
import { checkEvent, saidByEngine } from "../core/events/events";
import { messagesOn } from "../core/activity/activity";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-listen-"));
Object.assign(process.env, sandboxEnv(home));
const { runCheck } = await import("../server/checks/index.mjs" as any);
const R = await import("../server/runtimes/index.mjs" as any);
const { createListener } = await import("../server/runtimes/listen.mjs" as any);
const link = (await import("../server/exec/runtime-link.mjs" as any)).default;
const plugin = (await import("../runtimes/openclaw/plugin/index.mjs" as any)).default;
const cap = await import("../runtimes/openclaw/plugin/cap.mjs" as any);
const out = await import("../runtimes/openclaw/plugin/outbound.mjs" as any);

const state = join(home, ".openclaw"), alta = (f: string) => join(state, "alta", f);
const linked = () => runCheck({ type: "runtime", id: "openclaw", state: "linked" }, { home });
const verb = (name: string, input: object) => R.call("openclaw", name, input, "apply");
const facts = () => (existsSync(alta("events.jsonl")) ? readFileSync(alta("events.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)) : []);
const limits = (o: object = {}) => ({ day: cap.dayOf(Date.now(), "UTC"), tz: "UTC", perAgent: 2, perSpace: 1000, spaces: { main: "default" }, rest: "default", used: { agents: {}, spaces: {} }, seq: 0, ...o });

/** The plugin, loaded in a fake Gateway: its hooks by name and its listener of runs. */
function gateway({ config = () => ({}) }: { config?: () => object } = {}) {
  const hooks: Record<string, any> = {}, tools: { f: any; matcher: string[] }[] = [];
  let onRun: any;
  plugin.register({
    registrationMode: "full",
    runtime: { config: { current: config }, state: { resolveStateDir: () => state }, events: { onAgentEvent: (f: any) => { onRun = f; return () => {}; } } },
    registerGatewayMethod: () => {}, registerInteractiveHandler: () => {}, registerTool: () => {},
    on: (name: string, f: any, o?: any) => { if (name === "before_tool_call") tools.push({ f, matcher: o.matcher }); else hooks[name] ??= f; },   // the first of a name: the lock on WhatsApp
  });
  const call = (toolName: string, params: object, ctx: object) => tools.filter(t => t.matcher.includes(toolName)).map(t => t.f({ toolName, params }, ctx)).find(Boolean);
  return { hooks, call, matched: tools.map(t => t.matcher), run: (data: object, o: object = {}) => onRun({ runId: "r1", stream: "lifecycle", sessionKey: "agent:main:alta-1", agentId: "main", data, ...o }),
    give: (params: object, from = "main") => call("sessions_send", params, { agentId: from }) };
}

beforeEach(() => {
  rmSync(state, { recursive: true, force: true });
  mkdirSync(state, { recursive: true });
  writeFileSync(join(state, "openclaw.json"), "{}");
});

describe("the plugin alta-link", () => {
  it("writes down what ends badly, what waits and what an automation did, and nothing of the words", () => {
    const g = gateway();
    g.run({ phase: "error", startedAt: 1000, endedAt: 1267, executionSettled: true, error: "SECRET WORDS", errorObservation: { failoverReason: "billing" } });
    g.run({ phase: "error", executionSettled: true, errorObservation: { failoverReason: "auth_permanent" } });
    g.run({ phase: "error", executionSettled: true, error: "SECRET WORDS" });
    g.run({ phase: "waiting-approval", approvalId: "a-1", command: "SECRET WORDS" });
    g.run({ phase: "approval-resolved", approvalId: "a-1" });
    g.hooks.cron_changed({ action: "finished", jobId: "j1", status: "error", error: "SECRET WORDS", durationMs: 543, sessionKey: "agent:scout:cron:j1", job: { declarationKey: "studio:brief" } });
    g.hooks.cron_changed({ action: "finished", jobId: "j2", status: "ok", agentId: "main" });
    expect(facts().map(({ seq: _s, at: _a, ...f }) => f)).toEqual([
      { name: "turn.failed", agent: "main", reason: "limit", ms: 267 },
      { name: "turn.failed", agent: "main", reason: "signed-out" },
      { name: "turn.failed", agent: "main", reason: "error" },
      { name: "approval.asked", agent: "main", approval: "a-1", session: "agent:main:alta-1" },
      { name: "approval.closed", agent: "main", approval: "a-1", session: "agent:main:alta-1" },
      { name: "automation.ended", automation: "studio:brief", agent: "scout", status: "failed", ms: 543 },
      { name: "automation.ended", automation: "j2", agent: "main", status: "done" },
    ]);
    expect(readFileSync(alta("events.jsonl"), "utf8")).not.toContain("SECRET");
    expect(statSync(alta("events.jsonl")).mode & 0o777).toBe(0o600);
    const seqs = facts().map(f => f.seq);
    expect(seqs).toEqual([...new Set(seqs)].sort((a, b) => a - b));
  });

  it("says nothing of a retry, a turn that was stopped, a turn that went well or an automation that starts", () => {
    const g = gateway();
    g.run({ phase: "error", executionSettled: false });
    g.run({ phase: "error", executionSettled: true, aborted: true });
    g.run({ phase: "end" });
    g.run({ text: "words" }, { stream: "assistant" });
    g.hooks.cron_changed({ action: "started", jobId: "j1" });
    expect(facts()).toEqual([]);
  });

  it("counts the messages between agents, holds them back at the cap and tells the agent why", async () => {
    const g = gateway();
    expect(g.matched).toEqual([["sessions_send", "sessions_spawn", "sessions_create"], ["message"], ["exec"], ["message"]]);
    for (let i = 0; i < 3; i++) expect(g.give({ sessionKey: "agent:scout:main" })).toBeUndefined();   // no limits yet: nothing is held
    expect(await verb("limits.set", { limits: limits({ used: { agents: { scout: 1 }, spaces: { default: 1 } }, seq: facts().at(-1).seq }) })).toEqual({});
    expect(g.give({ sessionKey: "agent:scout:main" })).toBeUndefined();
    expect(g.give({ sessionKey: "agent:scout:main" })).toMatchObject({ block: true, blockReason: expect.stringMatching(/scout reached its cap of 2 messages/) });
    expect(facts().at(-1)).toMatchObject({ name: "agent.capped", agent: "scout", from: "main", over: "agent", cap: 2, used: 2 });
    expect(g.give({ task: "x" })).toBeUndefined();   // a copy of itself: the caller's own count
    expect(facts().at(-1)).toMatchObject({ name: "agent.messaged", agent: "main", from: "main" });
    await verb("limits.set", { limits: limits({ perAgent: 100, perSpace: 0 }) });
    expect(g.give({ agentId: "Scout" })).toMatchObject({ block: true, blockReason: expect.stringMatching(/the space reached its cap/) });
  });

  it("the count starts again on the owner's next day, in their time zone", () => {
    const now = Date.parse("2026-12-21T23:30:00Z");
    const l = { schema: "alta.limits/0.1", ...limits({ day: "2026-12-21", tz: "UTC", perAgent: 1, used: { agents: { main: 1 }, spaces: { default: 1 } } }) };
    expect(cap.heldBack(l, [], "main", now)).toEqual({ over: "agent", cap: 1, used: 1 });
    expect(cap.heldBack({ ...l, tz: "Europe/Paris" }, [], "main", now)).toBeNull();
    expect(cap.heldBack(l, [{ seq: 1, at: now, agent: "main" }], "main", now + 3_600_000)).toBeNull();
  });
});

describe("the plugin holds WhatsApp messages to other people", () => {
  const OWN = "+15550100001", MINE = "120363000000000101@g.us", FAMILY = "120363000000000103@g.us";
  const cfg = (w: object = {}) => ({ channels: { telegram: {}, whatsapp: { dmPolicy: "allowlist", allowFrom: ["15550100001"], groupPolicy: "disabled", ...w } } });
  const groups = cfg({ groupPolicy: "allowlist", groups: { [MINE]: { requireMention: false }, "*": {} } });
  it("a message leaves only to the owner's number and to the groups named in OpenClaw's config", () => {
    for (const to of [OWN, "15550100001", "whatsapp:+15550100001", "15550100001@s.whatsapp.net", "15550100001:7@s.whatsapp.net"]) expect(out.mayLeave(cfg(), to), to).toBe(true);
    for (const to of ["+15550100002", FAMILY, MINE, "120363000000000999@newsletter", "status@broadcast", "Family", "", undefined]) expect(out.mayLeave(cfg(), to), String(to)).toBe(false);
    expect(out.mayLeave(groups, MINE)).toBe(true);
    expect(out.mayLeave(groups, FAMILY)).toBe(false);   // "*" opens no group
    expect(out.mayLeave(cfg({ allowFrom: ["*"] }), "+15550100002")).toBe(false);
    expect(out.mayLeave({}, OWN)).toBe(false);
    expect(out.mayLeave(cfg({ accounts: { work: { allowFrom: ["15550100009"] } } }), OWN, "work")).toBe(false);
  });
  it("an agent's tool: a name, a file, a poll or a reaction to someone else is held; another channel is not looked at", () => {
    for (const p of [{ target: "Family" }, { target: "Fam" }, { to: FAMILY }, { action: "upload-file", target: FAMILY }, { action: "poll", target: FAMILY }, { action: "react", chatJid: FAMILY }, { targets: [OWN, FAMILY] }, {}])
      expect(out.toolHeld(cfg(), { channel: "whatsapp", ...p }), JSON.stringify(p)).toBe("target");
    expect(out.toolHeld(cfg(), { channel: "whatsapp", target: OWN })).toBeNull();
    expect(out.toolHeld(cfg(), { channel: "whatsapp", message: "here" }, "whatsapp")).toBeNull();
    expect(out.toolHeld(cfg(), { channel: "telegram", target: "123456789" }, "whatsapp")).toBeNull();
    // No channel said: the one the owner wrote on, else the address, else the agent is asked to name it.
    expect(out.toolHeld(cfg(), { target: "Family" }, "whatsapp")).toBe("target");
    expect(out.toolHeld(cfg(), { target: "123456789" }, "telegram")).toBeNull();
    expect(out.toolHeld(cfg(), { target: FAMILY }, "telegram")).toBe("target");
    expect(out.toolHeld(cfg(), { target: "Family" })).toBe("channel");
    expect(out.toolHeld({ channels: { telegram: {} } }, { target: "Family" })).toBeNull();
  });
  it("a command that goes around the check is held; any other is not", () => {
    expect(out.commandHeld({ command: `openclaw message poll --channel whatsapp --target ${FAMILY}` })).toBe(true);
    expect(out.commandHeld({ command: `openclaw --profile x message react --target ${FAMILY}` })).toBe(true);
    for (const command of ["echo whatsapp message ok", "openclaw channels status --channel whatsapp", "openclaw message poll --channel telegram --target 1", undefined]) expect(out.commandHeld({ command })).toBe(false);
  });
  it("a check that fails holds the message", () => {
    const g = gateway({ config: () => { throw new Error("no config"); } });
    expect(g.hooks.message_sending({ to: OWN }, { channelId: "whatsapp" })).toMatchObject({ cancel: true });
    expect(g.hooks.message_sending({ to: "1" }, { channelId: "telegram" })).toBeUndefined();
    const h = gateway({ config: () => cfg() });
    expect(h.hooks.message_sending({ to: OWN }, { channelId: "whatsapp" })).toBeUndefined();
    expect(h.hooks.message_sending({ to: FAMILY }, { channelId: "whatsapp" })).toMatchObject({ cancel: true });
    expect(h.call("message", { channel: "whatsapp", target: "Family" }, { agentId: "main" })).toMatchObject({ block: true, blockReason: expect.stringContaining("Alta holds this WhatsApp message back") });
    expect(h.call("message", { target: "Family" }, { agentId: "main" })).toMatchObject({ block: true, blockReason: expect.stringContaining("Name the channel") });
    expect(h.call("message", { channel: "whatsapp", target: OWN }, { agentId: "main" })).toBeUndefined();
  });
});

describe("the verbs events and limits.set of the adapter openclaw", () => {
  it("unknown until the plugin ran; then the facts after a number, across the older file", async () => {
    expect(await verb("events", {})).toBe("unknown");
    const g = gateway();
    g.hooks.gateway_start();
    writeFileSync(alta("events.1.jsonl"), `${JSON.stringify({ seq: 1, at: 1000, name: "agent.messaged", agent: "a", from: "b" })}\nnot json\n`);
    g.hooks.cron_changed({ action: "finished", jobId: "j", status: "ok", agentId: "main" });
    const all = await verb("events", {});
    expect(all.events.map((e: any) => e.name)).toEqual(["agent.messaged", "automation.ended"]);
    expect(all.events[0].at).toBe("1970-01-01T00:00:01.000Z");
    expect(await verb("events", { after: 1 })).toMatchObject({ events: [{ name: "automation.ended" }], last: all.last });
    expect(await verb("events", { after: all.last })).toEqual({ events: [], last: all.last });
  });
  it("refuses limits it cannot read", async () => {
    expect(await verb("limits.set", { limits: { perAgent: "2" } })).toMatchObject({ code: "BadInput" });
    expect(existsSync(alta("limits.json"))).toBe(false);
  });
});

describe("the link, kept by itself", () => {
  it("absent, the repair puts it in; older, it is replaced; OpenClaw stopped or not here, nothing is claimed", async () => {
    const none = await linked();
    expect(none).toMatchObject({ status: "fail" });
    expect(none.reason).toBeUndefined();
    expect(link.validate({ x: 1 })).not.toEqual([]);
    expect(await link.run({}, {})).toEqual({ ok: true, changed: true });
    expect(calls(home).filter(c => c.argv[0] === "plugins").at(-1)!.argv).toEqual(["plugins", "install", join(ROOT, "runtimes/openclaw/plugin"), "--force", "--accept-capabilities"]);
    expect(await linked()).toMatchObject({ status: "pass" });
    expect(await link.run({}, {})).toEqual({ ok: true, changed: false });
    const pkg = join(state, "extensions/alta-link/package.json");
    writeFileSync(pkg, JSON.stringify({ name: "alta-link", version: "0.0.1" }));
    expect(await linked()).toMatchObject({ status: "fail", reason: "outdated" });
    expect(await link.run({}, {})).toEqual({ ok: true, changed: true });
    writeFileSync(alta("link.json"), JSON.stringify({ version: JSON.parse(readFileSync(pkg, "utf8")).version, pid: 2 ** 30 }));
    expect(await linked()).toMatchObject({ status: "unverifiable" });
    rmSync(join(state, "openclaw.json"));
    expect(await linked()).toMatchObject({ status: "unverifiable" });
  });
  it("a refusal of OpenClaw is said", async () => {
    process.env.FAKE_OPENCLAW_PLUGIN_FAIL = "1";
    try { expect(await link.run({}, {})).toMatchObject({ ok: false, error: expect.stringMatching(/blocked/) }); } finally { delete process.env.FAKE_OPENCLAW_PLUGIN_FAIL; }
  });
  it("the guard makes the link by itself after two failed readings (policy auto)", async () => {
    const write = (p: string, s: string) => { mkdirSync(dirname(join(home, p)), { recursive: true }); writeFileSync(join(home, p), s); };
    const c = chartAt(join(ROOT, "engine/chart.json"));
    write(".local/state/alta/charts/alta-os/release.json", JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
    write(".config/alta/system.toml", 'owner = "kuro"\ntarget = "m-test01"\n');
    const guard = await import("../server/charts/guard.mjs" as any), T = Date.parse("2026-12-21T03:00:00Z");
    const only = async (k: any) => (k?.type === "runtime" && k.state === "linked" ? runCheck(k, { home }) : { status: "pass", detail: "" });
    const row = async (min: number) => (await guard.guardOnce({ caps: { repair: true }, now: T + min * 60_000, check: only })).find((r: any) => r.proof === "runtime-link");
    expect(await row(0)).toMatchObject({ status: "fail", decision: "wait" });
    expect(await row(6)).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    expect(await row(12)).toMatchObject({ status: "pass" });

    // Five new versions of Alta in one day (more than the three incidents that stop a repair): each time the plugin is
    // replaced at the first reading, nothing is counted, and the machine's document never says it is broken.
    const pkg = join(state, "extensions/alta-link/package.json"), read = (p: string) => JSON.parse(readFileSync(join(home, p), "utf8"));
    const health = () => read(".local/state/alta/system.json").releases.flatMap((r: any) => r.objects).find((o: any) => o.id.endsWith("alive/runtime-link")).health;
    const counted = () => read(".local/state/alta/guard/state.json").incidents.filter((i: any) => i.proof === "runtime-link").length;
    const one = counted();
    for (let i = 1; i <= 5; i++) {
      writeFileSync(pkg, JSON.stringify({ name: "alta-link", version: `0.0.${i}` }));
      expect(await row(i * 60)).toMatchObject({ status: "fail", decision: "run", result: "ran" });
      expect(health()).toBe("progressing");
      expect(await row(i * 60 + 6)).toMatchObject({ status: "pass" });
      expect(health()).toBe("healthy");
    }
    expect(counted()).toBe(one);
    const said = guard.ledgerLines(50).filter((l: any) => l.proof === "runtime-link" && l.reason === "outdated");
    expect(said.map((l: any) => l.result)).toEqual(Array.from({ length: 5 }, () => ["ran", "fixed"]).flat());
    const { lineText } = await import("../server/charts/tell.mjs" as any);
    expect(lineText(said[1]).fr).toMatch(/à jour depuis/);

    // The next day, an update that fails is not a breakdown either: what is there works. After three attempts, a person must look.
    writeFileSync(pkg, JSON.stringify({ name: "alta-link", version: "0.0.9" }));
    process.env.FAKE_OPENCLAW_PLUGIN_FAIL = "1";
    try {
      expect(await row(2000)).toMatchObject({ decision: "run", result: "failed" });
      expect(health()).toBe("healthy");
      for (const m of [2006, 2012]) await row(m);
      expect(await row(2018)).toMatchObject({ decision: "give-up" });
      expect(health()).toBe("degraded");
    } finally { delete process.env.FAKE_OPENCLAW_PLUGIN_FAIL; }
  // Seventeen rounds of the guard, each with its programs: near 20 s on a busy machine.
  }, 60_000);
});

describe("the facts as events of the machine", () => {
  const who = (a: string) => (a === "scout--lab" ? { space: "lab", chart: "team", agent: "scout" } : a === "bob" ? { space: "default", chart: "runtime-openclaw", agent: "bob" } : null);
  const at = "2026-12-21T10:00:00.000Z";
  const facts = [
    { seq: 1, at, name: "turn.failed", agent: "scout--lab", reason: "limit", ms: 12 },
    { seq: 2, at, name: "approval.asked", agent: "scout--lab", approval: "a-1", session: "agent:scout--lab:x" },
    { seq: 3, at, name: "approval.closed", agent: "scout--lab", approval: "a-1" },
    { seq: 4, at, name: "automation.ended", automation: "team:brief", agent: "scout--lab", status: "failed", ms: 5 },
    { seq: 5, at, name: "automation.ended", automation: "team:brief", status: "done" },
    { seq: 6, at, name: "agent.messaged", agent: "bob", from: "scout--lab" },
    { seq: 7, at, name: "agent.capped", agent: "bob", from: "scout--lab", over: "agent", cap: 2, used: 2 },
  ];
  it("each is an event the catalog accepts, said by the engine only, in the space of its agent", () => {
    const said = facts.map(f => toEvent("openclaw", runtimeEvent(f)!, who)!);
    expect(said.map(e => [e.name, e.space])).toEqual([["agent.turn.failed", "lab"], ["approval.asked", "lab"], ["approval.closed", "lab"], ["automation.failed", "lab"], ["automation.done", undefined], ["agent.messaged", "default"], ["agent.capped", "default"]]);
    for (const e of said) {
      const r = checkEvent({ schema: "alta.event/0.1", source: "runtime", ...e, id: `${e.id}.padded` });
      expect(r, JSON.stringify([e, r])).toEqual([]);
      expect(saidByEngine(e.name)).toBe(true);
    }
    expect(JSON.stringify(said)).not.toContain("agent:scout");   // the runtime's session id stays out
  });
  it("what is not of the list, or of an agent whose space is gone, is dropped", () => {
    for (const x of [null, "x", {}, { seq: 1, at, name: "turn.failed", agent: "bob", reason: "words" }, { seq: 1, at, name: "message.sent", agent: "bob", text: "hi" }, { seq: 1, at: "never", name: "agent.messaged", agent: "bob", from: "bob" }]) expect(runtimeEvent(x)).toBeNull();
    expect(toEvent("openclaw", runtimeEvent({ seq: 1, at, name: "agent.messaged", agent: "gone--x", from: "bob" })!, who)).toBeNull();
    expect(toEvent("openclaw", runtimeEvent({ ...facts[4], status: "skipped" })!, who)).toBeNull();
  });
  it("the limits hold the day's count by the runtime's names, the owner's own agents included", () => {
    const events = facts.map(f => toEvent("openclaw", runtimeEvent(f)!, who)!).map(e => ({ schema: "alta.event/0.1", source: "runtime", ...e })) as any;
    expect(messagesOn(events, { space: "default", day: "2026-12-21" }).perAgent).toEqual({ "runtime-openclaw/bob": 1 });
    const asked = { schema: "alta.event/0.1", id: "flows.1", source: "flows", name: "agent.asked", at, space: "lab", data: { agent: "scout", chart: "team", via: "flow" } } as any;
    expect(limitsFor([...events, asked], [{ name: "scout--lab", space: "lab", chart: "team", agent: "scout" }], { runtime: "openclaw", now: at, tz: "UTC", seq: 7 })).toEqual({
      day: "2026-12-21", tz: "UTC", perAgent: 200, perSpace: 1000, spaces: { "scout--lab": "lab" }, rest: "default",
      used: { agents: { bob: 1, "scout--lab": 1 }, spaces: { default: 1, lab: 1 } }, seq: 7 });
  });
});

describe("the server's listener", () => {
  const T = "2026-12-21T10:00:00.000Z";
  function machine(o: { answers?: string[] } = {}) {
    const log: any[] = [], said: any[] = [], journal: any[] = [];
    const reasons: boolean[] = [];
    let kept: any[] = [], accounts = 0, now = Date.parse(T);
    const stateFile = join(mkdtempSync(join(tmpdir(), "world-listener-")), "s.json");
    const make = () => createListener({
      runtime: { machine: () => "openclaw", answers: (_: string, v: string) => (o.answers ?? ["events", "limits.set"]).includes(v),
        call: (_: string, v: string, input: any) => { log.push([v, input]); return v === "events" ? { events: kept.filter(e => e.seq > input.after).slice(0, 2), last: kept.filter(e => e.seq > input.after).slice(0, 2).at(-1)?.seq ?? input.after } : {}; } },
      directory: () => ({ of: (a: string) => ({ space: "default", ref: { chart: "alta-os", agent: a } }), all: () => [{ name: "main", space: "default", ref: { chart: "alta-os", agent: "main" } }] }),
      emit: (name: string, data: any, opts: any) => { said.push([name, opts.id]); journal.push({ schema: "alta.event/0.1", name, data, ...opts }); return { ok: true }; },
      journal: () => journal, settings: () => ({ perAgent: 5 }), zone: () => "UTC", accountChanged: (why: any) => { accounts++; reasons.push(why.signedOut); }, stateFile, now: () => new Date(now),
    });
    return { make, log, said, add: (...e: any[]) => { kept = [...kept, ...e.map(x => ({ at: T, agent: "main", ...x }))]; }, accounts: () => accounts, reasons, later: (ms: number) => { now += ms; } };
  }
  it("says each fact once, across pages and restarts, and gives the count back when it changed", async () => {
    const m = machine(), l = m.make();
    m.add({ seq: 1, name: "agent.messaged", from: "bob" }, { seq: 2, name: "agent.messaged", from: "bob" }, { seq: 3, name: "automation.ended", automation: "x:y", status: "done" });
    expect(await l.listen()).toEqual({ events: 3 });
    expect(m.said.map(s => s[1])).toEqual(["openclaw.1", "openclaw.2", "openclaw.3"]);
    expect(m.log.filter(c => c[0] === "limits.set").map(c => c[1].limits)).toMatchObject([{ perAgent: 5, used: { agents: { main: 2 } }, seq: 3 }]);
    await l.listen();
    expect(m.log.filter(c => c[0] === "limits.set")).toHaveLength(1);
    expect(await m.make().listen()).toEqual({ events: 0 });
    expect(m.said).toHaveLength(3);
  });
  it("a limit or a sign-in that ended has the accounts read again, once a minute at most; a plain error does not", async () => {
    const m = machine(), l = m.make();
    m.add({ seq: 1, name: "turn.failed", reason: "error" }); await l.listen(); expect(m.accounts()).toBe(0);
    m.add({ seq: 2, name: "turn.failed", reason: "limit" }); await l.listen(); expect(m.accounts()).toBe(1);
    m.add({ seq: 3, name: "turn.failed", reason: "signed-out" }); await l.listen(); expect(m.accounts()).toBe(1);
    m.later(61_000);
    m.add({ seq: 4, name: "turn.failed", reason: "signed-out" }); await l.listen(); expect(m.accounts()).toBe(2);
    // Its provider is asked only for a sign-in that ended.
    expect(m.reasons).toEqual([false, true]);
  });
  it("a session waits between its two facts, one hour at most", async () => {
    const m = machine(), l = m.make();
    m.add({ seq: 1, name: "approval.asked", approval: "a", session: "s1" }, { seq: 2, name: "approval.asked", approval: "b", session: "s2" });
    await l.listen();
    expect([l.waiting("s1"), l.waiting("s2"), l.waiting("s3")]).toEqual([true, true, false]);
    m.add({ seq: 3, name: "approval.closed", approval: "a", session: "s1" }); await l.listen();
    expect([l.waiting("s1"), l.waiting("s2")]).toEqual([false, true]);
    m.later(3_600_001);
    expect(l.waiting("s2")).toBe(false);
  });
  it("a runtime that answers only one of the two verbs is left alone", async () => {
    const m = machine({ answers: ["events"] });
    expect(await m.make().listen()).toEqual({ events: 0 });
    expect(m.log).toEqual([]);
  });
});

describe("what an agent learns on its own (§3.8, RFC 0049)", () => {
  const shop = (agent: string, name: string) => join(state, "agents", agent, "agent/workshop-skills", name);
  const write = (dir: string, text: string, more: Record<string, string> = {}) => {
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(join(dir, "SKILL.md"), `---\nname: ${dir.split("/").at(-1)}\ndescription: When it is needed.\n---\n${text}\n`);
    for (const [f, t] of Object.entries(more)) writeFileSync(join(dir, f), t);
  };
  const changed = (g: any, agent: string, name: string, action = "updated") => g.hooks.skill_changed({ action, source: "plugin", pluginId: "skill-workshop", [action === "removed" ? "before" : "after"]: { name, skillDir: shop(agent, name) } });
  const feed = (agent: string, names: string[]) => { process.env.FAKE_OPENCLAW_WORKSHOP = JSON.stringify({ [agent]: names }); };
  const real = async () => {
    const [{ createLearned }, { agentDirectory }, S] = await Promise.all([import("../server/skills/learned.mjs" as any), import("../server/lib/agent-directory.mjs" as any), import("../server/skills/store.mjs" as any)]);
    const said: any[] = [], log: string[] = [];
    const spaces = { list: () => [{ id: "default" }], instancesOf: () => [], systemChart: () => "alta-os" };
    const learned = createLearned({ call: (_: string, v: string, i: object) => verb(v, i), emit: (name: string, data: any, o: any) => { said.push({ name, data, ...o }); return { ok: true }; }, log: (l: string) => log.push(l) });
    const l = createListener({ runtime: { machine: () => "openclaw", answers: () => true, call: (_: string, v: string, i: object) => verb(v, i) }, directory: () => agentDirectory(spaces, "openclaw"),
      emit: () => ({ ok: true }), journal: () => [], settings: () => ({}), zone: () => "UTC", skills: learned, stateFile: join(mkdtempSync(join(tmpdir(), "world-learned-")), "s.json") });
    return { l, said, log, S };
  };

  it("the plugin says which skill changed, never its text, and nothing of a skill installed from elsewhere", () => {
    const g = gateway();
    changed(g, "main", "deploy");
    changed(g, "scout--lab", "deploy", "removed");
    g.hooks.skill_changed({ action: "created", source: "clawhub", after: { skillDir: shop("main", "hub") } });
    g.hooks.skill_changed({ action: "created", source: "plugin", pluginId: "skill-workshop", after: { skillDir: "/elsewhere/deploy" } });
    expect(facts().map(({ seq: _s, at: _a, ...f }) => f)).toEqual([{ name: "skill.changed", agent: "main", skill: "deploy" }, { name: "skill.changed", agent: "scout--lab", skill: "deploy", removed: true }]);
  });

  it("skills learned before are read once; one a module copied is not learned; each change is a revision, the same text is not", async () => {
    const g = gateway(), { l, said, S } = await real();
    g.hooks.gateway_start();
    write(shop("main", "deploy"), "one", { "scripts/go.sh": "echo go" });
    write(shop("main", "from-a-module"), "engine's");
    feed("main", ["deploy"]);
    await l.listen();
    expect(S.listSkills().map((d: any) => d.slug)).toEqual(["deploy"]);
    expect(S.readSkill("deploy")).toMatchObject({ current: 1, revisions: [{ n: 1, runtime: "openclaw", agent: "main", space: "default" }], given: [{ agent: "main", revision: 1 }] });
    expect(readFileSync(join(S.revisionDir("deploy", 1), "scripts/go.sh"), "utf8")).toBe("echo go");
    write(shop("main", "deploy"), "two"); changed(g, "main", "deploy"); changed(g, "main", "deploy");
    await l.listen();
    expect(S.readSkill("deploy")).toMatchObject({ current: 2, given: [{ agent: "main", revision: 2 }] });
    write(shop("main", "deploy"), "one"); changed(g, "main", "deploy");
    await l.listen();
    expect(S.readSkill("deploy")).toMatchObject({ current: 1, given: [{ agent: "main", revision: 1 }] });
    expect(S.readSkill("deploy").revisions).toHaveLength(2);
    expect(said.map(e => [e.name, e.data.revision, e.space])).toEqual([["skill.learned", 1, "default"], ["skill.learned", 2, "default"]]);
    for (const e of said) expect(checkEvent({ schema: "alta.event/0.1", at: "2026-12-21T10:00:00.000Z", ...e })).toEqual([]);
    rmSync(shop("main", "deploy"), { recursive: true }); changed(g, "main", "deploy", "removed");
    await l.listen();
    expect(S.readSkill("deploy").given).toBeUndefined();
    expect(S.readSkill("deploy").revisions).toHaveLength(2);
  });

  it("a folder that is not a skill is left where it is, and said once", async () => {
    const g = gateway(), { l, log, S } = await real();
    g.hooks.gateway_start(); feed("main", []);
    mkdirSync(shop("main", "broken"), { recursive: true });
    writeFileSync(join(shop("main", "broken"), "SKILL.md"), "no front matter");
    changed(g, "main", "broken"); await l.listen();
    changed(g, "main", "broken"); await l.listen();
    expect(S.readSkill("broken")).toBeNull();
    expect(log).toHaveLength(1);
  });

  it("given to the agent that learned it, a revision takes the place of its own copy; to another, it goes in its workspace", async () => {
    const { S } = await real();
    const give = (await import("../server/exec/skill-give.mjs" as any)).default;
    const src = join(mkdtempSync(join(tmpdir(), "world-skill-")), "sorting");
    write(src, "first", { "scripts/sort.sh": "sort" });
    expect(S.keepSkill(src, { runtime: "openclaw", agent: "main", space: "default" })).toMatchObject({ ok: true, revision: 1 });
    const a = { skill: "sorting", agent: "main", revision: "1" };
    const plan = await give.plan(a, await give.probe(a));
    expect(JSON.stringify(plan)).toMatch(/scripts the agent may run: sort\.sh/);
    expect(await give.run(a, {})).toMatchObject({ ok: true, revision: 1 });
    expect(existsSync(join(state, "workspace/skills/sorting/SKILL.md"))).toBe(true);
    write(shop("main", "sorting"), "its own");
    expect(await give.run(a, {})).toMatchObject({ ok: true });
    expect(readFileSync(join(shop("main", "sorting"), "SKILL.md"), "utf8")).toContain("first");
  });

  it("a space sees its own agents' revisions and the flows', never another space's", async () => {
    const { skillsIn } = await import("../core/skills/view");
    const at = (n: number) => `2026-12-2${n}T10:00:00.000Z`;
    const doc = (o: object) => ({ schema: "alta.skill/0.1", slug: "k", description: "d", current: 3, revisions: [
      { n: 1, at: at(1), flow: "library/learn" }, { n: 2, at: at(2), runtime: "openclaw", agent: "ada", space: "default" }, { n: 3, at: at(3), runtime: "openclaw", agent: "ada--lab", space: "lab" }], ...o }) as any;
    const ada = { name: "ada", chart: "team", agent: "ada", title: "Ada" };
    const [row] = skillsIn([doc({ given: [{ agent: "ada", revision: 1, at: at(1) }, { agent: "ada--lab", revision: 3, at: at(3) }] })], "default", [ada]);
    expect(row).toMatchObject({ current: 2, revisions: [{ n: 2, agent: ada }, { n: 1, flow: "library/learn" }], given: [{ agent: ada, revision: 1, newer: true }] });
    expect(row.revisions).toHaveLength(2);
    expect(skillsIn([doc({ revisions: [{ n: 3, at: at(3), agent: "ada--lab", space: "lab" }] })], "default", [ada])).toEqual([]);
  });
});
