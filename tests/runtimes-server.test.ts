// The server side of alta.runtime/0.1 (docs/standards/alta-runtime-0.1.md §3, §4, §9): the dispatcher
// (server/runtimes/), the abstract executors and checks that route to the bound runtime's adapter, the adapter
// openclaw's detect and runtime.install on the fake openclaw, and the release record's `runtime`. Everything runs in a
// temporary home with the fakes of tests/fakes (ALTA_SANDBOX=1).
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-runtimes-server-"));
Object.assign(process.env, sandboxEnv(home, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") }));
const R = await import("../server/runtimes/index.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const releases = await import("../server/lib/releases.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false };
const engine = () => createEngine({ caps, host: mac });
const state = join(home, ".local/state/alta");

/** A fake adapter that records every call and answers in JSON. */
function spy(id = "spy") {
  const seen: { verb: string; mode: string; input: any }[] = [];
  const mode = (verb: string, m: string) => (input: any) => {
    seen.push({ verb, mode: m, input });
    if (m === "validate") return [];
    if (m === "plan") return { summary: `${verb} planned`, writes: [] };
    if (m === "apply") return { ok: true, verb };
    if (m === "undo") return { ok: true, undone: true };
    if (m === "check") return verb === "check" ? { status: "pass", detail: `checked ${input.type}` } : { ok: true };
    return null;
  };
  const writing = (verb: string) => Object.fromEntries(["validate", "probe", "plan", "apply", "undo", "check"].map(m => [m, mode(verb, m)]));
  const verbs: any = {
    describe: () => ({ id }), detect: () => ({ present: true, version: "1.0.0", inRange: true, healthy: true, detail: "spy" }),
    check: (i: any) => mode("check", "check")(i),
  };
  for (const v of ["runtime.install", "runtime.update", "agent.render", "agent.remove", "bind", "automation.set", "repair", "send", "config.set", "read"]) verbs[v] = writing(v);
  return { adapter: { manifest: { id, adapter: "9.9.9" }, verbs }, seen };
}

const real = R.adapter("openclaw");
afterEach(() => {
  R.adapters().set("openclaw", real); R.adapters().delete("spy"); R.adapters().delete("testrt"); R.forgetInstalled();
  delete process.env.FAKE_OPENCLAW_GATEWAY; delete process.env.FAKE_OPENCLAW_VERSION;
});

/** A release record of a chart folder of this repository, as an install writes it. */
function installRelease(id: string, folder: string, extra: any = {}) {
  mkdirSync(join(state, "charts", id), { recursive: true });
  writeFileSync(join(state, "charts", id, "release.json"), JSON.stringify({ chart: id, version: "1.0.0", digest: "0".repeat(64), values: {}, installedAt: "2026-12-01T00:00:00Z",
    conditions: {}, folder: join(ROOT, folder), ...extra }));
}

describe("the dispatcher", () => {
  it("loads the adapters of runtimes/*: openclaw describes itself with its manifest", async () => {
    expect([...R.adapters().keys()]).toContain("openclaw");
    // Nothing recorded: the first of the registry that is installed (the fake openclaw is).
    expect(R.machineRuntime()).toBe("openclaw");
    const m = await R.call("openclaw", "describe", {}, "check");
    expect(m).toMatchObject({ schema: "alta.runtime/0.1", id: "openclaw", chart: "runtime-openclaw" });
    expect(m).toEqual(JSON.parse(readFileSync(join(ROOT, "runtimes/openclaw/runtime.json"), "utf8")));
    for (const v of ["describe", "detect", "runtime.install", "runtime.update", "agent.render", "agent.remove", "bind", "automation.set", "check", "repair", "send"])
      expect(R.adapter("openclaw").verbs[v], v).toBeTruthy();
  });
  it("refuses an input or an answer that does not survive JSON", async () => {
    R.adapters().set("testrt", { manifest: { id: "testrt", adapter: "0.0.1" }, verbs: {
      echo: { apply: (i: any) => ({ echo: i }) },
      date: { apply: () => ({ when: new Date() }) },
      nan: { apply: async () => ({ n: NaN }) },
      fn: { apply: () => ({ f: () => 1 }) },
    } });
    expect(await R.call("testrt", "echo", { a: [1, "x", null, { b: true }], gone: undefined }, "apply")).toEqual({ echo: { a: [1, "x", null, { b: true }] } });
    for (const bad of [{ f: () => 1 }, { d: new Date() }, { n: Infinity }, { b: Buffer.from("x") }, { a: [undefined] }, { s: Symbol("s") }, { m: new Map() }])
      expect(() => R.call("testrt", "echo", bad, "apply"), JSON.stringify(Object.keys(bad))).toThrow(/not JSON/);
    expect(() => R.call("testrt", "date", {}, "apply")).toThrow(/not JSON: date answer/);
    await expect(R.call("testrt", "nan", {}, "apply")).rejects.toThrow(/not JSON: nan answer/);
    expect(() => R.call("testrt", "fn", {}, "apply")).toThrow(/not JSON/);
    expect(() => R.call("testrt", "echo", {}, "undo")).toThrow(expect.objectContaining({ code: "RuntimeLacksVerb" }));
    expect(() => R.call("testrt", "nope", {}, "apply")).toThrow(expect.objectContaining({ code: "RuntimeLacksVerb" }));
    expect(() => R.call("nowhere", "describe", {}, "check")).toThrow(expect.objectContaining({ code: "RuntimeMissing" }));
  });
  it("binds a chart to its release's runtime, else to the world's", () => {
    R.adapters().set("spy", spy().adapter);
    mkdirSync(join(state, "charts", "bound-one"), { recursive: true });
    writeFileSync(join(state, "charts", "bound-one", "release.json"), JSON.stringify({ chart: "bound-one", version: "1.0.0", runtime: { id: "spy", version: "1.0.0", adapter: "9.9.9" } }));
    mkdirSync(join(state, "charts", "bound-gone"), { recursive: true });
    writeFileSync(join(state, "charts", "bound-gone", "release.json"), JSON.stringify({ chart: "bound-gone", version: "1.0.0", runtime: { id: "nanobot" } }));
    expect(R.boundRuntime()).toBe("openclaw");
    expect(R.boundRuntime("not-installed")).toBe("openclaw");
    expect(R.boundRuntime("bound-one")).toBe("spy");
    expect(R.boundRuntime("bound-gone")).toBe("openclaw");
  });
});

describe("the abstract executors and checks route to the bound adapter", () => {
  // [file of server/exec, executor id, its arguments, the verb, the abstract fields of the verb's input]
  const ROUTES: [string, string, any, string, any][] = [
    ["agent-chart.mjs", "agent.create", { chart: "bound-one", agent: "writer" }, "agent.render", { chart: "bound-one", agent: "writer" }],
    ["agent-chart.mjs", "agent.archive", { chart: "bound-one", agent: "writer" }, "agent.remove", { chart: "bound-one", agent: "writer" }],
    ["skill-install.mjs", "skill.install", { ref: "@steipete/weather" }, "agent.render", { agent: "main", skills: [{ id: "@steipete/weather" }] }],
    ["agent-render-main.mjs", "agent.render-main", { name: " Nova " }, "agent.render", { agent: "main", name: "Nova" }],
    ["automation-toggle.mjs", "automation.enable", { key: "brief" }, "automation.set", { key: "brief", state: "on" }],
    ["automation-toggle.mjs", "automation.disable", { key: "brief" }, "automation.set", { key: "brief", state: "off" }],
    ["automation-run.mjs", "automation.run", { key: "brief" }, "automation.set", { key: "brief", state: "once" }],
    ["channel-connect.mjs", "channel.connect", { channel: "telegram" }, "bind", { kind: "channel", provider: "telegram" }],
    ["channel-pair.mjs", "channel.pair-approve", { channel: "telegram", code: "ABCD2345" }, "bind", { kind: "channel", provider: "telegram", args: { code: "ABCD2345" } }],
    ["agent-message.mjs", "agent.message", { agent: "main", text: "hi" }, "send", { agent: "main", text: "hi" }],
    ["runtime-config-set.mjs", "runtime.config-set", { path: "talk.provider", value: "system" }, "config.set", { path: "talk.provider", value: "system" }],
    ["runtime-read.mjs", "runtime.read", { what: "update" }, "read", { what: "update" }],
    ["runtime-recover.mjs", "runtime.recover", {}, "repair", { kind: "runtime.recover", args: {} }],
    ["runtime-install.mjs", "runtime.install", { runtime: "openclaw" }, "runtime.install", {}],
    ["runtime-install.mjs", "runtime.update", { runtime: "openclaw" }, "runtime.update", {}],
  ];
  for (const [file, id, args, verb, fields] of ROUTES) it(`${id} → ${verb}`, async () => {
    const s = spy();
    // A chart bound to "spy" goes there; every other step goes to the machine's runtime, here the spy in its place.
    R.adapters().set("spy", s.adapter);
    R.adapters().set("openclaw", s.adapter);
    const mod = (await import(`../server/exec/${file}`)).default;
    const ex = mod.byId?.[id] ?? mod;
    expect(ex.id).toBe(id);
    expect(ex.validate(args)).toEqual([]);
    const probe = await ex.probe(args, { host: mac });
    expect(await ex.plan(args, probe, { host: mac })).toEqual({ summary: `${verb} planned`, writes: [] });
    expect(await ex.run(args, { log() {} })).toEqual({ ok: true, verb });
    const modes = s.seen.map(x => x.mode);
    expect(modes).toEqual(["validate", "probe", "plan", "apply"]);
    for (const x of s.seen) {
      expect(x.verb).toBe(verb);
      expect(x.input).toMatchObject({ ...fields, step: { do: id, args } });
    }
    expect(s.seen[2].input.probe).toBeNull();
  });
  it("an executor with undo routes its undo with the run's result and kept state", async () => {
    const s = spy();
    R.adapters().set("openclaw", s.adapter);
    const ex = (await import("../server/exec/automation-toggle.mjs")).default.byId["automation.enable"];
    expect(await ex.undo({ key: "brief" }, { result: { ok: true, id: "j1", changed: true }, state: { was: false } })).toEqual({ ok: true, undone: true });
    expect(s.seen.at(-1)).toMatchObject({ verb: "automation.set", mode: "undo", input: { key: "brief", state: "on", result: { ok: true, id: "j1" }, kept: { was: false } } });
    expect(s.seen.at(-1)!.input.result).toEqual({ ok: true, id: "j1", changed: true });
    // automation.run has no undo in the table: no undo is offered.
    expect((await import("../server/exec/automation-run.mjs")).default.undo).toBeUndefined();
  });
  it("the engine plans and runs a routed step end to end", async () => {
    const s = spy();
    R.adapters().set("openclaw", s.adapter);
    const e = engine();
    const p = await e.plan("automation.run", { key: "brief" });
    expect(p.card).toMatchObject({ summary: "automation.set planned" });
    expect((await e.run(p.planId, { agree: true, wait: true })).result).toEqual({ ok: true, verb: "automation.set" });
  });
  for (const c of [{ type: "agent", id: "writer" }, { type: "skill", name: "weather" }, { type: "channel", id: "telegram", state: "paired" }, { type: "model", mind: "local" },
    { type: "config", path: "talk.provider" }, { type: "permission", name: "microphone" }, { type: "identity" }, { type: "runtime", id: "openclaw", state: "alive" }])
    it(`the check ${c.type} → check`, async () => {
      // `paired` is Alta's too (RFC 0041): the owner paired through Alta, so the runtime's answer is the check's.
      if (c.type === "channel") { mkdirSync(join(home, ".local/state/alta"), { recursive: true }); writeFileSync(join(home, ".local/state/alta/paired.json"), JSON.stringify({ telegram: { who: "4242", at: "2026-12-21T00:00:00Z" } })); }
      const s = spy();
      R.adapters().set("openclaw", s.adapter);
      expect(await runCheck(c, { home })).toEqual({ status: "pass", detail: `checked ${c.type}` });
      expect(s.seen).toEqual([{ verb: "check", mode: "check", input: { ...c, via: "" } }]);
    });
  it("a check the bound adapter does not answer is unverifiable, never a pass", async () => {
    R.adapters().set("openclaw", { manifest: { id: "openclaw" }, verbs: {} });
    expect(await runCheck({ type: "agent", id: "writer" }, { home })).toMatchObject({ status: "unverifiable" });
    R.adapters().set("openclaw", real);
    expect(await runCheck({ type: "runtime", id: "nanobot" }, { home })).toMatchObject({ status: "unverifiable" });
  });
});

describe("the adapter openclaw on the fake openclaw", () => {
  it("detect: present, its version, in range, healthy", async () => {
    expect(await R.call("openclaw", "detect", {}, "check")).toMatchObject({ present: true, version: "2026.12.2", inRange: true, healthy: true });
    process.env.FAKE_OPENCLAW_GATEWAY = "down";
    expect(await R.call("openclaw", "detect", {}, "check")).toMatchObject({ present: true, inRange: true, healthy: false });
    process.env.FAKE_OPENCLAW_VERSION = "2026.10.1";
    expect(await R.call("openclaw", "detect", {}, "check")).toMatchObject({ present: true, version: "2026.10.1", inRange: false });
  });
  it("the check runtime: installed and alive, read only", async () => {
    const n = calls(home).length;
    expect((await runCheck({ type: "runtime", id: "openclaw" }, { home })).status).toBe("pass");
    expect((await runCheck({ type: "runtime", id: "openclaw", state: "alive" }, { home })).status).toBe("pass");
    process.env.FAKE_OPENCLAW_GATEWAY = "down";
    expect((await runCheck({ type: "runtime", id: "openclaw", state: "alive" }, { home })).status).toBe("fail");
    expect((await runCheck({ type: "runtime", id: "openclaw", state: "installed" }, { home })).status).toBe("pass");
    const argv = calls(home).slice(n).filter(c => c.bin === "openclaw").map(c => c.argv.join(" "));
    expect(new Set(argv)).toEqual(new Set(["--version", "gateway status --require-rpc"]));
  });
  it("runtime.install: present, in range and healthy, the plan says nothing to do and the run runs no install", async () => {
    const e = engine();
    const n = calls(home).length;
    const p = await e.plan("runtime.install", { runtime: "openclaw" });
    expect(p.card).toMatchObject({ already: true, writes: [], body: { en: expect.stringMatching(/^Nothing to do: OpenClaw 2026\.12\.2/), fr: expect.stringMatching(/^Rien à faire/) } });
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, changed: false, version: "2026.12.2" } });
    expect(calls(home).slice(n).filter(c => c.bin !== "openclaw")).toEqual([]);
    await expect(e.plan("runtime.install", { runtime: "nanobot" })).rejects.toMatchObject({ status: 400 });
  });
  it("runtime.install: when the Gateway does not answer, the plan is the engine's OpenClaw steps only (R6, then R9)", async () => {
    process.env.FAKE_OPENCLAW_GATEWAY = "down";
    const p = await engine().plan("runtime.install", { runtime: "openclaw" });
    expect(p.card.already).toBeUndefined();
    expect(p.card.command).toBe("alta-step machine apply --json --steps R6\nalta-step mind apply --json --steps R9");
    expect(p.card.body.en).toMatch(/Gateway does not answer/);
  });
});

describe("planIntegrity (alta-runtime §3)", () => {
  it("plan returns it; apply with it refuses when a fresh plan differs, and runs when it is the same", async () => {
    const step = { do: "runtime.read", args: { what: "update" } };
    const card = await R.call("openclaw", "read", { what: "update", step }, "plan");
    expect(card.planIntegrity).toMatch(/^[0-9a-f]{64}$/);
    expect((await R.call("openclaw", "read", { what: "update", step }, "plan")).planIntegrity).toBe(card.planIntegrity);
    expect(await R.call("openclaw", "read", { what: "update", step, planIntegrity: "0".repeat(64) }, "apply")).toEqual({ ok: false, error: "the state changed since the plan; plan again" });
    expect(await R.call("openclaw", "read", { what: "update", step, planIntegrity: card.planIntegrity }, "apply")).toMatchObject({ ok: true, what: "update" });
    // Without it, apply behaves as before.
    expect(await R.call("openclaw", "read", { what: "update", step }, "apply")).toMatchObject({ ok: true });
  });
  it("the state the plan was drawn from is in it: the Gateway going down changes runtime.install's", async () => {
    const step = { do: "runtime.install", args: { runtime: "openclaw" } };
    const up = (await R.call("openclaw", "runtime.install", { step }, "plan")).planIntegrity;
    process.env.FAKE_OPENCLAW_GATEWAY = "down";
    expect((await R.call("openclaw", "runtime.install", { step }, "plan")).planIntegrity).not.toBe(up);
  });
});

describe("the release record keeps the runtime", () => {
  it("an install writes runtime { id, version, adapter, target }, read from detect and the manifest", async () => {
    const r = await releases.admit({ id: "morning-brief" }, mac);
    expect(r).toMatchObject({ ok: true, chart: "morning-brief", revision: 1 });
    const rec = JSON.parse(readFileSync(join(state, "charts", "morning-brief", "release.json"), "utf8"));
    const manifest = JSON.parse(readFileSync(join(ROOT, "runtimes/openclaw/runtime.json"), "utf8"));
    expect(rec.runtime).toEqual({ id: "openclaw", version: "2026.12.2", adapter: manifest.adapter, target: "local" });
    expect(R.boundRuntime("morning-brief")).toBe("openclaw");
  });
});

describe("targets (alta-runtime §3): today, this machine only", () => {
  it("a verb gets the target in its context, local by default; another target is refused", async () => {
    const seen: unknown[] = [];
    R.adapters().set("targetrt", { manifest: { id: "targetrt", adapter: "0.0.1" }, verbs: { detect: (_i: unknown, ctx: { target: string }) => { seen.push(ctx.target); return { present: true, detail: "ok" }; } } });
    await R.call("targetrt", "detect", {}, "check");
    expect(seen).toEqual(["local"]);
    expect(() => R.call("targetrt", "detect", {}, "check", { target: "studio-mini" })).toThrow(/this machine only/);
    R.adapters().delete("targetrt");
  });
});

const { renderInput, automationOwner } = await import("../server/runtimes/render-input.mjs" as any);
describe("RenderInput (alta-runtime §3): the server resolves the chart, the adapter never reads it", () => {
  it("a long message reaches the agent whole, after what the engine puts before it", () => {
    const folder = join(home, "long-message");
    cpSync(join(ROOT, "examples/chart-agent/morning-brief"), folder, { recursive: true });
    writeFileSync(join(folder, "automations/morning-brief.message.md"), `${"Say what matters. ".repeat(600)}Then stop.`);
    installRelease("morning-brief", "", { folder, values: { hour: "06:45" } });
    expect(renderInput({ chart: "morning-brief", agent: "brief" }).automations[0].text).toMatch(/Then stop\.$/);
  });
  it("every field, from the installed chart and its release", () => {
    installRelease("morning-brief", "examples/chart-agent/morning-brief", { values: { hour: "06:45" }, render: { timezone: "Europe/Paris", owner_display: "Sam" } });
    const i = renderInput({ chart: "morning-brief", agent: "brief" });
    expect(Object.keys(i).sort()).toEqual(["agent", "automations", "chart", "files", "instanceAgents", "name", "owner", "tools"]);
    expect(i.instanceAgents).toEqual(["brief"]);
    expect(i.owner).toEqual({ chart: "morning-brief", revision: 1 });
    expect(i).toMatchObject({ chart: "morning-brief", agent: "brief", name: { en: "Brief", fr: "Brief" } });
    expect(i.files.map((f: any) => f.path)).toEqual(["AGENTS.md", "SOUL.md", "IDENTITY.md"]);
    expect(i.files.every((f: any) => typeof f.text === "string" && !f.text.includes("{{home}}"))).toBe(true);
    expect(i.tools.allow).toEqual(["channel.send", "mcp.gbrain.recall", "web.browse"]);
    expect(i.tools.deny).toEqual(expect.arrayContaining(["fs.read", "fs.write", "fs.edit", "shell.run"]));
    expect(i.automations).toHaveLength(1);
    expect(i.automations[0]).toMatchObject({ key: "morning-brief", title: { en: "Morning brief" }, when: { cron: "45 6 * * *", tz: "Europe/Paris" }, optional: false });
    expect(i.automations[0].text.length).toBeGreaterThan(0);
    expect(JSON.parse(JSON.stringify(i))).toEqual(i);
    expect(automationOwner("morning-brief")).toEqual({ chart: "morning-brief", agent: "brief", owner: { chart: "morning-brief", revision: 1 } });
    expect(automationOwner("nothing-here")).toEqual({});
  });
  it("what the server cannot resolve is an error, never a guess", () => {
    expect(renderInput({ agent: "brief" })).toEqual({ error: "no chart named" });
    expect(renderInput({ chart: "not-installed", agent: "brief" })).toEqual({ error: "the chart not-installed is not installed" });
    expect(renderInput({ chart: "morning-brief", agent: "ghost" })).toEqual({ error: "the chart morning-brief has no agent ghost" });
  });
  it("agent.create sends the whole RenderInput to the bound adapter; automation.set names the automation's chart and agent", async () => {
    const s = spy();
    R.adapters().set("openclaw", s.adapter);
    const create = (await import("../server/exec/agent-chart.mjs")).default.byId["agent.create"];
    await create.run({ chart: "morning-brief", agent: "brief" }, { log() {} });
    const sent = s.seen.at(-1)!.input;
    expect(sent).toMatchObject({ ...renderInput({ chart: "morning-brief", agent: "brief" }), step: { do: "agent.create", args: { chart: "morning-brief", agent: "brief" } } });
    await create.run({ chart: "not-installed", agent: "brief" }, { log() {} });
    expect(s.seen.at(-1)!.input).toMatchObject({ chart: "not-installed", agent: "brief", error: "the chart not-installed is not installed" });
    const on = (await import("../server/exec/automation-toggle.mjs")).default.byId["automation.enable"];
    await on.run({ key: "morning-brief" }, { log() {} });
    expect(s.seen.at(-1)).toMatchObject({ verb: "automation.set", input: { chart: "morning-brief", agent: "brief", owner: { chart: "morning-brief", revision: 1 }, key: "morning-brief", state: "on" } });
  });
  it("the adapter openclaw takes RenderInput without a step (an adapter in another process gets no step)", async () => {
    const i = renderInput({ chart: "morning-brief", agent: "brief" });
    const card = await R.call("openclaw", "agent.render", i, "plan");
    expect(card.title.en).toBe("Create the agent Brief");
    expect(card.body.en).toMatch(/^Its 3 text files/);
    expect(R.call("openclaw", "agent.render", { chart: "morning-brief", agent: "main", files: [] }, "validate")).toEqual(["agent: main is the runtime's own main agent, never a chart's"]);
  });
});

describe("locate (alta-runtime §3) and the agent files compared through it", () => {
  it("openclaw: one folder, its home and its work; the files present in it", () => {
    const dir = join(home, ".openclaw", "workspace-keeper");
    mkdirSync(join(dir, "runbooks"), { recursive: true });
    writeFileSync(join(dir, "AGENTS.md"), "a\n");
    writeFileSync(join(dir, "runbooks", "daily.md"), "b\n");
    const runtime = { home: join(home, ".openclaw") };
    expect(R.call("openclaw", "locate", {}, "check")).toEqual({ runtime });
    expect(R.runtimePaths("openclaw")).toEqual(runtime);
    expect(R.runtimeEnv("openclaw")).toEqual({ ALTA_RUNTIME: "openclaw", ALTA_RUNTIME_HOME: join(home, ".openclaw") });
    expect(R.locate("openclaw", "keeper")).toEqual({ runtime, home: dir, work: dir, files: [{ path: "AGENTS.md", at: join(dir, "AGENTS.md") }, { path: "runbooks/daily.md", at: join(dir, "runbooks", "daily.md") }] });
    expect(R.locate("openclaw", "nobody")).toEqual({ runtime, home: join(home, ".openclaw", "workspace-nobody"), work: join(home, ".openclaw", "workspace-nobody"), files: [] });
    expect(R.locate("nowhere", "keeper")).toBeNull();
  });
  it("the check file on an agent's file (agent:<id>/<path>) asks the bound runtime where it is", async () => {
    expect((await runCheck({ type: "file", path: "agent:keeper/runbooks/daily.md" }, { home })).status).toBe("pass");
    expect((await runCheck({ type: "file", path: "agent:keeper/NOTES.md" }, { home })).status).toBe("fail");
    expect((await runCheck({ type: "file", path: "agent:keeper/../x" }, { home })).status).toBe("unverifiable");
    R.adapters().set("openclaw", { ...real, verbs: { ...real.verbs, locate: undefined } });
    expect((await runCheck({ type: "file", path: "agent:keeper/AGENTS.md" }, { home })).status).toBe("unverifiable");
  });
  it("edited files are read where the bound runtime's locate says, not in a folder the server assumes", async () => {
    const C = await import("../server/lib/charts.mjs" as any);
    installRelease("morning-brief", "examples/chart-agent/morning-brief", { render: { timezone: "Europe/Paris" }, runtime: { id: "spy", version: "1.0.0", adapter: "9.9.9" } });
    const r = C.release("morning-brief");
    const elsewhere = mkdtempSync(join(tmpdir(), "world-locate-"));
    const want = (await import("../server/runtimes/render-input.mjs" as any)).renderInput({ chart: "morning-brief", agent: "brief" }).files;
    for (const f of want) writeFileSync(join(elsewhere, f.path), f.path === "SOUL.md" ? "changed by hand\n" : f.text);
    const s = spy();
    s.adapter.verbs.locate = (i: any) => ({ runtime: { home: elsewhere }, home: elsewhere, work: elsewhere, files: want.map((f: any) => ({ path: f.path, at: join(elsewhere, f.path) })) });
    R.adapters().set("spy", s.adapter);
    const rel = await import("../server/lib/releases.mjs" as any);
    const folder = join(ROOT, "examples/chart-agent/morning-brief");
    expect(rel.editedFiles({ ...r, kept: folder, digest: rel.digest(folder) })).toEqual({ state: "edited", files: [{ agent: "brief", file: "SOUL.md", state: "changed" }] });
    writeFileSync(join(elsewhere, "SOUL.md"), want.find((f: any) => f.path === "SOUL.md").text);
    expect(rel.editedFiles({ ...r, kept: folder, digest: rel.digest(folder) })).toEqual({ state: "same", files: [] });
  });
});

describe("the machine's runtime (alta-runtime §4): recorded, else the first installed, else the registry's first", () => {
  it("names no runtime: the recorded runtime chart wins, then what is installed, in the registry's order", () => {
    const order = R.registryOrder() as string[];
    expect(order[0]).toBe("openclaw");
    // Nothing installed: the registry's first.
    R.adapters().set("openclaw", { ...real, helpers: { ...real.helpers, installed: () => false } });
    R.forgetInstalled();
    expect(R.machineRuntime()).toBe(order[0]);
    // Only the second is installed: it is the machine's.
    const second = order[1];
    const keep = R.adapter(second);
    R.adapters().set(second, { ...keep, helpers: { ...(keep.helpers ?? {}), installed: () => true } });
    R.forgetInstalled();
    expect(R.machineRuntime()).toBe(second);
    expect(R.boundRuntime()).toBe(second);
    R.adapters().set(second, keep);
    R.forgetInstalled();
    // A recorded runtime chart wins over what is found.
    R.adapters().set("openclaw", real);
    mkdirSync(join(state, "charts", `runtime-${second}`), { recursive: true });
    writeFileSync(join(state, "charts", `runtime-${second}`, "release.json"), JSON.stringify({ chart: `runtime-${second}`, version: "1.0.0" }));
    expect(R.machineRuntime()).toBe(second);
    rmSync(join(state, "charts", `runtime-${second}`), { recursive: true });
    expect(R.machineRuntime()).toBe("openclaw");
  });
  it("the server looks for programs in the folders the manifests name (`bin`)", async () => {
    const bins = await import("../server/lib/bins.mjs" as any);
    const { runtimeBins } = await import("../server/runtimes/manifests.mjs" as any);
    for (const d of runtimeBins(home)) expect(bins.EXTRA).toContain(d);
    const m = JSON.parse(readFileSync(join(ROOT, "runtimes/openclaw/runtime.json"), "utf8"));
    for (const b of m.bin ?? []) expect(runtimeBins(home)).toContain(join(home, b.replace(/^~\//, "")));
  });
});

describe("ctx: secrets and the server's jobs", () => {
  it("a secret of the run reaches the adapter in ctx.secrets, once, never in the input", async () => {
    const seen: any[] = [];
    R.adapters().set("testrt", { manifest: { id: "testrt", adapter: "0.0.1" }, verbs: { bind: { apply: (i: any, ctx: any) => {
      const first = ctx.secrets.token, again = ctx.secrets.token;
      seen.push({ input: i, first: first?.toString(), again });
      return { ok: true };
    } } } });
    const given = new Map([["token", Buffer.from("123456:abc")]]);
    await R.call("testrt", "bind", { kind: "channel", provider: "telegram" }, "apply", { secret: (n: string) => { const b = given.get(n) ?? null; given.delete(n); return b; } });
    expect(seen).toEqual([{ input: { kind: "channel", provider: "telegram" }, first: "123456:abc", again: null }]);
  });
  it("runtime.install and runtime.update are jobs; an adapter may answer with one, or at once", async () => {
    const { executorInfo } = await import("../server/runs/registry.mjs" as any);
    const { EXECUTORS } = await import("../core/runs/executors");
    for (const id of ["runtime.install", "runtime.update"]) {
      expect(executorInfo(id)).toMatchObject({ job: true, progress: true });
      expect(EXECUTORS.find(e => e.id === id)).toMatchObject({ job: true, progress: true });
    }
    let end: ((ok: boolean, e?: string) => void) | undefined;
    const s = spy();
    s.adapter.verbs["runtime.install"].apply = (_i: any, ctx: any) => { const j = ctx.host.jobs.start(); end = j.end; return { ok: true, job: j.id }; };
    R.adapters().set("openclaw", s.adapter);
    const e = engine();
    const p = await e.plan("runtime.install", { runtime: "openclaw" });
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, running: true } });
    end!(false, "the installer stopped");
    expect(e.get(r.id)).toMatchObject({ state: "failed", result: { running: false, ok: false, error: "the installer stopped" } });
  });
});

describe("agent.message: why the agent did not answer", () => {
  it("says what OpenClaw said, on one short line; nothing more when it said nothing", async () => {
    const { whyNot } = await import("../runtimes/openclaw/exec/agent-message.mjs" as any);
    expect(whyNot('{"ok":false,"error":{"type":"cli_error","message":"Failed to authenticate: OAuth session expired and could not be refreshed"}}', ""))
      .toBe("the agent did not answer: Failed to authenticate: OAuth session expired and could not be refreshed");
    expect(whyNot("", "warming up\nError: model not found\n\n")).toBe("the agent did not answer: Error: model not found");
    expect(whyNot('{"error":"no such agent"}', "noise")).toBe("the agent did not answer: no such agent");
    expect(whyNot("", "")).toBe("the agent did not answer");
    expect(whyNot("not json", "x".repeat(900)).length).toBeLessThanOrEqual("the agent did not answer: ".length + 300);
  });
});

describe("agent.message: the agent's words in OpenClaw's JSON", () => {
  it("reads result.payloads (OpenClaw 2026.12.4), the older fields, and plain text", async () => {
    const { parse } = await import("../runtimes/openclaw/exec/agent-message.mjs" as any);
    const now = { runId: "r1", status: "ok", result: { payloads: [{ text: "Reading the draft." }, { text: 'Fine.\n{"verdict":"yes"}' }, { mediaUrl: "x" }], meta: { durationMs: 5 } } };
    expect(parse(JSON.stringify(now))).toBe('Reading the draft.\n\nFine.\n{"verdict":"yes"}');
    expect(parse('{"payloads":[{"text":"ok"}]}')).toBe("ok");
    expect(parse('{"reply":"hello"}')).toBe("hello");
    expect(parse('{"result":{"text":"older"}}')).toBe("older");
    expect(parse("just words\n")).toBe("just words");
  });
});

describe("send: a session of its own", () => {
  it("OpenClaw gets --session-key when the input names a session, its main session otherwise; a bad key is left out", async () => {
    const { spawnSync } = await import("node:child_process");
    const env = { ...process.env, ...sandboxEnv(undefined, { FAKE_OPENCLAW_REPLY: "{agent} in {session}" }) };
    const ROOT = join(__dirname, "..");
    const script = `const rt = await import(${JSON.stringify(join(ROOT, "server/runtimes/index.mjs"))});
      const out = [];
      for (const session of ["flow:20261212-abcdef:translate@nl-be:r1:a1", undefined, "--evil option"])
        out.push((await rt.call("openclaw", "send", { agent: "main", text: "hi", ...(session ? { session } : {}) }, "apply")).reply);
      console.log(JSON.stringify(out));`;
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { env, encoding: "utf8", cwd: ROOT });
    expect(r.stderr).toBe("");
    expect(JSON.parse(r.stdout.trim().split("\n").at(-1)!)).toEqual(["main in flow:20261212-abcdef:translate@nl-be:r1:a1", "main in main", "main in main"]);
  });
});
