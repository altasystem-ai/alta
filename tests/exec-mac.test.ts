// The executors of the player's Mac (pkg.install, mac.open-pane, app.open) and the `bin` check, with the fakes of
// tests/fakes: a fake Homebrew that "installs" into the test home, a fake `open` that only logs. Everything runs in
// a temporary home with the sandbox on; nothing is installed or opened on this machine.
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { executorInfo as coreInfo } from "../core/runs/executors";
import { phasePercent } from "../core/runs/card";
import { PKG_PHASES } from "../core/runs/phases";
import { calls, FAKES, sandboxEnv } from "./helpers/server";

// The server's modules read their environment when they load: set it first.
const home = mkdtempSync(join(tmpdir(), "world-mac-"));
const apps = join(home, "Apps");
Object.assign(process.env, sandboxEnv(home, { ALTA_BIN_PATH: [join(FAKES, "bin"), join(home, ".fake-brew", "bin")].join(delimiter), ALTA_APP_DIRS: apps, FAKE_BREW_STEP_MS: "5" }));

const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { executorInfo } = await import("../server/runs/registry.mjs" as any);
const pkg = (await import("../server/exec/pkg-install.mjs" as any));
const pane = (await import("../server/exec/mac-open.mjs" as any));
const app = (await import("../server/exec/app-open.mjs" as any));
const bin = (await import("../server/checks/bin.mjs" as any)).default;

const MAC = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] };
const engine = (caps: Record<string, boolean> = { install: true }, host: any = MAC) => createEngine({ caps, host });
const values = (id: string, arg: string) => executorInfo(id).args[arg];
const since = (n: number) => calls(home).slice(n);

describe("the closed tables", () => {
  it("each table has exactly the values of the executor table, in the core and on the server", () => {
    expect(Object.keys(pkg.PACKAGES).sort()).toEqual([...values("pkg.install", "pkg")].sort());
    expect(Object.keys(pane.PANES).sort()).toEqual([...values("mac.open-pane", "pane")].sort());
    expect(Object.keys(app.APPS).sort()).toEqual([...values("app.open", "app")].sort());
    for (const id of ["pkg.install", "mac.open-pane", "app.open"]) expect(coreInfo(id)?.args).toEqual(executorInfo(id).args);
  });
  it("every argv is built from the table: brew install [--cask|--formula] <token>, or the maker's installer", () => {
    // Claude Code: never Homebrew's cask (its binary is quarantined and Gatekeeper refused it on a blank macOS 27).
    expect(pkg.PACKAGES.claude).toMatchObject({ kind: "script", script: { url: "https://claude.ai/install.sh" } });
    expect(pkg.PACKAGES.claude.token).toBeUndefined();
    expect(pkg.argv.download(pkg.PACKAGES.claude, "/tmp/x/install.sh")).toEqual(
      ["-fsSL", "--proto", "=https", "--proto-redir", "=https", "--tlsv1.2", "--max-time", "300", "-o", "/tmp/x/install.sh", "https://claude.ai/install.sh"]);
    expect(pkg.argv.script(pkg.PACKAGES.claude, "/tmp/x/install.sh")).toEqual(["/tmp/x/install.sh"]);
    expect(pkg.PACKAGES.codex).toMatchObject({ kind: "script", script: { url: "https://chatgpt.com/codex/install.sh", env: { CODEX_NON_INTERACTIVE: "1" } } });
    expect(pkg.argv.install(pkg.PACKAGES["whisper-cpp"])).toEqual(["install", "--formula", "whisper.cpp"]);
    expect(pkg.argv.install(pkg.PACKAGES.gogcli)).toEqual(["install", "--formula", "gogcli"]);
    expect(pkg.argv.install(pkg.PACKAGES.restic)).toEqual(["install", "--formula", "restic"]);
    expect(pkg.argv.install(pkg.PACKAGES.wacli)).toEqual(["install", "--formula", "openclaw/tap/wacli"]);
    // Only in its tap: trusted first (that formula only), since Homebrew 7 loads no untrusted tap.
    expect(pkg.argv.trust(pkg.PACKAGES.wacli)).toEqual(["trust", "--formula", "openclaw/tap/wacli"]);
    expect(Object.entries<any>(pkg.PACKAGES).filter(([, p]) => p.trust).map(([k]) => k)).toEqual(["wacli"]);
    expect(pkg.argv.uninstall(pkg.PACKAGES.ollama)).toEqual(["uninstall", "--formula", "ollama"]);
    for (const p of Object.values<any>(pkg.PACKAGES)) if (p.token) expect(p.token).toMatch(/^[a-z0-9][a-z0-9./+-]*$/);
    for (const p of Object.values<any>(pkg.PACKAGES)) if (p.script) expect(p.script.url).toMatch(/^https:\/\/[a-z0-9.-]+\/[A-Za-z0-9._\/-]+$/);
  });
  it("every pane is a System Settings address, every app a bundle id", () => {
    for (const p of Object.values<any>(pane.PANES)) expect(p.url).toMatch(pane.URL_OK);
    expect(pane.PANES.microphone.url).toBe("x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone");
    expect(pane.PANES.speech.url).toBe("x-apple.systempreferences:com.apple.preference.security?Privacy_SpeechRecognition");
    for (const [k, a] of Object.entries<any>(app.APPS)) if (k !== "chat") expect(a.id).toMatch(app.ID_OK);
  });
});

describe("pkg.install", () => {
  afterEach(() => { delete process.env.FAKE_BREW_FAIL; });

  it("refuses a package outside the table, another argument, and runs nothing", async () => {
    const n = calls(home).length;
    for (const args of [{ pkg: "wget" }, { pkg: "ollama", extra: 1 }, { pkg: "ollama; rm -rf ~" }, {}]) {
      await expect(engine().plan("pkg.install", args)).rejects.toMatchObject({ status: 400 });
    }
    expect(since(n)).toEqual([]);
  });

  it("needs --allow-install: 403 before anything runs", async () => {
    const n = calls(home).length;
    await expect(engine({}).plan("pkg.install", { pkg: "ollama" })).rejects.toMatchObject({ status: 403, body: { error: "turned off", cap: "install", flag: "--allow-install" } });
    expect(since(n)).toEqual([]);
  });

  it("a cask on a hosted machine (Linux): 409 before the card; a formula there gets its card", async () => {
    const hosted = { os: "linux", arch: "x64", mode: "hosted", has: [] };
    const n = calls(home).length;
    await expect(engine({ install: true }, hosted).plan("pkg.install", { pkg: "claude" })).rejects.toMatchObject({ status: 409, body: { error: "unsupported", reason: "os" } });
    expect(since(n)).toEqual([]);
    const p = await engine({ install: true }, hosted).plan("pkg.install", { pkg: "ollama" });
    expect(p.card.command).toBe("brew install --formula ollama");
  });

  it("plan reads only; the run installs with the exact argv, reports progress, then bin passes", async () => {
    expect(await bin({ type: "bin", name: "ollama" })).toEqual({ status: "fail", detail: "ollama is not installed on this machine (no ollama command)", reason: "not-installed" });
    const e = engine();
    const n = calls(home).length;
    const p = await e.plan("pkg.install", { pkg: "ollama" });
    expect(since(n).map(c => c.argv)).toEqual([["info", "--json=v2", "--formula", "ollama"]]);
    expect(p.card).toMatchObject({
      command: "brew install --formula ollama", phases: PKG_PHASES, reversible: true,
      title: { en: "Install Ollama", fr: "Installer Ollama" },
      undo: { how: "command", command: "brew uninstall --formula ollama" },
    });
    expect(p.card.body.en).toContain("0.40.21");
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.already).toBeUndefined();
    const m = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, pkg: "ollama", installed: true } });
    expect(since(m).filter(c => c.bin === "brew").map(c => c.argv)).toEqual([["install", "--formula", "ollama"]]);
    expect(r.log.map((l: any) => l.msg)).toContain("==> Pouring ollama--0.40.21");
    expect(await bin({ type: "bin", name: "ollama" })).toEqual({ status: "pass", detail: "ollama is installed" });
    // The next card says it is already there.
    expect((await e.plan("pkg.install", { pkg: "ollama" })).card.already.fr).toMatch(/déjà installé/);
  });

  it("progress: Homebrew's step lines name its phase (download, install) and how far in it, never going back", async () => {
    const seen: [string, number][] = [], log: string[] = [];
    const r = await pkg.default.run({ pkg: "ffmpeg" }, { signal: new AbortController().signal, log: (m: string) => log.push(m), progress: (phase: string, within = 0) => seen.push([phase, within]) });
    expect(r.ok).toBe(true);
    const pct = seen.map(([ph, w]) => phasePercent(PKG_PHASES, ph, w)!);
    expect(pct).toEqual([...pct].sort((a, b) => a - b));
    expect(seen[0]).toEqual(["download", 0]);
    expect(seen).toContainEqual(["install", 0]);
    expect(seen).toContainEqual(["install", 70]);
    expect(log.every(l => !/\x1b/.test(l))).toBe(true);
  });

  it("a failed install fails the run, in words", async () => {
    process.env.FAKE_BREW_FAIL = "install";
    const e = engine();
    const p = await e.plan("pkg.install", { pkg: "ffmpeg" });
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "failed", result: { ok: false, error: "Homebrew could not install FFmpeg" } });
  });

  it("rmapi comes from its maker's GitHub release: pinned SHA-256 checked before unpacking, into ~/.local/bin", async () => {
    const r0 = pkg.PACKAGES.rmapi;
    expect(r0).toMatchObject({ kind: "release", release: { repo: "ddvk/rmapi", tag: "v0.0.35" } });
    expect(pkg.releaseAsset(r0, "arm64").url).toBe("https://github.com/ddvk/rmapi/releases/download/v0.0.35/rmapi-macos-arm64.zip");
    expect(pkg.releaseAsset(r0, "x64").name).toBe("rmapi-macos-intel.zip");
    const asset = r0.release.assets[process.arch];
    const pinned = asset.sha256;
    const { createHash } = await import("node:crypto");
    asset.sha256 = createHash("sha256").update("FAKE RELEASE FILE\n").digest("hex");
    try {
      const e = engine();
      const { lstatSync, readFileSync, statSync, symlinkSync, writeFileSync } = await import("node:fs");
      // A link already at the program's name: replaced, and the file it leads to is left alone.
      mkdirSync(join(home, ".local/bin"), { recursive: true });
      writeFileSync(join(home, "mine.txt"), "mine\n");
      symlinkSync(join(home, "mine.txt"), join(home, ".local/bin/rmapi"));
      const p = await e.plan("pkg.install", { pkg: "rmapi" });
      expect(p.card.blocked).toBeUndefined();
      expect(p.card.body.en).toMatch(/github\.com\/ddvk\/rmapi/);
      const n = calls(home).length;
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r).toMatchObject({ state: "ok", result: { ok: true, installed: true } });
      const c = since(n);
      expect(c.filter(x => x.bin === "brew")).toEqual([]);
      expect(c.find(x => x.bin === "curl")!.argv.at(-1)).toBe(pkg.releaseAsset(r0).url);
      expect(c.find(x => x.bin === "ditto")!.argv.slice(0, 2)).toEqual(["-x", "-k"]);
      expect(readFileSync(join(home, "mine.txt"), "utf8")).toBe("mine\n");
      expect(lstatSync(join(home, ".local/bin/rmapi")).isSymbolicLink()).toBe(false);
      expect(readFileSync(join(home, ".local/bin/rmapi"), "utf8")).toMatch(/FAKE RMAPI/);
      expect(statSync(join(home, ".local/bin/rmapi")).mode & 0o777).toBe(0o755);

      // A file that is not the pinned one is never unpacked.
      process.env.FAKE_CURL_RELEASE = "SOMETHING ELSE\n";
      const p2 = await e.plan("pkg.install", { pkg: "rmapi" });
      const m = calls(home).length;
      const r2 = await e.run(p2.planId, { agree: true, wait: true });
      expect(r2).toMatchObject({ state: "failed", result: { ok: false, error: "the downloaded " + asset.name + " is not the expected file: nothing was installed" } });
      expect(since(m).filter(x => x.bin === "ditto")).toEqual([]);
    } finally { asset.sha256 = pinned; delete process.env.FAKE_CURL_RELEASE; }
  });

  it("without Homebrew the card is blocked, in both languages", () => {
    const card = pkg.default.plan({ pkg: "ollama" }, { brew: false, installed: false, version: null });
    expect(card.blocked.en).toMatch(/Homebrew is not installed/);
    expect(card.blocked.fr).toMatch(/Homebrew n'est pas installé/);
  });
});

describe("mac.open-pane and app.open", () => {
  beforeAll(() => { mkdirSync(join(apps, "OpenClaw.app"), { recursive: true }); });

  it("no capability needed; open is given the address of the table and nothing else", async () => {
    const e = engine({});
    const n = calls(home).length;
    for (const name of Object.keys(pane.PANES)) {
      const p = await e.plan("mac.open-pane", { pane: name });
      expect(p.card.writes).toEqual([]);
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r).toMatchObject({ state: "ok", result: { ok: true, opened: true, pane: name } });
    }
    const opened = since(n).filter(c => c.bin === "open");
    expect(opened.map(c => c.argv)).toEqual(Object.values<any>(pane.PANES).map(p => [p.url]));
  });

  it("refuses a pane or an address outside the table", async () => {
    for (const args of [{ pane: "x-apple.systempreferences:com.apple.preference.security" }, { pane: "camera" }, { pane: "microphone", url: "https://example.com" }]) {
      await expect(engine({}).plan("mac.open-pane", args)).rejects.toMatchObject({ status: 400 });
    }
  });

  it("app.open opens OpenClaw by its bundle id; an app that is not there is blocked and nothing opens", async () => {
    const e = engine({});
    const n = calls(home).length;
    const p = await e.plan("app.open", { app: "runtime" });
    expect(p.card.command).toBe("open -b ai.openclaw.mac");
    expect(p.card.blocked).toBeUndefined();
    expect((await e.run(p.planId, { agree: true, wait: true })).result).toMatchObject({ ok: true, opened: true });
    const q = await e.plan("app.open", { app: "alta" });
    expect(q.card.blocked.fr).toMatch(/n'est pas installé/);
    expect((await e.run(q.planId, { agree: true, wait: true })).state).toBe("failed");
    expect(since(n).filter(c => c.bin === "open").map(c => c.argv)).toEqual([["-b", "ai.openclaw.mac"]]);
    await expect(e.plan("app.open", { app: "Terminal" })).rejects.toMatchObject({ status: 400 });
  });

  it("app.open { app: chat } runs the runtime's own constant argv, and never says what it printed", async () => {
    const e = engine({});
    const n = calls(home).length;
    const p = await e.plan("app.open", { app: "chat" });
    expect(p.card.command).toBe("openclaw dashboard");
    expect(p.card.blocked).toBeUndefined();
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.result).toMatchObject({ ok: true, opened: true, app: "chat" });
    expect(JSON.stringify(r)).not.toContain("token");
    expect(since(n).filter(c => c.bin === "openclaw").map(c => c.argv)).toContainEqual(["dashboard"]);
  });

  it("a hosted machine: 409 before any probe, for both", async () => {
    const hosted = { os: "macos", arch: "arm64", mode: "hosted", has: [] };
    await expect(engine({}, hosted).plan("mac.open-pane", { pane: "microphone" })).rejects.toMatchObject({ status: 409, body: { reason: "hosted" } });
    await expect(engine({}, hosted).plan("app.open", { app: "runtime" })).rejects.toMatchObject({ status: 409, body: { reason: "hosted" } });
    await expect(engine({}, { ...hosted, os: "linux", mode: "local", has: ["gui"] }).plan("mac.open-pane", { pane: "microphone" })).rejects.toMatchObject({ status: 409, body: { reason: "os" } });
  });
});

describe("bin", () => {
  it("looks the program up; runs only the version command of a known program; never returns a path", async () => {
    const n = calls(home).length;
    expect(await bin({ type: "bin", name: "brew" })).toEqual({ status: "pass", detail: "brew is installed" });
    expect(since(n).map(c => [c.bin, c.argv])).toEqual([["brew", ["--version"]]]);
    const m = calls(home).length;
    expect(await bin({ type: "bin", name: "python3.13" })).toEqual({ status: "pass", detail: "python3.13 is installed" });
    expect(since(m)).toEqual([]);
    expect((await bin({ type: "bin", name: "../x" })).status).toBe("unverifiable");
    expect(JSON.stringify(await bin({ type: "bin", name: "claude" }))).not.toContain("/");
  });
  it("a known program that does not answer fails", async () => {
    process.env.FAKE_GIT_FAIL = "--version";
    try { expect(await bin({ type: "bin", name: "git" })).toEqual({ status: "fail", detail: "git is installed but does not answer" }); }
    finally { delete process.env.FAKE_GIT_FAIL; }
  });
});
