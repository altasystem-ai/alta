// setup.base: the base of the Mac (engine/install-alta-os.sh) from the app's copy of Alta OS, with the Mac password
// typed in macOS's own dialog (sudo's askpass). Runs the fake installer of tests/fakes/bin only.
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { failReasons } from "../core/runs/card";

const home = mkdtempSync(join(tmpdir(), "world-base-"));
Object.assign(process.env, sandboxEnv(home), { ALTA_SETUP_SETTLE_MS: "3000" });
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { ASKPASS, installer, onTerminal, default: setupBase } = await import("../server/exec/setup-base.mjs" as any);
const { milestones, orDownload } = await import("../server/runs/milestones.mjs" as any);
const { basePhaseOf } = await import("../server/exec/alta-base.mjs" as any);
const sysdialog = await import("../server/lib/sysdialog.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "sudo", "terminal"] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false };
const engine = (over: Record<string, unknown> = {}) => createEngine({ caps, host: mac, ...over });
const status = async (p: Promise<unknown>) => { try { await p; return 200; } catch (e: any) { return e.status; } };

describe("setup.base", () => {
  // A run answers once the preflight is behind, while its install goes on: the next test waits for the end of it.
  afterEach(() => vi.waitFor(() => expect(setupBase.probe().running).toBe(false), { timeout: 20_000, interval: 50 }), 25_000);

  it("in the sandbox the installer is the fake, never the real script", () => {
    expect(installer().file).toBe(join(process.cwd(), "tests", "fakes", "bin", "install-alta-os"));
  });

  it("the card says what is installed, from where, and that macOS asks the password in its own window", async () => {
    const p = await engine().plan("setup.base", {});
    expect(p.card.title.fr).toBe("Préparer le Mac");
    expect(p.card.body.en).toMatch(/Homebrew/);
    expect(p.card.body.en).toMatch(/its own window/);
    expect(p.card.body.fr).toMatch(/Alta ne le voit jamais/);
    expect(p.card.body.en).toMatch(/Missing now: node/); // the fakes have brew, git and python3.13, not node
    expect(p.card.blocked).toBeUndefined();
    expect(await status(engine().plan("setup.base", { x: 1 }))).toBe(400);
  });

  it("refused without the capability, on a hosted machine, or without a screen", async () => {
    expect(await status(engine({ caps: { ...caps, setup: false } }).plan("setup.base", {}))).toBe(403);
    expect(await status(engine({ host: { ...mac, mode: "hosted", has: [] } }).plan("setup.base", {}))).toBe(409);
    expect(await status(engine({ host: { ...mac, has: ["sudo"] } }).plan("setup.base", {}))).toBe(409);
    expect(await status(engine({ host: { ...mac, os: "linux" } }).plan("setup.base", {}))).toBe(409);
  });

  it("runs the installer without a terminal, the password through the askpass helper, and answers ok", async () => {
    const e = engine();
    const p = await e.plan("setup.base", {});
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state).toBe("ok");
    expect(r.result).toMatchObject({ ok: true, job: expect.any(String) });
    const c = calls(home).filter(x => x.bin === "install-alta-os").at(-1) as any;
    // On a pseudo-terminal of its own (macOS's script): every sudo of the install shares one timestamp.
    expect(c).toMatchObject({ argv: [], askpass: "askpass.sh", askpassRunnable: true, altaOsDir: true, tty: process.platform === "darwin" });
    expect(r.log.map((l: any) => l.msg)).toContain("step 02: Packages");
    // The password was asked once, in the (fake) dialog of the real askpass.sh, which told the game it was open.
    expect(calls(home).filter(x => x.bin === "sudo").at(-1)).toMatchObject({ argv: ["-A", "-v"], askpass: "ok", leak: false });
    expect(calls(home).filter(x => x.bin === "osascript").at(-1)).toMatchObject({ marked: true, dialog: true });
    expect(JSON.stringify(r)).not.toContain("fake-mac-password");
    expect(JSON.stringify(r)).not.toMatch(/\^D|\\r/);
  });

  it("while macOS's dialog is open the game knows it (never what is typed), and the app is told; then it is gone", async () => {
    writeFileSync(join(home, ".fake-osascript.json"), JSON.stringify({ delayMs: 1500 }));
    const sent: any[] = [];
    sysdialog.setShell((m: any) => sent.push(m));
    try {
      const e = engine();
      const p = await e.plan("setup.base", {});
      const running = e.run(p.planId, { agree: true, wait: true });
      let seen = null;
      for (let i = 0; i < 40 && !seen; i++) { await new Promise(r => setTimeout(r, 100)); seen = sysdialog.waiting(); }
      expect(seen).toMatchObject({ what: "password", executor: "setup.base" });
      expect(sysdialog.showDialog()).toBe(true);
      const r = await running;
      expect(r.state).toBe("ok");
      for (let i = 0; i < 20 && sysdialog.waiting(); i++) await new Promise(r => setTimeout(r, 100));
      expect(sysdialog.waiting()).toBeNull();
      expect(sent.map(m => `${m.type}:${m.waiting ?? ""}`)).toEqual(["system-dialog:true", "system-dialog-show:", "system-dialog:false"]);
      expect(JSON.stringify(sent)).not.toContain("fake-mac-password");
    } finally { sysdialog.setShell(null); rmSync(join(home, ".fake-osascript.json"), { force: true }); }
  });

  it("Cancel in macOS's dialog stops the install at the preflight", async () => {
    writeFileSync(join(home, ".fake-osascript.json"), JSON.stringify({ cancel: true }));
    try {
      const e = engine();
      const p = await e.plan("setup.base", {});
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r.state).toBe("failed");
      expect(r.result.error).toBe("FAIL sudo refused the password.");
      expect(sysdialog.waiting()).toBeNull();
    } finally { rmSync(join(home, ".fake-osascript.json"), { force: true }); }
  });

  it("the installer runs on a pseudo-terminal of its own on macOS: /usr/bin/script, no typescript file", () => {
    const t = onTerminal({ file: "/bin/bash", argv: ["/x/install-alta-os.sh"] });
    if (process.platform === "darwin") expect(t).toEqual({ file: "/usr/bin/script", argv: ["-q", "/dev/null", "/bin/bash", "/x/install-alta-os.sh"] });
    else expect(t).toEqual({ file: "/bin/bash", argv: ["/x/install-alta-os.sh"] });
  });

  it("Apple's tools: softwareupdate says nothing while it downloads, the script says how far it is, and the page follows", () => {
    // install_clt of the real script, with a softwareupdate that fills its cache, then moves what is whole to its
    // other folder and goes on: 40, 80 then 100 KiB of the 100 announced.
    const script = readFileSync(join(process.cwd(), "engine/install-alta-os.sh"), "utf8");
    const part = script.slice(script.indexOf("CLT_INSTALL='"), script.indexOf('\nstep "Packages"'));
    const dir = mkdtempSync(join(tmpdir(), "alta-clt-")), cache = join(dir, "zz", "id", "C", "swu"), whole = join(dir, "Updates"), swu = join(dir, "softwareupdate");
    writeFileSync(swu, `#!/bin/bash
if [ "$1" = -l ]; then
  printf 'Software Update Tool\\n\\n* Label: Other-1\\n\\tTitle: Other, Version: 1, Size: 7KiB, Recommended: YES,\\n'
  printf '* Label: Command Line Tools for Xcode 27.3-27.3\\n\\tTitle: Command Line Tools for Xcode 27.3, Version: 27.3, Size: 100KiB, Recommended: YES,\\n'; exit 0
fi
[ "$1" = -i ] && [ "$2" = "Command Line Tools for Xcode 27.3-27.3" ] || exit 9
mkdir -p "${cache}" "${whole}"; echo "Downloading Command Line Tools for Xcode 27.3"
head -c 40960 /dev/zero > "${cache}/a.tmp"; sleep 0.4; mv "${cache}/a.tmp" "${whole}/a.pkg"
for n in 10 15; do head -c $((n * 4096)) /dev/zero > "${cache}/b.tmp"; sleep 0.4; done; mv "${cache}/b.tmp" "${whole}/b.pkg"; sleep 0.3
exit "\${FAKE_SWU_CODE:-0}"
`);
    writeFileSync(join(dir, "sudo"), `#!/bin/bash\nshift; case "$1" in */touch|*/rm|*/xcode-select) exit 0 ;; esac; exec "$@"\n`);
    for (const f of [swu, join(dir, "sudo")]) chmodSync(f, 0o755);
    const play = (code = "0") => spawnSync("/bin/bash", ["-c", `set -u; set -o pipefail; die() { echo "FAIL $*"; exit 1; }; warn() { echo "warn $*"; }; ok() { echo "ok $*"; }\n${part}\ninstall_clt`],
      { encoding: "utf8", env: { PATH: `${dir}:/usr/bin:/bin`, ALTA_SOFTWAREUPDATE: swu, ALTA_SOFTWAREUPDATE_CACHE: `${join(dir, "zz", "*", "C", "swu")} ${whole}`, ALTA_PULL_POLL: "0.1", FAKE_SWU_CODE: code } });
    const r = play();
    const said = [...r.stdout.matchAll(/downloading the Command Line Tools: (\d+)%/g)].map(m => Number(m[1]));
    expect(said.length, r.stdout + r.stderr).toBeGreaterThanOrEqual(3);
    expect(said).toEqual([...new Set(said)].sort((a, b) => a - b));
    expect(said.at(-1)).toBe(95);
    expect(r.stdout.trim().split("\n").at(-1)).toBe("ok Command Line Tools: Command Line Tools for Xcode 27.3-27.3");
    // The end of softwareupdate is the script's.
    expect(play("3").stdout).toContain("FAIL Command Line Tools install failed");
    // The page: the share said, never back, and the end of the tools.
    const at = orDownload(milestones([[/Installing/, 5], [/ok\s+Command Line Tools/, 100]]));
    let w = 0;
    const seen = ["Installing", "  downloading the Command Line Tools: 42%", "Downloading Command Line Tools for Xcode 27.3", "  downloading the Command Line Tools: 12%", "ok Command Line Tools"].map(l => (w = at(l, w) ?? w));
    expect(seen).toEqual([5, 42, 42, 42, 100]);
    expect(basePhaseOf("  downloading the Command Line Tools: 50%", { phase: "packages", within: 30 })).toEqual({ phase: "packages", within: 45 });
  });

  it("a cancelled password dialog stops it, and the failure says the installer's own words", async () => {
    process.env.FAKE_INSTALL_ALTA_OS_FAIL = "all";
    try {
      const e = engine();
      const p = await e.plan("setup.base", {});
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r.state).toBe("failed");
      expect(r.result.error).toBe("FAIL sudo refused.");
    } finally { delete process.env.FAKE_INSTALL_ALTA_OS_FAIL; }
  });

  it("too little disk: the installer's FAIL line (colours stripped) is in the run's log and its error, the page's reason", async () => {
    process.env.FAKE_INSTALL_ALTA_OS_FAIL = "disk";
    try {
      const e = engine();
      const p = await e.plan("setup.base", {});
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r.state).toBe("failed");
      const said = "Only 17 GB free on the disk, 20 GB needed. Free some space, then run this command again.";
      expect(r.log.map((l: { msg: string }) => l.msg)).toContain(`FAIL ${said}`);
      expect(JSON.stringify(r)).not.toContain("\u001b");
      expect(failReasons(r)).toEqual({ reasons: [said], engine: false });
    } finally { delete process.env.FAKE_INSTALL_ALTA_OS_FAIL; }
  });

  it("the askpass helper is macOS's own hidden password dialog, a fixed script, executable", () => {
    const s = readFileSync(ASKPASS, "utf8");
    expect(statSync(ASKPASS).mode & 0o111).not.toBe(0);
    expect(s).toMatch(/^#!\/bin\/sh\n/);
    expect(s).toContain("osa=/usr/bin/osascript");
    expect(s).toContain("with hidden answer");
    expect(s).toContain("return text returned of result");
    const code = s.split("\n").filter(l => !l.trim().startsWith("#")).join("\n");
    // The fake dialog only in the sandbox.
    expect(code).toContain('if [ "${ALTA_SANDBOX:-}" = 1 ]; then osa="${ALTA_FAKE_OSASCRIPT:-/nonexistent}"; fi');
    // The answer goes from osascript's standard output straight to sudo: never captured, echoed, piped or written.
    expect(code).not.toMatch(/\$\(|`|\$1|tee|echo|printf|read /);
    expect(code.slice(code.indexOf('"$osa"'))).not.toMatch(/[|>]/);
    // The only file written is the empty mark in the game's private folder, removed on exit.
    expect(code).toContain(': > "$mark"');
    expect(code).toContain(`trap '/bin/rm -f "$mark"' EXIT`);
  });

  it("the card says it can take up to an hour (the Command Line Tools on a slow network)", async () => {
    const p = await engine().plan("setup.base", {});
    expect(p.card.duration).toEqual({ en: "5 to 60 min", fr: "5 à 60 min" });
    expect(p.card.body.en).toMatch(/5 minutes to an hour/);
    expect(p.card.body.fr).toMatch(/de 5 minutes à une heure/);
  });

  const until = async (f: () => boolean, ms = 10000) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); };

  it("the install goes on as a job, never a window: each view says it runs, then that it ended", async () => {
    process.env.FAKE_INSTALL_ALTA_OS_DELAY_MS = "1500";
    try {
      const e = engine();
      const p = await e.plan("setup.base", {});
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r.state).toBe("ok");
      expect(r.result).toMatchObject({ ok: true, running: true });
      expect(typeof r.result.job).toBe("string");
      expect(r.result.opened).toBeUndefined(); // no window: the page never offers to open it again
      expect(r.result.window).toBeUndefined();
      expect(e.get(r.id).result.running).toBe(true);
      // Planned again while it goes (the page came back to the step): the card follows the run, never a silent wait.
      expect((await e.plan("setup.base", {})).card.following).toBe(r.id);
      // The bar moves with the installer's own lines: the phase going, and the percent of the whole run.
      expect(e.get(r.id).progress).toMatchObject({ phase: expect.stringMatching(/^(preflight|clt|brew|engine)$/), percent: expect.any(Number) });
      expect(e.get(r.id).progress.percent).toBeLessThan(100);
      await until(() => e.get(r.id).result.running === false);
      const v = e.get(r.id);
      expect(v).toMatchObject({ state: "ok", result: { ok: true, running: false } });
      expect(v.log.map((l: { msg: string }) => l.msg)).toContain("base install ended (0)");
      // Planned again while it runs: blocked; once ended: free.
      const again = (await e.plan("setup.base", {})).card;
      expect(again.blocked).toBeUndefined();
      expect(again.following).toBeUndefined();
    } finally { delete process.env.FAKE_INSTALL_ALTA_OS_DELAY_MS; }
  });

  it("an install that fails after the run answered: the run then reads as failed, with the installer's FAIL line", async () => {
    Object.assign(process.env, { FAKE_INSTALL_ALTA_OS_DELAY_MS: "1000", FAKE_INSTALL_ALTA_OS_FAIL: "late" });
    try {
      const e = engine();
      const p = await e.plan("setup.base", {});
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r).toMatchObject({ state: "ok", result: { ok: true, running: true } });
      expect((await e.plan("setup.base", {})).card.blocked?.en).toMatch(/already running/);
      await until(() => e.get(r.id).state === "failed");
      const v = e.get(r.id);
      expect(v).toMatchObject({ state: "failed", result: { ok: false, running: false } });
      expect(v.result.error).toBe("FAIL Homebrew could not install node: the download stopped. Check the network, then run this command again.");
      expect(failReasons(v).reasons).toEqual(["Homebrew could not install node: the download stopped. Check the network, then run this command again."]);
    } finally { delete process.env.FAKE_INSTALL_ALTA_OS_DELAY_MS; delete process.env.FAKE_INSTALL_ALTA_OS_FAIL; }
  });
});
