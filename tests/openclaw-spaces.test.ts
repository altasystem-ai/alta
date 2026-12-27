// The OpenClaw adapter for spaces and threads (RFC 0020, RFC 0023; docs/standards/alta-runtime-0.1.md §3, §6): agent
// ids of 64 characters, Alta's own server of each instance in an agent's switches, the agents of its own instance only,
// MCP server names of 30 characters, `send` to any runtime name in a session of its own, a space's Telegram group; an
// agent of a space keeps OpenClaw's session tools (Alta adds no deny of its own, alta-runtime §2.2a), and nothing
// global changes for the owner's other agents. Everything runs on the fake OpenClaw in a temporary home
// (ALTA_SANDBOX=1): nothing touches the real ~/.openclaw.
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { installPlan } from "../core/charts/plan";
import { checkProblems } from "../core/steps/checks";
import { checkRuntime } from "../core/runtimes/runtime";
import { altaServerName } from "../core/spaces/spaces";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-openclaw-spaces-"));
Object.assign(process.env, sandboxEnv(home));
const R = await import("../server/runtimes/index.mjs" as any);
const AC = await import("../runtimes/openclaw/exec/agent-chart.mjs" as any);
const AM = await import("../runtimes/openclaw/exec/agent-message.mjs" as any);
const MS = await import("../runtimes/openclaw/exec/mcp-set.mjs" as any);
const call = (verb: string, input: any, mode: string, ctx: any = {}) => R.call("openclaw", verb, input, mode, { log: () => {}, ...ctx });
const config = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"));
const FAKE = join(ROOT, "tests/fakes/openclaw/openclaw");
const fake = (argv: string[]) => spawnSync(process.execPath, [FAKE, ...argv], { env: process.env, encoding: "utf8" });

const SPACE = "atelier-nord";
const input = (chart: string, id: string, agents: string[], tools: any, extra: any = {}) => ({
  chart, agent: `${SPACE}--${id}`, owner: { chart, revision: 1, space: SPACE }, files: [{ path: "AGENTS.md", text: "Work." }],
  tools, alta: altaServerName(SPACE, chart), instanceAgents: agents.map(a => `${SPACE}--${a}`), ...extra,
});

describe("an agent's id: OpenClaw's grammar, 64 characters", () => {
  it("takes <space>--<id> up to 64 characters, refuses 65, main and OpenClaw's own names", () => {
    const v = (agent: string) => AC.default.byId["agent.create"].validate({ agent });
    expect(v("atelier-nord--writer")).toEqual([]);
    expect(v("a".repeat(64))).toEqual([]);
    expect(v("a".repeat(65))).toHaveLength(1);
    expect(v("openclaw")[0]).toMatch(/OpenClaw keeps for itself/);
    expect(v("crestodian")).toHaveLength(1);
    expect(AC.locate({ agent: "a".repeat(65) })).toEqual({ error: expect.stringMatching(/64 characters/) });
  });
  it("the fake rewrites an id as the real program does, in silence, and refuses a config key over 64", () => {
    const ws = mkdtempSync(join(tmpdir(), "ws-"));
    const r = fake(["agents", "add", "Maison Lune--Iris!", "--workspace", ws, "--non-interactive", "--json"]);
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).agentId).toBe("maison-lune--iris");
    const long = fake(["agents", "add", "b".repeat(70), "--workspace", ws, "--non-interactive", "--json"]);
    expect(JSON.parse(long.stdout).agentId).toBe("b".repeat(64));
    expect(fake(["agents", "add", "openclaw", "--workspace", ws, "--non-interactive", "--json"]).status).toBe(1);
    expect(fake(["config", "set", `agents.entries.${"c".repeat(65)}.tools`, "{}", "--strict-json"]).status).toBe(1);
    expect(fake(["config", "set", `agents.entries.${"c".repeat(64)}.tools`, "{}", "--strict-json"]).status).toBe(0);
    for (const id of ["maison-lune--iris", "b".repeat(64)]) fake(["agents", "delete", id, "--force", "--json"]);
  });
});

describe("what an agent of a space gets (agent.render)", () => {
  const tools = { allow: ["fs.read", "agent.send", "channel.send", "thread.open", "knowledge.read"], deny: ["shell.run"] };
  it("its own instance's Alta server, the agents of its instance only, no message to another conversation", () => {
    const c = AC.agentConfig(input("desk", "writer", ["writer", "editor"], tools));
    const alta = altaServerName(SPACE, "desk");
    expect(c.tools.allow).toEqual(["read", "sessions_send", "message", `${alta}__thread_open`, `${alta}__knowledge_read`]);
    expect(c.tools.allow.some((u: string) => u.startsWith("alta__"))).toBe(false);
    // Its chart's own deny only: Alta denies nothing more, the session tools stay as OpenClaw gives them (alta-runtime §2.2a).
    expect(c.tools.deny).toEqual(["exec"]);
    expect(c.tools.agentToAgent).toEqual({ send: [`${SPACE}--editor`] });
    expect(c.tools.message).toEqual({ crossContext: { allowWithinProvider: false, allowAcrossProviders: false } });
    expect(c.subagents).toEqual({ allowAgents: [`${SPACE}--writer`] });
  });
  it("file tools that stay in the agent's own folder, unless it runs programs, which open any file", () => {
    const fs = (t?: object) => AC.agentConfig({ agent: "brief", ...(t ? { tools: t } : {}), instanceAgents: ["brief"] }).tools.fs;
    expect(fs({ allow: ["fs.read"], deny: [] })).toEqual({ workspaceOnly: true });
    expect(fs({ allow: ["fs.read", "shell.run"], deny: ["shell.run"] })).toEqual({ workspaceOnly: true });
    expect(fs({ allow: ["fs.read", "shell.run"], deny: [] })).toBeUndefined();
    expect(fs()).toBeUndefined();
  });
  it("no agent to send to without a multi tool; nothing about messages outside a space", () => {
    const c = AC.agentConfig({ agent: "brief", owner: { chart: "b", revision: 1 }, tools: { allow: ["fs.read", "channel.send"], deny: [] }, instanceAgents: ["brief", "other"] });
    expect(c.tools.agentToAgent).toEqual({ send: [] });
    expect(c.tools.message).toBeUndefined();
    // Outside any space, and in default: the same, the session tools stay as OpenClaw gives them.
    expect(c.tools.deny).toEqual([]);
    const d = AC.agentConfig({ agent: "brief", owner: { chart: "b", revision: 1, space: "default" }, instanceAgents: ["brief"] });
    expect(d.tools.deny).toBeUndefined();
    // No permissions at all in a space: no list at all, nothing denied by Alta.
    expect(AC.agentConfig({ ...input("desk", "free", ["free"], undefined), tools: undefined }).tools.deny).toBeUndefined();
    expect(AC.agentConfig({ ...input("desk", "free", ["free"], undefined), tools: undefined }).tools.allow).toBeUndefined();
  });
  it("refuses a unit OpenClaw would cut: a server's part over 30, a tool's name over 64", () => {
    expect(AC.unitProblems(["read", "alta-3f9a0c71e2__knowledge_read"])).toEqual([]);
    expect(AC.unitProblems([`${"s".repeat(31)}__x`])).toHaveLength(1);
    expect(AC.unitProblems([`srv__${"t".repeat(60)}`])).toHaveLength(1);
  });
  it("renders on the fake: tools, sends and subagents in OpenClaw's config; the check agent { server } reaches its own server only", async () => {
    const a = input("desk", "writer", ["writer", "editor"], tools);
    const card = await call("agent.render", a, "plan");
    expect(card.blocked).toBeUndefined();
    // Its card promises nothing about the session tools: the agent gets the tools its chart allows.
    expect(card.body.en).toContain("OpenClaw adds the agent with the tools its chart allows.");
    expect(JSON.stringify(card)).not.toMatch(/session tools|outils de session|group:sessions|sessions\.visibility/);
    const before = existsSync(join(home, ".fake-openclaw-config.json")) ? config() : {};
    expect(await call("agent.render", a, "apply")).toEqual({ ok: true });
    const cfg = config();
    // Only this agent's own entries were written: nothing global (never tools.sessions.visibility), no deny of Alta's.
    const changed = Object.keys(cfg).filter(k => JSON.stringify(cfg[k]) !== JSON.stringify(before[k]));
    expect(changed.sort()).toEqual([`agents.entries.${a.agent}.subagents`, `agents.entries.${a.agent}.tools`]);
    expect(cfg["tools.sessions.visibility"]).toBeUndefined();
    expect(cfg[`agents.entries.${a.agent}.tools`].deny).toEqual(["exec"]);
    // The fake reads a nested path as the real config does.
    expect(JSON.parse(fake(["config", "get", `agents.entries.${a.agent}.tools.deny`, "--json"]).stdout)).toEqual(["exec"]);
    expect(cfg[`agents.entries.${a.agent}.tools`].agentToAgent).toEqual({ send: [`${SPACE}--editor`] });
    expect(cfg[`agents.entries.${a.agent}.subagents`]).toEqual({ allowAgents: [a.agent] });
    expect((await call("check", { type: "agent", id: a.agent, server: a.alta }, "check")).status).toBe("pass");
    expect((await call("check", { type: "agent", id: a.agent, server: altaServerName(SPACE, "other") }, "check")).status).toBe("fail");
    expect((await call("check", { type: "agent", id: a.agent }, "check")).status).toBe("pass");
    expect((await call("agent.remove", { chart: "desk", agent: a.agent }, "apply")).ok).toBe(true);
    // OpenClaw takes the agent out of its config (the fake as the real one): its entries leave with it.
    expect(Object.keys(config()).filter(k => k.startsWith(`agents.entries.${a.agent}`))).toEqual([]);
    expect(JSON.stringify(config())).toBe(JSON.stringify(before));
  });
  it("a server name too long: the card is blocked and apply refuses", async () => {
    const a = { ...input("desk", "long", ["long"], { allow: [`mcp.${"s".repeat(31)}.x`], deny: [] }) };
    expect((await call("agent.render", a, "plan")).blocked).toBeDefined();
    expect((await call("agent.render", a, "apply")).ok).toBe(false);
  });
});

describe("MCP servers: 30 characters, handed to the instance's agents on the Codex harness", () => {
  const http = { url: "http://127.0.0.1:8796/mcp", transport: "streamable-http", headers: {} };
  it("refuses a name over 30; writes codex.agents from McpInput.agents", () => {
    expect(MS.inputProblems({ name: "a".repeat(31), http })).toHaveLength(1);
    expect(MS.inputProblems({ name: "alta-3f9a0c71e2", http, agents: ["atelier-nord--writer"] })).toEqual([]);
    expect(MS.inputProblems({ name: "alta-3f9a0c71e2", http, agents: ["Bad!"] })).toHaveLength(1);
    expect(MS.entryOf({ name: "alta-3f9a0c71e2", http, agents: ["atelier-nord--writer", "atelier-nord--writer"] }).codex).toEqual({ agents: ["atelier-nord--writer"] });
    expect(MS.entryOf({ name: "docs", http }).codex).toBeUndefined();
  });
});

describe("send: any runtime name, a thread's session, OpenClaw's own timeout", () => {
  it("validates the agent by the grammar, 16000 characters, a lower-case session without :thread:", () => {
    const v = AM.default.validate;
    expect(v({ agent: "atelier-nord--writer", text: "x", session: "alta-thread-th-abc123def456" })).toEqual([]);
    expect(v({ agent: "Writer", text: "x" })).toHaveLength(1);
    expect(v({ agent: "main", text: "x".repeat(16000) })).toEqual([]);
    expect(v({ agent: "main", text: "x".repeat(16001) })).toHaveLength(1);
    expect(v({ agent: "main", text: "x", session: "Alta-Thread-1" })).toHaveLength(1);
    expect(v({ agent: "main", text: "x", session: "thread:abc" })).toEqual([]);
    expect(v({ agent: "main", text: "x", session: "agent:main:thread:abc" })).toHaveLength(1);
    expect(AM.MAX_REPLY).toBe(8000);
    expect(AM.timeoutArgs(180000)).toEqual(["--timeout", "180"]);
  });
  it("roots the session in the folder the turn is given (a flow's run) before the turn, and sends nothing when it is not there", async () => {
    const turn = { agent: "atelier-nord--writer", text: "Hello", session: "flow:r1:read:r1:a1" };
    expect(await call("send", { ...turn, dir: home }, "apply")).toMatchObject({ ok: true });
    const [root, sent] = calls(home).slice(-2).map(c => c.argv);
    expect(root.slice(0, 4)).toEqual(["gateway", "call", "sessions.create", "--admin"]);
    expect(JSON.parse(root.at(-1)!)).toEqual({ key: "agent:atelier-nord--writer:flow:r1:read:r1:a1", agentId: "atelier-nord--writer", cwd: home });
    expect(sent[0]).toBe("agent");
    const n = calls(home).length;
    expect(await call("send", { ...turn, dir: join(home, "gone") }, "apply")).toMatchObject({ ok: false, error: expect.stringContaining("no such file or directory") });
    expect(calls(home).slice(n).some(c => c.argv[0] === "agent")).toBe(false);
    expect(AM.default.validate({ agent: "main", text: "x", dir: home })).toHaveLength(1);
  });
  it("passes --timeout and the session key; exit 75 says the agents it waits for still run", async () => {
    const r = await call("send", { agent: "atelier-nord--writer", text: "Hello", session: "alta-thread-th-abc123def456", timeoutMs: 60000 }, "apply");
    expect(r).toMatchObject({ ok: true });
    const c = calls(home).filter(x => x.argv[0] === "agent").at(-1)!;
    expect(c.argv).toEqual(["agent", "--agent", "atelier-nord--writer", "--session-key", "alta-thread-th-abc123def456", "--timeout", "60", "--message-file", "-", "--json"]);
    process.env.FAKE_OPENCLAW_AGENT_EXIT = "75";
    try { expect(await call("send", { agent: "main", text: "Hello" }, "apply")).toMatchObject({ ok: false, running: true, reply: "still working" }); }
    finally { delete process.env.FAKE_OPENCLAW_AGENT_EXIT; }
  });
});

describe("a space's Telegram group (channel.group)", () => {
  const bind = (args: any) => ({ kind: "channel", provider: "telegram", args });
  it("with no chat id and no bot token kept by Alta, the card says to connect the bot in the card; nothing written", async () => {
    const card = await call("bind", bind({ group: "atelier-nord--main", agent: "atelier-nord--lead" }), "plan");
    expect(card.blocked.en).toMatch(/does not keep the bot's token/);
    expect(card.blocked.fr).toMatch(/ne garde pas le jeton du bot/);
    expect((await call("bind", bind({ group: "atelier-nord--main", agent: "atelier-nord--lead" }), "apply")).ok).toBe(false);
  });
  it("several groups on one bot: each group's binding, the adapter's map; a topic routed to its own agent; undo puts it back", async () => {
    const a = bind({ group: "atelier-nord--main", agent: "atelier-nord--lead", chat: "-1001234567890" });
    expect((await call("bind", a, "plan")).blocked).toBeUndefined();
    const r1 = await call("bind", a, "apply");
    expect(r1).toMatchObject({ ok: true, chat: "-1001234567890" });
    const r2 = await call("bind", bind({ group: "maison-lune--main", agent: "maison-lune--lead", chat: "-1009876543210" }), "apply");
    expect(r2.ok).toBe(true);
    const cfg = config();
    expect(cfg["channels.telegram.groups.-1001234567890"]).toEqual({ requireMention: false });
    expect(cfg.bindings.map((b: any) => [b.agentId, b.match.peer.id])).toEqual([["atelier-nord--lead", "-1001234567890"], ["maison-lune--lead", "-1009876543210"]]);
    const map = join(home, ".openclaw", "alta-groups.json");
    expect(statSync(map).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(map, "utf8"))["atelier-nord--main"]).toEqual({ chat: "-1001234567890", senders: [], agent: "atelier-nord--lead" });
    // the chat id kept: a later step names the group alone
    expect((await call("bind", bind({ group: "atelier-nord--main", agent: "atelier-nord--lead" }), "check")).ok).toBe(true);
    // another agent never takes a group routed by hand
    const taken = await call("bind", bind({ group: "x--main", agent: "x--lead", chat: "-1009876543210" }), "plan");
    expect(taken.blocked).toBeDefined();
    const t = await call("bind", bind({ group: "atelier-nord--writing", agent: "atelier-nord--writer", chat: "-1001234567890", topic: "42" }), "apply");
    expect(t.ok).toBe(true);
    expect(config()["channels.telegram.groups.-1001234567890.topics.42.agentId"]).toBe("atelier-nord--writer");
    expect((await call("bind", { ...bind({ group: "maison-lune--main", agent: "maison-lune--lead", chat: "-1009876543210" }), result: r2 }, "undo")).ok).toBe(true);
    expect(config().bindings.map((b: any) => b.agentId)).toEqual(["atelier-nord--lead"]);
    expect(config()["channels.telegram.groups.-1009876543210"] ?? null).toBeNull();
  });
});

describe("the agents of a space and the runtime's session tools (alta-runtime §2.2a)", () => {
  it("no manifest declares a separation: OpenClaw's has no such field, nor a machine-wide setting to change", () => {
    const m = JSON.parse(readFileSync(join(ROOT, "runtimes/openclaw/runtime.json"), "utf8"));
    expect(m.separation).toBeUndefined();
    expect(m.settings).not.toContain("tools.sessions.visibility");
    expect(checkRuntime(m)).toEqual([]);
    // The field is not part of the format any more: a manifest that holds it is refused.
    expect(checkRuntime({ ...m, separation: { deny: ["group:sessions"] } }).map(p => [p.id, p.at])).toEqual([["runtime.unknown-key", "separation"]]);
    const hermes = JSON.parse(readFileSync(join(ROOT, "runtimes/hermes/runtime.json"), "utf8"));
    expect(hermes.separation).toBeUndefined();
  });
  it("the plan of an instance of a space other than default: no runtime-wide step, no words about the session tools, a plain agent proof", () => {
    const c = chartAt(join(ROOT, "runtimes/conformance/hello/chart.json"));
    const plan = (space?: string, runtime = "openclaw") => installPlan(c, { runtime, ...(space ? { space } : {}) });
    const s = plan(SPACE).install.steps as any[];
    expect(s.some(x => String(x.run?.do).startsWith("runtime.config") || /separate/.test(x.id))).toBe(false);
    const agent = s.find(x => x.run?.do === "agent.create");
    expect(agent.check).toEqual({ type: "agent", id: `${SPACE}--hello` });
    expect((plan(SPACE).remove.steps as any[]).some(x => /separate/.test(x.id) || String(x.run?.do).startsWith("runtime.config"))).toBe(false);
    for (const p of [plan(SPACE), plan("default"), plan(), plan(SPACE, "hermes")]) {
      const st = (p.install.steps as any[]).find(x => x.run?.do === "agent.create");
      expect(st.hint).toBeUndefined();
      expect(JSON.stringify(p)).not.toMatch(/session tools|outils de session|group:sessions|sessions\.visibility|"apart"/);
    }
  });
  it("the check agent takes no apart field any more", () => {
    expect(checkProblems("p", { type: "agent", id: "atelier-nord--writer" })).toEqual([]);
  });
  it("the check agent { server } is declared with a server's runtime name", () => {
    expect(checkProblems("p", { type: "agent", id: "atelier-nord--writer", server: "alta-3f9a0c71e2" })).toEqual([]);
    expect(checkProblems("p", { type: "agent", id: "w", server: "x".repeat(31) })).toHaveLength(1);
  });
});

describe("a server of the space: its owner label says share (alta-runtime §3.2)", () => {
  const http = { url: "https://posts.example/mcp", transport: "streamable-http", headers: {} };
  const name = `${SPACE}--posts`;
  const label = (chart: string, share: boolean, space = SPACE) => ({ chart, revision: 1, space, ...(share ? { share: "space" } : {}) });
  const set = (chart: string, owner: any, state?: "off") => call("mcp.set", { chart, server: "posts", owner, name, http, secrets: [], ...(state ? { state } : {}) }, "apply");
  const record = () => JSON.parse(readFileSync(join(home, ".openclaw/alta-mcp.json"), "utf8"));
  it("is kept with the space's label; another chart without it, or of another space, leaves it; any instance of the space with it takes it away", async () => {
    expect((await set("space-lead", label("space-lead", true))).ok).toBe(true);
    expect(record()[name]).toMatchObject({ chart: "space-lead", space: SPACE, share: "space" });
    // A chart's own label (no share) never takes a server of the space away
    expect(await set("posts-desk", label("posts-desk", false), "off")).toMatchObject({ ok: true, kept: true });
    // Nor the label of another space
    expect(await set("posts-desk", label("posts-desk", true, "atelier-sud"), "off")).toMatchObject({ ok: true, kept: true });
    expect(config()["mcp.servers"][name]).toBeDefined();
    // The last instance of the space, whichever registered it
    expect(await set("posts-desk", label("posts-desk", true), "off")).toMatchObject({ ok: true, server: name });
    expect(config()["mcp.servers"]?.[name]).toBeUndefined();
    expect(record()[name]).toBeUndefined();
  });
});

it("nothing here touched a real OpenClaw home", () => {
  expect(existsSync(join(home, ".openclaw"))).toBe(true);
  expect(calls(home).every(c => c.bin === "openclaw")).toBe(true);
});

describe("the steps of an instance of a space reach OpenClaw with their space (RFC 0020 §5, §8)", () => {
  it("each executor takes `space` (a channel step `talk` too): the runtime names come from the verb's input", async () => {
    const v = (verb: string, step: any, extra: any = {}) => call(verb, { ...extra, step }, "validate");
    expect(await v("agent.render", { do: "agent.create", args: { agent: "writer", chart: "posts", space: SPACE } })).toEqual([]);
    expect(await v("agent.remove", { do: "agent.archive", args: { agent: "writer", chart: "posts", space: SPACE } }, { agent: `${SPACE}--writer` })).toEqual([]);
    expect(await v("agent.remove", { do: "agent.archive", args: { agent: "writer", chart: "posts", space: SPACE } }, { agent: "writer" })).toEqual([`agent: writer is not the agent of ${SPACE}`]);
    expect(await v("mcp.set", { do: "mcp.add", args: { server: "linear", chart: "posts", space: SPACE } })).toEqual([]);
    expect(await v("mcp.set", { do: "mcp.remove", args: { server: "linear", chart: "posts", space: SPACE } })).toEqual([]);
    expect(await v("agent.render", { do: "skill.install", args: { ref: "@alta/tone", chart: "posts", space: SPACE } })).toEqual([]);
    expect(await v("bind", { do: "channel.connect", args: { channel: "telegram", space: SPACE, talk: "main" } })).toEqual([]);
    expect(await v("bind", { do: "channel.pair-approve", args: { channel: "telegram", code: "AB12", space: SPACE, talk: "main" } })).toEqual([]);
    expect(await v("bind", { do: "channel.connect", args: { channel: "telegram", talk: "main" } })).toEqual(["talk: given with space"]);
    expect(await v("bind", { do: "channel.connect", args: { channel: "telegram", space: "Not--One" } })).toEqual(["space: a space id"]);
    expect(await v("agent.render", { do: "agent.create", args: { agent: "writer", talk: "main", space: SPACE } })).toEqual(["unknown argument talk"]);
  });

  it("agent.archive of a space archives `<space>--<agent>`, never the agent of default with the same id", async () => {
    const created = input("posts", "archived", ["archived"], { allow: ["fs.read"], deny: [] });
    expect(await call("agent.render", created, "apply")).toMatchObject({ ok: true });
    const r = await call("agent.remove", { chart: "posts", agent: `${SPACE}--archived`, step: { do: "agent.archive", args: { agent: "archived", chart: "posts", space: SPACE } } }, "apply");
    expect(r).toMatchObject({ ok: true });
    const listed = JSON.parse(fake(["agents", "list", "--json"]).stdout).map((a: any) => a.id);
    expect(listed).not.toContain(`${SPACE}--archived`);
  });

  it("the check channel { group } passes once the adapter's map holds the group, never with the chat id in its detail", async () => {
    const CH = await import("../runtimes/openclaw/checks/channel.mjs" as any);
    const { writeFileSync } = await import("node:fs");
    const env = { openclaw: FAKE };
    expect(fake(["channels", "add", "--channel", "telegram", "--token", "123:abc"]).status).toBe(0);
    CH.forget();
    expect((await CH.default({ id: "telegram" }, env)).status).toBe("pass");
    const before = await CH.default({ id: "telegram", group: `${SPACE}--side` }, env);
    expect(before.status).toBe("fail");
    const map = join(home, ".openclaw/alta-groups.json");
    writeFileSync(map, JSON.stringify({ ...JSON.parse(readFileSync(map, "utf8")), [`${SPACE}--side`]: { chat: "-1001234567890", agent: `${SPACE}--writer` } }));
    CH.forget();
    const after = await CH.default({ id: "telegram", group: `${SPACE}--side` }, env);
    expect(after.status).toBe("pass");
    expect(after.detail).not.toContain("-1001234567890");
  });
});
