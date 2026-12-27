// The adapter hermes (runtimes/hermes/, docs/standards/alta-runtime-0.1.md §3) on the fake Hermes of tests/fakes/hermes,
// every verb called through the dispatcher's call() (its input and its answer cross as JSON). A temporary home,
// ALTA_SANDBOX=1: the real Hermes is never run, its real installer never downloaded.
import { createServer } from "node:http";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { checkRuntime } from "../core/runtimes/runtime";
import { bind } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import { chartToQuests } from "../core/quests/from-chart";
import { observeConformance } from "../core/runtimes/observe";
import { chartAt } from "./helpers/charts";
import { threadsIsolation } from "../tools/cli/src/runtime";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests", "fakes", "hermes");
const home = mkdtempSync(join(tmpdir(), "world-runtimes-hermes-"));
Object.assign(process.env, sandboxEnv(home, { ALTA_HERMES: join(FAKES, "hermes"), ALTA_HERMES_INSTALLER: join(FAKES, "install") }));
const R = await import("../server/runtimes/index.mjs" as any);
const J = await import("../server/lib/jobs.mjs" as any);
const AG = await import("../runtimes/hermes/lib/agent.mjs" as any);
const CF = await import("../runtimes/hermes/lib/config.mjs" as any);
const HH = join(home, ".hermes");
const P = join(HH, "profiles", "brief");
const call = (verb: string, input: any = {}, mode = "apply", ctx: any = {}) => R.call("hermes", verb, input, mode, ctx);
const hermesCalls = () => calls(home).filter(c => c.bin === "hermes" || c.bin === "hermes-install");
const clearCalls = () => rmSync(join(home, "calls.jsonl"), { force: true });
const cfg = (p = P) => JSON.parse(readFileSync(join(p, "config.yaml"), "utf8"));
const jobs = (p = P) => JSON.parse(readFileSync(join(p, "cron", "jobs.json"), "utf8")).jobs;
const mode = (f: string) => statSync(f).mode & 0o777;

/** Hermes installed (its stamp, as the installer writes it), its gateway on (a live pid) or off. */
function installed(gateway = true, version = "1.0.8") {
  mkdirSync(join(HH, "hermes-agent"), { recursive: true });
  writeFileSync(join(HH, "hermes-agent", "install-stamp.json"), JSON.stringify({ displayVersion: version }));
  if (gateway) writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running", served_profiles: ["default"] }));
  // the default profile (main): Hermes' own home
  writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: { default: "x", provider: "auto" } }));
}
const skillDir = mkdtempSync(join(tmpdir(), "world-hermes-skill-"));
mkdirSync(join(skillDir, "news"), { recursive: true });
writeFileSync(join(skillDir, "news", "SKILL.md"), "---\nname: news\n---\nRead the news.");

/** A RenderInput (§3), as the server builds it: Alta tools only. */
const input = (over: any = {}) => ({
  chart: "morning-brief", agent: "brief", name: { en: "Brief writer", fr: "Rédacteur du point" },
  files: [{ path: "SOUL.md", text: "You write the morning brief." }, { path: "AGENTS.md", text: "Read the news first." }, { path: "runbooks/sources.md", text: "- a\n- b" }],
  tools: { allow: ["fs.read", "fs.write", "fs.edit", "fs.patch", "web.search", "memory.use", "web.browse"], deny: ["shell.run"] },
  model: "qwen3:8b",
  skills: [{ id: "news", dir: join(skillDir, "news") }],
  automations: [{ key: "brief", title: { en: "Brief", fr: "Point" }, when: { cron: "0 7 * * *", tz: "Europe/Paris" }, text: "Write the morning brief.", optional: true }],
  ...over,
});

beforeEach(() => { rmSync(HH, { recursive: true, force: true }); clearCalls(); delete process.env.FAKE_HERMES_VERSION; delete process.env.FAKE_HERMES_REPLY; });

describe("describe and detect", () => {
  it("the dispatcher loads hermes beside openclaw; describe is the manifest, valid and JSON", async () => {
    expect([...R.adapters().keys()]).toEqual(expect.arrayContaining(["openclaw", "hermes"]));
    const m = await call("describe", {}, "check");
    expect(m).toEqual(JSON.parse(readFileSync(join(ROOT, "runtimes/hermes/runtime.json"), "utf8")));
    expect(checkRuntime(m)).toEqual([]);
    expect(m).toMatchObject({ id: "hermes", chart: "runtime-hermes", local: true });
    expect(m.capabilities).toMatchObject({ "exec.allowlist": "none", "multi-agent": "assisted", "permissions.tools": "assisted", skills: "assisted", "agent.files": "assisted" });
    expect(m.tools.always ?? []).toEqual([]);
    expect(m.tools.mcp).toBe("mcp__{server}__{tool}");
  });
  it("detect reads the install stamp and the gateway's state file: no program runs (no update check)", async () => {
    expect(await call("detect", {}, "check")).toMatchObject({ present: false });
    installed(false);
    expect(await call("detect", {}, "check")).toMatchObject({ present: true, version: "1.0.8", inRange: true, healthy: false });
    writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running" }));
    expect(await call("detect", {}, "check")).toMatchObject({ present: true, inRange: true, healthy: true });
    writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: 2 ** 22 + 7, gateway_state: "running" }));
    expect(await call("detect", {}, "check")).toMatchObject({ healthy: false });
    installed(true, "1.1.0");
    expect(await call("detect", {}, "check")).toMatchObject({ present: true, version: "1.1.0", inRange: false });
    expect(hermesCalls()).toEqual([]);
    expect(R.helpers("hermes").installed()).toBe(true);
  });
});

describe("runtime.install", () => {
  it("apply answers with a job; the pinned installer runs with its constant argv, then the gateway", async () => {
    const card = await call("runtime.install", { step: { do: "runtime.install", args: { runtime: "hermes" } } }, "plan");
    expect(card.already).toBeUndefined();
    expect(card.command).toContain("--non-interactive --skip-computer-use");
    expect(card.body.en).toMatch(/not on this machine/);
    expect(await call("runtime.install", { step: { do: "runtime.install", args: { runtime: "hermes" } } }, "validate")).toEqual([]);
    const r = await call("runtime.install", { step: { do: "runtime.install", args: { runtime: "hermes" } } }, "apply");
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, changed: true, job: expect.any(String) });
    for (let i = 0; i < 100 && J.jobState(r.job)?.running; i++) await new Promise(res => setTimeout(res, 50));
    expect(J.jobState(r.job)).toEqual({ running: false, ok: true });
    const seen = hermesCalls().map(c => `${c.bin} ${c.argv.join(" ")}`);
    expect(seen).toContain("hermes-install --non-interactive --skip-computer-use --commit a6a705983d77be85fa50121eb5f7768f4f6c321d");
    expect(seen).toContain("hermes gateway install --start-now");
    // idempotent: plan after apply says nothing to do, apply again runs nothing
    expect(await call("runtime.install", {}, "plan")).toMatchObject({ already: true, writes: [] });
    clearCalls();
    expect(await call("runtime.install", {}, "apply")).toMatchObject({ ok: true, changed: false });
    expect(hermesCalls()).toEqual([]);
    expect(await call("runtime.install", {}, "check")).toEqual({ ok: true });
  });
  it("a Mac with no git: the card says Apple's window comes first, the install waits for the tools, then goes on; the window closed is said", async () => {
    const end = async (job: string) => { for (let i = 0; i < 200 && J.jobState(job)?.running; i++) await new Promise(res => setTimeout(res, 50)); return J.jobState(job); };
    process.env.ALTA_XCODE_SELECT = join(FAKES, "../apple/xcode-select");
    try {
      const card = await call("runtime.install", {}, "plan");
      expect(card.command).toMatch(/^xcode-select --install; bash install\.sh/);
      expect(card.body.fr).toContain("outils en ligne de commande d'Apple");
      expect(card.body.fr).toContain("son icône est dans le Dock");
      process.env.FAKE_APPLE_TOOLS = "closed";
      expect(await end((await call("runtime.install", {}, "apply")).job)).toMatchObject({ ok: false, error: expect.stringMatching(/their window was closed/) });
      process.env.FAKE_APPLE_TOOLS = "none";
      expect(await end((await call("runtime.install", {}, "apply")).job)).toMatchObject({ ok: false, error: expect.stringMatching(/session must be open on its screen/) });
      expect(hermesCalls().some(c => c.bin === "hermes-install")).toBe(false);
      delete process.env.FAKE_APPLE_TOOLS;
      expect(await end((await call("runtime.install", {}, "apply")).job)).toEqual({ running: false, ok: true });
      expect(hermesCalls().some(c => c.bin === "hermes-install")).toBe(true);
    } finally { delete process.env.ALTA_XCODE_SELECT; delete process.env.FAKE_APPLE_TOOLS; }
  });
  it("the installer's download: a 429 is asked again, in the end said with what to do; a 404 is said at once", async () => {
    const { download } = await import("../runtimes/hermes/lib/install.mjs" as any);
    const answers: number[] = [];
    let asked = 0;
    const server = createServer((_req, res) => { asked++; res.statusCode = answers.shift() ?? 200; res.end("script"); });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    const url = `http://127.0.0.1:${(server.address() as any).port}/install.sh`, waits = [5, 5];
    try {
      answers.push(429, 503);
      expect(String(await download(url, { waits }))).toBe("script");
      expect(asked).toBe(3);
      answers.push(429, 429, 429);
      await expect(download(url, { waits })).rejects.toThrow(/limits downloads for now \(429\), try again in a few minutes/);
      asked = 0; answers.push(404);
      await expect(download(url, { waits })).rejects.toThrow(/the answer was 404/);
      expect(asked).toBe(1);
    } finally { server.close(); }
  });
  it("present and in range without its gateway: only the gateway, in the turn (no job)", async () => {
    installed(false);
    expect((await call("runtime.install", {}, "plan")).command).toBe("hermes gateway install --start-now");
    const r = await call("runtime.install", {}, "apply");
    expect(r).toMatchObject({ ok: true, changed: true });
    expect(r.job).toBeUndefined();
    expect(hermesCalls().some(c => c.bin === "hermes-install")).toBe(false);
  });
  it("refuses another runtime's id", async () => {
    expect(await call("runtime.install", { step: { do: "runtime.install", args: { runtime: "openclaw" } } }, "validate")).toEqual(["runtime: hermes"]);
  });
});

describe("agent.render (a RenderInput), locate and agent.remove", () => {
  it("an agent becomes a profile: SOUL.md at home, the rest in its working folder, toolsets, model, skills, a paused job; twice is once", async () => {
    installed();
    const card = await call("agent.render", input(), "plan");
    expect(card.writes).toEqual(["~/.hermes/profiles/brief/"]);
    expect(card.note.en).toMatch(/left out \(Hermes allows whole toolsets only\): web\.search$/);
    expect(card.blocked).toBeUndefined();
    expect(await call("agent.render", input(), "apply")).toEqual({ ok: true });
    expect(readFileSync(join(P, "SOUL.md"), "utf8")).toBe("You write the morning brief.");
    expect(readFileSync(join(P, "workspace", "AGENTS.md"), "utf8")).toBe("Read the news first.");
    expect(readFileSync(join(P, "workspace", "runbooks", "sources.md"), "utf8")).toContain("- a");
    expect(existsSync(join(P, "workspace", "SOUL.md"))).toBe(false);
    const c = cfg();
    expect(c.terminal.cwd).toBe(join(P, "workspace"));
    expect(c.model.default).toBe("qwen3:8b");
    // file (every fs.*), memory and session_search (memory.use), the browser are wholly allowed; web is not (web.fetch is
    // not allowed, so web.search is left out with it); terminal denied; toolsets no Alta tool maps to are off
    const off = c.agent.disabled_toolsets;
    for (const on of ["file", "memory", "session_search", "browser"]) expect(off).not.toContain(on);
    expect(off).toEqual(expect.arrayContaining(["terminal", "web", "computer_use", "code_execution", "delegation", "skills", "clarify", "todo", "discord", "connections"]));
    expect(readFileSync(join(P, "skills", "news", "SKILL.md"), "utf8")).toContain("Read the news.");
    expect(jobs()).toEqual([expect.objectContaining({ name: "alta:morning-brief:brief", enabled: false, state: "paused", schedule: expect.objectContaining({ display: "0 7 * * *" }), deliver: "local", timezone: "Europe/Paris", workdir: join(P, "workspace") })]);
    expect(JSON.parse(readFileSync(join(P, "alta-jobs.json"), "utf8"))).toEqual({ "morning-brief:brief": jobs()[0].id });
    expect(existsSync(join(HH, "alias-brief"))).toBe(false);
    expect(hermesCalls().find(c => c.argv[1] === "create")!.argv).toEqual(["profile", "create", "brief", "--no-alias", "--description", "Brief writer"]);
    // the second time: plan says nothing to do, apply runs no command, check passes
    expect(await call("agent.render", input(), "plan")).toMatchObject({ already: true, writes: [] });
    expect(await call("agent.render", input(), "check")).toEqual({ ok: true });
    clearCalls();
    expect(await call("agent.render", input(), "apply")).toEqual({ ok: true });
    expect(hermesCalls()).toEqual([]);
    expect(jobs()).toHaveLength(1);
    expect(await call("check", { type: "agent", id: "brief" }, "check")).toMatchObject({ status: "pass" });
    expect(await call("check", { type: "skill", name: "news", agent: "brief" }, "check")).toMatchObject({ status: "pass" });
    expect(await call("check", { type: "automation", key: "brief", chart: "morning-brief", agent: "brief", enabled: false }, "check")).toMatchObject({ status: "pass" });
  });
  it("a change: the old file goes to the archive, the job is edited (never doubled), the toolsets follow", async () => {
    installed();
    await call("agent.render", input(), "apply");
    clearCalls();
    const next = input({ files: [{ path: "SOUL.md", text: "You write a shorter brief." }, { path: "AGENTS.md", text: "Read the news first." }],
      tools: { allow: ["fs.read", "fs.write", "fs.edit", "fs.patch", "memory.use"], deny: [] },
      automations: [{ key: "brief", title: { en: "Brief", fr: "Point" }, when: { cron: "30 6 * * *" }, text: "Write it.", optional: true }] });
    expect((await call("agent.render", next, "plan")).already).toBeUndefined();
    expect(await call("agent.render", next, "apply")).toEqual({ ok: true });
    expect(readFileSync(join(P, "SOUL.md"), "utf8")).toBe("You write a shorter brief.");
    const arch = readdirSync(join(home, ".local/share/archive"), { recursive: true }).map(String);
    expect(arch.some(f => f.includes("brief-SOUL.md"))).toBe(true);
    expect(jobs()).toEqual([expect.objectContaining({ name: "alta:morning-brief:brief", prompt: "Write it.", schedule: expect.objectContaining({ display: "30 6 * * *" }), enabled: false, timezone: null })]);
    expect(hermesCalls().filter(c => c.argv.includes("cron")).map(c => c.argv[3])).toEqual(["edit"]);
    expect(cfg().agent.disabled_toolsets).toContain("web");
  });
  it("skills alone: copied into an agent's skills (main is Hermes' default profile), nothing else changes", async () => {
    installed();
    const only = { agent: "main", skills: [{ id: "news", dir: join(skillDir, "news") }] };
    expect(await call("agent.render", only, "validate")).toEqual([]);
    expect((await call("agent.render", only, "plan")).writes).toEqual(["~/.hermes/skills/news/"]);
    expect(await call("agent.render", only, "apply")).toEqual({ ok: true });
    expect(existsSync(join(HH, "skills", "news", "SKILL.md"))).toBe(true);
    expect(await call("agent.render", only, "check")).toEqual({ ok: true });
    expect(await call("agent.render", only, "plan")).toMatchObject({ already: true });
    expect(hermesCalls()).toEqual([]);
    expect(await call("check", { type: "skill", name: "news" }, "check")).toMatchObject({ status: "pass" });
  });
  it("a skill whose script alone changed is given again; the servers of a config in YAML are read", async () => {
    installed();
    const dir = join(mkdtempSync(join(tmpdir(), "alta-hermes-skill-")), "news");
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(join(dir, "SKILL.md"), "---\nname: news\n---\nRead the news.");
    writeFileSync(join(dir, "scripts", "get.py"), "print(1)\n");
    const only = { agent: "main", skills: [{ id: "news", dir }] };
    expect(await call("agent.render", only, "apply")).toEqual({ ok: true });
    expect(await call("agent.render", only, "check")).toEqual({ ok: true });
    writeFileSync(join(dir, "scripts", "get.py"), "print(2)\n");
    expect(await call("agent.render", only, "check")).toEqual({ ok: false });
    expect(await call("agent.render", only, "apply")).toEqual({ ok: true });
    expect(readFileSync(join(HH, "skills", "news", "scripts", "get.py"), "utf8")).toBe("print(2)\n");
    writeFileSync(join(HH, "config.yaml"), "model:\n  default: qwen3:8b\nmcp_servers:\n  docs:\n    url: https://mcp.example.com\n    headers:\n      enabled: no\n  \"old-one\":\n    command: npx\n    enabled: false\nterminal:\n  cwd: /tmp\n");
    expect(CF.cfgOf("main").mcp_servers).toEqual({ docs: { url: "https://mcp.example.com" }, "old-one": { enabled: false } });
    expect(CF.cfgOf("main").terminal.cwd).toBe("/tmp");
  });
  it("the spec's other forms: the server's error, no tools (Hermes' default toolsets), a skill from Hermes' hub", async () => {
    installed();
    const err = { chart: "nope", agent: "brief", error: "the chart nope is not installed" };
    expect((await call("agent.render", err, "plan")).blocked.en).toBe("Not possible: the chart nope is not installed.");
    expect(await call("agent.render", err, "apply")).toEqual({ ok: false, error: "the chart nope is not installed" });
    const { tools, skills, ...bare } = input();
    // an automation Hermes cannot schedule is left out, the rest is rendered
    bare.automations = [...bare.automations, { key: "odd", title: { en: "Odd", fr: "Bizarre" }, when: { every: "7s" }, text: "x", optional: true }];
    expect(await call("agent.render", bare, "apply")).toEqual({ ok: true });
    expect(jobs().map((j: any) => j.name)).toEqual(["alta:morning-brief:brief"]);
    expect(await call("agent.render", bare, "check")).toEqual({ ok: true });
    expect(cfg().agent?.disabled_toolsets).toBeUndefined();
    expect(hermesCalls().some(c => c.argv.includes("agent.disabled_toolsets"))).toBe(false);
    const hub = { agent: "brief", skills: [{ id: "openai/skills/skill-creator" }] };
    expect(await call("agent.render", hub, "validate")).toEqual([]);
    expect(await call("agent.render", hub, "apply")).toEqual({ ok: true });
    expect(hermesCalls().find(c => c.argv.includes("skills"))!.argv).toEqual(["-p", "brief", "skills", "install", "openai/skills/skill-creator", "--yes"]);
    expect(await call("agent.render", hub, "check")).toEqual({ ok: true });
    clearCalls();
    expect(await call("agent.render", hub, "apply")).toEqual({ ok: true });
    expect(hermesCalls()).toEqual([]);
  });
  it("refused: the main agent rendered whole, an exec allowlist, a path outside, a tool Hermes gives every agent", async () => {
    installed();
    expect(await call("agent.render", input({ agent: "main" }), "validate")).toEqual([expect.stringMatching(/main is the runtime.s own main agent/)]);
    expect(await call("agent.render", input({ exec: { mode: "allowlist", programs: ["ls"] } }), "apply")).toEqual({ ok: false, error: expect.stringMatching(/list of programs/) });
    expect(await call("agent.render", input({ files: [{ path: "../x", text: "" }] }), "validate")).toEqual([expect.stringMatching(/inside the workspace/)]);
    expect(existsSync(P)).toBe(false);
    // a manifest whose `always` gives memory.use: denying it cannot be enforced
    const m = JSON.parse(readFileSync(join(ROOT, "runtimes/hermes/runtime.json"), "utf8"));
    expect(AG.toolsFor({ allow: [], deny: ["memory.use"] }, { ...m, tools: { ...m.tools, always: ["memory.use"] } }).unenforceable).toEqual(["memory.use"]);
    // an MCP tool takes Hermes' own name
    expect(AG.toolsFor({ allow: [], deny: ["mcp.docs.search"] }, m).mcpOff.docs).toEqual(["search"]);
    // the tools of Alta's own server are mapped: the ones not allowed are off, and nothing is narrowed
    const own = AG.toolsFor({ allow: ["knowledge.read", "thread.open"], deny: [] }, m, "alta-3f9a0c71e2");
    expect(own.narrowed).toEqual([]);
    expect(own.mcpOff["alta-3f9a0c71e2"]).not.toContain("knowledge_read");
    expect(own.mcpOff["alta-3f9a0c71e2"]).toContain("knowledge_write");
    // a unit of the server `alta` names the instance's own server (RenderInput.alta)
    expect(AG.toolsFor({ allow: ["fs.read"], deny: ["mcp.alta.event_emit"] }, m, "alta-3f9a0c71e2").mcpOff["alta-3f9a0c71e2"]).toContain("event_emit");
  });
  it("reads the real Hermes' YAML config (block lists, as v1.0.8 writes them) without a YAML library", async () => {
    installed();
    await call("agent.render", input(), "apply");
    const c = cfg();
    writeFileSync(join(P, "config.yaml"), [
      "model:", `  default: ${c.model.default}`, "  provider: custom", "  base_url: http://192.168.64.1:11435/v1", "terminal:", `  cwd: ${c.terminal.cwd}`,
      "agent:", "  max_turns: 90", "  disabled_toolsets:", ...c.agent.disabled_toolsets.map((t: string) => `    - ${t}`), "  reasoning_effort: medium", "_config_version: 56", "",
    ].join("\n"));
    expect(CF.cfgOf("brief")).toMatchObject({ model: { default: "qwen3:8b", provider: "custom" }, terminal: { cwd: join(P, "workspace") }, agent: { disabled_toolsets: c.agent.disabled_toolsets } });
    expect(await call("agent.render", input(), "check")).toEqual({ ok: true });
    expect(await call("agent.render", input(), "plan")).toMatchObject({ already: true });
  });
  it("locate: the profile's home and its working folder, each chart file where it is", async () => {
    installed();
    await call("agent.render", input(), "apply");
    expect(await call("locate", {}, "check")).toEqual({ runtime: { home: join(home, ".hermes") } });
    expect(await call("locate", { agent: "brief" }, "check")).toEqual({
      runtime: { home: join(home, ".hermes") }, home: P, work: join(P, "workspace"),
      files: [{ path: "SOUL.md", at: join(P, "SOUL.md") }, { path: "AGENTS.md", at: join(P, "workspace", "AGENTS.md") }, { path: "runbooks/sources.md", at: join(P, "workspace", "runbooks", "sources.md") }],
    });
    expect(R.locate("hermes", "brief")).toMatchObject({ home: P });
  });
  it("agent.remove archives the profile, never deletes it; twice is once", async () => {
    installed();
    await call("agent.render", input(), "apply");
    const r = await call("agent.remove", { chart: "morning-brief", agent: "brief" }, "apply");
    expect(r.ok).toBe(true);
    expect(existsSync(P)).toBe(false);
    expect(readFileSync(join(r.archived, "SOUL.md"), "utf8")).toBe("You write the morning brief.");
    expect(r.archived).toContain(join(home, ".local/share/archive"));
    expect(await call("agent.remove", { agent: "brief" }, "apply")).toEqual({ ok: true, changed: false });
    expect(await call("agent.remove", { agent: "brief" }, "plan")).toMatchObject({ already: true });
    expect(await call("check", { type: "agent", id: "brief" }, "check")).toMatchObject({ status: "fail" });
    expect(hermesCalls().some(c => c.argv.includes("delete"))).toBe(false);
  });
});

describe("send", () => {
  it("the job's text is argv (Hermes has no prompt file); a message to an agent is stdin, never argv", async () => {
    installed();
    await call("agent.render", input(), "apply");
    expect(hermesCalls().find(c => c.argv.includes("cron"))!.argv).toContain("Write the morning brief.");
    const words = "my words, not for argv";
    expect(await call("send", { agent: "brief", text: words }, "apply")).toMatchObject({ ok: false, error: expect.stringMatching(/not connected to any AI provider/) });
    const chat = hermesCalls().find(c => c.argv.includes("chat"))!;
    expect(chat.argv).toEqual(["-p", "brief", "chat", "-Q", "--query-file", "-"]);
    expect(JSON.stringify(calls(home))).not.toContain(words);
    expect(chat.stdinBytes).toBe(Buffer.byteLength(words));
    process.env.FAKE_HERMES_REPLY = "Hello.";
    expect(await call("send", { agent: "brief", text: "hi" }, "apply")).toEqual({ ok: true, reply: "Hello." });
    expect(await call("send", { agent: "nobody", text: "hi" }, "apply")).toEqual({ ok: false, error: "the agent nobody is not on Hermes" });
  });
});

describe("bind", () => {
  it("mind local: an OpenAI-compatible endpoint in the profile's config; plan, apply, check", async () => {
    installed();
    await call("agent.render", input(), "apply");
    const asked: any[] = [];
    // Ollama as 0.40.25 answers: a model's own limit in /api/show, a variant made by /api/create.
    let kind: "ollama" | "other" = "ollama", max = 131072;
    const server = createServer((req, res) => {
      let body = "";
      req.on("data", d => { body += d; }).on("end", () => {
        const a = body ? JSON.parse(body) : null;
        asked.push([req.url, a]);
        if (kind === "other") { res.statusCode = 404; return res.end("not found"); }
        const known = a?.model === "qwen3:8b";
        if (req.url === "/api/show" && !known) { res.statusCode = 404; return res.end("{}"); }
        res.end(JSON.stringify(req.url === "/api/version" ? { version: "0.40.25" } : req.url === "/api/show" ? { model_info: { "qwen3.context_length": max } } : { status: "success" }));
      });
    });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    const baseUrl = `http://127.0.0.1:${(server.address() as any).port}/v1`;
    const b = { kind: "mind", provider: "local", agent: "brief", args: { baseUrl, model: "qwen3:8b", context: 65536 } };
    expect(await call("bind", b, "validate")).toEqual([]);
    expect((await call("bind", b, "plan")).writes).toEqual(["~/.hermes/profiles/brief/config.yaml"]);
    expect(await call("bind", b, "apply")).toEqual({ ok: true });
    // The window is served only when the model carries it: a variant of the same weights.
    expect(asked.at(-1)).toEqual(["/api/create", { model: "qwen3:8b-alta-65536", from: "qwen3:8b", parameters: { num_ctx: 65536 }, stream: false }]);
    expect(cfg().model).toMatchObject({ provider: "custom", base_url: baseUrl, default: "qwen3:8b-alta-65536", context_length: "65536" });
    expect(await call("bind", { ...b, args: { ...b.args, context: 4096 } }, "validate")).toEqual([expect.stringMatching(/64000 tokens or more/)]);
    expect(await call("bind", b, "check")).toEqual({ ok: true });
    // A model that cannot hold what Hermes needs is refused in words, and nothing is written.
    max = 40960;
    expect(await call("bind", { ...b, args: { baseUrl, model: "qwen3:8b" } }, "apply")).toEqual({ ok: false, error: "qwen3:8b holds a conversation of 40960 tokens at most, and 64000 are needed: choose another model" });
    expect(await call("bind", { ...b, args: { baseUrl, model: "absent" } }, "apply")).toEqual({ ok: false, error: "Ollama does not have the model absent: ollama pull absent" });
    expect(cfg().model.default).toBe("qwen3:8b-alta-65536");
    // Another server serves the window it was started with: the model as it is, that window beside it.
    kind = "other";
    expect(await call("bind", { ...b, args: { baseUrl, model: "qwen", context: 80000 } }, "apply")).toEqual({ ok: true });
    expect(cfg().model).toMatchObject({ default: "qwen", context_length: "80000" });
    expect(await call("bind", { ...b, args: { baseUrl, model: "qwen" } }, "apply")).toEqual({ ok: true });
    expect(cfg().model.context_length).toBeUndefined();
    await new Promise(r => server.close(r));
    expect(await call("bind", b, "apply")).toEqual({ ok: false, error: `no model server answers at ${baseUrl.replace("/v1", "")}` });
    // Another mind: nothing of the local model stays.
    expect(await call("bind", { kind: "mind", provider: "codex", agent: "brief" }, "apply")).toEqual({ ok: true });
    expect(cfg().model).toEqual({ provider: "openai-codex", default: "gpt-6.1-sol" });
    expect(await call("bind", { ...b, args: { baseUrl: "http://me:pw@host/v1" } }, "validate")).toEqual([expect.stringMatching(/no account/)]);
    expect(await call("bind", { kind: "mind", provider: "gemini" }, "validate")).toEqual([expect.stringMatching(/provider: claude, codex, local/)]);
  });
  it("the step a chart generates for a mind need (runtime.bind) works on Hermes: named Hermes, applied, proven by model { mind }", async () => {
    installed();
    const chart = { schema: "alta.chart/engine", id: "thinker", version: "0.1.0", kind: "agent", title: { en: "Thinker", fr: "Penseur" }, needs: { mind: {} },
      agents: [{ id: "t", name: { en: "T", fr: "T" }, model: "need:mind" }], parts: [], proofs: { ready: [] } } as any;
    for (const [mind, provider] of [["claude", "anthropic"], ["codex", "openai-codex"]] as const) {
      // Hermes provides the mind: the generated part is there, titled with Hermes' manifest title.
      expect(R.adapter("hermes").manifest.provides.mind).toContain(mind);
      const b = bind(chart, { picked: { mind } });
      const part = expandChart(chart, b, { runtime: "hermes" }).parts!.find((x: any) => x.id === "bind-need-mind")!;
      expect(part.title!.en).toMatch(/^Connect Hermes Agent to the (Claude|ChatGPT) subscription$/);
      // The step as the game runs it: the executor runtime.bind, routed to Hermes' bind verb with the resolved provider.
      const step = (chartToQuests(chart, { bindings: b, runtime: "hermes" }).quests[0].steps as any[]).find(s => s.id === "part-bind-need-mind");
      expect(step.run).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: mind } });
      const verbInput = { kind: "mind", provider: mind, step: step.run };
      expect(await call("check", step.check, "check")).toMatchObject({ status: "fail" });
      expect(await call("bind", verbInput, "validate")).toEqual([]);
      expect((await call("bind", verbInput, "plan")).blocked).toBeUndefined();
      expect(await call("bind", verbInput, "apply")).toEqual({ ok: true });
      expect(cfg(HH).model.provider).toBe(provider);
      // The model as Hermes' provider writes it: with the maker in front, Hermes puts a warning in each answer.
      expect(cfg(HH).model.default).toBe(mind === "claude" ? "claude-opus-5-6" : "gpt-6.1-sol");
      expect(await call("bind", verbInput, "check")).toEqual({ ok: true });
      // Its proof is answered by Hermes (never unverifiable), read only.
      expect(await call("check", step.check, "check")).toMatchObject({ status: "pass" });
    }
    expect(await call("check", { type: "model", mind: "gemini" }, "check")).toMatchObject({ status: "unverifiable" });
  });
  it("a chart's model on a profile that thinks with Claude: named as Hermes names it; the owner's own choice stays at a second bind", async () => {
    installed();
    const claude = { kind: "mind", provider: "claude" };
    await call("bind", claude, "apply");
    writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: { provider: "anthropic", default: "claude-haiku-5-5" } }));
    expect(await call("bind", claude, "apply")).toEqual({ ok: true });
    expect(cfg(HH).model.default).toBe("claude-haiku-5-5");
    const i = input({ model: "anthropic/claude-sonnet-5-5" });
    expect(await call("agent.render", i, "apply")).toEqual({ ok: true });
    expect(cfg().model.default).toBe("claude-sonnet-5-5");
    expect(await call("agent.render", i, "check")).toEqual({ ok: true });
  });
  it("a model or a .env that could not be read is not written over: the bind stops and says so", async () => {
    installed();
    const claude = { kind: "mind", provider: "claude" }, own = { model: { provider: "anthropic", default: "claude-haiku-5-5" } };
    writeFileSync(join(HH, "config.yaml"), JSON.stringify(own));
    for (const k of ["model.provider", "model.default"]) {
      process.env.FAKE_HERMES_UNREAD = k;
      try { expect(await call("bind", claude, "apply")).toMatchObject({ ok: false, error: expect.stringContaining("did not answer") }); } finally { delete process.env.FAKE_HERMES_UNREAD; }
      expect(cfg(HH)).toEqual(own);
    }
    // A .env that leads to itself: there, and not readable.
    symlinkSync(".env", join(HH, ".env"));
    expect(await call("bind", { kind: "channel", provider: "telegram", primary: true, args: { to: "8734062810" } }, "apply")).toMatchObject({ ok: false, error: expect.stringContaining("could not be read") });
    expect(lstatSync(join(HH, ".env")).isSymbolicLink()).toBe(true);
  });
  it("the model Hermes is set on wins over the default tier's, of the same maker only, and its change reaches the agent at the next render", async () => {
    installed();
    const set = (provider: string, model: string) => writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: { provider, default: model } }));
    const i = input({ model: "anthropic/claude-opus-5-6", modelDefault: true });
    for (const model of ["claude-opus-5-5", "claude-sonnet-5-6"]) {
      set("anthropic", model);
      expect(await call("agent.render", i, "apply")).toEqual({ ok: true });
      expect(cfg().model.default).toBe(model);
      expect(await call("agent.render", i, "check")).toEqual({ ok: true });
    }
    set("openai-codex", "gpt-6-astra");
    expect(await call("agent.render", i, "apply")).toEqual({ ok: true });
    expect(cfg().model.default).toBe("claude-opus-5-6");
  });
  it("an agent made before Claude is bound keeps its chart's model; another maker's mind gets the model Alta names", async () => {
    installed();
    const i = input({ model: "anthropic/claude-haiku-5-5" });
    expect(await call("agent.render", i, "apply")).toEqual({ ok: true });
    expect(cfg().model.default).toBe("anthropic/claude-haiku-5-5");
    const bind = async (provider: string) => { const b = { kind: "mind", provider, agent: "brief" }; expect(await call("bind", b, "apply")).toEqual({ ok: true }); expect(await call("bind", b, "check")).toEqual({ ok: true }); };
    await bind("claude");
    expect(cfg().model).toMatchObject({ provider: "anthropic", default: "claude-haiku-5-5" });
    expect(await call("agent.render", i, "check")).toEqual({ ok: true });
    await bind("codex");
    expect(cfg().model.default).toBe("gpt-6.1-sol");
    await bind("claude");
    expect(cfg().model.default).toBe("claude-haiku-5-5");
  });
  it("mind claude with a key: the key goes to the profile's .env (mode 600), never argv, never the journal", async () => {
    installed();
    const key = "sk-ant-test-0123456789";
    const r = await call("bind", { kind: "mind", provider: "claude" }, "apply", { secrets: { key: Buffer.from(key) } });
    expect(r).toEqual({ ok: true });
    expect(readFileSync(join(HH, ".env"), "utf8")).toContain(`ANTHROPIC_API_KEY=${key}`);
    expect(mode(join(HH, ".env"))).toBe(0o600);
    expect(cfg(HH).model.provider).toBe("anthropic");
    expect(JSON.stringify(calls(home))).not.toContain(key);
    expect(JSON.stringify(r)).not.toContain(key);
  });
  it("channel telegram: the token from ctx.secrets only, in .env 600, the gateway restarted; no token in argv, answers or the check", async () => {
    installed();
    await call("agent.render", input(), "apply");
    clearCalls();
    const token = "123456:AAH-fake-token-for-tests";
    const b = { kind: "channel", provider: "telegram", agent: "brief", args: { users: "4242" } };
    expect(await call("bind", b, "apply")).toEqual({ ok: false, error: "the bot's token is missing" });
    const buf = Buffer.from(token);
    const r = await call("bind", b, "apply", { secrets: { token: buf } });
    expect(r).toEqual({ ok: true });
    expect(buf.every(x => x === 0)).toBe(true);
    const env = readFileSync(join(P, ".env"), "utf8");
    expect(env).toContain(`TELEGRAM_BOT_TOKEN=${token}`);
    expect(env).toContain("TELEGRAM_ALLOWED_USERS=4242");
    expect(mode(join(P, ".env"))).toBe(0o600);
    expect(hermesCalls().map(c => c.argv.join(" "))).toEqual(["gateway restart --yes"]);
    expect(JSON.stringify(calls(home))).not.toContain(token);
    const card = await call("bind", b, "plan");
    expect(JSON.stringify(card)).not.toContain(token);
    expect(await call("bind", b, "check")).toEqual({ ok: true });
    const ch = await call("check", { type: "channel", provider: "telegram", agent: "brief" }, "check");
    expect(ch).toMatchObject({ status: "pass" });
    expect(JSON.stringify(ch)).not.toContain(token);
    // Hermes' own word for the channel: still connecting is not connected; refused fails, with its code and not its message.
    const said = async (platforms: any) => {
      writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running", platforms }));
      return call("check", { type: "channel", provider: "telegram", agent: "brief" }, "check");
    };
    expect(await said({ "brief:telegram": { state: "retrying", error_code: "adapter_unavailable" } })).toMatchObject({ status: "unverifiable", detail: expect.stringContaining("connecting Telegram for brief (adapter_unavailable)") });
    expect(await said({ telegram: { state: "connected" } })).toMatchObject({ status: "unverifiable" });
    const bad = await said({ "brief:telegram": { state: "fatal", error_code: "invalid_token", error_message: `refused ${token}` } });
    expect(bad).toMatchObject({ status: "fail", detail: expect.stringContaining("(invalid_token)") });
    expect(JSON.stringify(bad)).not.toContain(token);
    // As the real one on a refused token: the whole gateway says `degraded`, and still serves its agents and other channels.
    const degraded = async (platforms: any, more: any = {}) => {
      writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "degraded", exit_reason: null, platforms, ...more }));
      return call("check", { type: "channel", provider: "telegram", agent: "brief" }, "check");
    };
    const fatal = { state: "fatal", error_code: "telegram_auth_error", error_message: `refused ${token}`, needs_attention: false, writer_pid: process.pid };
    expect(await degraded({ "brief:telegram": fatal })).toMatchObject({ status: "fail", detail: expect.stringContaining("(telegram_auth_error)") });
    expect(await call("check", { type: "runtime", state: "alive" }, "check")).toMatchObject({ status: "pass" });
    expect(await degraded({ telegram: fatal, "brief:telegram": { state: "connected", writer_pid: process.pid } })).toMatchObject({ status: "pass" });
    // A line left by a gateway that ended says nothing of this one; a gateway its watchdog stops, or that starts, is not up.
    expect(await degraded({ "brief:telegram": { ...fatal, writer_pid: 2 ** 22 + 7 } })).toMatchObject({ status: "unverifiable", detail: expect.stringContaining("is connecting") });
    for (const st of [{ exit_reason: "loop_wedged" }, { gateway_state: "starting" }]) {
      expect(await degraded({}, st)).toMatchObject({ status: "unverifiable", detail: expect.stringContaining("starting or stopping") });
      expect(await call("check", { type: "runtime", state: "alive" }, "check")).toMatchObject({ status: "fail", detail: expect.stringContaining("starting or stopping") });
    }
    // a second token replaces the line, never a second line
    await call("bind", b, "apply", { secrets: { token: "999:other" } });
    expect(readFileSync(join(P, ".env"), "utf8").match(/TELEGRAM_BOT_TOKEN=/g)).toHaveLength(1);
    // the gateway that serves it stopped: the channel cannot be read (unverifiable), never a failure of its own
    writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: 2 ** 22 + 7, gateway_state: "running" }));
    expect(await call("check", { type: "channel", provider: "telegram", agent: "brief" }, "check")).toMatchObject({ status: "unverifiable", detail: expect.stringMatching(/gateway does not run/) });
    rmSync(join(HH, "gateway_state.json"));
    expect(await call("check", { type: "channel", provider: "telegram", agent: "brief" }, "check")).toMatchObject({ status: "unverifiable" });
    // no token: still a failure, whatever the gateway
    expect(await call("check", { type: "channel", provider: "telegram", agent: "main" }, "check")).toMatchObject({ status: "fail" });
  });
  it("browser: agent-chrome is its own headed Chromium with a persistent profile; owner-chrome is not offered", async () => {
    installed();
    await call("agent.render", input(), "apply");
    expect(await call("bind", { kind: "browser", provider: "agent-chrome", agent: "brief" }, "apply")).toEqual({ ok: true });
    expect(cfg().browser).toEqual({ headed: true, user_data_dir: join(P, "browser-profile") });
    expect(await call("bind", { kind: "browser", provider: "owner-chrome", agent: "brief" }, "validate")).toEqual([expect.stringMatching(/provider/)]);
  });
});

describe("automation.set and repair", () => {
  it("on, off, once on the agent's job; idempotent; check reads jobs.json", async () => {
    installed();
    await call("agent.render", input(), "apply");
    const a = { chart: "morning-brief", agent: "brief", key: "brief" };
    expect((await call("automation.set", { ...a, state: "on" }, "plan")).command).toMatch(/^hermes -p brief cron resume [0-9a-f]+$/);
    expect(await call("automation.set", { ...a, state: "on" }, "apply")).toEqual({ ok: true });
    expect(jobs()[0]).toMatchObject({ enabled: true });
    expect(await call("automation.set", { ...a, state: "on" }, "check")).toEqual({ ok: true });
    expect(await call("automation.set", { ...a, state: "on" }, "plan")).toMatchObject({ already: true });
    clearCalls();
    expect(await call("automation.set", { ...a, state: "on" }, "apply")).toEqual({ ok: true, changed: false });
    expect(hermesCalls()).toEqual([]);
    expect(await call("automation.set", { ...a, state: "off" }, "apply")).toEqual({ ok: true });
    expect(jobs()[0]).toMatchObject({ enabled: false });
    // once on a paused job: Hermes will not run it; a one-shot copy runs in a minute, the job stays off
    expect(await call("automation.set", { ...a, state: "once" }, "apply")).toEqual({ ok: true });
    expect(jobs()).toEqual([expect.objectContaining({ name: "alta:morning-brief:brief", enabled: false }),
      expect.objectContaining({ name: "alta:morning-brief:brief:once", prompt: "Write the morning brief.", schedule: expect.objectContaining({ display: expect.stringMatching(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.000Z$/) }), workdir: join(P, "workspace"), enabled: true })]);
    expect(hermesCalls().filter(c => c.argv[2] === "cron" && c.argv[3] === "create").at(-1)!.argv.join(" ")).toMatch(/ --name alta:morning-brief:brief:once --repeat 1 --deliver local /);
    // once on a job that is on: cron run
    await call("automation.set", { ...a, state: "on" }, "apply");
    expect(await call("automation.set", { ...a, state: "once" }, "apply")).toEqual({ ok: true });
    expect(jobs()[0]).toMatchObject({ run_requested: true, enabled: true });
    await call("automation.set", { ...a, state: "off" }, "apply");
    expect(await call("automation.set", { ...a, key: "nope", state: "on" }, "apply")).toEqual({ ok: false, error: "no automation nope on Hermes" });
    expect((await call("automation.set", { ...a, key: "nope", state: "on" }, "plan")).blocked).toBeTruthy();
  });
  const DEAD = 2 ** 22 + 7;
  const gateway = (st: any) => writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ served_profiles: ["default"], ...st }));
  it("runtime.recover and service.restart restart a dead gateway: `gateway restart`, never --yes; the check reads it back", async () => {
    installed(false);
    gateway({ pid: DEAD, gateway_state: "stopped" });
    for (const kind of ["runtime.recover", "service.restart"]) {
      const args = kind === "service.restart" ? { id: "hermes" } : {};
      gateway({ pid: DEAD, gateway_state: "running" });
      const card = await call("repair", { kind, args }, "plan");
      expect(card.command).toBe("hermes gateway restart");
      expect(card.blocked).toBeUndefined();
      clearCalls();
      expect(await call("repair", { kind, args }, "apply"), kind).toEqual({ ok: true });
      expect(hermesCalls().map(c => c.argv.join(" ")), kind).toEqual(["gateway restart"]);
      expect(await call("repair", { kind, args }, "check")).toEqual({ ok: true });
    }
  });
  it("refused, nothing run: no state file (an install, not a repair), a live gateway in any state, busy or not", async () => {
    const refused = async (why: RegExp) => {
      for (const kind of ["runtime.recover", "service.restart"]) {
        const args = kind === "service.restart" ? { id: "hermes" } : {};
        clearCalls();
        expect((await call("repair", { kind, args }, "plan")).blocked?.en, kind).toMatch(why);
        const r = await call("repair", { kind, args }, "apply");
        expect(r, kind).toEqual({ ok: false, error: expect.stringMatching(/^refused: /) });
        expect(r.error).toMatch(why);
        expect(hermesCalls(), kind).toEqual([]);
      }
    };
    installed(false);
    await refused(/never run here .*an install, not a repair/);
    expect(existsSync(join(HH, "gateway_state.json"))).toBe(false);
    for (const state of ["running", "degraded", "starting", "draining"]) {
      gateway({ pid: process.pid, gateway_state: state, active_agents: 1 });
      await refused(/is alive/);
      gateway({ pid: process.pid, gateway_state: state, active_agents: 0 });
      await refused(/is alive/);
    }
  });
  it("Hermes' own refusal stands: the fake, as the real one, refuses a restart of a busy live gateway without --yes", async () => {
    installed(false);
    gateway({ pid: process.pid, gateway_state: "degraded", active_agents: 2 });
    const { execFileSync } = await import("node:child_process");
    expect(() => execFileSync(join(FAKES, "hermes"), ["gateway", "restart"], { env: { ...process.env, HERMES_HOME: HH }, stdio: "pipe" })).toThrow(/Refusing to restart the gateway: 2 live session/);
  });
  it("automation.rerun runs the job; channel.reconnect is not a repair of Hermes", async () => {
    installed();
    await call("agent.render", input(), "apply");
    expect(await call("repair", { kind: "automation.rerun", args: { chart: "morning-brief", agent: "brief", key: "brief" } }, "apply")).toEqual({ ok: true });
    expect(jobs().map((j: any) => j.name)).toEqual(["alta:morning-brief:brief", "alta:morning-brief:brief:once"]);
    expect(await call("repair", { kind: "channel.reconnect", args: {} }, "validate")).toEqual([expect.stringMatching(/kind:/)]);
  });
});

describe("checks and the verbs not done yet", () => {
  it("runtime installed and alive: read from files, no program run; other checks unverifiable", async () => {
    expect(await call("check", { type: "runtime", id: "hermes" }, "check")).toMatchObject({ status: "fail" });
    installed(false);
    expect(await call("check", { type: "runtime", id: "hermes" }, "check")).toMatchObject({ status: "pass" });
    expect(await call("check", { type: "runtime", id: "hermes", state: "alive" }, "check")).toMatchObject({ status: "fail" });
    writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running" }));
    expect(await call("check", { type: "runtime", id: "hermes", state: "alive" }, "check")).toMatchObject({ status: "pass" });
    expect(hermesCalls()).toEqual([]);
    expect(await call("check", { type: "runtime", id: "openclaw" }, "check")).toMatchObject({ status: "unverifiable" });
    expect(await call("check", { type: "model" }, "check")).toMatchObject({ status: "unverifiable" });
  });
  it("config.set, read: not yet, nothing run", async () => {
    installed();
    for (const v of ["config.set", "read"]) {
      expect(await call(v, {}, "apply"), v).toEqual({ ok: false, error: "not yet" });
      expect((await call(v, {}, "plan")).blocked, v).toBeTruthy();
    }
    expect(hermesCalls()).toEqual([]);
  });
  it("the fakes: only files of tests/fakes run", () => {
    expect(readdirSync(FAKES).sort()).toEqual(["acp.mjs", "hermes", "install", "plugin-host.py"]);
  });
});

describe("observe and the owner label (alta-runtime §3.2)", () => {
  const owner = { chart: "morning-brief", revision: 2 };
  const observe = () => R.call("hermes", "observe", {}, "check");
  const labels = (p = P) => JSON.parse(readFileSync(join(p, "alta-owner.json"), "utf8"));
  const forbidden = () => [...input().files.flatMap(f => f.text.split("\n")).filter(l => l.length >= 8), "qwen3:8b", "Write the morning brief.", "anthropic/claude-opus-4.6"];

  it("nothing installed: Hermes holds nothing, three empty lists, no program run", async () => {
    expect(await observe()).toEqual({ agents: [], automations: [], skills: [] });
    expect(hermesCalls()).toEqual([]);
  });
  it("agent.render writes the label on the profile, its job and its skills; observe returns them, files only, closed and stable", async () => {
    installed();
    // a profile made by hand in Hermes, and a job of its own: outside any chart, listed with no label
    await R.call("hermes", "agent.render", { agent: "main", skills: [] }, "apply");
    mkdirSync(join(HH, "profiles", "mine", "cron"), { recursive: true });
    writeFileSync(join(HH, "profiles", "mine", "config.yaml"), JSON.stringify({ model: { default: "anthropic/claude-opus-4.6" } }));
    writeFileSync(join(HH, "profiles", "mine", "cron", "jobs.json"), JSON.stringify({ jobs: [{ id: "job-by-hand", name: "my own reminder, in words", prompt: "a secret plan", enabled: true }] }));
    expect(await call("agent.render", { ...input(), owner: { chart: "Bad", revision: 0 } }, "validate")).toEqual(["owner: { chart, revision, space?, project? } of the release"]);
    expect(await call("agent.render", input({ owner }), "apply")).toEqual({ ok: true });
    expect(mode(join(P, "alta-owner.json"))).toBe(0o600);
    expect(labels()).toEqual({ agent: owner, jobs: { [jobs()[0].id]: owner }, skills: { news: owner } });
    clearCalls();
    const seen = await observe();
    expect(hermesCalls()).toEqual([]);
    expect(seen).toEqual({
      agents: [{ agent: "main", present: true }, { agent: "brief", owner, present: true }, { agent: "mine", present: true }],
      automations: [{ key: "brief", agent: "brief", owner, state: "off" }, { key: "job-by-hand", agent: "mine", state: "on" }],
      skills: [{ id: "news", agent: "brief", owner, present: true }],
    });
    expect(observeConformance(seen, await observe(), forbidden())).toEqual([]);
    expect(await R.observe("hermes")).toEqual(seen);
    // the same input again: nothing to write, the label included
    expect(await call("agent.render", input({ owner }), "plan")).toMatchObject({ already: true, writes: [] });
    // an upgrade with nothing else changed: only the label is written, no command run, then nothing to do
    const up = { ...owner, revision: 3 };
    expect((await call("agent.render", input({ owner: up }), "plan")).already).toBeUndefined();
    expect(await call("agent.render", input({ owner: up }), "check")).toEqual({ ok: false });
    expect(await call("agent.render", input({ owner: up }), "apply")).toEqual({ ok: true });
    expect(hermesCalls()).toEqual([]);
    expect(await call("agent.render", input({ owner: up }), "check")).toEqual({ ok: true });
    expect((await observe()).agents[1]).toEqual({ agent: "brief", owner: up, present: true });
    // the space and the project of the instance are part of the label (alta-runtime §3.2)
    const inSpace = { ...up, space: "studio", project: "launch" };
    expect(await call("agent.render", input({ owner: inSpace }), "check")).toEqual({ ok: false });
    expect(await call("agent.render", input({ owner: inSpace }), "apply")).toEqual({ ok: true });
    expect((await observe()).agents[1]).toEqual({ agent: "brief", owner: inSpace, present: true });
    expect(await call("agent.render", input({ owner: { ...up, project: "launch" } }), "validate")).toEqual([expect.stringMatching(/^owner:/)]);
    expect(await call("agent.render", input({ owner: up }), "apply")).toEqual({ ok: true });
    // an input with no owner labels nothing and keeps what is there
    expect(await call("agent.render", input(), "apply")).toEqual({ ok: true });
    expect(labels().agent).toEqual(up);
    // removed: the profile goes to the archive with its labels; observe no longer lists it
    await call("agent.remove", { chart: "morning-brief", agent: "brief" }, "apply");
    expect((await observe()).agents.map((a: any) => a.agent)).toEqual(["main", "mine"]);
  });
  it("automation.set writes the job's label; observe reads its state, last run and next run from jobs.json", async () => {
    installed();
    await call("agent.render", input(), "apply");
    const a = { chart: "morning-brief", agent: "brief", key: "brief", owner };
    expect(await call("automation.set", { ...a, state: "on", owner: { chart: "x" } }, "validate")).toEqual(["owner: { chart, revision, space?, project? } of the release"]);
    // the job is already off: the card writes the label only, with no command
    const card = await call("automation.set", { ...a, state: "off" }, "plan");
    expect(card).toMatchObject({ command: "", writes: ["~/.hermes/profiles/brief/alta-owner.json"] });
    expect(card.already).toBeUndefined();
    expect(await call("automation.set", { ...a, state: "off" }, "check")).toEqual({ ok: false });
    clearCalls();
    expect(await call("automation.set", { ...a, state: "off" }, "apply")).toEqual({ ok: true, changed: true });
    expect(hermesCalls()).toEqual([]);
    expect(await call("automation.set", { ...a, state: "off" }, "plan")).toMatchObject({ already: true });
    expect(await call("automation.set", { ...a, state: "on" }, "apply")).toEqual({ ok: true });
    expect(labels()).toEqual({ jobs: { [jobs()[0].id]: owner }, skills: {} });
    // a run, as Hermes writes it; the once copy is a run, not an automation
    await call("automation.set", { ...a, state: "off" }, "apply");
    await call("automation.set", { ...a, state: "once" }, "apply");
    const j = JSON.parse(readFileSync(join(P, "cron", "jobs.json"), "utf8"));
    Object.assign(j.jobs[0], { enabled: true, last_run_at: "2026-12-07T07:00:03.120000+01:00", last_status: "ok", next_run_at: "2026-12-08T07:00:00+01:00" });
    writeFileSync(join(P, "cron", "jobs.json"), JSON.stringify(j));
    expect((await observe()).automations).toEqual([{ key: "brief", agent: "brief", owner, state: "on",
      lastRun: { at: "2026-12-07T06:00:03.120Z", ok: true }, next: "2026-12-08T06:00:00.000Z" }]);
    // a date without its zone (an older Hermes) is this machine's local time, as Hermes reads it (cron/jobs.py _ensure_aware)
    const tz = process.env.TZ;
    try {
      process.env.TZ = "Asia/Kolkata"; // +05:30, no summer time
      Object.assign(j.jobs[0], { last_run_at: "2026-12-07T07:00:03.120000", next_run_at: "2026-12-08 07:00" });
      writeFileSync(join(P, "cron", "jobs.json"), JSON.stringify(j));
      expect((await observe()).automations).toEqual([{ key: "brief", agent: "brief", owner, state: "on",
        lastRun: { at: "2026-12-07T01:30:03.120Z", ok: true }, next: "2026-12-08T01:30:00.000Z" }]);
      process.env.TZ = "America/New_York"; // -05:00 in December
      expect((await observe()).automations[0]).toMatchObject({ lastRun: { at: "2026-12-07T12:00:03.120Z" }, next: "2026-12-08T12:00:00.000Z" });
    } finally {
      if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz;
    }
    // what Hermes does not say is not guessed: a date that is not one, another status, no enabled
    Object.assign(j.jobs[0], { enabled: undefined, last_run_at: "yesterday", last_status: "running", next_run_at: "2026-12-08" });
    writeFileSync(join(P, "cron", "jobs.json"), JSON.stringify(j));
    expect((await observe()).automations).toEqual([{ key: "brief", agent: "brief", owner, state: "unknown" }]);
    Object.assign(j.jobs[0], { enabled: false, last_run_at: "2026-12-07T06:00:00Z", last_status: "error" });
    writeFileSync(join(P, "cron", "jobs.json"), JSON.stringify(j));
    expect((await observe()).automations).toEqual([{ key: "brief", agent: "brief", owner, state: "off", lastRun: { at: "2026-12-07T06:00:00.000Z", ok: false } }]);
    // a jobs.json Hermes left unreadable: the automations cannot be told, the rest still can
    writeFileSync(join(P, "cron", "jobs.json"), "{ half");
    const seen = await observe();
    expect(seen.automations).toBe("unknown");
    expect(seen.agents.map((x: any) => x.agent)).toEqual(["main", "brief"]);
    expect(observeConformance(seen, await observe())).toEqual([]);
  });
  it("a skill install labels its skills only when it names its owner (a hub skill by its folder name)", async () => {
    installed();
    await call("agent.render", { agent: "main", skills: [{ id: "news", dir: join(skillDir, "news") }] }, "apply");
    expect(existsSync(join(HH, "alta-owner.json"))).toBe(false);
    const only = { agent: "main", owner, skills: [{ id: "news", dir: join(skillDir, "news") }, { id: "openai/skills/skill-creator" }] };
    expect(await call("agent.render", only, "apply")).toEqual({ ok: true });
    expect(await call("agent.render", only, "check")).toEqual({ ok: true });
    expect(labels(HH)).toEqual({ jobs: {}, skills: { news: owner, "skill-creator": owner } });
    writeFileSync(join(HH, "skills", "hub", "skill-creator", "SKILL.md"), "---\nname: skill-creator\nversion: 1.4.0\n---\nThe whole text, never read out.");
    expect((await observe()).skills).toEqual([{ id: "skill-creator", agent: "main", owner, present: true, version: "1.4.0" }, { id: "news", agent: "main", owner, present: true }]);
    const up = { ...owner, revision: 3 };
    expect((await call("agent.render", { ...only, owner: up }, "plan")).writes).toEqual(["~/.hermes/alta-owner.json"]);
  });
  it("the conformance charts: once each is rendered, observe shows what expect.json says", async () => {
    installed();
    const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);
    const want = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/expect.json"), "utf8")).observe.after;
    const state = join(home, ".local/state/alta");
    const lines: string[] = [];
    for (const c of ["hello", "clock", "drill"]) {
      mkdirSync(join(state, "charts", c), { recursive: true });
      writeFileSync(join(state, "charts", c, "release.json"), JSON.stringify({ chart: c, version: "0.1.0", revision: 2, digest: "0".repeat(64), values: {}, render: { timezone: "UTC" },
        installedAt: "2026-12-07T00:00:00Z", conditions: {}, folder: join(ROOT, "runtimes/conformance", c) }));
      const chart = chartAt(join(ROOT, "runtimes/conformance", c, "chart.json"));
      for (const a of chart.agents) {
        const i = renderInput({ chart: c, agent: a.id });
        for (const f of i.files) lines.push(...f.text.split("\n").map((l: string) => l.trim()).filter((l: string) => l.length > 24));
        for (const au of i.automations ?? []) lines.push(au.text);
        expect(await call("agent.render", i, "apply"), `${c}/${a.id}`).toEqual({ ok: true });
      }
      const seen = await observe();
      for (const id of want[c].agents) expect(seen.agents, `${c}: ${id}`).toContainEqual({ agent: id, owner: { chart: c, revision: 2 }, present: true });
      for (const key of want[c].automations) expect(seen.automations.find((x: any) => x.key === key)?.owner, `${c}: ${key}`).toEqual({ chart: c, revision: 2 });
    }
    expect(lines.length).toBeGreaterThan(0);
    expect(observeConformance(await observe(), await observe(), lines)).toEqual([]);
  });
});

describe("the live conformance: two instances of one space", () => {
  it("each agent reaches its own instance's Alta server, never the other's, and nothing stays after", async () => {
    installed();
    const lines: string[] = [];
    const dir = join(ROOT, "runtimes", "conformance");
    await threadsIsolation((verb, i, m, ctx) => call(verb, i, m, ctx), true, dir, JSON.parse(readFileSync(join(dir, "expect.json"), "utf8")), (_c, what, ok, detail) => lines.push(`${ok ? "ok" : "FAIL"} ${what}: ${detail}`));
    expect(lines.filter(l => l.startsWith("FAIL"))).toEqual([]);
    expect(lines.filter(l => /own server: pass/.test(l)).length).toBe(2);
    expect(lines.filter(l => /'s server: fail/.test(l)).length).toBe(2);
    expect(cfg(HH).mcp_servers ?? {}).toEqual({});
    expect(existsSync(join(HH, "alta-mcp.json")) ? JSON.parse(readFileSync(join(HH, "alta-mcp.json"), "utf8")) : {}).toEqual({});
  });
});
