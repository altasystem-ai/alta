// The restart after a power cut (server/lib/restart.mjs, GET /api/restart): what each command says, read as macOS
// prints it, and the server started as the Mac app starts it, with this test as the app at the other end of the IPC.
import { fork, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calls, ROOT, sandboxEnv } from "./helpers/server";

const { localDiskYaml } = await import("../server/exec/backup.mjs" as any);
const { updatesOf } = await import("../server/lib/mac-updates.mjs" as any);
const { autologinOf, filevaultOf, powerOf, summed } = await import("../server/lib/restart.mjs" as any);
const said = (out: string, code: number | null = 0, err = "") => ({ code, out, err });

describe("what macOS says of each setting", () => {
  it("power: the part AC Power only; either name of the setting; a Mac that has none", () => {
    expect(powerOf(said("AC Power:\n womp 1\n autorestart          1\n sleep 0\n"))).toBe("on");
    expect(powerOf(said("AC Power:\n autorestart          0\n autorestartatconnect 1\n"))).toBe("on");
    expect(powerOf(said("AC Power:\n autorestart          0\n autorestartatconnect 0\n"))).toBe("off");
    expect(powerOf(said("Battery Power:\n autorestart 1\nAC Power:\n sleep 1\n"))).toBe("absent");
    expect(powerOf(said("something else"))).toBe("unknown");
    expect(powerOf(said("", null))).toBe("unknown");
  });
  it("FileVault: on, off, still working, and never a guess", () => {
    expect(filevaultOf(said("FileVault is On.\n"))).toBe("on");
    expect(filevaultOf(said("FileVault is Off.\n"))).toBe("off");
    expect(filevaultOf(said("FileVault is On.\nDecryption in progress: Percent completed = 12\n"))).toBe("changing");
    expect(filevaultOf(said("", 0))).toBe("unknown");
    expect(filevaultOf(said("FileVault is Off.\n", 1))).toBe("unknown");
  });
  it("automatic login: this account, another one, none; a failure is not a no", () => {
    expect(autologinOf(said("maya\n"), "maya")).toBe("on");
    expect(autologinOf(said("guest\n"), "maya")).toBe("other");
    expect(autologinOf(said("", 1, "The domain/default pair of (…) does not exist"), "maya")).toBe("off");
    expect(autologinOf(said("", 1, "denied"), "maya")).toBe("unknown");
    expect(autologinOf(said("", null), "maya")).toBe("unknown");
  });
  it("the updates of macOS: installed alone, held, and unknown while nobody chose", () => {
    const of = (o: Record<string, number>) => updatesOf(said(`{\n${Object.entries(o).map(([k, v]) => `    ${k} = ${v};`).join("\n")}\n}\n`));
    const security = { AutomaticCheckEnabled: 1, CriticalUpdateInstall: 1, ConfigDataInstall: 1 };
    expect(of({ ...security, AutomaticDownload: 0, AutomaticallyInstallMacOSUpdates: 0 })).toEqual({ versions: "held", security: "on" });
    expect(of({ ...security, AutomaticallyInstallMacOSUpdates: 1 })).toEqual({ versions: "auto", security: "on" });
    expect(of({ LastResultCode: 2 })).toEqual({ versions: "unknown", security: "unknown" });
    expect(of({ ...security, CriticalUpdateInstall: 0 }).security).toBe("off");
    // macOS removes the value of the search each time it searches: the security fixes are still on.
    expect(of({ CriticalUpdateInstall: 1, ConfigDataInstall: 1, AutomaticallyInstallMacOSUpdates: 0 })).toEqual({ versions: "held", security: "on" });
    expect(of({ ...security, AutomaticCheckEnabled: 0 }).security).toBe("off");
    expect(of({ CriticalUpdateInstall: 1 }).security).toBe("unknown");
    expect(updatesOf(said("", 1)).versions).toBe("unknown");
  });
  it("ready only when the four are as wanted", () => {
    const all = { power: "on", filevault: "off", autologin: "on", app: "on" };
    expect(summed(all).ready).toBe(true);
    for (const k of Object.keys(all)) expect(summed({ ...all, [k]: "unknown" }).ready).toBe(false);
  });
});

const procs: ChildProcess[] = [];
afterEach(() => { for (const p of procs.splice(0)) p.kill("SIGKILL"); });

/** The server with an app at the other end that keeps its login item in memory; `app` false: an app that is no built one. */
async function server(args: string[], env: Record<string, string> = {}, app = true) {
  const home = mkdtempSync(join(tmpdir(), "world-restart-"));
  let on = false;
  const p = fork(join(ROOT, "server", "server.mjs"), ["--port", "0", ...args], { env: { ...process.env, ...sandboxEnv(home, { ALTA_HOST_OS: "macos", ...env }) }, stdio: ["ignore", "ignore", "ignore", "ipc"] });
  procs.push(p);
  const url = await new Promise<URL>((ok, no) => {
    p.on("exit", c => no(new Error(`exited ${c}`)));
    p.on("message", (m: any) => {
      if (m?.type === "server-ready") ok(new URL(m.url));
      if (m?.type === "login-item") { if (typeof m.set === "boolean") on = m.set; p.send({ type: "login-item", ask: m.ask, state: !app ? "absent" : on ? "on" : "off" }); }
    });
  });
  const headers = { "X-Alta-Token": url.searchParams.get("t")!, "Content-Type": "application/json", Origin: url.origin };
  const call = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(new URL(path, url), { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json() as any };
  };
  return { home, call };
}

describe("GET /api/restart, POST /api/restart/app", { timeout: 20_000 }, () => {
  it("reads the four settings now, turns on only the app's own, and never says the account's name", async () => {
    const { home, call } = await server([]);
    expect(await call("GET", "/api/restart")).toEqual({ status: 200, body: { supported: true, ready: false, settings: { power: "off", filevault: "on", autologin: "off", app: "off" }, updates: { versions: "unknown", security: "unknown" } } });
    writeFileSync(join(home, ".fake-pmset"), "AC Power:\n autorestart 1\n");
    writeFileSync(join(home, ".fake-fdesetup"), "FileVault is Off.\n");
    writeFileSync(join(home, ".fake-defaults"), "someone-else\n");
    const other = await call("GET", "/api/restart");
    expect(other.body.settings).toEqual({ power: "on", filevault: "off", autologin: "other", app: "off" });
    expect(JSON.stringify(other.body)).not.toContain("someone-else");
    writeFileSync(join(home, ".fake-defaults"), `${userInfo().username}\n`);
    expect((await call("POST", "/api/restart/app", { on: true })).body).toMatchObject({ ready: true, settings: { app: "on" } });
    expect((await call("POST", "/api/restart/app", { on: false })).body).toMatchObject({ ready: false, settings: { app: "off" } });
    expect((await call("POST", "/api/restart/app", { on: "yes" })).status).toBe(400);
    // Nothing but the three reads was ever run for it.
    const run = calls(home).filter(c => ["pmset", "fdesetup", "defaults", "sudo", "osascript"].includes(c.bin)).map(c => [c.bin, ...c.argv].join(" "));
    expect([...new Set(run)].sort()).toEqual(["defaults read /Library/Preferences/com.apple.SoftwareUpdate", "defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser", "fdesetup status", "pmset -g custom"]);
  });
  it("mac.updates: a plan first, five constant values through macOS's own window, read again; closed, nothing changes", async () => {
    const { home, call } = await server(["--allow-setup"]);
    const turn = async (versions: string) => {
      const p = await call("POST", "/api/runs/plan", { executor: "mac.updates", args: { versions } });
      expect(p.status, JSON.stringify(p.body)).toBe(200);
      let r = (await call("POST", "/api/runs/run", { planId: p.body.planId, agree: true, executor: "mac.updates" })).body;
      for (let i = 0; r.state === "running" && i < 100; i++) { await new Promise(ok => setTimeout(ok, 50)); r = (await call("GET", `/api/runs/${r.id}`)).body; }
      return { card: p.body.card, state: r.state, changed: r.result?.changed };
    };
    const updates = async () => (await call("GET", "/api/restart")).body.updates;
    const held = await turn("held");
    expect(held.state).toBe("ok");
    // Said before the agreement, not under Details: the password, and the way back.
    expect(held.card.lead.en).toContain("password");
    expect(held.card.undo).toMatchObject({ how: "command", text: { en: expect.stringContaining("Leave it to macOS") } });
    expect(await updates()).toEqual({ versions: "held", security: "on" });
    writeFileSync(join(home, ".fake-osascript.json"), JSON.stringify({ cancel: true }));
    expect(await turn("auto")).toMatchObject({ state: "failed", changed: false });
    expect(await updates()).toEqual({ versions: "held", security: "on" });
    writeFileSync(join(home, ".fake-osascript.json"), "{}");
    expect((await turn("auto")).state).toBe("ok");
    expect(await updates()).toEqual({ versions: "auto", security: "on" });
    for (const c of calls(home).filter(c => c.bin === "osascript")) expect(c.argv[1]).toMatch(/^(\/usr\/bin\/defaults write \/Library\/Preferences\/com\.apple\.SoftwareUpdate [A-Za-z]+ -bool (true|false)( && |$)){5}$/);
  });
  it("an app that is not the built one cannot open at login: 409", async () => {
    const { call } = await server([], {}, false);
    expect((await call("GET", "/api/restart")).body.settings.app).toBe("absent");
    expect(await call("POST", "/api/restart/app", { on: true })).toMatchObject({ status: 409, body: { reason: "NoApp" } });
  });
  it("GET /api/backup: the disks that can hold it, then the one chosen, its age, its night; its disk is never opened", async () => {
    const { home, call } = await server(["--allow-setup"]);
    const NONE = { supported: true, installed: true, night: false, targets: [], disks: [] };
    expect(await call("GET", "/api/backup")).toEqual({ status: 200, body: NONE });
    writeFileSync(join(home, ".fake-mount"), "/dev/disk3s1s1 on / (apfs, sealed, local, read-only, journaled)\n/dev/disk5s2 on /Volumes/My Book (apfs, local, nodev, nosuid, journaled, noowners)\n/dev/disk6s1 on /Volumes/Alta OS (hfs, local, nodev, nosuid, read-only, noowners, quarantine)\n//me@nas/share on /Volumes/share (smbfs, nodev, nosuid)\n");
    expect((await call("GET", "/api/backup")).body).toEqual({ ...NONE, disks: ["My Book"] });
    mkdirSync(join(home, ".config/alta/backup"), { recursive: true });
    writeFileSync(join(home, ".config/alta/backup/local-disk.yaml"), localDiskYaml("My Book"));
    writeFileSync(join(home, ".fake-backup.json"), JSON.stringify({ password: true, night: true, repos: { "local-disk": { snapshots: ["2026-12-30T18:00:00Z"], restore: ["2026-12-26T19:00:00Z", true] } } }));
    expect((await call("GET", "/api/backup")).body).toEqual({ ...NONE, night: true, disks: ["My Book"], targets: [{ connector: "local-disk", disk: "My Book", here: true, ageHours: 0, fresh: true, restore: "passed", restoreAt: "2026-12-26T19:00:00Z" }] });
    expect(calls(home).filter(c => c.bin === "alta-backup" && c.argv[0] === "status").every(c => c.argv.includes("--recorded"))).toBe(true);
  });
  it("elsewhere than on a Mac there is nothing to set", async () => {
    const { call } = await server([], { ALTA_HOST_OS: "linux" });
    expect((await call("GET", "/api/restart")).body).toEqual({ supported: false });
    expect((await call("GET", "/api/backup")).body).toEqual({ supported: false });
  });
  it("the demo reads nothing and changes nothing", async () => {
    const { home, call } = await server(["--demo"]);
    expect((await call("GET", "/api/restart")).body).toMatchObject({ example: true, supported: true, ready: false });
    expect((await call("POST", "/api/restart/app", { on: true })).status).toBe(403);
    expect(calls(home).filter(c => ["pmset", "fdesetup", "defaults"].includes(c.bin))).toEqual([]);
  });
});
