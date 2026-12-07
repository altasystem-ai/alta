// The machine's document alta.system/1 built by the server (RFC 0004 §4, lot 1d), in a temporary home with the fakes:
// the guard round writes ~/.local/state/alta/system.json (mode 600) from the release records and its own readings;
// agents, automations and skills are `sync: unknown` until a runtime answers `observe`; a connection is synced when
// its need has a binding; `since` moves only when a status changes; nothing is written for a machine with no name.
// No repair runs: the round's `run` is a fake that is never allowed (the machine switch stays off).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkSystem } from "../core/system/document";

const env = sandboxEnv();
const HOME = env.WORLD_HOME;
Object.assign(process.env, env);

const T = Date.parse("2026-12-07T13:00:00Z");
const TARGET = "m-test01";
const docPath = join(HOME, ".local/state/alta/system.json");
const readDoc = () => JSON.parse(readFileSync(docPath, "utf8"));
const setTarget = (line: string | null) => {
  const f = join(HOME, ".config/alta/system.toml");
  if (line === null) { rmSync(f, { force: true }); return; }
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(f, `${line}\n`);
};

const CHART = {
  schema: "alta.chart/0.1", id: "morning-brief", version: "1.2.0", kind: "agent",
  title: { en: "Morning brief", fr: "Point du matin" }, summary: { en: "A brief.", fr: "Un point." },
  author: "someone", license: "MIT", price: "free", origin: "community",
  support: { platforms: [{ os: "macos" }] }, capabilities: ["install"],
  needs: { mind: {}, channel: {} },
  values: { weekly: { kind: "choice", label: { en: "Weekly?", fr: "Chaque semaine ?" }, choices: [{ id: "no", label: { en: "No", fr: "Non" }, recommended: true }, { id: "yes", label: { en: "Yes", fr: "Oui" } }] } },
  agents: [{ id: "brief", name: { en: "Brief", fr: "Brief" }, files: [], model: "need:mind", permissions: { tools: { allow: [], deny: [] } } }],
  skills: [{ slug: "summarize", path: "skills/summarize" }],
  automations: [
    { key: "daily", title: { en: "Every morning", fr: "Chaque matin" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model" },
    { key: "weekly", title: { en: "Every week", fr: "Chaque semaine" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model", when: { value: "weekly", is: ["yes"] } },
  ],
  parts: [],
  proofs: { ready: [], alive: [{ id: "ran", check: { type: "automation", key: "daily", ranWithinHours: 26 }, every: "1h", repair: ["rerun"] }] },
  repairs: [{ id: "rerun", kind: "automation.rerun", args: { key: "daily" } }],
};

function install() {
  const folder = mkdtempSync(join(tmpdir(), "chart-"));
  writeFileSync(join(folder, "chart.json"), JSON.stringify(CHART));
  const d = join(HOME, ".local/state/alta/charts/morning-brief");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "morning-brief", version: "1.2.0", revision: 3, digest: "x", values: {}, installedAt: "2026-12-01T08:00:00Z", conditions: {}, folder, render: {}, bindings: { mind: "claude" }, pinned: true, pinReason: "keep" }));
}

// The fake readings: the automation ran, the Claude sign-in fails.
const check = async (k: { type: string }) => ({ status: k.type === "signin" ? "fail" : "pass" });
const run = async () => { throw new Error("no repair runs in this test"); };

describe("the server's alta.system/1 document", () => {
  let guard: any, D: any;
  beforeAll(async () => {
    install();
    guard = await import("../server/charts/guard.mjs" as any);
    D = await import("../server/system/document.mjs" as any);
  });

  it("a machine with no name: the round runs and writes no document", async () => {
    setTarget(null);
    await guard.guardOnce({ caps: {}, now: T - 600_000, check, run });
    expect(existsSync(docPath)).toBe(false);
    setTarget('target = "local"');
    expect(D.writeSystem({ guard: { proofs: {} }, now: T }).written).toBe(false);
    expect(existsSync(docPath)).toBe(false);
  });

  it("the guard round writes it, mode 600, valid, with the machine's name in every id", async () => {
    rmSync(join(HOME, ".local/state/alta/guard"), { recursive: true, force: true });
    setTarget(`target = "${TARGET}"`);
    await guard.guardOnce({ caps: {}, now: T, check, run });
    expect(statSync(docPath).mode & 0o777).toBe(0o600);
    const doc = readDoc();
    expect(checkSystem(doc)).toEqual([]);
    expect(doc).toMatchObject({ format: "alta.system/1", at: "2026-12-07T13:00:00.000Z", target: TARGET, repair: "auto" });
    // The channel need has no provider: its need step is left to do (RFC 0004 §6).
    expect(doc.todo).toEqual([{ chart: "morning-brief", step: "need-channel", title: { en: "How it writes to you", fr: "Comment il t'écrit" }, why: "NeedUnmet", needs: "person" }]);
    expect(doc.outside).toBeUndefined();
    expect(doc.releases).toHaveLength(1);
    const r = doc.releases[0];
    expect(r).toMatchObject({ chart: "morning-brief", version: "1.2.0", revision: 3, pinned: true, target: TARGET });
    expect(r.observedRevision).toBeUndefined();
    for (const o of r.objects) expect(o.id.startsWith(`${TARGET}/morning-brief/${o.kind}/`)).toBe(true);
  });

  it("agents, automations and skills: not observed yet; health from the proofs that name them", () => {
    const by = Object.fromEntries(readDoc().releases[0].objects.map((o: any) => [o.id.split("/").slice(2).join("/"), o]));
    expect(by["agent/brief"]).toMatchObject({ title: { en: "Brief", fr: "Brief" }, sync: "unknown", health: "healthy", reason: "NotObserved", since: "2026-12-07T13:00:00.000Z" });
    expect(by["skill/summarize"]).toMatchObject({ sync: "unknown", health: "healthy", reason: "NotObserved" });
    expect(by["automation/daily"]).toMatchObject({ title: { en: "Every morning", fr: "Chaque matin" }, sync: "unknown", health: "healthy", readAt: "2026-12-07T13:00:00.000Z" });
    // An automation whose `when` does not hold is not wanted.
    expect(by["automation/weekly"]).toBeUndefined();
    expect(by["proof/alive/ran"]).toMatchObject({ health: "healthy", repairs: ["rerun"] });
    expect(by["proof/alive/ran"].sync).toBeUndefined();
  });

  it("connections: a bound need is synced, an unbound one is missing; the provider's proof gives health after its grace", () => {
    const r = readDoc().releases[0];
    const by = Object.fromEntries(r.objects.map((o: any) => [o.id.split("/").slice(2).join("/"), o]));
    // One failure of the Claude sign-in: still within the grace of 2.
    expect(by["connection/mind"]).toMatchObject({ title: { en: "Claude", fr: "Claude" }, sync: "synced", health: "healthy" });
    expect(by["proof/alive/need-claude"]).toMatchObject({ health: "healthy", repairs: ["need-claude-again"] });
    expect(by["connection/channel"]).toMatchObject({ sync: "out-of-sync", health: "missing", reason: "ObjectMissing", wanted: true, seen: false });
    expect(r).toMatchObject({ sync: "out-of-sync", health: "missing" });
  });

  it("the next round: the failing proof is degraded; `since` moves only for what changed", async () => {
    await guard.guardOnce({ caps: {}, now: T + 300_000, check, run });
    const doc = readDoc();
    expect(checkSystem(doc)).toEqual([]);
    const by = Object.fromEntries(doc.releases[0].objects.map((o: any) => [o.id.split("/").slice(2).join("/"), o]));
    const later = "2026-12-07T13:05:00.000Z";
    expect(doc.at).toBe(later);
    expect(by["proof/alive/need-claude"]).toMatchObject({ health: "degraded", reason: "ProofFails", since: later, readAt: later });
    expect(by["connection/mind"]).toMatchObject({ sync: "synced", health: "degraded", reason: "ProofFails", since: later });
    expect(by["agent/brief"].since).toBe("2026-12-07T13:00:00.000Z");
    expect(by["proof/alive/ran"].since).toBe("2026-12-07T13:00:00.000Z");
    expect(doc.releases[0]).toMatchObject({ sync: "out-of-sync", health: "degraded" });
    // The guard asks for the sign-in again (the machine switch is off): a todo, the provider's sign-in step, first.
    expect(doc.todo.map((x: any) => [x.step, x.why, x.needs])).toEqual([["signin-need-claude", "SigninMissing", "person"], ["need-channel", "NeedUnmet", "person"]]);
    expect(doc.todo[0].title.en).toMatch(/Claude/);
  });

  it("the proof passes again: its todo closes by itself", async () => {
    await guard.guardOnce({ caps: {}, now: T + 600_000, check: async () => ({ status: "pass" }), run });
    expect(readDoc().todo.map((x: any) => x.step)).toEqual(["need-channel"]);
  });

  it("an alive proof's health from the guard's readings", () => {
    const p = { id: "x", check: { type: "bin" } };
    expect(D.proofHealth(p, undefined, undefined)).toEqual({ status: "unknown" });
    expect(D.proofHealth(p, { failures: 0, incident: null, lastAt: T }, { status: "unverifiable" })).toMatchObject({ status: "unknown" });
    expect(D.proofHealth(p, { failures: 0, incident: null, lastAt: T }, { status: "not-due" })).toMatchObject({ status: "healthy" });
    expect(D.proofHealth(p, { failures: 1, incident: { failures: 1 }, lastAt: T }, { status: "fail" })).toMatchObject({ status: "healthy" });
    expect(D.proofHealth({ ...p, grace: 1 }, { failures: 1, incident: { failures: 1 }, lastAt: T }, { status: "fail" })).toMatchObject({ status: "degraded", reason: "ProofFails" });
    expect(D.proofHealth(p, { failures: 3, incident: { failures: 3 }, lastAt: T }, { status: "fail", result: "ran" })).toMatchObject({ status: "progressing" });
  });

  it("nothing installed: an empty document that passes its check", () => {
    const doc = D.buildDocument({ target: TARGET, at: new Date(T).toISOString(), releases: [], guard: { proofs: {} } });
    expect(doc).toEqual({ format: "alta.system/1", at: "2026-12-07T13:00:00.000Z", target: TARGET, repair: "auto", releases: [], todo: [] });
    expect(checkSystem(doc)).toEqual([]);
  });
});
