// Signing in to a mind and pointing OpenClaw at it, as the standard declares it: the `signin`, `model` and `seen`
// checks, the `llm.signin` and `runtime.bind` executors, the validator and the SDK
// rules. Servers run in a temporary home with the fakes of tests/fakes (fake claude, codex, openclaw, open).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkGame, checkKey, evaluate, upgradeGame, type Game } from "../core/quests/standard";
import { runArgsProblems } from "../core/runs/executors";
import { explain } from "../packages/sdk/src/explain";
// The game's kinds and rules (World's entry registers them).
import "../packages/sdk/src/world/index";
import { ruleInfo } from "../packages/sdk/src/rules";
import branches from "../content/branches.json";
import { chartToQuests } from "../core/quests/from-chart";
import { REF_HOSTS } from "../core/platform/platform";
import { calls, FAKES, startServer, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const { verdict } = await import("../server/checks/model.mjs" as any);
const { script } = await import("../server/exec/terminal.mjs" as any);

const quest = (steps: any[]): Game => ({
  schema: "alta.game/0.2", langs: ["en", "fr"],
  branches: [{ id: "pack", version: "0.1.0", title: { en: "P" }, acts: [{ id: 0, title: { en: "A" } }], skills: [], quests: [
    { id: "q", uid: "pack.q", act: 0, giver: "daemon", title: { en: "Q" }, reward: { xp: 20 }, steps },
  ] }],
} as any);
const step = (over: any) => ({ id: "s", kind: "action", title: { en: "S", fr: "S" }, ...over });

describe("the standard: signin, model, seen, run.args", () => {
  it("accepts a sign-in step with its proof and its action", () => {
    expect(checkGame(quest([step({ run: { do: "llm.signin", args: { mind: "claude" } }, check: { type: "signin", mind: "claude" } })]))).toEqual([]);
    expect(checkGame(quest([step({ run: { do: "runtime.bind", args: { kind: "mind", provider: "codex" } }, check: { type: "model", mind: "codex" } })]))).toEqual([]);
    expect(checkGame(quest([step({ kind: "check", check: { type: "seen", key: "trailer" } })]))).toEqual([]);
  });
  it("refuses a missing or unknown mind, a bad scene key, and run.args outside the executor's list", () => {
    const p = checkGame(quest([
      step({ id: "a", check: { type: "signin", mind: "gemini" } }),
      step({ id: "b", check: { type: "model" } }),
      step({ id: "c", check: { type: "seen", key: "Trailer!" } }),
      step({ id: "d", run: { do: "llm.signin", args: { mind: "local" } } }),
      step({ id: "e", run: { do: "llm.signin" } }),
      step({ id: "f", run: { do: "runtime.bind", args: { kind: "mind", provider: "claude", force: true } } }),
      step({ id: "g", run: { do: "runtime.bind", args: { kind: "mind", provider: "mistral" } } }),
    ]));
    expect(p).toEqual([
      "pack.q/a: signin check needs tool claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice (or mind claude or codex), one of them",
      "pack.q/b: model check needs mind claude, codex, gemini, antigravity, local",
      "pack.q/c: seen check needs a scene key",
      "pack.q/d: run.args of llm.signin: mind must be one of claude, codex",
      "pack.q/e: run.args of llm.signin: mind is required",
      "pack.q/f: run.args of runtime.bind: unknown argument force",
      "pack.q/g: run.args of runtime.bind: provider must be one of claude, codex, gemini, antigravity, local, telegram, whatsapp, slack, discord",
    ]);
    expect(runArgsProblems("agent.message", { anything: 1 })).toEqual([]);
  });
  it("the SDK names each problem with a rule of the errors page", () => {
    const doc = quest([step({ id: "a", check: { type: "signin", mind: "x" } }), step({ id: "d", run: { do: "llm.signin", args: { mind: "x" } } })]);
    const rules = explain("game", checkGame(doc), doc).map((x: any) => x.rule);
    expect(rules).toEqual(["check.signin", "step.run-args"]);
    for (const r of ["check.signin", "check.model", "check.seen", "step.run-args"]) expect(ruleInfo(r)).toBeTruthy();
  });
  it("seen is resolved by the core: the trailer of any world, watched or skipped", () => {
    const g = upgradeGame(quest([step({ kind: "check", check: { type: "seen", key: "trailer" } })]));
    const ev = (seen: Record<string, true>) => evaluate({ game: g, os: "macos", checks: {}, provenQuests: {}, save: { seen } }).views[0].steps[0].status;
    expect(ev({})).toBe("open");
    expect(ev({ "trailer:claw": true })).toBe("done");
    expect(ev({ "intro:core.wake": true })).toBe("open");
  });
  it("core.wake renders its sign-ins from alta-os, one pair per mind: the sign-in in the page anywhere, the bind into the runtime", () => {
    const wake = (branches as any).branches.find((b: any) => b.id === "core").quests.find((q: any) => q.id === "wake");
    const own = Object.fromEntries(wake.steps.map((s: any) => [s.id, s]));
    expect(own.film.check).toEqual({ type: "seen", key: "trailer" });
    expect(wake.from).toMatchObject({ chart: "alta-os", needs: ["mind"] });
    const os = chartAt(join(__dirname, "..", "engine", "chart.json"));
    const steps = (mind: string) => Object.fromEntries(chartToQuests(os, { host: REF_HOSTS.local, setup: { picked: { mind } } }).quests[0].steps.map((s: any) => [s.id, s]));
    const claude = steps("claude"), codex = steps("codex");
    expect(claude["signin-need-claude"]).toMatchObject({ run: { do: "signin.cli", args: { tool: "claude", flow: "link-code" } }, check: { type: "signin", tool: "claude" } });
    expect(claude["signin-need-claude"].host).toBeUndefined();
    expect(codex["signin-need-codex"]).toMatchObject({ run: { do: "signin.cli", args: { tool: "codex", flow: "device-code", hosts: "auth.openai.com" } }, check: { type: "signin", tool: "codex" } });
    expect(codex["part-bind-need-mind"]).toMatchObject({ run: { do: "runtime.bind", args: { kind: "mind", provider: "codex" } }, check: { type: "model", mind: "codex" } });
    // No runtime named in the game's words for the bind: the runtime's name is its manifest's, on the plan card.
    expect(JSON.stringify([own["part-bind-need-mind"].title, own["part-bind-need-mind"].hint])).not.toMatch(/OpenClaw/);
    expect(steps("local")["part-mind"].run.args.model).toBe("local");
    expect(JSON.stringify(wake)).not.toContain(`"type":"script"`);
  });
});

describe("model { primary: true }: OpenClaw's default model and its route", () => {
  const P = { primary: true };
  // The shape of `openclaw models status --json` on a real Mac (OpenClaw 2026.12.2), with only the fields read.
  const real = { defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5", auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli", authProvider: "claude-cli", status: "indeterminate" }], providersWithOAuth: [] } };
  it("claude through the Claude Code sign-in passes; the same model with an API key does not", () => {
    expect(verdict("claude", real, P).status).toBe("pass");
    expect(verdict("claude", { ...real, auth: { runtimeAuthRoutes: [] } }, P).status).toBe("fail");
    expect(verdict("codex", real, P)).toMatchObject({ status: "fail", detail: "OpenClaw's default model is not ChatGPT (Codex)" });
  });
  it("codex, local, nothing set, no answer", () => {
    expect(verdict("codex", { defaultModel: "openai/gpt-5.5", auth: { providersWithOAuth: ["openai"] } }, P).status).toBe("pass");
    expect(verdict("local", { defaultModel: "ollama/qwen3", auth: {} }, P).status).toBe("pass");
    expect(verdict("claude", { defaultModel: null, auth: {} }, P)).toMatchObject({ status: "fail", detail: "OpenClaw has no default model yet" });
    expect(verdict("claude", null, P).status).toBe("unverifiable");
  });
});

describe("the Terminal window: a fixed template", () => {
  it("execs the program's full path with constant arguments; anything else is refused", () => {
    const s = script("/opt/homebrew/bin/claude", ["auth", "login"], "Alta: sign in to Claude. $(rm -rf ~) `x` 'y'");
    expect(s).toContain("exec '/opt/homebrew/bin/claude' 'auth' 'login'");
    expect(s).not.toMatch(/\$\(|`|'y'/);
    expect(() => script("/tmp/x'; rm -rf ~", ["login"], "b")).toThrow();
    expect(() => script("/usr/bin/claude", ["login; rm"], "b")).toThrow();
  });
  it("runs constant before/after commands around the main one and keeps its exit code (Gateway stop/start)", () => {
    const s = script("/opt/homebrew/bin/openclaw", ["models", "auth", "login"], "b", undefined,
      { before: [["gateway", "stop"]], after: [["gateway", "start"]] });
    const stop = s.indexOf("'gateway' 'stop' || true"), main = s.indexOf("'models' 'auth' 'login'\nrc=$?"), start = s.indexOf("'gateway' 'start' || true");
    expect(stop).toBeGreaterThan(0); expect(main).toBeGreaterThan(stop); expect(start).toBeGreaterThan(main);
    expect(s).toContain("exit $rc"); expect(s).not.toContain("exec ");
    expect(() => script("/usr/bin/openclaw", ["login"], "b", undefined, { after: [["gateway; rm"]] })).toThrow();
  });
});

const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
const get = async (s: Running, path: string) => (await fetch(`${s.base}${path}`, { headers: H(s) })).json();
const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(`${s.base}${path}`, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const until = async (fn: () => Promise<boolean>, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const K = (c: Record<string, unknown>) => checkKey(c as any);

describe("the server, with --allow-setup and the fakes", () => {
  let s: Running;
  beforeAll(async () => { s = await startServer(["--allow-setup"]); });
  afterAll(() => s?.stop());

  it("signin fails before the sign-in, with a reason in words, and never returns an account", async () => {
    const g = await get(s, "/api/game?fresh=1");
    expect(g.checks[K({ type: "signin", tool: "claude" })]).toEqual({ status: "fail", detail: "not signed in to Claude Code yet", fix: { en: expect.stringMatching(/sign-in step/), fr: expect.any(String) } });
    expect(g.checks[K({ type: "model", mind: "claude" })].status).toBe("fail");
  });

  it("llm.signin, the other way: plan card, agreement, a Terminal window that runs `claude auth login`, then the proof passes", async () => {
    const p = await post(s, "/api/runs/plan", { executor: "llm.signin", args: { mind: "claude" } });
    expect(p.status).toBe(200);
    expect(p.body.card).toMatchObject({ command: "claude auth login", title: { en: "Sign in to Claude", fr: "Connexion à Claude" }, ways: ["page", "terminal"], terminalCommand: "claude auth login" });
    expect(p.body.card.blocked).toBeUndefined();
    expect((await post(s, "/api/runs/run", { planId: p.body.planId, agree: false })).status).toBe(400);
    const r = await post(s, "/api/runs/run", { planId: p.body.planId, agree: true, way: "terminal" });
    expect(await until(async () => (await get(s, `/api/runs/${r.body.id}`)).state !== "running")).toBe(true);
    const done = await get(s, `/api/runs/${r.body.id}`);
    expect(done).toMatchObject({ state: "ok", result: { ok: true, opened: true, command: "claude auth login", way: "terminal" } });
    const open = calls(s.home).find(c => c.bin === "open")!;
    expect(open.argv.slice(0, 2)).toEqual(["-a", "Terminal"]);
    expect(open.argv[2]).toMatch(/alta-signin-.*\/claude-signin\.command$/);
    const text = readFileSync(open.argv[2], "utf8");
    expect(text).toContain(`exec '${join(FAKES, "bin", "claude")}' 'auth' 'login'`);
    // The fake Terminal ran the window: the fake claude is signed in, and the proof passes on "Check again".
    expect(await until(async () => calls(s.home).some(c => c.bin === "claude" && c.argv.join(" ") === "auth login"))).toBe(true);
    await new Promise(r => setTimeout(r, 2100));
    const g = await get(s, "/api/game?fresh=1");
    expect(g.checks[K({ type: "signin", tool: "claude" })]).toEqual({ status: "pass", detail: "signed in to Claude Code" });
    expect(JSON.stringify(g)).not.toContain("fake@example.invalid");
    expect(readFileSync(join(s.home, "calls.jsonl"), "utf8")).not.toContain("fake@example.invalid");
  });

  it("runtime.bind { kind: mind, provider: claude, primary: true }: the server runs the runtime's own command under a pseudo-terminal, no window, then the model check passes", async () => {
    // The Gateway runs (fake launchd): the login with --set-default is refused until it is stopped.
    writeFileSync(join(s.home, ".fake-launchd.json"), JSON.stringify({ loaded: ["ai.openclaw.gateway"] }));
    const p = await post(s, "/api/runs/plan", { executor: "runtime.bind", args: { kind: "mind", provider: "claude", primary: true } });
    expect(p.body.card.command).toBe("openclaw models auth login --provider anthropic --method cli --set-default");
    expect(p.body.card.title).toEqual({ en: "Connect OpenClaw to Claude", fr: "Brancher OpenClaw sur Claude" });
    expect(p.body.card.body.en).not.toMatch(/A Terminal window opens and runs/);
    expect(p.body.card.body.en).toMatch(/nothing to type/);
    expect(p.body.card.phases.map((x: { id: string }) => x.id)).toEqual(["pause", "connect", "restart"]);
    const before = calls(s.home).length;
    const r = await post(s, "/api/runs/run", { planId: p.body.planId, agree: true });
    expect(await until(async () => (await get(s, `/api/runs/${r.body.id}`)).state !== "running")).toBe(true);
    const done = await get(s, `/api/runs/${r.body.id}`);
    expect(done).toMatchObject({ state: "ok", result: { ok: true, opened: false, way: "pty", command: p.body.card.command } });
    const mine = calls(s.home).slice(before);
    expect(mine.some(c => c.bin === "open")).toBe(false);
    const oc = join(FAKES, "bin", "openclaw");
    expect(mine.filter(c => c.bin === "script").map(c => c.argv)).toEqual([
      ["-q", "/dev/null", oc, "gateway", "start"],
      ["-q", "/dev/null", oc, "gateway", "stop", "--force"],
      ["-q", "/dev/null", oc, "models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"],
      ["-q", "/dev/null", oc, "gateway", "start"],
    ]);
    expect(JSON.parse(readFileSync(join(s.home, ".fake-launchd.json"), "utf8")).loaded).toEqual(["ai.openclaw.gateway"]);
    // The output went to the run's log, cleaned (no "^D", no CR).
    const log = JSON.stringify(done);
    expect(log).toContain("fake openclaw: signed in");
    expect(log).not.toContain("^D");
    await new Promise(r => setTimeout(r, 2100)); // `fresh=1` is honoured once every 2 s (server/game.mjs)
    const g = await get(s, "/api/game?fresh=1");
    // core.wake serves the bind of the mind it is bound to (Claude, recommended): its proof passes.
    expect(g.checks[K({ type: "model", mind: "claude" })].status).toBe("pass");
  });

  it("refuses bad arguments; the old quest prototype is not read without --branches", async () => {
    expect((await post(s, "/api/runs/plan", { executor: "llm.signin", args: { mind: "local" } })).status).toBe(400);
    expect((await get(s, "/api/game")).gameSource).toBe("content/branches.json (snapshot)");
  });
});

describe("runtime.bind when the pseudo-terminal run fails", () => {
  it("claude: the Gateway is started again, then a Terminal window runs the same commands; codex always uses the window", async () => {
    const s = await startServer(["--allow-setup"], { FAKE_SCRIPT_FAIL: "all" });
    try {
      const p = await post(s, "/api/runs/plan", { executor: "runtime.bind", args: { kind: "mind", provider: "claude", primary: true } });
      const r = await post(s, "/api/runs/run", { planId: p.body.planId, agree: true });
      expect(await until(async () => (await get(s, `/api/runs/${r.body.id}`)).state !== "running")).toBe(true);
      expect(await get(s, `/api/runs/${r.body.id}`)).toMatchObject({ state: "ok", result: { ok: true, opened: true } });
      const scripts = calls(s.home).filter(c => c.bin === "script").map(c => c.argv.slice(3).join(" "));
      expect(scripts).toEqual(["gateway start", "gateway stop --force", "models auth login --provider anthropic --method cli --set-default", "gateway restart"]);
      const open = calls(s.home).find(c => c.bin === "open")!;
      const text = readFileSync(open.argv[2], "utf8");
      // The window waits for a starting Gateway before it stops it.
      expect(text).toContain("'gateway' 'start' || true\n'/");
      expect(text.indexOf("'gateway' 'start' || true")).toBeLessThan(text.indexOf("'gateway' 'stop' || true"));
      expect(text).toContain("'models' 'auth' 'login' '--provider' 'anthropic' '--method' 'cli' '--set-default'");
      // The fake Terminal is a terminal: the login succeeds there.
      expect(await until(async () => existsSync(join(s.home, ".fake-openclaw-models.json")))).toBe(true);

      const pc = await post(s, "/api/runs/plan", { executor: "runtime.bind", args: { kind: "mind", provider: "codex", primary: true } });
      expect(pc.body.card.body.en).toMatch(/A Terminal window opens and runs/);
      const before = calls(s.home).filter(c => c.bin === "script").length;
      const rc = await post(s, "/api/runs/run", { planId: pc.body.planId, agree: true });
      expect(await until(async () => (await get(s, `/api/runs/${rc.body.id}`)).state !== "running")).toBe(true);
      expect(await get(s, `/api/runs/${rc.body.id}`)).toMatchObject({ state: "ok", result: { opened: true } });
      expect(calls(s.home).filter(c => c.bin === "script").length).toBe(before);
    } finally { s.stop(); }
  });
  it("the fake runtime refuses its login without a terminal, as the real one", async () => {
    const { execFileSync } = await import("node:child_process");
    const home = mkdtempSync(join(tmpdir(), "world-tty-"));
    let err = "";
    try { execFileSync(join(FAKES, "bin", "openclaw"), ["models", "auth", "login", "--provider", "anthropic", "--method", "cli"], { env: { ...process.env, ALTA_USER_HOME: home, FAKE_TTY: "" }, stdio: ["ignore", "pipe", "pipe"] }); }
    catch (e: any) { err = String(e.stderr); }
    expect(err).toMatch(/requires an interactive TTY/);
  });
});

describe("the model proof just after a Gateway restart", () => {
  it("tries `models status --json` again when it fails, instead of answering unverifiable", async () => {
    const m = await import("../runtimes/openclaw/checks/model.mjs" as any);
    const dir = mkdtempSync(join(tmpdir(), "world-model-"));
    const prog = join(dir, "openclaw");
    // Fails on its first call (the Gateway is still starting), answers on the next.
    writeFileSync(prog, `#!/bin/sh\nif [ ! -f '${dir}/seen' ]; then touch '${dir}/seen'; echo 'gateway not ready' >&2; exit 1; fi\n` +
      `echo '${JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5", auth: { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli" }] } })}'\n`, { mode: 0o755 });
    const pause = m.RETRY.pauseMs;
    m.RETRY.pauseMs = 50;
    try {
      m.forget();
      expect(await m.default({ mind: "claude" }, { openclaw: prog })).toMatchObject({ status: "pass" });
      expect(existsSync(join(dir, "seen"))).toBe(true);
    } finally { m.RETRY.pauseMs = pause; m.forget(); }
  });
});

describe("the Terminal window, followed", () => {
  it("the run names its window by an id; windowOpen is true while the program runs, false once it ended unsigned", async () => {
    // The fake claude waits 2.5 s, then ends without signing in (the player closed the window).
    const s = await startServer(["--allow-setup"], { FAKE_CLAUDE_AUTH_DELAY_MS: "2500" });
    try {
      writeFileSync(join(s.home, ".fake-claude-login-skip"), "");
      const p = await post(s, "/api/runs/plan", { executor: "llm.signin", args: { mind: "claude" } });
      const r = await post(s, "/api/runs/run", { planId: p.body.planId, agree: true, way: "terminal" });
      expect(await until(async () => (await get(s, `/api/runs/${r.body.id}`)).state === "ok")).toBe(true);
      const v = await get(s, `/api/runs/${r.body.id}`);
      expect(v.result.window).toMatch(/^[A-Za-z0-9_-]{12}$/);
      expect(JSON.stringify(v)).not.toContain("alta-signin-");
      const open = calls(s.home).find(c => c.bin === "open")!;
      expect(readFileSync(open.argv[2], "utf8")).toMatch(/\necho \$\$ > '\/[^']+\/pid'\nexec /);
      expect(await until(async () => (await get(s, `/api/runs/${r.body.id}`)).result.windowOpen === true, 2000)).toBe(true);
      expect(await until(async () => (await get(s, `/api/runs/${r.body.id}`)).result.windowOpen === false, 8000)).toBe(true);
      expect(existsSync(join(s.home, ".fake-claude-login"))).toBe(false);
    } finally { s.stop(); }
  });
});

describe("refusals", () => {
  it("capability off: 403 before anything runs", async () => {
    const s = await startServer([]);
    try {
      expect((await post(s, "/api/runs/plan", { executor: "llm.signin", args: { mind: "claude" } })).status).toBe(403);
      expect(calls(s.home).some(c => c.bin === "open")).toBe(false);
    } finally { s.stop(); }
  });
  it("a hosted machine has no terminal: OpenClaw's own sign-in is 409 before any probe; the tool's sign-in shows in the page only", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const e = createEngine({ caps: { setup: true }, host: { os: "linux", arch: "x64", mode: "hosted", has: [] } });
    expect((await e.plan("llm.signin", { mind: "claude" })).card.ways).toEqual(["page"]);
    await expect(e.plan("runtime.bind", { kind: "mind", provider: "codex" })).rejects.toMatchObject({ status: 409 });
  });
  it("a tool that is not installed: the check says so, the card is blocked", async () => {
    // Only openclaw among the programs: no claude, no codex, no open.
    const dir = mkdtempSync(join(tmpdir(), "world-bin-"));
    symlinkSync(join(FAKES, "openclaw", "openclaw"), join(dir, "openclaw"));
    const s = await startServer(["--allow-setup"], { ALTA_BIN_PATH: dir });
    try {
      const g = await get(s, "/api/game");
      // The sign-in core.wake serves (Claude, recommended): its check says the tool is not here.
      expect(g.checks[K({ type: "signin", tool: "claude" })]).toMatchObject({ status: "fail", reason: "not-installed" });
      const p = await post(s, "/api/runs/plan", { executor: "llm.signin", args: { mind: "codex" } });
      expect(p.body.card.blocked.fr).toMatch(/n'est pas installé/);
    } finally { s.stop(); }
  });
  it("with --branches, another game file is read (and only then)", async () => {
    const home = mkdtempSync(join(tmpdir(), "world-br-"));
    mkdirSync(join(home, "g"), { recursive: true });
    writeFileSync(join(home, "g", "branches.json"), JSON.stringify(branches));
    const s = await startServer(["--branches", join(home, "g", "branches.json")]);
    try { expect((await get(s, "/api/game")).gameSource).toMatch(/branches\.json$/); } finally { s.stop(); }
  });
});
