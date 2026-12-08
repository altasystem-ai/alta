// The fresh start played by the game: the executor setup.fresh-start through the runs engine, the check `fresh`, and
// the quest core.clean. The program is tests/fakes/bin/alta-fresh-start: the real engine script
// (engine/scripts/install/alta-fresh-start), run against the fake launchctl, openclaw, osascript and Postgres of
// tests/fakes/bin, in the temporary home only (its sandbox switch refuses anything else).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkGame, mergeFragments, type Game } from "../core/quests/standard";
import { spawnSync } from "node:child_process";
import { phasePercent } from "../core/runs/card";
import { executorInfo } from "../core/runs/executors";
import { FRESH_START_PHASES } from "../core/runs/phases";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-fresh-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { activeInstall } = await import("../server/checks/fresh.mjs" as any);
const fresh = (await import("../server/exec/setup-fresh-start.mjs" as any));

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "keychain", "audio", "sudo"] };
const engine = createEngine({ caps: { ask: true, install: true, setup: true, forge: false, pay: false }, host: mac });
const check = () => runCheck({ type: "fresh" }, { home });
const write = (p: string, s = "x\n") => { mkdirSync(dirname(join(home, p)), { recursive: true }); writeFileSync(join(home, p), s); };
const json = (p: string) => JSON.parse(readFileSync(join(home, p), "utf8"));

function previousInstall() {
  write(".openclaw/openclaw.json", "{}\n");
  write(".openclaw/bin/openclaw", "#!/bin/sh\n");
  write(".config/alta/system.toml", 'owner = "me"\nengine = "~/alta_system/alta-os"\ntelegram_group = "-1009876543210"\n');
  write(".local/state/alta/steps/machine.json", '{"status":"ok"}\n');
  write(".gbrain/config.json", '{"secret":"never-read-value"}\n');
  write("alta_system/alta-os/README.md");
  for (const l of ["ai.altasystem.pulse", "ai.openclaw.gateway", "com.gbrain.autopilot", "com.example.other"]) write(`Library/LaunchAgents/${l}.plist`, "<plist/>\n");
  write(".fake-launchd.json", JSON.stringify({ loaded: ["ai.altasystem.pulse", "ai.openclaw.gateway", "com.gbrain.autopilot", "com.example.other", "application.ai.openclaw.mac.1"] }));
  write(".fake-postgres.json", JSON.stringify({ up: true, databases: { gbrain: { size: 3000000 }, other: { size: 1 } } }));
}

describe("setup.fresh-start", () => {
  it("is in the closed list: setup, macOS only, never hosted, undone by a command, with progress", () => {
    expect(executorInfo("setup.fresh-start")).toMatchObject({ cap: "setup", os: ["macos"], hosted: false, writes: true, undo: "command", progress: true, args: {} });
  });

  it("a clean machine: not proven until a marker is written (never a failure); the card says nothing to move", async () => {
    // Never installed, never marked: unverifiable, so the fresh start is not offered first to a new machine.
    expect((await check()).status).toBe("unverifiable");
    expect((await check()).detail).toMatch(/not marked clean yet/);
    const p = await engine.plan("setup.fresh-start", {});
    expect(p.card.body.en).toMatch(/nothing to move/);
    expect(p.card.already).toBeUndefined();
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.writes).toEqual(["~/.local/state/alta/fresh-start.json (the note that this machine starts clean)"]);
    const r = await engine.run(p.planId, { agree: true, wait: true });
    expect(r.state).toBe("ok");
    expect(r.result).toMatchObject({ ok: true, clean: true });
    expect(json(".local/state/alta/fresh-start.json")).toMatchObject({ schema: "alta.fresh-start/1", status: "done" });
    expect((await check()).status).toBe("pass");
  });

  it("the clean-start note of the first part that writes (no backup) passes, and an install that follows stays passed", async () => {
    const note = join(home, ".local/state/alta/fresh-start.json");
    const before = readFileSync(note, "utf8");
    writeFileSync(note, JSON.stringify({ schema: "alta.fresh-start/1", status: "done", at: "2026-12-07T10:00:00Z", clean: true, by: "base" }));
    expect(await check()).toMatchObject({ status: "pass", detail: expect.stringMatching(/clean when its install began/) });
    write(".openclaw/openclaw.json", "{}\n");
    expect((await check()).status).toBe("pass");
    rmSync(join(home, ".openclaw"), { recursive: true, force: true });
    // A note that is neither (no clean flag, no backup) is not a marker.
    writeFileSync(note, JSON.stringify({ schema: "alta.fresh-start/1", status: "done", at: "2026-12-07T10:00:00Z" }));
    expect((await check()).status).toBe("unverifiable");
    writeFileSync(note, before);
  });

  it("a clean machine marked, then installed without a second run: the check still passes", async () => {
    write(".openclaw/openclaw.json", "{}\n");
    write(".local/state/alta/steps/machine.json", '{"status":"ok"}\n');
    expect((await check()).status).toBe("pass");
    expect((await check()).detail).toMatch(/set aside/);
    rmSync(join(home, ".openclaw"), { recursive: true, force: true });
    rmSync(join(home, ".local/state/alta/steps"), { recursive: true, force: true });
  });

  it("a previous install: the card lists what moves and where, what stays, the undo; the plan changed nothing", async () => {
    // a new home state: the marker of the clean run goes away with the install's state folder
    previousInstall();
    expect((await check()).status).toBe("pass");   // the marker of the clean run is still there
    const p = await engine.plan("setup.fresh-start", {});
    const c = p.card;
    expect(c.title).toEqual({ en: "Start clean", fr: "Repartir de zéro" });
    expect(c.blocked).toBeUndefined();
    expect(c.already).toBeUndefined();
    expect(c.found.services.map((s: any) => s.label).sort()).toEqual(["ai.altasystem.pulse", "ai.openclaw.gateway", "com.gbrain.autopilot"]);
    expect(c.found.databases.map((d: any) => d.name)).toEqual(["gbrain"]);
    expect(c.found.folders.map((f: any) => f.path).sort()).toEqual(["~/.config/alta", "~/.gbrain", "~/.local/state/alta", "~/.openclaw/openclaw.json"]);
    expect(c.found.ownerPaths).toEqual([{ key: "engine", path: "~/alta_system/alta-os", present: true }]);
    // The plan names the backup folder: the card, its writes and its undo say that one.
    expect(c.backup).toMatch(/^~\/Alta Backups\/\d{8}T\d{6}Z(-\d+)?$/);
    expect(c.writes).toContain(`move ~/.config/alta to ${c.backup}/home/.config/alta`);
    expect(c.writes.some((w: string) => /back up the database gbrain .*never dropped/.test(w))).toBe(true);
    // What stays is the card's standard `kept`, as many rows as the engine's own list, in both languages.
    expect(c.kept).toEqual(fresh.KEPT);
    expect(c.kept.map((k: any) => typeof k.name === "string" ? k.name : k.name.en).join(" ")).toMatch(/Ollama.*Keychain/s);
    const engineKept = JSON.parse(spawnSync(join(__dirname, "fakes/bin/alta-fresh-start"), ["plan", "--json"], { env: { ...process.env }, encoding: "utf8" }).stdout).kept;
    expect(engineKept).toHaveLength(fresh.KEPT.length);
    expect(c.body.en).toMatch(/not deleted/);
    expect(c.body.en).toContain(c.backup);
    expect(c.items.length).toBeGreaterThan(3);
    expect(c.undo).toMatchObject({ how: "command", command: `engine/scripts/install/alta-fresh-start restore "${c.backup}"` });
    // never a secret, never a value of the settings
    expect(JSON.stringify(p)).not.toMatch(/never-read-value|-1009876543210/);
    // the plan wrote nothing
    expect(existsSync(join(home, ".config/alta/system.toml"))).toBe(true);
    expect(json(".fake-launchd.json").loaded).toContain("ai.openclaw.gateway");
    expect(calls(home).filter(c => c.bin === "pg_dump" || (c.bin === "launchctl" && c.argv[0] !== "list"))).toEqual([]);
  });

  it("the run: the folder the card named, progress by phase, services stopped, database backed up and renamed, folders moved; the check passes", async () => {
    // the marker of the earlier clean run would make the check pass anyway: take it away for this test
    const marker = join(home, ".local/state/alta/fresh-start.json");
    writeFileSync(marker, "{}");
    expect((await check()).status).toBe("fail");
    expect((await check()).detail).toMatch(/previous install is active/);
    const { card } = await engine.plan("setup.fresh-start", {});
    expect(card.phases).toEqual(FRESH_START_PHASES);
    const lines: string[] = [], seen: [string, number][] = [];
    const r = await fresh.default.run({}, { card, log: (l: string) => lines.push(l), progress: (phase: string, within = 0) => seen.push([phase, within]) });
    expect(r).toMatchObject({ ok: true, status: "ok", clean: false });
    // The run made the very folder the card named.
    expect(r.backup).toBe(card.backup);
    expect(r.restore).toBe(`engine/scripts/install/alta-fresh-start restore "${card.backup}"`);
    const pct = seen.map(([ph, w]) => phasePercent(FRESH_START_PHASES, ph, w)!);
    expect(pct.every((n, i, a) => i === 0 || n >= a[i - 1])).toBe(true);
    expect([...new Set(seen.map(([ph]) => ph))]).toEqual(["prepare", "services", "database", "folders", "finish"]);
    expect(seen.some(([ph, w]) => ph === "folders" && w > 0 && w <= 100)).toBe(true);
    expect(lines.some(l => /^OK\s+F3 gbrain renamed gbrain_before_fresh_/.test(l))).toBe(true);
    expect(json(".fake-launchd.json").loaded).toEqual(["com.example.other"]);
    expect(Object.keys(json(".fake-postgres.json").databases).sort()).toEqual([`gbrain_before_fresh_${r.backup.split("/").pop().toLowerCase().replace("-", "_")}`, "other"]);
    expect(readdirSync(join(home, ".openclaw"))).toEqual(["bin"]);
    expect(existsSync(join(home, "alta_system/alta-os/README.md"))).toBe(true);
    expect(existsSync(join(home, "Library/LaunchAgents/com.example.other.plist"))).toBe(true);
    const backup = join(home, r.backup.slice(2));
    expect(json(join(r.backup.slice(2), "manifest.json"))).toMatchObject({ schema: "alta.fresh-start/1", status: "done" });
    expect(existsSync(join(backup, "home/.config/alta/system.toml"))).toBe(true);
    expect(existsSync(join(backup, "databases/gbrain.dump"))).toBe(true);
    expect((await check()).status).toBe("pass");
    // a new install recreates OpenClaw's state and its Gateway: the step stays done
    write(".openclaw/openclaw.json", "{}\n");
    write("Library/LaunchAgents/ai.openclaw.gateway.plist", "<plist/>\n");
    expect(activeInstall(home).length).toBeGreaterThan(0);
    expect((await check()).status).toBe("pass");
  }, 30_000);

  it("Postgres down: the card is blocked and says why", async () => {
    write("Library/LaunchAgents/ai.altasystem.pulse.plist", "<plist/>\n");
    write(".fake-postgres.json", JSON.stringify({ up: false, databases: {} }));
    const p = await engine.plan("setup.fresh-start", {});
    expect(p.card.blocked.en).toMatch(/Postgres does not answer/);
    expect(p.card.blocked.fr).toMatch(/Postgres ne répond pas/);
  });

  it("the check and the engine's own check agree", async () => {
    const out = JSON.parse(spawnSync(join(__dirname, "fakes/bin/alta-fresh-start"), ["check", "--json"], { env: { ...process.env }, encoding: "utf8" }).stdout);
    expect(out.status === "ok").toBe((await check()).status === "pass");
  });
});

describe("the quest core.clean", () => {
  it("is a fragment of the core branch, one action step run by setup.fresh-start, proven by `fresh`, EN and FR", () => {
    const f = JSON.parse(readFileSync(join(__dirname, "../content/quests/clean.json"), "utf8"));
    expect(f).toMatchObject({ schema: "alta.quests/0.3", branch: "core" });
    const q = f.quests.find((x: any) => x.uid === "core.clean");
    expect(q.steps).toEqual([expect.objectContaining({ id: "fresh-start", kind: "action", host: "local", run: { do: "setup.fresh-start", args: {} }, check: { type: "fresh" } })]);
    for (const t of [q.title, q.summary, q.why, q.steps[0].title, q.steps[0].hint]) expect(t.en && t.fr).toBeTruthy();
    const base = JSON.parse(readFileSync(join(__dirname, "../content/branches.json"), "utf8")) as Game;
    const merged = mergeFragments(base, [f]);
    expect(merged.branches.find(b => b.id === "core")!.quests.some(x => x.uid === "core.clean")).toBe(true);
    expect(checkGame(merged)).toEqual([]);
    // not in the game's onboarding file
    expect(readFileSync(join(__dirname, "../content/onboarding.json"), "utf8")).not.toContain("core.clean");
  });
});
