// The executors and checks Agent Charts add (docs/standards/alta-chart-extensions-0.2.md §19): agent.create, agent.archive,
// service.restart, model.pull, signin.refresh, runtime.recover, and the checks agent, chart, service { id }, automation
// { ranWithinHours } (read from the runtime's observe). Everything runs in a temporary home with the fakes of tests/fakes: `plan` only reads, `run`
// launches the exact argv, the proof passes afterwards, and what is replaced goes to the archive.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { writeShape } from "./helpers/charts";

const home = mkdtempSync(join(tmpdir(), "world-exec-charts-"));
const env0 = sandboxEnv(home);
Object.assign(process.env, env0, { ALTA_BIN_PATH: `${env0.ALTA_BIN_PATH}:${join(env0.ALTA_BIN_PATH, "..", "ollama")}` });
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { restartArgv } = await import("../server/exec/service-restart.mjs" as any);
const { observe } = await import("../server/runtimes/index.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false, repair: false };
const engine = () => createEngine({ caps, host: mac });
const check = async (c: any, extra: any = {}) => (await runCheck(c, { home, openclaw: process.env.ALTA_OPENCLAW, ...extra })).status;
const status = async (p: Promise<unknown>) => { try { await p; return 200; } catch (e: any) { return e.status; } };
const state = join(home, ".local/state/alta");

/** An installed chart in the test home: its folder and its release record. */
function install(id: string, chart: any, files: Record<string, string>, release: any = {}) {
  const folder = join(home, "charts-src", id);
  for (const [p, text] of Object.entries(files)) { mkdirSync(join(folder, p, ".."), { recursive: true }); writeFileSync(join(folder, p), text); }
  writeShape(folder, chart);
  mkdirSync(join(state, "charts", id), { recursive: true });
  writeFileSync(join(state, "charts", id, "release.json"), JSON.stringify({ chart: id, version: chart.version, digest: "0".repeat(64), values: {}, installedAt: "2026-12-01T00:00:00Z", conditions: {}, folder, ...release }));
}

const WRITER = {
  schema: "alta.chart/engine", id: "writing-desk", version: "1.2.0", kind: "agent",
  agents: [{ id: "writer", name: { en: "Writer", fr: "Plume" }, files: ["AGENTS.md", "SOUL.md"], model: { from: "$model" },
    permissions: { tools: { allow: ["fs.read", "fs.write"], deny: ["shell.run"] } } }],
};

beforeEach(() => { for (const f of [".fake-openclaw-agents.json", ".fake-openclaw-config.json", ".fake-ollama.json", ".fake-launchctl.json"]) rmSync(join(home, f), { force: true }); });

describe("part { id, inputs }", () => {
  it("passes only when the part's marker keeps the inputs it is asked for, in the engine's words", async () => {
    mkdirSync(join(state, "steps"), { recursive: true });
    const mark = (inputs?: object) => writeFileSync(join(state, "steps", "agents.json"), JSON.stringify({ part: "agents", status: "ok", at: "2026-12-08T10:00:00+01:00", ...(inputs ? { inputs } : {}) }));
    const env = { home };
    mark({ channel: "none" });
    // The provider inbox is the engine's "none", as the run passes it to alta-step.
    expect((await runCheck({ type: "part", id: "agents", inputs: { channel: "inbox" } }, env)).status).toBe("pass");
    expect((await runCheck({ type: "part", id: "agents", inputs: { channel: "none" } }, env)).status).toBe("pass");
    expect((await runCheck({ type: "part", id: "agents" }, env)).status).toBe("pass");
    const r = await runCheck({ type: "part", id: "agents", inputs: { channel: "telegram" } }, env);
    expect(r).toMatchObject({ status: "fail" });
    expect(r.detail).toBe("the part agents was applied with channel none, now telegram");
    // A marker written before it kept its inputs: to apply again.
    mark();
    expect(await runCheck({ type: "part", id: "agents", inputs: { channel: "inbox" } }, env)).toMatchObject({ status: "fail", detail: "the part agents was applied before its channel was kept, now none" });
    rmSync(join(state, "steps", "agents.json"));
    expect((await runCheck({ type: "part", id: "agents", inputs: { channel: "inbox" } }, env)).status).toBe("fail");
  });
});

describe("all { of }", () => {
  it("passes when each passes; fails with the first that fails, named, with its reason and message", async () => {
    mkdirSync(join(state, "steps"), { recursive: true });
    writeFileSync(join(state, "steps", "machine.json"), JSON.stringify({ part: "machine", status: "ok" }));
    const env = { home };
    expect((await runCheck({ type: "all", of: [{ type: "part", id: "machine" }] }, env)).status).toBe("pass");
    const r = await runCheck({ type: "all", of: [{ type: "part", id: "machine" }, { type: "bin", name: "no-such-program-x" }, { type: "part", id: "map" }] }, env);
    expect(r.status).toBe("fail");
    expect(r.reason).toBe("not-installed");
    expect(r.detail).toMatch(/^of\[1\] bin: no-such-program-x is not installed/);
    const n = await runCheck({ type: "all", of: [{ type: "all", of: [{ type: "part", id: "machine" }] }] }, env);
    expect(n.status).toBe("unverifiable");
    expect(n.detail).toMatch(/^of\[0\] all: no all inside all/);
  });
});

describe("agent.create and agent.archive", () => {
  it("bad arguments are refused before any program runs", async () => {
    const n = calls(home).length;
    for (const [id, args] of [
      ["agent.create", { agent: "main", chart: "writing-desk" }],
      ["agent.create", { agent: "Writer", chart: "writing-desk" }],
      ["agent.create", { agent: "writer", chart: "../x" }],
      ["agent.archive", { agent: "writer", extra: 1 }],
    ] as [string, any][]) expect(await status(engine().plan(id, args)), `${id} ${JSON.stringify(args)}`).toBe(400);
    expect(calls(home).length).toBe(n);
  });

  it("creates the agent from the installed chart, renders its files, and archives on undo", async () => {
    install("writing-desk", WRITER, { "agents/writer/AGENTS.md": "Home is {{home}}. Owner: {{owner_display}}.\n", "agents/writer/SOUL.md": "Calm.\n" },
      { bindings: { mind: "claude" }, render: { owner_display: "Sam" } });
    const old = join(home, ".openclaw/workspace-writer");
    mkdirSync(old, { recursive: true }); writeFileSync(join(old, "NOTES.md"), "mine\n");
    expect(await check({ type: "agent", id: "writer" })).toBe("fail");

    const e = engine();
    const n0 = calls(home).length;
    const p = await e.plan("agent.create", { chart: "writing-desk", agent: "writer" });
    expect([...new Set(calls(home).slice(n0).map(c => `${c.bin} ${c.argv.slice(0, 2).join(" ")}`))]).toEqual(["openclaw models status", "openclaw agents list"]);
    expect(p.card.title.en).toBe("Create the agent Writer");
    expect(p.card.undo.how).toBe("archive");
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");

    const ran = calls(home).slice(n0).filter(c => c.bin === "openclaw").map(c => c.argv);
    expect(ran).toContainEqual(["agents", "add", "writer", "--workspace", join(home, ".openclaw/workspace-writer"), "--model", "anthropic/claude-opus-5-6", "--non-interactive", "--json"]);
    expect(ran).toContainEqual(["agents", "set-identity", "--agent", "writer", "--name", "Writer", "--json"]);
    const tools = JSON.parse(ran.find(x => x[2] === "agents.entries.writer.tools")![3]);
    expect(tools).toMatchObject({ allow: ["read", "write"], deny: expect.arrayContaining(["edit", "exec", "browser", "message"]), fs: { workspaceOnly: true }, agentToAgent: { send: [] } });
    expect(ran).toContainEqual(["config", "set", "agents.entries.writer.subagents", JSON.stringify({ allowAgents: ["writer"] }), "--strict-json"]);
    const text = readFileSync(join(home, ".openclaw/workspace-writer/AGENTS.md"), "utf8");
    expect(text).toBe(`Home is ${home}. Owner: Sam.\n\nCalm.\n`);
    expect(existsSync(join(home, ".openclaw/workspace-writer/NOTES.md"))).toBe(false);
    const archive = join(home, ".local/share/archive");
    const kept = readdirSync(archive).flatMap(d => readdirSync(join(archive, d, "openclaw")).map(f => join(archive, d, "openclaw", f)));
    expect(kept.some(k => existsSync(join(k, "NOTES.md")))).toBe(true);
    expect(await check({ type: "agent", id: "writer" })).toBe("pass");

    const u = await e.undo(r.id, { wait: true });
    expect(u.state).toBe("ok");
    expect(existsSync(join(home, ".openclaw/workspace-writer"))).toBe(false);
    expect(await check({ type: "agent", id: "writer" })).toBe("fail");
  });

  it("an agent already there keeps what it wrote: only the chart's own files and skills that change go to the archive", async () => {
    const skill = (id: string) => ({ slug: id, path: `skills/${id}` });
    // A text of the chart written as it is, beside the instructions (the engine's extension).
    const beside = (file: string) => ({ beside: file });
    const chart = (files: any[], skills: string[]) => ({ ...WRITER, skills: skills.map(skill), agents: [{ ...WRITER.agents[0], files, skills }] });
    const SKILL = (id: string) => `---\nname: ${id}\ndescription: ${id}.\n---\n${id}\n`;
    const make = async () => { const e = engine(), p = await e.plan("agent.create", { chart: "writing-desk", agent: "writer" }); expect((await e.run(p.planId, { agree: true, wait: true })).state).toBe("ok"); return p.card; };
    const ws = join(home, ".openclaw/workspace-writer"), at = (f: string) => join(ws, f), text = (f: string) => readFileSync(at(f), "utf8");
    const archived = () => { const a = join(home, ".local/share/archive"); return readdirSync(a).flatMap(d => readdirSync(join(a, d, "openclaw")).filter(f => f.startsWith("workspace-writer.")).map(f => join(a, d, "openclaw", f))); };
    const texts = { "agents/writer/AGENTS.md": "one\n", "agents/writer/SOUL.md": "Calm.\n", "agents/writer/TOOLS.md": "old tools\n", "plugins/own/skills/plan/SKILL.md": SKILL("plan"), "plugins/own/skills/count/SKILL.md": SKILL("count") };
    install("writing-desk", chart(["AGENTS.md", beside("SOUL.md"), beside("TOOLS.md")], ["plan", "count"]), texts, { values: { model: "anthropic/claude-sonnet-4-6" } });
    await make();
    writeFileSync(at("MEMORY.md"), "No nuts.\n");
    mkdirSync(at("memory")); writeFileSync(at("memory/2026-12-24.md"), "Booked the train.\n");
    mkdirSync(at("skills/own")); writeFileSync(at("skills/own/SKILL.md"), "its own\n");
    // The same again: nothing moves.
    const before = archived();
    await make();
    expect(archived()).toEqual(before);
    // A new revision: a text changed, a file and a skill gone; the agent put a link where a text of the chart goes.
    const outside = join(home, "owner.txt"); writeFileSync(outside, "the owner's\n");
    rmSync(at("SOUL.md")); symlinkSync(outside, at("SOUL.md"));
    const { "plugins/own/skills/count/SKILL.md": _, ...still } = texts;
    rmSync(join(home, "charts-src/writing-desk/plugins/own/skills/count"), { recursive: true });
    install("writing-desk", chart(["AGENTS.md", beside("SOUL.md")], ["plan"]), { ...still, "agents/writer/AGENTS.md": "two\n" }, { revision: 2, values: { model: "anthropic/claude-sonnet-4-6" } });
    const card = await make();
    expect(card.body.en).toContain("What the agent wrote there, its memory and its notes, stays");
    expect([text("MEMORY.md"), text("memory/2026-12-24.md"), text("skills/own/SKILL.md")]).toEqual(["No nuts.\n", "Booked the train.\n", "its own\n"]);
    expect([text("AGENTS.md"), text("SOUL.md"), text("skills/plan/SKILL.md")]).toEqual(["two\n", "Calm.\n", SKILL("plan")]);
    expect(readFileSync(outside, "utf8")).toBe("the owner's\n");
    expect([existsSync(at("TOOLS.md")), existsSync(at("skills/count"))]).toEqual([false, false]);
    const kept = archived().filter(f => !before.includes(f));
    expect(kept).toHaveLength(1);
    expect(readdirSync(kept[0]).sort()).toEqual(["AGENTS.md", "SOUL.md", "TOOLS.md", "skills"]);
    expect(readdirSync(join(kept[0], "skills"))).toEqual(["count"]);
    expect(readFileSync(join(kept[0], "AGENTS.md"), "utf8")).toBe("one\n");
  });

  it("an agent whose limits OpenClaw refuses does not stay with OpenClaw's own default tools", async () => {
    install("writing-desk", WRITER, { "agents/writer/AGENTS.md": "x\n", "agents/writer/SOUL.md": "Calm.\n" }, { values: { model: "anthropic/claude-sonnet-4-6" } });
    const e = engine();
    process.env.FAKE_OPENCLAW_FAIL = "config";
    try {
      const p = await e.plan("agent.create", { chart: "writing-desk", agent: "writer" });
      expect((await e.run(p.planId, { agree: true, wait: true })).state).toBe("failed");
    } finally { delete process.env.FAKE_OPENCLAW_FAIL; }
    expect(await check({ type: "agent", id: "writer" })).toBe("fail");
    // tried again, it is made with them
    const p = await e.plan("agent.create", { chart: "writing-desk", agent: "writer" });
    expect((await e.run(p.planId, { agree: true, wait: true })).state).toBe("ok");
    expect(await check({ type: "agent", id: "writer" })).toBe("pass");
  });
  it("is blocked when the chart is not installed", async () => {
    const p = await engine().plan("agent.create", { chart: "not-here", agent: "writer" });
    expect(p.card.blocked.en).toMatch(/not installed/);
  });

  it("agent.archive moves the workspace away and removes the agent", async () => {
    install("writing-desk", WRITER, { "agents/writer/AGENTS.md": "x\n", "agents/writer/SOUL.md": "y\n" });
    const e = engine();
    const c = await e.run((await e.plan("agent.create", { chart: "writing-desk", agent: "writer" })).planId, { agree: true, wait: true });
    expect(c.state).toBe("ok");
    const a = await e.run((await e.plan("agent.archive", { chart: "writing-desk", agent: "writer" })).planId, { agree: true, wait: true });
    expect(a.state).toBe("ok");
    expect(await check({ type: "agent", id: "writer" })).toBe("fail");
    expect(existsSync(join(home, ".openclaw/workspace-writer"))).toBe(false);
  });
});

describe("service.restart and the check service { id }", () => {
  it("restarts only a registered service, with its own label", async () => {
    expect(restartArgv("ai.altasystem.voice", "darwin").args.slice(0, 2)).toEqual(["kickstart", "-k"]);
    expect(restartArgv("alta-voice.service", "linux")).toEqual({ program: "systemctl", args: ["--user", "restart", "alta-voice.service"] });
    expect(restartArgv("bad label; rm", "darwin")).toBeNull();

    const p0 = await engine().plan("service.restart", { id: "voice" });
    expect(p0.card.blocked.en).toMatch(/no service voice/);
    expect(await check({ type: "service", id: "voice" })).toBe("fail");

    mkdirSync(join(state, "services"), { recursive: true });
    writeFileSync(join(state, "services", "voice.json"), JSON.stringify({ id: "voice", owner: "local-voice", label: { macos: "ai.altasystem.voice", linux: "alta-voice.service" }, since: "2026-12-01" }));
    expect(await check({ type: "service", id: "voice" })).toBe("pass");
    const e = engine();
    const n0 = calls(home).length;
    const r = await e.run((await e.plan("service.restart", { id: "voice" })).planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");
    const ran = calls(home).slice(n0).filter(c => c.bin === "launchctl" || c.bin === "systemctl");
    expect(ran).toHaveLength(1);
    expect(ran[0].argv.at(-1)).toMatch(process.platform === "darwin" ? /^gui\/\d+\/ai\.altasystem\.voice$/ : /^alta-voice\.service$/);
  });
});

describe("the check service { id } by the protocol the registry names", () => {
  const listen = async (onConnection: (sock: import("node:net").Socket) => void) => {
    const { createServer } = await import("node:net");
    const srv = createServer(onConnection);
    await new Promise<void>(r => srv.listen(0, "127.0.0.1", r));
    return { srv, port: (srv.address() as import("node:net").AddressInfo).port };
  };
  const register = (id: string, more: object) => {
    mkdirSync(join(state, "services"), { recursive: true });
    writeFileSync(join(state, "services", `${id}.json`), JSON.stringify({ id, owner: "queue-chart", label: { macos: `ai.altasystem.${id}` }, since: "2026-12-01", ...more }));
  };
  it("tcp: a service that does not speak HTTP passes on a plain connection, and receives no byte", async () => {
    const got: Buffer[] = [];
    // Like a Redis-protocol queue: it never answers HTTP, it closes on a request it does not understand.
    const { srv, port } = await listen(sock => { sock.on("data", d => { got.push(d); sock.destroy(); }); sock.on("error", () => {}); });
    try {
      register("queue", { port, protocol: "tcp" });
      const r = await runCheck({ type: "service", id: "queue" }, { home });
      expect(r).toMatchObject({ status: "pass", detail: `127.0.0.1:${port} accepts a connection` });
      await new Promise(r => setTimeout(r, 50));
      expect(Buffer.concat(got).length).toBe(0);
      // the same service checked by HTTP fails: this is why the protocol is declared
      register("queue", { port, protocol: "http" });
      expect(await check({ type: "service", id: "queue" })).toBe("fail");
    } finally { srv.close(); }
    register("queue", { port, protocol: "tcp" });
    expect(await check({ type: "service", id: "queue" })).toBe("fail");
  });
  it("http (also when the registry names no protocol): an HTTP status under 500", async () => {
    const { createServer } = await import("node:http");
    const srv = createServer((_q, res) => { res.statusCode = 404; res.end(); });
    await new Promise<void>(r => srv.listen(0, "127.0.0.1", r));
    const port = (srv.address() as import("node:net").AddressInfo).port;
    try {
      register("web", { port });
      expect(await check({ type: "service", id: "web" })).toBe("pass");
      register("web", { port, protocol: "http" });
      expect(await check({ type: "service", id: "web" })).toBe("pass");
    } finally { srv.close(); }
  });
});

describe("model.pull", () => {
  it("pulls with Ollama as a job, then the model is listed", async () => {
    expect(await status(engine().plan("model.pull", { model: "Bad Model" }))).toBe(400);
    const e = engine();
    const p = await e.plan("model.pull", { model: "llama3.2:3b" });
    expect(p.card.command).toBe("ollama pull llama3.2:3b");
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");
    expect(JSON.parse(readFileSync(join(home, ".fake-ollama.json"), "utf8"))).toEqual(["llama3.2:3b"]);
    const p2 = await engine().plan("model.pull", { model: "llama3.2:3b" });
    expect(p2.card.already).toBeTruthy();
  });
  it("a download that stays slow is stopped and started again, on a new connection", async () => {
    Object.assign(process.env, { FAKE_OLLAMA_SLOW: "2", ALTA_PULL_SLOW_AFTER: "0.1" });
    try {
      const { pullModel, rateOf } = await import("../server/exec/model-pull.mjs" as any);
      expect(["9% 1.2 MB/s", "9% 250 KB/s", "9%", "9% 0 B/s"].map(rateOf)).toEqual([1200, 250, null, 0]);
      const said: string[] = [], n0 = calls(home).length;
      const r = await pullModel("slow:1b", { log: (l: string) => said.push(l), onLine: () => {} });
      expect(r.code).toBe(0);
      expect(calls(home).slice(n0).filter(c => c.argv[0] === "pull").length).toBe(3);
      expect(said).toEqual(Array(2).fill("slow:1b comes slowly (250 KB/s): new connection, what is downloaded is kept"));
    } finally { delete process.env.FAKE_OLLAMA_SLOW; delete process.env.ALTA_PULL_SLOW_AFTER; }
  });
});

describe("signin.refresh", () => {
  it("runs the tool's own refresh command; a tool without one is refused", async () => {
    expect(await status(engine().plan("signin.refresh", { tool: "claude" }))).toBe(400);
    writeFileSync(join(home, ".fake-alta-signin-practice-login"), "signed in\n");
    const e = engine();
    const n0 = calls(home).length;
    const r = await e.run((await e.plan("signin.refresh", { tool: "practice" })).planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");
    expect(calls(home).slice(n0).map(c => [c.bin, c.argv])).toContainEqual(["alta-signin-practice", ["refresh"]]);
  });
});

describe("runtime.recover", () => {
  it("runs the engine's pulse.py gateway-recover", async () => {
    const e = engine();
    const n0 = calls(home).length;
    const r = await e.run((await e.plan("runtime.recover", {})).planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");
    const py = calls(home).slice(n0).find(c => c.bin === "python3.13");
    expect(py?.argv.at(-1)).toBe("gateway-recover");
    expect(py?.argv[0]).toMatch(/engine\/scripts\/run\/pulse\.py$/);
  });
});

describe("the checks chart and automation { ranWithinHours }", () => {
  it("chart reads the release record and its version range", async () => {
    install("writing-desk", WRITER, {});
    expect(await check({ type: "chart", id: "writing-desk" })).toBe("pass");
    expect(await check({ type: "chart", id: "writing-desk", version: "^1.0.0" })).toBe("pass");
    expect(await check({ type: "chart", id: "writing-desk", version: ">=2.0.0" })).toBe("fail");
    expect(await check({ type: "chart", id: "other-chart" })).toBe("fail");
  });
  // The check reads the verb observe through the dispatcher (alta-runtime §3.2): the fake OpenClaw's cron here, a
  // chart bound to a runtime without the verb there. What the runtime cannot tell is unverifiable, never pass or fail.
  const cron = join(home, ".fake-openclaw-cron.json");
  const jobs = (xs: any[]) => { writeFileSync(cron, JSON.stringify(xs)); };
  const ago = (h: number) => ({ lastRunStatus: "ok", lastRunAtMs: Date.now() - h * 3600e3 });
  it("automation reads the runtime's observe: its key, its state, lastRun.at", async () => {
    try {
      jobs([{ id: "a1-brief", declarationKey: "alta:brief:morning", name: "Morning brief", enabled: true, state: ago(3) },
        { id: "a2-sun", declarationKey: "sunrise.daily", name: "Sunrise", enabled: false },
        { id: "a3-new", declarationKey: "alta:agent-reviewer:daily", name: "Reviewer · daily review", enabled: true, state: { nextRunAtMs: Date.now() + 5 * 3600e3 } },
        { id: "a4-late", declarationKey: "late.daily", name: "Late", enabled: true, state: { nextRunAtMs: Date.now() - 3600e3 } }]);
      expect(await check({ type: "automation", key: "alta:brief:morning", ranWithinHours: 6 })).toBe("pass");
      expect(await check({ type: "automation", key: "brief", ranWithinHours: 6 }), "a word of the key").toBe("pass");
      expect(await check({ type: "automation", key: "brief", ranWithinHours: 2 })).toBe("fail");
      expect(await check({ type: "automation", key: "brief", enabled: true })).toBe("pass");
      expect(await check({ type: "automation", key: "sunrise.daily", enabled: true })).toBe("fail");
      expect(await check({ type: "automation", key: "sunrise.daily", enabled: false })).toBe("pass");
      expect(await check({ type: "automation", key: "sunrise.daily", ranWithinHours: 24 }), "never ran").toBe("fail");
      expect(await check({ type: "automation", key: "alta:agent-reviewer:daily", ranWithinHours: 26 }), "not run yet, first run ahead: not late").toBe("pass");
      expect(await check({ type: "automation", key: "alta:agent-reviewer:daily", ranWithinHours: 2 }), "first run beyond the window").toBe("fail");
      expect(await check({ type: "automation", key: "late.daily", ranWithinHours: 26 }), "first run past and not run").toBe("fail");
      expect(await check({ type: "automation", key: "Morning brief" }), "the name is not read: observe has none").toBe("fail");
      expect(await check({ type: "automation", key: "nightly" }), "not listed: not there").toBe("fail");
    } finally { rmSync(cron, { force: true }); }
  });
  it("automation is unverifiable when the runtime cannot tell (a list or a state \"unknown\")", async () => {
    try {
      jobs([{ name: "no id, no key" }]); // OpenClaw's list is not one the adapter can name: automations "unknown"
      const r = await runCheck({ type: "automation", key: "brief", ranWithinHours: 6 }, { home });
      expect(r).toEqual({ status: "unverifiable", detail: "the runtime cannot tell its automations" });
      jobs([{ id: "a1-brief", declarationKey: "brief", name: "Morning brief", state: ago(1) }]); // no `enabled`: state "unknown"
      expect(await check({ type: "automation", key: "brief", enabled: true })).toBe("unverifiable");
      expect(await check({ type: "automation", key: "brief", ranWithinHours: 6 }), "enabled not asked: it ran").toBe("pass");
    } finally { rmSync(cron, { force: true }); }
  });
  it("automation goes through the dispatcher to the chart's bound runtime, whichever it is", async () => {
    install("writing-desk", WRITER, {}, { runtime: { id: "hermes" } });
    try {
      // Hermes holds no automation "brief" in this home: "unknown" (an adapter without observe) or a list without it.
      const { automations } = await observe("hermes");
      const r = await runCheck({ type: "automation", key: "brief", ranWithinHours: 6 }, { home, chart: "writing-desk" });
      expect(r.status).toBe(automations === "unknown" ? "unverifiable" : "fail");
    } finally { rmSync(join(state, "charts", "writing-desk"), { recursive: true, force: true }); }
  });
});

describe("channel.reconnect", () => {
  it("is in the closed list, with its file", async () => {
    expect(engine().list().find((x: any) => x.id === "channel.reconnect")).toMatchObject({ present: true });
  });
});
