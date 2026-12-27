// Alta's plugin in Hermes (runtimes/hermes/plugin, docs/standards/alta-runtime-0.1.md §3.7 and §3.8): its facts, the
// tool its agents write to each other with and the cap, played in Python on tests/fakes/hermes/plugin-host.py with the
// events a real Hermes Agent v1.0.8 gave; and the adapter around it (repair, check, render, verbs) on the fake Hermes.
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { runtimeEvent } from "../core/runtimes/listen";

const ROOT = join(import.meta.dirname, ".."), FAKES = join(ROOT, "tests", "fakes", "hermes");
const home = mkdtempSync(join(tmpdir(), "world-hermes-link-"));
Object.assign(process.env, sandboxEnv(home, { ALTA_HERMES: join(FAKES, "hermes"), ALTA_HERMES_INSTALLER: join(FAKES, "install") }));
const R = await import("../server/runtimes/index.mjs" as any);
const HH = join(home, ".hermes"), profile = (a: string) => (a === "main" ? HH : join(HH, "profiles", a));
const call = (verb: string, input: any = {}, mode = "apply") => R.call("hermes", verb, input, mode);
const plugins = () => calls(home).filter(c => c.argv.includes("plugins")).map(c => c.argv.join(" "));
const linked = async () => (await call("check", { type: "runtime", id: "hermes", state: "linked" }, "check")).status;
const render = (agent: string, over: object = {}) => ({ chart: "team", agent, files: [{ path: "SOUL.md", text: `You are ${agent}.` }],
  tools: { allow: ["fs.read", "fs.write", "fs.edit", "fs.patch", "agent.send"], deny: [] }, instanceAgents: ["lead", "scout"], ...over });

beforeEach(() => {
  rmSync(HH, { recursive: true, force: true });
  rmSync(join(home, "calls.jsonl"), { force: true });
  mkdirSync(join(HH, "hermes-agent"), { recursive: true });
  writeFileSync(join(HH, "hermes-agent", "install-stamp.json"), JSON.stringify({ displayVersion: "1.0.8" }));
  writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running" }));
  writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: {} }));
});

describe("the adapter around the plugin", () => {
  it("runtime.link puts the plugin in Hermes and every agent Alta made; twice is once; an older one, or one taken away, is put back", async () => {
    expect(await linked()).toBe("fail");
    expect((await call("repair", { kind: "runtime.link" }, "plan")).already).toBeUndefined();
    expect(await call("repair", { kind: "runtime.link" })).toEqual({ ok: true, changed: true });
    expect(await linked()).toBe("pass");
    expect(plugins()).toEqual(["plugins enable alta-link"]);
    expect(await call("repair", { kind: "runtime.link" })).toEqual({ ok: true, changed: false });
    expect(await call("repair", { kind: "runtime.link" }, "plan")).toMatchObject({ already: true, writes: [] });
    // Another version in the folder: replaced, and loaded again (Hermes loads nothing for a plugin already on).
    const yaml = join(HH, "plugins", "alta-link", "plugin.yaml");
    writeFileSync(yaml, readFileSync(yaml, "utf8").replace(/version: ".+"/, 'version: "0.0.1"'));
    expect(await linked()).toBe("fail");
    expect(await call("repair", { kind: "runtime.link" })).toEqual({ ok: true, changed: true });
    rmSync(join(HH, "plugins"), { recursive: true });
    expect(await call("repair", { kind: "runtime.link" })).toEqual({ ok: true, changed: true });
    expect(await linked()).toBe("pass");
    // Another gateway than the one that loaded it, or none: it cannot be told.
    writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: 2 ** 22 + 7, gateway_state: "running" }));
    expect(await linked()).toBe("unverifiable");
  });
  it("a rendered agent has the plugin and its team; its toolset is off for an agent that may not write to another", async () => {
    await call("repair", { kind: "runtime.link" });
    expect(await call("agent.render", render("lead"))).toEqual({ ok: true });
    const team = () => JSON.parse(readFileSync(join(profile("lead"), "alta-peers.json"), "utf8"));
    expect(team()).toEqual({ agents: ["scout"] });
    expect(statSync(join(profile("lead"), "alta-peers.json")).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(join(profile("lead"), "config.yaml"), "utf8")).agent.disabled_toolsets).not.toContain("alta");
    expect(await linked()).toBe("pass");
    expect(await call("agent.render", render("lead"), "plan")).toMatchObject({ already: true });
    // A third agent in the team is written; the plugin reads it at each message, nothing is loaded again.
    const before = plugins().length;
    expect(await call("agent.render", render("lead", { instanceAgents: ["lead", "scout", "writer"] }))).toEqual({ ok: true });
    expect(team()).toEqual({ agents: ["scout", "writer"] });
    expect(plugins()).toHaveLength(before);
    expect(await call("agent.render", render("scout", { tools: { allow: ["fs.read"], deny: ["agent.send"] } }))).toEqual({ ok: true });
    expect(JSON.parse(readFileSync(join(profile("scout"), "config.yaml"), "utf8")).agent.disabled_toolsets).toContain("alta");
  });
  it("an agent taken away comes back, though the running gateway wrote its logs in the folder again", async () => {
    await call("agent.render", render("lead"));
    expect(await call("agent.remove", { agent: "lead" })).toMatchObject({ ok: true });
    mkdirSync(join(profile("lead"), "logs"), { recursive: true });
    writeFileSync(join(profile("lead"), "logs", "agent.log"), "");
    expect(await call("check", { type: "agent", id: "lead" }, "check")).toMatchObject({ status: "fail" });
    expect(await call("agent.render", render("lead"))).toEqual({ ok: true });
    expect(await linked()).toBe("fail");   // main has none yet
    expect(await call("check", { type: "agent", id: "lead" }, "check")).toMatchObject({ status: "pass" });
  });
  it("skill.learned: what an agent wrote itself, wherever Hermes keeps it; a learned skill given back takes the place of its copy", async () => {
    await call("agent.render", render("lead"));
    const skills = join(profile("lead"), "skills"), put = (at: string) => { mkdirSync(join(skills, at), { recursive: true }); writeFileSync(join(skills, at, "SKILL.md"), "one"); };
    for (const s of ["notes/tidy", "taught", "stock", "old"]) put(s);
    writeFileSync(join(skills, ".usage.json"), JSON.stringify({ tidy: { created_by: "agent", state: "active" }, taught: { created_by: "learn", state: "active" }, stock: { created_by: "installed" }, old: { created_by: "agent", state: "archived" }, gone: { created_by: "agent" } }));
    expect(await call("skill.learned")).toEqual({ skills: [{ agent: "lead", skill: "tidy", dir: join(skills, "notes/tidy") }, { agent: "lead", skill: "taught", dir: join(skills, "taught") }] });
    expect(await call("skill.learned", { agent: "lead", skill: "tidy" })).toEqual({ skills: [{ agent: "lead", skill: "tidy", dir: join(skills, "notes/tidy") }] });
    expect(await call("skill.learned", { agent: "lead", skill: "../../x" })).toEqual({ skills: [] });
    const dir = mkdtempSync(join(tmpdir(), "world-hermes-give-"));
    writeFileSync(join(dir, "SKILL.md"), "two");
    expect(await call("agent.render", { agent: "lead", skills: [{ id: "tidy", dir }] })).toEqual({ ok: true });
    expect(readFileSync(join(skills, "notes/tidy/SKILL.md"), "utf8")).toBe("two");
    expect(existsSync(join(skills, "tidy"))).toBe(false);
    expect(await call("check", { type: "skill", name: "tidy", agent: "lead" }, "check")).toMatchObject({ status: "pass" });
  });
  it("send goes on with the conversation of its session, and waits as long as it is told", async () => {
    await call("agent.render", render("lead"));
    process.env.FAKE_HERMES_REPLY = "Hello.";
    expect(await call("send", { agent: "lead", text: "hi", session: "alta-thread-t1" })).toEqual({ ok: true, reply: "Hello." });
    delete process.env.FAKE_HERMES_REPLY;
    expect(calls(home).at(-1)!.argv).toEqual(["-p", "lead", "chat", "-Q", "--continue", "alta-thread-t1", "--create-if-missing", "--query-file", "-"]);
    expect(await call("send", { agent: "lead", text: "hi", session: "--yolo" })).toMatchObject({ ok: false });
  });
});

describe("Alta's server on a machine whose runtime is Hermes", () => {
  it("starts: what it reads at start asks nothing only OpenClaw's adapter has", async () => {
    const state = join(home, ".local/state/alta/charts/runtime-hermes");
    mkdirSync(state, { recursive: true });
    writeFileSync(join(state, "release.json"), JSON.stringify({ chart: "runtime-hermes", version: "0.1.0", revision: 1, digest: "0".repeat(64), values: {}, installedAt: "2026-12-21T00:00:00Z", conditions: {}, folder: join(ROOT, "runtimes/hermes/runtime-hermes") }));
    expect(R.machineRuntime()).toBe("hermes");
    await expect(import("../server/game.mjs" as any)).resolves.toBeTruthy();
    const { skillLister } = await import("../server/checks/skill.mjs" as any);
    expect(await skillLister()()).toBeNull();
    rmSync(state, { recursive: true });
  });
});

describe("the plugin", () => {
  const bin = mkdtempSync(join(tmpdir(), "world-hermes-bin-"));
  writeFileSync(join(bin, "hermes"), `#!/bin/sh\necho "$@" >> "${bin}/argv"\ncat >> "${bin}/text"\necho "all is well"\n`);
  chmodSync(join(bin, "hermes"), 0o755);
  /** The plugin of `agent` in one gateway, playing the steps. */
  const play = (agent: string, steps: object[]) => JSON.parse(execFileSync("python3", [join(FAKES, "plugin-host.py"), join(profile(agent), "plugins", "alta-link")],
    { input: JSON.stringify(steps), encoding: "utf8", env: { PATH: `${bin}:${process.env.PATH}`, HOME: home } }));
  const facts = async () => (await call("events")).events.map(({ seq: _s, at: _a, ...f }: any) => f);
  const ended = (o: object = {}) => ({ hook: "on_session_end", with: { session_id: "local-1", completed: true, failed: false, interrupted: false, platform: "cli", failure_class: null, ...o } });
  const limits = (o: object = {}) => ({ day: new Date().toISOString().slice(0, 10), tz: "UTC", perAgent: 2, perSpace: 1000, spaces: { lead: "default", scout: "default" }, rest: "default", used: { agents: {}, spaces: {} }, seq: 0, ...o });
  beforeEach(async () => { for (const a of ["lead", "scout"]) await call("agent.render", render(a)); rmSync(join(HH, "alta"), { recursive: true, force: true }); rmSync(join(bin, "argv"), { force: true }); rmSync(join(bin, "text"), { force: true }); });

  it("writes down what ends badly, what waits, what a schedule did and what was learned, and nothing of the words", async () => {
    expect(await call("events")).toBe("unknown");
    const cron = { job_id: "57a798f5dd34", job_name: "alta:team:morning" };
    const ask = { kind: "approval", request_id: "req-1", session_id: "local-1", prompt: "SECRET WORDS" };
    const r = play("lead", [
      ended(), ended({ completed: false, failed: true, failure_class: "rate_limit" }), ended({ completed: false, failed: true, failure_class: "auth_permanent" }),
      ended({ completed: false, failed: true, interrupted: true }), { ...ended({ platform: "cron" }), cron }, { ...ended({ platform: "cron", completed: false, failed: true }), cron: { ...cron, job_name: "mine" } },
      { hook: "on_human_input_request", with: ask }, { hook: "on_human_input_resolved", with: { ...ask, outcome: "once" } }, { hook: "on_human_input_request", with: { ...ask, kind: "clarify" } },
      ...["created", "loaded", "patched", "archived"].map(action => ({ hook: "on_skill_lifecycle", with: { action, skill_name: "tidy", provenance: "local" } })),
      { hook: "on_skill_lifecycle", with: { action: "edited", skill_name: "stock", provenance: "installed" } },
    ]);
    expect(r.hooks).toEqual(["on_human_input_request", "on_human_input_resolved", "on_session_end", "on_skill_lifecycle", "pre_tool_call"]);
    const said = await facts(), agent = "lead", skill = "tidy";
    expect(said).toEqual([
      { name: "turn.failed", agent, reason: "limit" }, { name: "turn.failed", agent, reason: "signed-out" }, { name: "automation.ended", agent, automation: "morning", status: "done" },
      { name: "turn.failed", agent, reason: "error" }, { name: "automation.ended", agent, automation: "57a798f5dd34", status: "failed" },
      { name: "approval.asked", agent, approval: "req-1", session: "local-1" }, { name: "approval.closed", agent, approval: "req-1", session: "local-1" },
      { name: "skill.changed", agent, skill }, { name: "skill.changed", agent, skill }, { name: "skill.changed", agent, skill, removed: true },
    ]);
    const { events, last } = await call("events");
    for (const e of events) expect(runtimeEvent(e), JSON.stringify(e)).not.toBeNull();
    expect(await call("events", { after: last })).toEqual({ events: [], last });
    expect(readFileSync(join(HH, "alta/events.jsonl"), "utf8")).not.toContain("SECRET");
    for (const f of ["events.jsonl", "seq", "link/lead.json"]) expect(statSync(join(HH, "alta", f)).mode & 0o777, f).toBe(0o600);
  });
  it("agent_send writes to an agent of the team on standard input and gives its answer; to nobody else", async () => {
    const r = play("lead", [{ tool: "agent_send", params: { agent: "scout", message: "What is new?" } }, { tool: "agent_send", params: { agent: "stranger", message: "hi" } }, { tool: "agent_send", params: { agent: "lead", message: "hi" } }, { tool: "agent_send", params: { agent: "scout", message: " " } }]);
    expect(r.tools).toEqual({ agent_send: "alta" });
    expect(r.answers[0]).toEqual({ ok: true, answer: "all is well" });
    expect(r.answers[1]).toEqual({ ok: false, error: "stranger is not an agent of this team. The agents: scout." });
    expect(r.answers.slice(2).map((a: any) => a.ok)).toEqual([false, false]);
    expect(readFileSync(join(bin, "argv"), "utf8").trim()).toBe("-p scout chat -Q --continue Alta lead --create-if-missing --query-file -");
    expect(readFileSync(join(bin, "text"), "utf8")).toBe("Message from the agent lead:\n\nWhat is new?");
    expect(await facts()).toEqual([{ name: "agent.messaged", agent: "scout", from: "lead" }]);
    writeFileSync(join(profile("lead"), "alta-peers.json"), JSON.stringify({ agents: [] }));
    expect(play("lead", []).tools).toEqual({});
  });
  it("the cap holds agent_send and Hermes' own tools that give work; the next day starts again", async () => {
    expect(await call("limits.set", { limits: limits() })).toEqual({});
    const message = { tool: "agent_send", params: { agent: "scout", message: "hi" } };
    const r = play("lead", [message, { hook: "pre_tool_call", with: { tool_name: "message_agent", args: { target: "@scout" } } }, message,
      { hook: "pre_tool_call", with: { tool_name: "terminal", args: { command: "ls" } } }, { hook: "pre_tool_call", with: { tool_name: "delegate_task", args: {} } }]);
    expect(r.answers[1]).toBeNull();
    expect(r.answers[2]).toEqual({ ok: false, error: expect.stringMatching(/^Alta holds this message back: scout reached its cap of 2 messages today/) });
    expect(r.answers.slice(3)).toEqual([null, null]);
    expect(await facts()).toEqual([{ name: "agent.messaged", agent: "scout", from: "lead" }, { name: "agent.messaged", agent: "scout", from: "lead" },
      { name: "agent.capped", agent: "scout", from: "lead", over: "agent", cap: 2, used: 2 }, { name: "agent.messaged", agent: "lead", from: "lead" }]);
    // What the engine counted already is not counted twice; a cap of another day holds nothing.
    const { last } = await call("events");
    await call("limits.set", { limits: limits({ seq: last, used: { agents: { scout: 1 }, spaces: { default: 1 } } }) });
    expect(play("lead", [message, message]).answers.map((a: any) => a.ok)).toEqual([true, false]);
    await call("limits.set", { limits: limits({ perAgent: 50, perSpace: 1 }) });
    expect(play("lead", [message]).answers[0].error).toMatch(/the space reached its cap of 1/);
    expect(await call("limits.set", { limits: { perAgent: 1 } })).toMatchObject({ code: "BadInput" });
  });
});
