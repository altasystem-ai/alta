// The server's contracts: route table with capabilities, executor table, run engine (plan → agreement → run),
// local and hosted modes, the test sandbox, the save v2. Every server runs on the demo state, in a temporary home,
// with the fake programs of tests/fakes/ only.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { EXECUTORS as CORE_EXECUTORS, executorTableProblems } from "../core/runs/executors";
import { PKG_PHASES } from "../core/runs/phases";
import { calls, runServer, sandboxEnv, startServer, type Running } from "./helpers/server";

// In-process modules read their environment when loaded: the sandbox comes first.
const home = mkdtempSync(join(tmpdir(), "world-runs-"));
Object.assign(process.env, sandboxEnv(home));
const { EXECUTORS, unsupported } = await import("../server/runs/registry.mjs" as any);
const engineModule = await import("../server/runs/engine.mjs" as any);
const { createEngine } = engineModule;
const { TABLE } = await import("../server/routes/index.mjs" as any);
const { sign } = await import("../server/lib/mode.mjs" as any);
const { cleanSave } = await import("../server/server.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui"] };
const allCaps = { ask: true, install: true, setup: true, forge: true, pay: false };
const engine = (over: Record<string, unknown> = {}) => createEngine({ caps: allCaps, host: mac, ...over });
const status = async (p: Promise<unknown>) => { try { await p; return 200; } catch (e: any) { return e.status; } };

describe("executor table", () => {
  it("the server's table and the core's list hold the same executors", () => {
    const pick = (e: any) => [e.id, e.cap, e.os.join(), e.hosted, e.writes];
    expect(EXECUTORS.map(pick)).toEqual(CORE_EXECUTORS.map(pick));
  });
  it("the executors present in this build include those of every lot merged so far", () => {
    const present = engine().list().filter((e: any) => e.present).map((e: any) => e.id);
    expect(present).toEqual(expect.arrayContaining(["agent.message", "voice.hear", "voice.make", "voice.say", "setup.base", "automation.enable", "automation.disable", "skill.install", "runtime.bind", "agent.render-main", "llm.signin", "runtime.config-set", "channel.connect", "channel.pair-approve", "automation.run", "runtime.read", "pkg.install", "mac.open-pane", "app.open", "setup.alta-plan", "setup.alta-apply", "setup.alta-check", "setup.brew", "setup.base", "setup.alta-os", "setup.machine", "workflow.install", "connector.connect", "prefs.set", "backup.init", "backup.run", "backup.restore-test", "backup.schedule", "tablet.pair", "memory.import", "agent.create", "agent.archive", "service.restart", "model.pull", "signin.refresh", "runtime.recover", "transcription.connect"]));
  });
  it("support is decided from the table", () => {
    const am = EXECUTORS.find((e: any) => e.id === "agent.message");
    expect(unsupported(am, { ...mac, os: "windows" })).toMatchObject({ reason: "os" });
    expect(unsupported(EXECUTORS.find((e: any) => e.id === "setup.brew"), { os: "macos", mode: "hosted", has: [] })).toMatchObject({ reason: "hosted" });
    expect(unsupported(am, mac)).toBeNull();
  });
});

describe("run engine", () => {
  it("plans, takes the agreement, runs once, through the fake openclaw, text on stdin only", async () => {
    const e = engine();
    const secret = "private instruction 42";
    const p = await e.plan("agent.message", { agent: "operator", text: secret });
    expect(p.card.summary).toMatch(/operator/);
    expect(await status(e.run(p.planId, { agree: false }))).toBe(400);
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, reply: "operator heard you (22 characters)." } });
    expect(await status(e.run(p.planId, { agree: true }))).toBe(409); // single use
    expect(e.get(r.id).state).toBe("ok");
    const c = calls(home).filter(x => x.argv[0] === "agent");
    expect(c.at(-1)).toMatchObject({ argv: ["agent", "--agent", "operator", "--timeout", "180", "--message-file", "-", "--json"], stdinBytes: 22 });
    expect(JSON.stringify(calls(home))).not.toContain("private instruction");
  });
  it("refuses: unknown executor, capability off, unsupported system before any probe, not in this version, bad arguments", async () => {
    const before = calls(home).length;
    expect(await status(engine().plan("shell.exec", {}))).toBe(404);
    expect(await status(engine({ caps: { ...allCaps, ask: false } }).plan("agent.message", { agent: "main", text: "x" }))).toBe(403);
    const u = engine({ host: { ...mac, os: "windows" } });
    await expect(u.plan("agent.message", { agent: "main", text: "x" })).rejects.toMatchObject({ status: 409, body: { error: "unsupported", reason: "os" } });
    await expect(engine({ host: { os: "linux", arch: "x64", mode: "hosted", has: [] } }).plan("setup.brew", {})).rejects.toMatchObject({ status: 409, body: { reason: "os" } });
    await expect(engine({ execDir: join(__dirname, "fixtures", "nowhere") }).plan("channel.reconnect", { channel: "telegram" })).rejects.toMatchObject({ status: 404, body: { error: "not in this version", executor: "channel.reconnect" } });
    await expect(engine().plan("agent.message", { agent: "Boss!", text: "" })).rejects.toMatchObject({ status: 400, body: { problems: ["agent: an agent's runtime name, 64 characters at most", "text needed"] } });
    expect(calls(home).length).toBe(before); // nothing ran, nothing probed a program
  });
  it("a plan expires after 5 minutes and belongs to its executor", async () => {
    let now = 1_000_000;
    const e = engine({ now: () => now });
    const p = await e.plan("agent.message", { agent: "main", text: "hi" });
    expect(await status(e.run(p.planId, { agree: true, executor: "skill.install" }))).toBe(409);
    now += 5 * 60 * 1000 + 1;
    expect(await status(e.run(p.planId, { agree: true }))).toBe(410);
    expect(await status(e.run("nope", { agree: true }))).toBe(404);
  });
  it("runs one at a time, and a run can be cancelled", async () => {
    process.env.FAKE_OPENCLAW_AGENT_DELAY_MS = "1500";
    const e = engine();
    const a = await e.plan("agent.message", { agent: "main", text: "a" });
    const b = await e.plan("agent.message", { agent: "main", text: "b" });
    const r = await e.run(a.planId, { agree: true });
    expect(r.state).toBe("running");
    expect(await status(e.run(b.planId, { agree: true }))).toBe(409);
    e.cancel(r.id);
    await new Promise(res => setTimeout(res, 300));
    expect(e.get(r.id).state).toBe("cancelled");
    delete process.env.FAKE_OPENCLAW_AGENT_DELAY_MS;
  });
  it("a failing agent fails the run cleanly", async () => {
    process.env.FAKE_OPENCLAW_FAIL = "agent";
    const r = await engine().direct("agent.message", { agent: "main", text: "x" });
    expect(r).toMatchObject({ state: "failed", result: { ok: false } });
    delete process.env.FAKE_OPENCLAW_FAIL;
  });
});

// Live progress, undo, the one click, what is missing, and a step's inputs turned into arguments: with the test
// executors of tests/fixtures/exec (real rows of the table, files that touch only the test's temporary folder).
describe("run engine: progress, undo, one click, missing, step inputs", () => {
  const dir = mkdtempSync(join(tmpdir(), "world-engine-"));
  const stateFile = join(dir, "config.json"), openedFile = join(dir, "opened.txt"), journalFile = join(dir, "logs", "runs.jsonl");
  const host = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "keychain", "audio"] };
  const fx = (over: Record<string, unknown> = {}) => createEngine({ caps: allCaps, host, execDir: join(__dirname, "fixtures", "exec"), journal: journalFile, stateFile, openedFile, ...over });
  const until = async (e: any, id: string, ok: (r: any) => boolean) => { for (let i = 0; i < 300; i++) { const r = e.get(id); if (ok(r)) return r; await new Promise(res => setTimeout(res, 10)); } throw new Error("timeout"); };
  const cfg = () => JSON.parse(readFileSync(stateFile, "utf8"));
  const locale = {
    id: "set-locale", kind: "action", title: { en: "Locale", fr: "Langue" },
    inputs: [{ id: "locale", kind: "text", label: { en: "Locale", fr: "Langue" }, max: 20 }, { id: "token", kind: "secret", label: { en: "Token", fr: "Jeton" }, required: false }],
    run: { do: "runtime.config-set", args: { path: "talk.speechLocale", value: { input: "locale" } } },
  };

  it("a step's inputs become the arguments through the core's resolveArgs; undo auto puts the old value back", async () => {
    writeFileSync(stateFile, JSON.stringify({ "talk.speechLocale": "en-US" }));
    const e = fx();
    const p = await e.planStep(locale, { locale: "fr-FR-unique-7731" }, {});
    expect(p).toMatchObject({ executor: "runtime.config-set", secretIds: [], saves: {}, card: { summary: "Set talk.speechLocale", undo: { how: "auto", text: { en: expect.any(String), fr: expect.any(String) } } } });
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", undo: { how: "auto", available: true } });
    expect(cfg()["talk.speechLocale"]).toBe("fr-FR-unique-7731");
    expect(JSON.stringify(r)).not.toContain("en-US"); // what the undo keeps is never shown
    const u = await e.undo(r.id);
    await until(e, u.id, x => x.state !== "running");
    expect(e.get(u.id)).toMatchObject({ state: "ok", undoOf: r.id });
    expect(cfg()["talk.speechLocale"]).toBe("en-US");
    expect(e.get(r.id).undo).toMatchObject({ available: false, by: u.id });
    await expect(e.undo(r.id)).rejects.toMatchObject({ status: 409, body: { error: "already undone" } });
    // A key that was not there is removed again.
    writeFileSync(stateFile, "{}");
    const r2 = await e.run((await e.plan("runtime.config-set", { path: "talk.provider", value: "system" })).planId, { agree: true, wait: true });
    expect(cfg()).toEqual({ "talk.provider": "system" });
    const u2 = await e.undo(r2.id);
    await until(e, u2.id, x => x.state !== "running");
    expect(cfg()).toEqual({});
  });
  it("an undo that failed can be tried again", async () => {
    writeFileSync(stateFile, JSON.stringify({ "talk.provider": "old" }));
    let fail = true;
    const e = fx({ failUndo: () => fail });
    const r = await e.run((await e.plan("runtime.config-set", { path: "talk.provider", value: "new" })).planId, { agree: true, wait: true });
    const u = await e.undo(r.id, { wait: true });
    expect((await until(e, u.id, x => x.state !== "running")).state).toBe("failed");
    expect(e.get(r.id).undo.available).toBe(true);
    fail = false;
    const v = await e.undo(r.id);
    expect((await until(e, v.id, x => x.state !== "running")).state).toBe("ok");
    expect(cfg()).toEqual({ "talk.provider": "old" });
  });
  it("the journal holds no argument value, from args or from a step's inputs", async () => {
    const j = readFileSync(journalFile, "utf8");
    for (const v of ["fr-FR-unique-7731", "en-US", "talk.", "system"]) expect(j).not.toContain(v);
    const events = j.trim().split("\n").map(l => JSON.parse(l));
    expect(events.map(x => x.event)).toEqual(expect.arrayContaining(["start", "end", "undo-start", "undo-end"]));
    // A failed run adds `error`, its result's error (one cleaned line): never an argument value (checked above).
    for (const x of events) expect(Object.keys(x).every(k => ["at", "event", "executor", "run", "state", ...(x.state === "failed" ? ["error"] : [])].includes(k))).toBe(true);
  });
  it("only undoes what declares undo auto, once it finished", async () => {
    const e = fx({ stepMs: 5 });
    const r = await e.run((await e.plan("pkg.install", { pkg: "ffmpeg" })).planId, { agree: true, wait: true });
    expect(r.undo).toEqual({ how: "command", available: false });
    await expect(e.undo(r.id)).rejects.toMatchObject({ status: 409 });
    await expect(e.undo("nope")).rejects.toMatchObject({ status: 404 });
    const p = await e.plan("pkg.install", { pkg: "codex" });
    expect(p.card.undo).toMatchObject({ how: "command", command: "brew uninstall codex", text: { en: "To undo it later, run: brew uninstall codex" } });
  });
  it("live progress while it runs: the phase going and the percent of the whole run, 100 when it ends; cancel stops it", async () => {
    const e = fx({ stepMs: 80 });
    const p = await e.plan("pkg.install", { pkg: "ollama" });
    expect(p.card.phases).toEqual(PKG_PHASES);
    const r = await e.run(p.planId, { agree: true });
    const mid = await until(e, r.id, x => x.progress?.percent === 50);
    expect(mid).toMatchObject({ state: "running", progress: { phase: "download", percent: 50 } });
    // An unknown phase changes nothing; the next one names its phase.
    expect((await until(e, r.id, x => x.progress?.phase === "install")).progress.percent).toBe(90);
    expect((await until(e, r.id, x => x.state !== "running")).progress).toMatchObject({ phase: "install", percent: 100 });
    const c = await e.run((await e.plan("pkg.install", { pkg: "ollama" })).planId, { agree: true });
    await until(e, c.id, x => x.progress?.percent === 10);
    e.cancel(c.id);
    expect((await until(e, c.id, x => x.state !== "running")).state).toBe("cancelled");
  });
  it("one click for an executor with card none that writes nothing; never for one that writes", async () => {
    const e = fx();
    const r = await e.direct("mac.open-pane", { pane: "microphone" });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, opened: "microphone" } });
    expect(readFileSync(openedFile, "utf8")).toBe("microphone\n");
    await expect(e.direct("runtime.config-set", { path: "talk.provider", value: "x" })).rejects.toMatchObject({ status: 409 });
    await expect(e.direct("pkg.install", { pkg: "ffmpeg" })).rejects.toMatchObject({ status: 409 });
    await expect(e.direct("mac.open-pane", { pane: "desktop" })).rejects.toMatchObject({ status: 400 });
    // From a step too, and still the capability and support rules.
    const step = { id: "open-mic", run: { do: "mac.open-pane", args: { pane: "microphone" } } };
    expect((await e.direct(null, null, { step, values: {}, answers: {} })).state).toBe("ok");
    await expect(fx({ host: { ...host, mode: "hosted", has: [] } }).direct("mac.open-pane", { pane: "speech" })).rejects.toMatchObject({ status: 409, body: { reason: "hosted" } });
    expect(e.list().find((x: any) => x.id === "mac.open-pane")).toMatchObject({ card: "none", writes: false, present: true });
  });
  it("says what is missing and what installs it; the run is refused until it is there", async () => {
    const e = fx();
    const p = await e.plan("connector.connect", { id: "google", email: "a@b.co" });
    expect(p.card.missing).toMatchObject({ workflow: "google", executor: "workflow.install", args: { id: "google" }, text: { en: expect.stringMatching(/not installed/), fr: expect.stringMatching(/installé/) } });
    await expect(e.run(p.planId, { agree: true })).rejects.toMatchObject({ status: 409, body: { error: "missing" } });
  });
  it("validate runs before any probe, and an executor without validate is refused", async () => {
    const e = fx();
    writeFileSync(stateFile + ".probed", "0");
    await expect(e.plan("runtime.config-set", { path: "talk.provider", value: "refuse-me" })).rejects.toMatchObject({ status: 400, body: { problems: ["value refused by the executor"] } });
    await expect(e.plan("runtime.config-set", { path: "gateway.auth.token", value: "x" })).rejects.toMatchObject({ status: 400, body: { problems: [expect.stringMatching(/path must be one of/)] } });
    await expect(e.plan("runtime.config-set", { path: "talk.provider" })).rejects.toMatchObject({ status: 400, body: { problems: ["value is required"] } });
    expect(readFileSync(stateFile + ".probed", "utf8")).toBe("0"); // no probe ran
    await e.plan("runtime.config-set", { path: "talk.provider", value: "ok" });
    expect(readFileSync(stateFile + ".probed", "utf8")).toBe("1");
    await expect(e.plan("channel.reconnect", { channel: "telegram" })).rejects.toMatchObject({ status: 500, body: { error: "executor without validate, plan or run" } });
  });
  it("secrets: never in args nor in a plan; the agreement takes none for an executor without a secret argument", async () => {
    const e = fx();
    await expect(e.plan("channel.connect", { channel: "telegram", token: "123:abc" })).rejects.toMatchObject({ status: 400, body: { error: "secret-in-args" } });
    await expect(e.plan("runtime.config-set", { path: "talk.provider", value: "sk-abcdef123" })).rejects.toMatchObject({ status: 400, body: { error: "secret-in-args" } });
    await expect(e.planStep(locale, { locale: "fr-FR", token: "S3CR3T-value" }, {})).rejects.toMatchObject({ status: 400, body: { error: "secret-in-args" } });
    await expect(e.plan("runtime.config-set", { path: "talk.provider", value: { input: "locale" } })).rejects.toMatchObject({ status: 400, body: { problems: ["value: a reference must be resolved before the plan"] } });
    const p = await e.planStep(locale, { locale: "fr-FR" }, {});
    await expect(e.run(p.planId, { agree: true, secrets: { token: "S3CR3T-value" } })).rejects.toMatchObject({ status: 400, body: { error: "bad secrets" } });
    expect((await e.run(p.planId, { agree: true, wait: true })).state).toBe("ok"); // the plan was not spent
  });
  it("a step's inputs are checked in words before anything is planned", async () => {
    const e = fx();
    await expect(e.planStep(locale, {}, {})).rejects.toMatchObject({ status: 400, body: { error: "bad inputs", problems: ["locale is required", "value is required"] } });
    await expect(e.planStep(locale, { locale: "x".repeat(21) }, {})).rejects.toMatchObject({ status: 400, body: { problems: [expect.stringMatching(/longer than 20/)] } });
    const fromAnswer = { ...locale, inputs: [], run: { do: "runtime.config-set", args: { path: "talk.speechLocale", value: { answer: "answers.voice.locale" } } } };
    await expect(e.planStep(fromAnswer, {}, {})).rejects.toMatchObject({ status: 400, body: { problems: ["value: no answer yet", "value is required"] } });
    expect((await e.planStep(fromAnswer, {}, { "voice.locale": "de-DE" })).executor).toBe("runtime.config-set");
    await expect(e.planStep({ id: "x", run: { linux: { do: "app.open", args: { app: "alta" } } } }, {}, {})).rejects.toMatchObject({ status: 409 });
    await expect(fx({ caps: { ...allCaps, setup: false } }).planStep(locale, { locale: "fr-FR" }, {})).rejects.toMatchObject({ status: 403 });
  });
});

// Locks (RFC 0033): what a run holds while it goes, and which runs may go beside it.
describe("run engine: a lock per target (machine, space, project)", () => {
  const { targetsOf, clash } = engineModule;
  const dir = mkdtempSync(join(tmpdir(), "world-locks-"));
  const host = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "keychain", "audio"] };
  const fx = () => createEngine({ caps: { ...allCaps, projects: true }, host, execDir: join(__dirname, "fixtures", "exec"), journal: join(dir, "runs.jsonl"), openedFile: join(dir, "opened.txt") });
  const ask = async (e: any, project: string, space = "atelier") => e.run((await e.plan("project.run", { space, project, request: "Add a page" })).planId, { agree: true });
  const kit = async (e: any, project: string) => e.run((await e.plan("project.kit", { kit: "alta-architecture", space: "atelier", project })).planId, { agree: true });

  it("the targets: the machine and what where names; lock project holds the project alone; a space and its projects clash", () => {
    expect(targetsOf({}, {})).toEqual(["machine"]);
    expect(targetsOf({}, { space: "atelier" })).toEqual(["machine", "space:atelier"]);
    expect(targetsOf({}, { space: "atelier", project: "site" })).toEqual(["machine", "project:atelier/site"]);
    expect(targetsOf({ lock: "project" }, { space: "atelier", project: "site" })).toEqual(["project:atelier/site"]);
    // A project run whose where names no project holds the machine.
    expect(targetsOf({ lock: "project" }, {})).toEqual(["machine"]);
    expect(clash("machine", "machine")).toBe(true);
    expect(clash("machine", "project:atelier/site")).toBe(false);
    expect(clash("space:atelier", "project:atelier/site")).toBe(true);
    expect(clash("project:atelier/site", "space:atelier")).toBe(true);
    expect(clash("space:atel", "project:atelier/site")).toBe(false);
    expect(clash("project:atelier/site", "project:atelier/blog")).toBe(false);
    // One part of the machine, or one thing of its own: only what the run changes.
    expect(targetsOf({ lock: "runtime" }, { space: "atelier" })).toEqual(["runtime", "space:atelier"]);
    expect(targetsOf({ lock: { only: "tool" } }, {}, { tool: "claude" })).toEqual(["tool:claude"]);
    expect(targetsOf({ lock: { only: "voice" } }, {}, {})).toEqual(["voice"]);
    expect([clash("machine", "runtime"), clash("programs", "machine"), clash("runtime", "programs"), clash("machine", "tool:claude")]).toEqual([true, true, false, false]);
    expect(targetsOf({ lock: "all" }, {})).toEqual(["all"]);
    expect([clash("all", "tool:claude"), clash("runtime", "all")]).toEqual([true, true]);
    const lockOf = (id: string) => CORE_EXECUTORS.find(x => x.id === id)?.lock;
    expect(["channel.connect", "agent.create", "pkg.install", "project.run", "setup.fresh-start"].map(lockOf)).toEqual(["runtime", "runtime", "programs", "project", "all"]);
    expect(lockOf("signin.cli")).toEqual({ only: "tool" });
    // An action that writes nothing holds nothing: it starts during an install (RFC 0051).
    expect(targetsOf({ lock: "none" }, {})).toEqual([]);
    expect(executorTableProblems(CORE_EXECUTORS.map(x => (x.id === "app.open" ? { ...x, writes: true } : x))).join()).toMatch(/app\.open: lock "none" is for an action that writes nothing/);
  });

  it("the teams of two projects work at once; the machine's actions go on beside them; the same project waits", async () => {
    const e = fx();
    const a = await ask(e, "site"), b = await ask(e, "blog");
    expect([a.state, b.state]).toEqual(["running", "running"]);
    // The same project: refused, the run going named; nothing queued.
    await expect(ask(e, "site")).rejects.toMatchObject({ status: 409, body: { error: "a run is already going", run: a.id, target: "project:atelier/site" } });
    // Another space's project of the same name is another project.
    const c = await ask(e, "site", "maison");
    expect(c.state).toBe("running");
    // An action of the machine while the teams work: it runs, with its own plan and agreement.
    const pane = await e.direct("mac.open-pane", { pane: "microphone" });
    expect(pane.state).toBe("ok");
    for (const r of [a, b, c]) e.cancel(r.id);
    await new Promise(ok => setTimeout(ok, 50));
    expect([a, b, c].map(r => e.get(r.id).state)).toEqual(["cancelled", "cancelled", "cancelled"]);
  });

  it("the kit of a project waits for its team, and the team for its kit; a run that holds the machine keeps the others out", async () => {
    const e = fx();
    const a = await ask(e, "site");
    await expect(kit(e, "site")).rejects.toMatchObject({ status: 409, body: { run: a.id, target: "project:atelier/site" } });
    const k = await kit(e, "blog");
    expect(k.state).toBe("running");
    await expect(ask(e, "blog")).rejects.toMatchObject({ status: 409, body: { run: k.id, target: "project:atelier/blog" } });
    // The kit holds the machine: an action on the runtime waits, one that writes nothing does not.
    const p = await e.plan("channel.connect", { channel: "telegram" });
    await expect(e.run(p.planId, { agree: true })).rejects.toMatchObject({ status: 409, body: { run: k.id, target: "runtime", executor: "project.kit" } });
    expect((await e.direct("mac.open-pane", { pane: "speech" })).state).toBe("ok");
    e.cancel(k.id);
    await new Promise(ok => setTimeout(ok, 50));
    // Its turn come, the same plan and the same yes start it.
    expect((await e.run(p.planId, { agree: true, wait: true })).state).toBe("ok");
    e.cancel(a.id);
  });

  const small = (more = {}) => createEngine({ caps: { ...allCaps, projects: true }, host, execDir: join(__dirname, "fixtures", "exec"), journal: join(dir, "runs.jsonl"), openedFile: join(dir, "opened.txt"), unreadMs: 400, ...more });
  const connect = async (e: any, channel: string, o = {}) => e.run((await e.plan("channel.connect", { channel })).planId, { agree: true, ...o });
  const said = (e: any, id: string, msg: string) => vi.waitFor(() => expect(e.get(id).log.map((l: any) => l.msg)).toContain(msg));

  it("a wait for a person holds nothing: another channel is connected and a kit installed meanwhile", async () => {
    const e = small();
    const scan = await connect(e, "whatsapp");
    await said(e, scan.id, "waiting for the scan");
    expect((await connect(e, "telegram", { wait: true })).state).toBe("ok");
    const k = await kit(e, "site");
    expect([k.state, e.get(scan.id).state]).toEqual(["running", "running"]);
    e.cancel(k.id); e.cancel(scan.id);
  });

  it("two actions on the runtime: the second is told the title of the first, then starts with the same yes", async () => {
    const e = small();
    const first = await connect(e, "telegram");
    const p = await e.plan("channel.connect", { channel: "discord" });
    await expect(e.run(p.planId, { agree: true })).rejects.toMatchObject({ status: 409, body: { run: first.id, title: { en: "Connect telegram", fr: "Connecter telegram" } } });
    await vi.waitFor(() => expect(e.get(first.id).state).toBe("ok"));
    expect((await e.run(p.planId, { agree: true, wait: true })).state).toBe("ok");
  });

  it("a sign-in no page reads any more gives way to the same one; one a page shows keeps its place", async () => {
    const e = small();
    const signin = async (tool = "claude") => e.run((await e.plan("signin.cli", { tool, flow: "link-code" })).planId, { agree: true });
    const shown = await signin(), page = setInterval(() => e.get(shown.id), 50);
    // The sign-in of another tool goes on beside it.
    const other = await signin("codex");
    expect(other.state).toBe("running");
    await expect(signin()).rejects.toMatchObject({ status: 409, body: { error: "a run is already going", run: shown.id } });
    clearInterval(page);
    // The page was closed: nobody can finish it, so it is stopped and the new one runs; two at once never both pass.
    const both = await Promise.allSettled([signin(), signin()]);
    expect(both.map(r => r.status).sort()).toContain("fulfilled");
    expect(e.get(shown.id)).toMatchObject({ state: "cancelled" });
    for (const r of [other, ...both.flatMap(b => (b.status === "fulfilled" ? [(b as any).value] : []))]) e.cancel(r.id);
  });

  it("a run left waiting for a person by a closed page stops by itself; one a page shows goes on", async () => {
    const e = small({ abandonMs: 300 });
    const scan = await connect(e, "whatsapp");
    await said(e, scan.id, "waiting for the scan");
    for (let i = 0; i < 12; i++) { await new Promise(ok => setTimeout(ok, 50)); expect(e.get(scan.id).state).toBe("running"); }
    await new Promise(ok => setTimeout(ok, 700));
    expect(e.get(scan.id).state).toBe("cancelled");
  });

  it("a run that goes on is not forgotten, however many ended after it", async () => {
    const e = fx();
    const a = await ask(e, "site");
    for (let i = 0; i < 55; i++) await e.direct("mac.open-pane", { pane: "microphone" });
    expect(e.get(a.id)).toMatchObject({ state: "running" });
    e.cancel(a.id);
    await new Promise(ok => setTimeout(ok, 50));
    expect(e.get(a.id).state).toBe("cancelled");
  });

  it("a card follows the run of the same executor on the same targets only", async () => {
    const e = fx();
    const a = await ask(e, "site");
    expect((await e.plan("project.run", { space: "atelier", project: "site", request: "More" })).card.following).toBe(a.id);
    expect((await e.plan("project.run", { space: "atelier", project: "blog", request: "More" })).card.following).toBeUndefined();
    e.cancel(a.id);
  });
});

describe("a plan on a busy machine", () => {
  let s: Running;
  // Every OpenClaw command takes 3 s (a loaded VM, a Gateway starting): the checks of the game wait for it, a plan never.
  beforeAll(async () => { s = await startServer(["--allow-setup"], { FAKE_OPENCLAW_DELAY_MS: "3000" }); });
  afterAll(() => s?.stop());
  it("a step's plan answers without waiting for a round of checks", async () => {
    const H = { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" };
    const t0 = Date.now();
    const r = await fetch(`${s.base}/api/runs/plan`, { method: "POST", headers: H, body: JSON.stringify({ quest: "core.wake", step: "signin-need-claude", values: {} }) });
    expect(r.status).toBe(200);
    expect(Date.now() - t0).toBeLessThan(2500);
    expect(calls(s.home).filter(c => c.bin === "openclaw")).toEqual([]);
  });
});

describe("route table", () => {
  it("declares every area of the plan, each with its lot", () => {
    expect(TABLE.map((t: any) => t.file)).toEqual(["world.mjs", "game.mjs", "save.mjs", "ask.mjs", "runs.mjs", "missions.mjs", "tasks.mjs", "store.mjs", "license.mjs", "universes.mjs", "forge.mjs", "setup.mjs", "host.mjs", "media.mjs", "capture.mjs", "charts.mjs", "repairs.mjs", "market.mjs", "telemetry.mjs", "system.mjs", "flows.mjs", "events.mjs", "spaces.mjs", "decisions.mjs", "alerts.mjs", "skills.mjs", "agents.mjs", "apps.mjs", "backup.mjs", "restart.mjs", "update.mjs", "knowledge.mjs", "threads.mjs", "activity.mjs", "sessions.mjs", "dashboards.mjs", "automations.mjs", "devices.mjs", "memory.mjs"]);
  });
});

describe("the runs routes", () => {
  let s: Running;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const post = async (path: string, body: unknown) => { const r = await fetch(`${s.base}${path}`, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  beforeAll(async () => { s = await startServer(["--allow-ask", "--allow-setup"]); });
  afterAll(() => s?.stop());
  it("plans a step of this server's game by its quest and id, never a step sent by the page", async () => {
    const p = await post("/api/runs/plan", { quest: "core.wake", step: "signin-need-claude", values: {} });
    expect(p.status).toBe(200);
    expect(p.body).toMatchObject({ executor: "signin.cli", secretIds: [], card: { command: expect.stringMatching(/claude auth login/), undo: { how: "command" } } });
    expect((await post("/api/runs/plan", { quest: "core.wake", step: "nope" })).status).toBe(404);
    expect((await post("/api/runs/plan", { quest: "../x", step: "signin-need-claude" })).status).toBe(400);
    expect((await post("/api/runs/plan", { quest: "core.wake", step: "signin-need-claude", step2: { run: { do: "agent.message" } } })).body.executor).toBe("signin.cli");
  });
  it("refuses a secret in a plan, or in the agreement of an executor without a secret argument, and the one click of an executor with a card", async () => {
    expect(await post("/api/runs/plan", { executor: "llm.signin", args: { mind: "claude" }, secrets: { k: "v" } })).toMatchObject({ status: 400, body: { error: "secret-in-args" } });
    // A message to the player's own agent is free text: the look-alike guard does not apply (it may say "token").
    expect((await post("/api/runs/plan", { executor: "agent.message", args: { agent: "main", text: "my token=abc" } })).body.error).not.toBe("secret-in-args");
    const p = await post("/api/runs/plan", { executor: "llm.signin", args: { mind: "claude" } });
    expect(await post("/api/runs/run", { planId: p.body.planId, agree: true, secrets: { k: "v" } })).toMatchObject({ status: 400, body: { error: "bad secrets" } });
    expect(await post("/api/runs/direct", { executor: "llm.signin", args: { mind: "claude" } })).toMatchObject({ status: 409 });
    expect(await post("/api/runs/direct", { executor: "agent.message", args: { agent: "main", text: "hi" } })).toMatchObject({ status: 409 });
    // A one-click executor: "not in this version" until its file lands, then one click (the fake openclaw of this sandbox).
    const oneClick = await post("/api/runs/direct", { executor: "runtime.read", args: { what: "update" } });
    if (existsSync(new URL("../server/exec/runtime-read.mjs", import.meta.url))) expect(oneClick.body).toMatchObject({ executor: "runtime.read" });
    else expect(oneClick).toMatchObject({ status: 404, body: { error: "not in this version" } });
    expect(await post("/api/runs/undo", { id: "nope" })).toMatchObject({ status: 404 });
    expect(await post("/api/runs/cancel", { id: "nope" })).toMatchObject({ status: 404 });
  });
  it("lists each executor with its card, undo and progress", async () => {
    const l = await (await fetch(`${s.base}/api/runs`, { headers: H(s) })).json();
    expect(l.executors.find((x: any) => x.id === "pkg.install")).toMatchObject({ card: "plan", undo: "command", progress: true });
    expect(l.executors.find((x: any) => x.id === "runtime.read")).toMatchObject({ card: "none", writes: false });
  });
});

describe("the server, local mode", () => {
  let s: Running;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  beforeAll(async () => { s = await startServer(["--allow-ask"]); });
  afterAll(() => s?.stop());
  it("/api/game says what the server may do and where it runs", async () => {
    const g = await (await fetch(`${s.base}/api/game`, { headers: H(s) })).json();
    expect(g.caps).toEqual({ ask: true, setup: false, install: false, forge: false, pay: false, repair: false, flows: false, projects: false, "phone-files": false });
    expect(g.host).toMatchObject({ mode: "local", os: expect.stringMatching(/macos|linux|windows/) });
    expect(g.allowAsk).toBe(true);
    expect(g).toHaveProperty("sources");
  });
  it("/api/ask goes through agent.message and the fake openclaw", async () => {
    const r = await fetch(`${s.base}/api/ask`, { method: "POST", headers: H(s), body: JSON.stringify({ agent: "guardian", text: "watch the door" }) });
    expect(await r.json()).toEqual({ ok: true, reply: "guardian heard you (14 characters)." });
    expect(JSON.stringify(calls(s.home))).not.toContain("watch the door");
  });
  it("an area of a later lot answers 404 not in this version; a capability off answers 403", async () => {
    // The first area of the table not on disk yet (it moves as lots land).
    const absent = TABLE.find((t: any) => !existsSync(new URL(`../server/routes/${t.file}`, import.meta.url)) && !t.paths[0].endsWith("/"));
    if (absent) {
      const m = await fetch(`${s.base}${absent.paths[0]}`, { headers: H(s) });
      expect(m.status).toBe(404);
      const body = await m.json();
      expect(body).toMatchObject({ error: "not in this version" });
      expect(JSON.stringify(body)).not.toMatch(/\blot\b/);
    }
    const f = await fetch(`${s.base}/api/forge`, { method: "POST", headers: H(s), body: "{}" });
    // Lot W landed: the area exists, and its capability is off without --allow-forge.
    expect(f.status).toBe(existsSync(new URL("../server/routes/forge.mjs", import.meta.url)) ? 403 : 404);
    if (f.status === 403) expect(await f.json()).toEqual({ error: "turned off", cap: "forge", flag: "--allow-forge" });
    const p = await fetch(`${s.base}/api/runs/plan`, { method: "POST", headers: H(s), body: JSON.stringify({ executor: "workflow.install", args: {} }) });
    expect(p.status).toBe(403);
    // Turned off by the owner, in a stable word: the page tells it apart from "not in this version".
    expect(await p.json()).toEqual({ error: "turned off", cap: "install", flag: "--allow-install" });
    const q = await fetch(`${s.base}/api/runs/plan`, { method: "POST", headers: H(s), body: JSON.stringify({ executor: "agent.message", args: { agent: "main", text: "hi" } }) });
    const plan = await q.json();
    expect(plan.planId).toBeTruthy();
    const run = await (await fetch(`${s.base}/api/runs/run`, { method: "POST", headers: H(s), body: JSON.stringify({ planId: plan.planId, agree: true }) })).json();
    // The run ends on its own: wait for its end (a slow machine takes more than a fixed pause), then it is "ok".
    let state = "running";
    for (let i = 0; i < 100 && state === "running"; i++) {
      await new Promise(r => setTimeout(r, 100));
      state = (await (await fetch(`${s.base}/api/runs/${run.id}`, { headers: H(s) })).json()).state;
    }
    expect(state).toBe("ok");
  });
  it("the old write path stays refused", async () => {
    expect((await fetch(`${s.base}/api/quests/core.wake/run`, { method: "POST", headers: H(s), body: "{}" })).status).toBe(403);
  });
});

describe("the server, hosted mode", () => {
  let s: Running;
  const secret = "s".repeat(40), origin = "https://w-test.worlds.example";
  beforeAll(async () => { s = await startServer(["--hosted"], { ALTA_PUBLIC_ORIGIN: origin, ALTA_HOST_SECRET: secret, ALTA_BIND: "127.0.0.1", ALTA_TIER: "free", ALTA_AXIS: "play" }); });
  afterAll(() => s?.stop());
  const signed = (method: string, path: string, at = Math.floor(Date.now() / 1000)) => ({ Host: "w-test.worlds.example", "X-Alta-Auth": sign(secret, String(at), method, path) });
  // fetch() does not let a test set Host: requests go through node:http.
  const req = (method: string, path: string, headers: Record<string, string>, body?: string) => new Promise<{ status: number; body: any }>(async resolve => {
    const http = await import("node:http");
    const r = http.request({ host: "127.0.0.1", port: s.port, method, path, headers }, res => { let d = ""; res.on("data", c => { d += c; }); res.on("end", () => resolve({ status: res.statusCode!, body: d ? JSON.parse(d) : null })); });
    if (body) r.write(body);
    r.end();
  });
  it("refuses a request without the gateway's signature, an old one, or another origin", async () => {
    expect((await req("GET", "/api/game", { Host: "w-test.worlds.example" })).status).toBe(403);
    expect((await req("GET", "/api/game", signed("GET", "/api/game", Math.floor(Date.now() / 1000) - 120))).status).toBe(403);
    expect((await req("GET", "/api/game", { ...signed("GET", "/api/game"), Host: "127.0.0.1" })).status).toBe(403);
    expect((await req("POST", "/api/save", { ...signed("POST", "/api/save"), Origin: "https://evil.example", "Content-Type": "application/json" }, "{}")).status).toBe(403);
  });
  it("serves a signed request without any token, as a hosted host with ask and install open", async () => {
    const g = await req("GET", "/api/game", signed("GET", "/api/game"));
    expect(g.status).toBe(200);
    expect(g.body.host).toMatchObject({ mode: "hosted", has: [], tier: "free", axis: "play" });
    // The hosted door is proven by the server; the local door never is (ONBOARDING-V2 §4.6).
    expect(g.body.proven["core.arrive"]).toBeTruthy();
    for (const uid of ["core.get", "core.install", "core.launch"]) expect(g.body.proven[uid]).toBeUndefined();
    expect(g.body.caps).toMatchObject({ ask: true, install: true, setup: false });
    expect((await req("POST", "/api/save", { ...signed("POST", "/api/save"), Origin: origin, "Content-Type": "application/json" }, "{}")).status).toBe(200);
  });
  it("reads the tier and the axis, and ignores bad values", async () => {
    const { tierOf, axisOf } = await import("../server/lib/mode.mjs" as any);
    expect(tierOf({ ALTA_TIER: "paid" }, true)).toBe("paid");
    expect(tierOf({ ALTA_TIER: "gold" }, true)).toBeUndefined();
    expect(tierOf({ ALTA_TIER: "free" }, false)).toBeUndefined();   // a local world has no tier
    expect(axisOf({ ALTA_AXIS: "agent" })).toBe("agent");
    for (const bad of ["Agent", "1play", "a b", "x".repeat(40), ""]) expect(axisOf({ ALTA_AXIS: bad })).toBeUndefined();
  });
  it("does not start without its origin and secret", async () => {
    const r = await runServer(["--hosted", "--demo"], sandboxEnv(undefined, { ALTA_PUBLIC_ORIGIN: "http://x" }));
    expect(r.code).toBe(2);
    expect(r.out).toMatch(/ALTA_PUBLIC_ORIGIN/);
  });
});

describe("sandbox", () => {
  it("a test server refuses the real home", async () => {
    const r = await runServer(["--demo"], { ...sandboxEnv(), ALTA_USER_HOME: homedir() });
    expect(r.code).not.toBe(0);
    expect(r.out).toMatch(/sandbox/);
  });
  it("and refuses a real program", async () => {
    const { assertSandbox } = await import("../server/lib/sandbox.mjs" as any);
    expect(() => assertSandbox({ home, programs: ["/opt/homebrew/bin/openclaw"] })).toThrow(/not a fake/);
    expect(() => assertSandbox({ home, programs: [process.env.ALTA_OPENCLAW] })).not.toThrow();
  });
});

describe("save v2", () => {
  it("keeps period keys, history, incidents, tasks and seen scenes, with their bounds", () => {
    const out = cleanSave({
      v: 2,
      ticked: { "core.daily@2026-12-05/runs": true, "_repair.automation-a/healthy": true, "x@BAD/y": true },
      answers: { "answers.mood@2026-12-05": "ok" },
      log: { "core.daily": { n: 2, xp: 40, last: "2026-12-05T10:00:00.000Z", period: "2026-12-05" }, bad: { n: -1, xp: 1, last: "x" }, "core.x": { n: 1, xp: 1, last: "2026-12-05T10:00:00Z", period: "../" } },
      incidents: { "automation:a": { since: "2026-12-05T10:00:00.000Z", doneAt: "2026-12-05T11:00:00.000Z" }, "../x": { since: "2026-12-05T10:00:00.000Z" } },
      tasks: [{ id: "buy-milk", title: "Buy milk", at: "2026-12-05T10:00:00.000Z", done: false, extra: 1 }, { id: "BAD ID", title: "x", at: "2026-12-05T10:00:00.000Z" }],
      seen: { "trailer:space": true, "intro:core.wake": true, "<script>": true },
    });
    expect(out.v).toBe(2);
    expect(Object.keys(out.ticked)).toEqual(["core.daily@2026-12-05/runs", "_repair.automation-a/healthy"]);
    expect(out.answers).toEqual({ "answers.mood@2026-12-05": "ok" });
    expect(out.log).toEqual({ "core.daily": { n: 2, xp: 40, last: "2026-12-05T10:00:00.000Z", period: "2026-12-05" }, "core.x": { n: 1, xp: 1, last: "2026-12-05T10:00:00Z" } });
    expect(Object.keys(out.incidents)).toEqual(["automation:a"]);
    expect(out.tasks).toEqual([{ id: "buy-milk", title: "Buy milk", at: "2026-12-05T10:00:00.000Z", done: false }]);
    expect(out.seen).toEqual({ "trailer:space": true, "intro:core.wake": true });
  });
});

describe("content/quests fragments", () => {
  it("are merged into their branch by the server", async () => {
    const { fragments, mergeFragments } = await import("../server/game.mjs" as any);
    const dir = mkdtempSync(join(tmpdir(), "world-frag-"));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "a.json"), JSON.stringify({ schema: "alta.quests/0.2", branch: "core", quests: [{ id: "x", uid: "core.x", act: 1, giver: "daemon", title: {}, reward: { xp: 1 }, steps: [] }] }));
    writeFileSync(join(dir, "b.json"), "{ broken");
    const f = await fragments(dir);
    expect(f.problems).toEqual(["b.json: unreadable"]);
    const g = mergeFragments({ schema: "alta.game/0.1", langs: ["en"], branches: [{ id: "core", quests: [] }] }, f.list);
    expect(g.branches[0].quests.map((q: any) => q.uid)).toEqual(["core.x"]);
  });
});
