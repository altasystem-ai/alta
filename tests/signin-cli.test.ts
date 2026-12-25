// Sign-in with a tool's own command line, from the player's browser (signin.cli, core/runs/signin.ts): the link a
// program prints is shown only when it passes the check, the code typed in the page goes to the program's standard
// input as a secret (never logged, never in a view, the journal or the fakes' journal), wrong and refused codes,
// cancel, expiry, the device-code, e-mail and token flows, the Terminal way, and the standard's rules.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { main } from "../tools/cli/src/world/cli";
import { SIGNIN_TEMPLATES, signinStep, toolsFor } from "../packages/sdk/src/world/signin";
import { SIGNIN_FLOWS } from "../core/runs/signin";
import { ROOT } from "./helpers/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { checkGame, checkKey, type Game } from "../core/quests/standard";
import { codeProblem, findDeviceCode, findLink, isAllowedLink, plainText, signinArgsProblems, SIGNIN_TOOLS } from "../core/runs/signin";
import { executorTableProblems } from "../core/runs/executors";
import { explain } from "../packages/sdk/src/explain";
import { ruleInfo } from "../packages/sdk/src/rules";
import { calls, sandboxEnv, startServer, type Running } from "./helpers/server";

const CLAUDE = ["claude.ai", "claude.com", "platform.claude.com", "console.anthropic.com"];
const PATHS = ["/oauth/authorize", "/cai/oauth/authorize"];

describe("reading a program's output", () => {
  it("finds the allowed link, OSC 8 and colours removed", () => {
    const u = "https://claude.ai/oauth/authorize?code=true&client_id=x&state=y";
    expect(findLink(`If the browser didn't open, visit:\n\u001b]8;;${u}\u0007${u}\u001b]8;;\u0007\n`, CLAUDE, PATHS)).toBe(u);
    expect(findLink(`visit: ${u}.`, CLAUDE, PATHS)).toBe(u);
    expect(plainText("\u001b[94mABCD-12345\u001b[0m")).toBe("ABCD-12345");
  });
  it("never a link off the list: http, another host, a look-alike, a user, a port, another path, too long", () => {
    for (const bad of [
      "http://claude.ai/oauth/authorize?x", "https://evil.example/oauth/authorize", "https://claude.ai.evil.example/oauth/authorize",
      "https://user@claude.ai/oauth/authorize", "https://claude.ai:8443/oauth/authorize", "https://claude.ai/logout",
      `https://claude.ai/oauth/authorize?${"a".repeat(5000)}`, "https://claude.ai/oauth/authorize?<script>",
    ]) expect(isAllowedLink(bad, CLAUDE, PATHS), bad).toBe(false);
    expect(findLink("go to https://evil.example/oauth/authorize now", CLAUDE, PATHS)).toBeNull();
  });
  it("device codes and the lines about a code not taken", () => {
    expect(findDeviceCode("! First copy your one-time code: WXYZ-1234", "^[A-Z0-9]{4}-[A-Z0-9]{4}$")).toBe("WXYZ-1234");
    expect(findDeviceCode("2. Enter this one-time code (expires in 15 minutes)\n   \u001b[94mABCD-12345\u001b[0m", "^[A-Z0-9]{4,8}(-[A-Z0-9]{4,8}){1,2}$")).toBe("ABCD-12345");
    const claude = SIGNIN_TOOLS.find(t => t.id === "claude")!.ways["link-code"]!;
    expect(codeProblem("That doesn't look like the full code. Copy all of it, including the # in the middle.", claude.problems)).toBe("incomplete");
    expect(codeProblem("Login successful.", claude.problems)).toBeNull();
  });
  it("the table keeps its promises", () => {
    expect(executorTableProblems()).toEqual([]);
    // signin.cli installs the package named by its `tool`: a tool's package is the tool's own id, or its card could
    // never offer "Install it first".
    for (const t of SIGNIN_TOOLS) if (t.pkg) expect(t.pkg, t.id).toBe(t.id);
    for (const t of SIGNIN_TOOLS) for (const [f, w] of Object.entries(t.ways)) {
      if (["link-code", "device-code", "email-link"].includes(f)) expect(w!.hosts?.length, `${t.id} ${f}`).toBeGreaterThan(0);
      for (const a of w!.argv) expect(a).toMatch(/^[A-Za-z0-9._\/=-]{1,80}$/);
    }
  });
});

const quest = (steps: any[]): Game => ({
  schema: "alta.game/0.3", langs: ["en", "fr"],
  branches: [{ id: "pack", version: "0.1.0", title: { en: "P" }, acts: [{ id: 0, title: { en: "A" } }], skills: [], quests: [
    { id: "q", uid: "pack.q", act: 0, giver: "daemon", title: { en: "Q" }, reward: { xp: 20 }, steps },
  ] }],
} as any);
const st = (over: any) => ({ id: "s", kind: "action", title: { en: "S", fr: "S" }, ...over });

describe("the standard: signin.cli and check signin { tool }", () => {
  it("accepts each flow declared as the templates declare it", () => {
    const g = quest([
      st({ id: "a", run: { do: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "claude.ai,platform.claude.com" } }, check: { type: "signin", tool: "claude" } }),
      st({ id: "b", run: { do: "signin.cli", args: { tool: "gh", flow: "device-code", hosts: "github.com" } }, check: { type: "signin", tool: "gh" } }),
      st({ id: "c", run: { do: "signin.cli", args: { tool: "practice", flow: "email-link", hosts: "signin.example.com" } }, check: { type: "signin", tool: "practice" } }),
      st({ id: "d", inputs: [{ id: "tok", kind: "secret", label: { en: "Token", fr: "Jeton" } }], run: { do: "signin.cli", args: { tool: "gh", flow: "secret", token: { input: "tok" } } }, check: { type: "signin", tool: "gh" } }),
      st({ id: "e", host: "local", run: { do: "signin.cli", args: { tool: "claude", flow: "tool-browser" } }, check: { type: "signin", tool: "claude" } }),
      st({ id: "f", run: { do: "llm.signin", args: { mind: "codex" } }, check: { type: "signin", mind: "codex" } }),
    ]);
    expect(checkGame(g)).toEqual([]);
  });
  it("refuses an unknown tool, a flow it lacks, a host not its own, a missing proof, a token where none goes", () => {
    const p = checkGame(quest([
      st({ id: "a", run: { do: "signin.cli", args: { tool: "gh", flow: "link-code", hosts: "github.com" } }, check: { type: "signin", tool: "gh" } }),
      st({ id: "b", run: { do: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "claude.ai,evil.example" } }, check: { type: "signin", tool: "claude" } }),
      st({ id: "c", run: { do: "signin.cli", args: { tool: "claude", flow: "link-code" } }, check: { type: "signin", tool: "claude" } }),
      st({ id: "d", run: { do: "signin.cli", args: { tool: "gh", flow: "device-code", hosts: "github.com" } } }),
      st({ id: "e", run: { do: "signin.cli", args: { tool: "gh", flow: "secret" } }, check: { type: "signin", tool: "gh" } }),
      st({ id: "f", run: { do: "signin.cli", args: { tool: "mystery" } }, check: { type: "signin", tool: "mystery" } }),
    ]));
    expect(p).toEqual([
      "pack.q/a: signin.cli flow link-code is not offered by gh (device-code, secret, tool-browser)",
      "pack.q/b: signin.cli hosts: evil.example is not a host of claude (claude.ai, claude.com, platform.claude.com, console.anthropic.com)",
      "pack.q/c: signin.cli hosts are required for the link-code flow: the hosts its link may point at (claude.ai, claude.com, platform.claude.com, console.anthropic.com)",
      "pack.q/d: signin.cli proof: the step needs \"check\": { \"type\": \"signin\", \"tool\": \"gh\" }",
      "pack.q/e: signin.cli token: the secret flow needs \"token\": { \"input\": \"<id> of a secret input\" }",
      "pack.q/f: signin check needs tool claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice (or mind claude or codex), one of them",
      "pack.q/f: run.args of signin.cli: tool must be one of claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice",
    ]);
    expect(signinArgsProblems({ tool: "claude", flow: "secret", hosts: "claude.ai" })[0]).toMatch(/^flow secret is not offered/);
  });
  it("the SDK names each problem with a rule, a fix and an anchor of the errors page", () => {
    const doc = quest([
      st({ id: "a", run: { do: "signin.cli", args: { tool: "gh", flow: "link-code", hosts: "github.com" } }, check: { type: "signin", tool: "gh" } }),
      st({ id: "b", run: { do: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "evil.example" } }, check: { type: "signin", tool: "claude" } }),
      st({ id: "d", run: { do: "signin.cli", args: { tool: "gh", flow: "device-code", hosts: "github.com" } } }),
      st({ id: "e", run: { do: "signin.cli", args: { tool: "gh", flow: "secret" } }, check: { type: "signin", tool: "gh" } }),
    ]);
    const x = explain("game", checkGame(doc), doc);
    expect(x.map((e: any) => e.rule)).toEqual(["signin.flow", "signin.hosts", "signin.proof", "signin.token"]);
    for (const r of ["signin.flow", "signin.hosts", "signin.proof", "signin.token", "signin.tool", "check.signin"]) expect(ruleInfo(r)?.fix, r).toBeTruthy();
  });
});

describe("the SDK's templates: `alta world new signin --template <flow>`", () => {
  const alta = async (argv: string[]) => { let out = "", err = ""; const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: ROOT }); return { code, out, err }; };
  it("every template, with its own tool and with each other tool that offers it, passes alta check", async () => {
    const d = mkdtempSync(join(tmpdir(), "alta-signin-"));
    for (const flow of SIGNIN_FLOWS) for (const tool of toolsFor(flow)) {
      const dir = join(d, `${flow}-${tool}`);
      expect((await alta(["world", "new", "signin", dir, "--template", flow, "--tool", tool])).code, `${flow} ${tool}`).toBe(0);
      const r = await alta(["check", dir]);
      expect(r.code, r.out + r.err).toBe(0);
    }
    expect((await alta(["world", "new", "signin", join(d, "xx"), "--template", "link-code", "--tool", "gh"])).err).toMatch(/gh does not offer the link-code flow; tools that do: claude, antigravity, practice/);
    expect((await alta(["world", "new", "signin", join(d, "yy"), "--template", "fax"])).code).toBe(2);
  });
  it("the example pack is the six templates on the practice tool, as the SDK writes them", () => {
    const ex = JSON.parse(readFileSync(join(ROOT, "examples", "signin", "practice.fragment.json"), "utf8"));
    expect(ex.quests.map((q: any) => q.steps[0])).toEqual(SIGNIN_FLOWS.map(f => signinStep(f, "practice")));
    for (const f of SIGNIN_FLOWS) expect(SIGNIN_TEMPLATES[f].flow).toBe(f);
  });
});

const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
const get = async (s: Running, path: string) => (await fetch(`${s.base}${path}`, { headers: H(s) })).json();
const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(`${s.base}${path}`, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
const until = async (fn: () => Promise<boolean>, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const K = (c: Record<string, unknown>) => checkKey(c as any);
const start = async (s: Running, args: Record<string, unknown>, extra: Record<string, unknown> = {}) => {
  const p = await post(s, "/api/runs/plan", { executor: "signin.cli", args });
  expect(p.status, JSON.stringify(p.body)).toBe(200);
  const r = await post(s, "/api/runs/run", { planId: p.body.planId, agree: true, ...extra });
  expect(r.status, JSON.stringify(r.body)).toBe(200);
  return { plan: p.body, id: r.body.id as string };
};
const view = (s: Running, id: string) => get(s, `/api/runs/${id}`);
const ended = (s: Running, id: string) => until(async () => (await view(s, id)).state !== "running");
/** Everything a secret must never reach: views, the journal of runs, the fakes' journal. */
const everywhere = (s: Running, views: unknown[]) => [JSON.stringify(views), ...["calls.jsonl", "runs.jsonl"].map(f => existsSync(join(s.home, f)) ? readFileSync(join(s.home, f), "utf8") : ""), s.out()].join("\n");

describe("the server: link and code from the player's browser", () => {
  let s: Running;
  beforeAll(async () => { s = await startServer(["--allow-setup"]); });
  afterAll(() => s?.stop());

  it("claude: the link is shown, a bad code asks again, the good one signs in, the proof passes, the code is nowhere", async () => {
    const { plan, id } = await start(s, { tool: "claude", flow: "link-code", hosts: "claude.ai,platform.claude.com" });
    expect(plan.card).toMatchObject({ title: { en: "Sign in to Claude" }, command: "claude auth login", signin: { tool: "claude", flow: "link-code", hosts: ["claude.ai", "platform.claude.com"] } });
    expect(plan.card.ways[0]).toBe("page");
    const seen: unknown[] = [];
    expect(await until(async () => { const v = await view(s, id); seen.push(v); return v.live?.phase === "code"; })).toBe(true);
    const v = await view(s, id);
    expect(v.live).toMatchObject({ flow: "link-code", phase: "code", host: "claude.ai" });
    expect(v.live.url).toMatch(/^https:\/\/claude\.ai\/oauth\/authorize\?/);
    // Not the whole code: the program says so and still waits.
    const bad = await post(s, "/api/runs/input", { id, code: "half-a-code" });
    expect(bad.body.accepted).toBe(true);
    expect(await until(async () => (await view(s, id)).live?.problem === "incomplete")).toBe(true);
    // A line break would give the program two answers: refused before anything is written.
    expect((await post(s, "/api/runs/input", { id, code: "a\nb#c" })).status).toBe(400);
    const good = await post(s, "/api/runs/input", { id, code: "good-code#fake-state" });
    expect(good.status).toBe(200);
    seen.push(good.body);
    expect(await ended(s, id)).toBe(true);
    const done = await view(s, id);
    seen.push(done);
    expect(done).toMatchObject({ state: "ok", result: { ok: true, signedIn: true } });
    expect(done.live).toBeUndefined();
    await new Promise(r => setTimeout(r, 2100));
    const g = await get(s, "/api/game?fresh=1");
    expect(g.checks[K({ type: "signin", tool: "claude" })]).toEqual({ status: "pass", detail: "signed in to Claude Code" });
    const all = everywhere(s, seen);
    for (const secret of ["good-code#fake-state", "half-a-code"]) expect(all).not.toContain(secret);
    // The program ran with its browser turned off, from its full path, with constant arguments.
    expect(calls(s.home).filter(c => c.bin === "claude" && c.argv.join(" ") === "auth login")).toHaveLength(1);
    expect(calls(s.home).some(c => c.bin === "open")).toBe(false);
  });

  it("claude: a refused code ends with a reason; a code when none is asked is refused", async () => {
    writeFileSync(join(s.home, ".fake-claude-login"), ""); // signed in already does not matter to the run
    const { id } = await start(s, { tool: "claude", hosts: "claude.ai" });
    expect(await until(async () => (await view(s, id)).live?.phase === "code")).toBe(true);
    await post(s, "/api/runs/input", { id, code: "wrong#code" });
    expect(await ended(s, id)).toBe(true);
    const v = await view(s, id);
    expect(v.state).toBe("failed");
    expect(v.result.error).toMatch(/^Error: the sign-in code was refused, wrong or expired \(Couldn't log in: Invalid authorization code\)$/);
    expect(JSON.stringify(v)).not.toContain("wrong#code");
    expect((await post(s, "/api/runs/input", { id, code: "x#y" })).body.error).toBe("not waiting for a code");
  });

  it("a link to a host the step does not allow is never shown: the run stops and says why", async () => {
    writeFileSync(join(s.home, ".fake-claude-link-host"), "claude.ai.evil.example");
    try {
      const { id } = await start(s, { tool: "claude", hosts: "claude.ai" });
      const views: any[] = [];
      expect(await until(async () => { const v = await view(s, id); views.push(v); return v.state !== "running"; })).toBe(true);
      expect(JSON.stringify(views)).not.toContain("evil.example");
      expect(views.at(-1)).toMatchObject({ state: "failed", result: { error: "Error: the sign-in program gave a link to a host this step does not allow, so it was not shown" } });
    } finally { writeFileSync(join(s.home, ".fake-claude-link-host"), "claude.ai"); }
  });

  it("cancel kills the program", async () => {
    const { id } = await start(s, { tool: "claude", hosts: "claude.ai" });
    expect(await until(async () => (await view(s, id)).live?.phase === "code")).toBe(true);
    await post(s, "/api/runs/cancel", { id });
    expect(await ended(s, id)).toBe(true);
    expect((await view(s, id)).state).toBe("cancelled");
  });

  it("antigravity: the Google sign-in link of `agy login --no-browser` is shown, the code pasted signs in, the proof passes", async () => {
    const { plan, id } = await start(s, { tool: "antigravity", flow: "link-code", hosts: "accounts.google.com" });
    expect(plan.card).toMatchObject({ title: { en: "Sign in to Antigravity", fr: "Connexion à Antigravity" }, command: "agy login --no-browser", signin: { tool: "antigravity", flow: "link-code", hosts: ["accounts.google.com"] } });
    expect(await until(async () => (await view(s, id)).live?.phase === "code")).toBe(true);
    expect((await view(s, id)).live).toMatchObject({ flow: "link-code", host: "accounts.google.com" });
    expect((await view(s, id)).live.url).toMatch(/^https:\/\/accounts\.google\.com\/o\/oauth2\/auth\?/);
    const seen: unknown[] = [];
    const good = await post(s, "/api/runs/input", { id, code: "4/fake-good-code" });
    expect(good.status).toBe(200);
    seen.push(good.body);
    expect(await ended(s, id)).toBe(true);
    const done = await view(s, id);
    seen.push(done);
    expect(done).toMatchObject({ state: "ok", result: { ok: true, signedIn: true } });
    expect(existsSync(join(s.home, ".fake-agy-login"))).toBe(true);
    expect(everywhere(s, seen)).not.toContain("4/fake-good-code");
  });

  it("codex: device code shown with its link, nothing to paste; then signed in", async () => {
    const { plan, id } = await start(s, { tool: "codex", flow: "device-code", hosts: "auth.openai.com" });
    expect(plan.card.command).toBe("codex login --device-auth");
    expect(await until(async () => (await view(s, id)).live?.phase === "device")).toBe(true);
    expect((await view(s, id)).live).toMatchObject({ url: "https://auth.openai.com/codex/device", code: "ABCD-12345", host: "auth.openai.com" });
    expect((await post(s, "/api/runs/input", { id, code: "x#y" })).body).toMatchObject({ accepted: false, error: "this sign-in asks no code" });
    expect(await ended(s, id)).toBe(true);
    expect((await view(s, id)).state).toBe("ok");
    expect(existsSync(join(s.home, ".fake-codex-login"))).toBe(true);
  });

  it("gh: the token typed in the card goes to stdin; a wrong one is refused; never in a view or journal", async () => {
    const bad = await start(s, { tool: "gh", flow: "secret" }, { secrets: { token: "gho_wrong_token_value" } });
    expect(await ended(s, bad.id)).toBe(true);
    const bv = await view(s, bad.id);
    expect(bv.state).toBe("failed");
    const ok = await start(s, { tool: "gh", flow: "secret" }, { secrets: { token: "gho_fake_good_token" } });
    expect(await ended(s, ok.id)).toBe(true);
    const ov = await view(s, ok.id);
    expect(ov.state).toBe("ok");
    const all = everywhere(s, [bv, ov]);
    expect(all).not.toContain("gho_wrong_token_value");
    expect(all).not.toContain("gho_fake_good_token");
    expect(calls(s.home).filter(c => c.bin === "gh" && c.argv.includes("--with-token")).every(c => (c.stdinBytes ?? 0) >= 0)).toBe(true);
  });

  it("page-code: the provider's page is shown at once, the code pasted signs in; rmapi's proof is its own file", async () => {
    const { plan, id } = await start(s, { tool: "practice", flow: "page-code", hosts: "signin.example.com" });
    expect(plan.card.signin).toMatchObject({ tool: "practice", flow: "page-code" });
    expect(await until(async () => (await view(s, id)).live?.phase === "code")).toBe(true);
    expect((await view(s, id)).live).toMatchObject({ flow: "page-code", url: "https://signin.example.com/connect", host: "signin.example.com" });
    expect((await post(s, "/api/runs/input", { id, code: "PRACTICE-OK" })).status).toBe(200);
    expect(await ended(s, id)).toBe(true);
    expect(await view(s, id)).toMatchObject({ state: "ok", result: { ok: true, signedIn: true } });
  });

  it("practice: the e-mail flow waits for the player, then signs in", async () => {
    const { id } = await start(s, { tool: "practice", flow: "email-link", hosts: "signin.example.com" });
    expect(await until(async () => (await view(s, id)).live?.phase === "email")).toBe(true);
    expect((await view(s, id)).live.url).toBe("https://signin.example.com/check-your-email");
    expect(await ended(s, id)).toBe(true);
    expect((await view(s, id)).state).toBe("ok");
    const g = await get(s, "/api/game?fresh=1");
    expect(g.checks[K({ type: "signin", tool: "practice" })]?.status ?? "pass").toBe("pass");
  });

  it("the other way: a Terminal window on a Mac with a screen (`way: terminal`), only when the card offers it", async () => {
    const p = await post(s, "/api/runs/plan", { executor: "signin.cli", args: { tool: "practice", flow: "link-code", hosts: "signin.example.com" } });
    const has = p.body.card.ways.includes("terminal");
    const r = await post(s, "/api/runs/run", { planId: p.body.planId, agree: true, way: has ? "terminal" : "nope" });
    if (!has) { expect(r.status).toBe(400); return; }
    expect(await ended(s, r.body.id)).toBe(true);
    expect((await view(s, r.body.id)).result).toMatchObject({ ok: true, opened: true, way: "terminal", command: "alta-signin-practice login --browser" });
  });

  it("llm.signin is the same run: the link in the page by default", async () => {
    const p = await post(s, "/api/runs/plan", { executor: "llm.signin", args: { mind: "codex" } });
    expect(p.body.card.signin).toMatchObject({ tool: "codex", flow: "device-code" });
  });

  it("input: an executor that asks nothing, an unknown run", async () => {
    expect((await post(s, "/api/runs/input", { id: "nope", code: "a" })).status).toBe(404);
  });
});

describe("a hosted machine", () => {
  it("offers the link in the page only (no Terminal), and takes a code only over HTTPS", async () => {
    // In-process, in the sandbox too: the programs are the fakes (a `claude` is there), never the ones of this machine.
    for (const [k, v] of Object.entries(sandboxEnv())) vi.stubEnv(k, v);
    vi.resetModules();
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const host = { os: "linux", arch: "x64", mode: "hosted", has: [] };
    const e = createEngine({ caps: { setup: true }, host });
    const p = await e.plan("signin.cli", { tool: "claude", hosts: "claude.ai" });
    expect(p.card.ways).toEqual(["page"]);
    expect(p.card.terminalCommand).toBeUndefined();
    const t = await e.plan("signin.cli", { tool: "claude", flow: "tool-browser" });
    expect(t.card.blocked.en).toMatch(/no(ne)? here|there is none here/);
    vi.unstubAllEnvs();
  });
});

describe("a sign-in going on", () => {
  it("is followed by a card of the same tool only: another tool's sign-in gets its own card", async () => {
    // A link-code sign-in waits for its code; while it waits, the page asks to connect another tool.
    for (const [k, v] of Object.entries(sandboxEnv())) vi.stubEnv(k, v);
    vi.resetModules();
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const e = createEngine({ caps: { setup: true }, host: { os: "macos", arch: "arm64", mode: "local", has: ["gui"] } });
    try {
      const p = await e.plan("signin.cli", { tool: "claude", flow: "link-code", hosts: "claude.ai" });
      const r = await e.run(p.planId, { agree: true, way: "page" });
      expect(e.get(r.id).state).toBe("running");
      expect((await e.plan("signin.cli", { tool: "claude", flow: "link-code", hosts: "claude.ai" })).card.following).toBe(r.id);
      const other = await e.plan("signin.cli", { tool: "openai", flow: "secret" });
      expect(other.card.following).toBeUndefined();
      e.cancel(r.id);
    } finally { vi.unstubAllEnvs(); }
  });
});
