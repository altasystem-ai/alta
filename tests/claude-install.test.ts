// Claude Code on a blank Mac: "Sign in to Claude" says it is missing, "Install it first" runs Anthropic's own
// installer (never Homebrew's cask, whose quarantined binary Gatekeeper refused on a blank macOS 27), and the proof
// finds `claude` in ~/.local/bin. The fakes of tests/fakes: curl writes a fake script, bash runs only that script and
// puts a link to the fake claude in the test home's ~/.local/bin. Nothing is downloaded or installed on this machine.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calls, FAKES, sandboxEnv } from "./helpers/server";

// The server's modules read their environment when they load: set it first. The programs: the fakes except claude,
// then ~/.local/bin of the test home (where the installer puts it).
const home = mkdtempSync(join(tmpdir(), "world-claude-"));
const fakes = join(home, "bin");
mkdirSync(fakes);
for (const f of readdirSync(join(FAKES, "bin"))) if (f !== "claude" && f !== "agy") symlinkSync(join(FAKES, "bin", f), join(fakes, f));
Object.assign(process.env, sandboxEnv(home, { ALTA_BIN_PATH: [fakes, join(home, ".local/bin")].join(delimiter) }));

const { createEngine } = await import("../server/runs/engine.mjs" as any);
const pkg = await import("../server/exec/pkg-install.mjs" as any);
const bins = await import("../server/lib/bins.mjs" as any);
const bin = (await import("../server/checks/bin.mjs" as any)).default;
const signin = (await import("../server/checks/signin.mjs" as any)).default;

const MAC = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] };
const engine = () => createEngine({ caps: { install: true, setup: true }, host: MAC });
const since = (n: number) => calls(home).slice(n);
const target = join(home, ".local/bin/claude");

describe("Claude Code: Anthropic's installer, not Homebrew", () => {
  afterEach(() => { for (const k of ["FAKE_CURL_FAIL", "FAKE_CURL_HTML", "FAKE_BASH_FAIL"]) delete process.env[k]; });

  it("~/.local/bin is always searched, whatever PATH the server was started with", () => {
    expect(bins.EXTRA).toContain(join(home, ".local/bin"));
  });
  it("a program a desktop app brings is searched too, after the usual folders: Codex in the ChatGPT app", () => {
    const app = "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin";
    expect(bins.EXTRA).toContain(app);
    expect(bins.EXTRA).toContain(join(home, "Applications/ChatGPT.app/Contents/Resources/codex-cli/bin"));
    expect(bins.EXTRA.indexOf(app)).toBeGreaterThan(bins.EXTRA.indexOf("/opt/homebrew/bin"));
  });

  it("a failed download fails in words; nothing is run, the script's folder is gone", async () => {
    process.env.FAKE_CURL_FAIL = "all";
    const e = engine();
    const p = await e.plan("pkg.install", { pkg: "claude" });
    const n = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "failed", result: { ok: false, error: "the installer of Claude Code could not be downloaded from claude.ai" } });
    const ran = since(n);
    expect(ran.map(c => c.bin)).toEqual(["curl"]);
    expect(existsSync(ran[0].argv[ran[0].argv.indexOf("-o") + 1])).toBe(false);
    expect(r.log.map((l: any) => l.msg)).toContain("curl: (6) Could not resolve host: claude.ai");
  });

  it("a page that is not a script (a Wi-Fi sign-in page) is never run", async () => {
    process.env.FAKE_CURL_HTML = "1";
    const e = engine();
    const p = await e.plan("pkg.install", { pkg: "claude" });
    const n = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state).toBe("failed");
    expect(since(n).map(c => c.bin)).toEqual(["curl"]);
  });

  it("the installer stopping fails the run, with its own line in the log", async () => {
    process.env.FAKE_BASH_FAIL = "all";
    const e = engine();
    const p = await e.plan("pkg.install", { pkg: "claude" });
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "failed", result: { ok: false, error: "the installer of Claude Code stopped (exit 1)" } });
    expect(r.log.map((l: any) => l.msg)).toContain("Checksum verification failed");
    expect(existsSync(target)).toBe(false);
  });

  it("sign-in says missing, Install it first: curl writes the script, bash runs that file, the proofs find claude", async () => {
    const e = engine();
    expect(await bin({ type: "bin", name: "claude" })).toMatchObject({ status: "fail", reason: "not-installed" });
    expect(await signin({ type: "signin", mind: "claude" })).toMatchObject({ status: "fail", reason: "not-installed" });

    // The sign-in's card says Claude Code is missing, and what installs it.
    const s = await e.plan("llm.signin", { mind: "claude" });
    expect(s.card.missing).toMatchObject({ pkg: "claude", executor: "pkg.install", args: { pkg: "claude" } });

    // Its card: Anthropic's installer, no Homebrew, nothing run or downloaded to plan it.
    const n = calls(home).length;
    const p = await e.plan("pkg.install", { pkg: "claude" });
    expect(since(n)).toEqual([]);
    expect(p.card).toMatchObject({
      command: "curl -fsSL https://claude.ai/install.sh | bash", reversible: true,
      title: { en: "Install Claude Code", fr: "Installer Claude Code" },
      undo: { how: "command", command: "rm -f ~/.local/bin/claude && rm -rf ~/.local/share/claude" },
      duration: { en: "1 to 5 min", fr: "1 à 5 min" },
    });
    expect(p.card.body.en).toMatch(/No Homebrew, no Mac password/);
    expect(p.card.body.fr).toMatch(/Ni Homebrew, ni mot de passe du Mac/);
    expect(JSON.stringify(p.card)).not.toMatch(/brew install|--cask|claude-code/);
    expect(p.card.blocked).toBeUndefined();

    const m = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, pkg: "claude", installed: true } });
    const ran = since(m).filter(c => c.bin !== "claude");
    expect(ran.map(c => c.bin)).toEqual(["curl", "bash"]);
    // curl wrote the script into a private temporary folder; bash ran that very file, and nothing else.
    const file = ran[0].argv[ran[0].argv.indexOf("-o") + 1];
    expect(file).toMatch(/alta-install-[^/]+\/install\.sh$/);
    expect(ran[0].argv.at(-1)).toBe("https://claude.ai/install.sh");
    expect(ran[1].argv).toEqual([file]);
    expect(existsSync(file)).toBe(false);
    expect(r.log.map((l: any) => l.msg)).toContain("✔ Claude Code successfully installed!");

    // ~/.local/bin/claude is there, and both proofs find it there.
    expect(existsSync(target)).toBe(true);
    expect(await bin({ type: "bin", name: "claude" })).toEqual({ status: "pass", detail: "claude is installed" });
    expect(await signin({ type: "signin", mind: "claude" })).toMatchObject({ status: "fail", detail: "not signed in to Claude Code yet" });
    // The sign-in's card no longer says it is missing; the next install card says it is already there.
    expect((await e.plan("llm.signin", { mind: "claude" })).card.missing).toBeUndefined();
    expect((await e.plan("pkg.install", { pkg: "claude" })).card.already.en).toMatch(/already installed/);
  });

  it("Codex comes the same way, from OpenAI's installer, which asks nothing", async () => {
    rmSync(join(fakes, "codex"));
    const e = engine();
    expect((await e.plan("llm.signin", { mind: "codex" })).card.missing).toMatchObject({ executor: "pkg.install", args: { pkg: "codex" } });
    const p = await e.plan("pkg.install", { pkg: "codex" });
    expect(p.card).toMatchObject({ command: "curl -fsSL https://chatgpt.com/codex/install.sh | bash", undo: { command: "rm -f ~/.local/bin/codex && rm -rf ~/.codex/packages" } });
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, pkg: "codex", installed: true } });
    expect(await signin({ type: "signin", mind: "codex" })).toMatchObject({ status: "fail", detail: "not signed in to Codex yet" });
  });

  it("Antigravity CLI: its sign-in says missing with Install it first, Google's installer puts agy in ~/.local/bin", async () => {
    const e = engine();
    const s = await e.plan("signin.cli", { tool: "antigravity", flow: "link-code", hosts: "accounts.google.com" });
    expect(s.card.missing).toMatchObject({ pkg: "antigravity", executor: "pkg.install", args: { pkg: "antigravity" } });
    const p = await e.plan("pkg.install", { pkg: "antigravity" });
    expect(p.card).toMatchObject({ command: "curl -fsSL https://antigravity.google/cli/install.sh | bash", title: { en: "Install Antigravity CLI", fr: "Installer Antigravity CLI" },
      undo: { command: "rm -f ~/.local/bin/agy && rm -rf ~/.gemini/antigravity-cli" } });
    expect(p.card.body.fr).toMatch(/^L'installeur de Google lui-même/);
    expect(p.card.blocked).toBeUndefined();
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, pkg: "antigravity", installed: true } });
    expect(existsSync(join(home, ".local/bin/agy"))).toBe(true);
    expect(await signin({ type: "signin", tool: "antigravity" })).toMatchObject({ status: "fail" });
    expect((await e.plan("signin.cli", { tool: "antigravity", flow: "link-code", hosts: "accounts.google.com" })).card.missing).toBeUndefined();
  });

  it("progress: the download, then the installer's own lines within the install phase", async () => {
    const seen: [string, number][] = [];
    const r = await pkg.default.run({ pkg: "claude" }, { signal: new AbortController().signal, log: () => {}, progress: (phase: string, within = 0) => seen.push([phase, within]) });
    expect(r.ok).toBe(true);
    expect(seen).toEqual([["download", 0], ["install", 0], ["install", 30], ["install", 90]]);
  });

  it("without curl or bash the card is blocked, in both languages", () => {
    const card = pkg.default.plan({ pkg: "claude" }, { brew: false, tools: false, installed: false, version: null });
    expect(card.blocked.en).toMatch(/no curl or bash/);
    expect(card.blocked.fr).toMatch(/pas curl ou bash/);
  });

  it("Homebrew is not needed: a Mac without it still gets its card", () => {
    const card = pkg.default.plan({ pkg: "claude" }, { brew: false, tools: true, installed: false, version: null });
    expect(card.blocked).toBeUndefined();
  });
});
