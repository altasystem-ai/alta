// The guard loop and the owner's grants (docs/standards/alta-chart-extensions-0.2.md §13), in a temporary home with the fakes:
// a round reads the alive proofs, asks while nothing is granted or the machine switch is off, runs only a granted
// repair, counts success only when the proof passes again, and writes the Guardian's ledger. Then the machine's
// policy (RFC 0004 §5, lot 2c): under `auto` (the default) a `safe` repair runs with no grant, the other classes are
// asked, a stop sets the proof's object and its reason, the state keeps `objects` and `since`, and the ledger names the
// object, the class, the policy and the machine. Then the same through the server's API and `alta repairs`, and
// `server.mjs --guard-once` as the job runs it. No repair runs on this machine: every round's `run` is a fake.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/world/cli";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

function installAltaOs() {
  const d = join(HOME, ".local/state/alta/charts/alta-os");
  mkdirSync(d, { recursive: true });
  const c = chartAt(join(ROOT, "engine/chart.json"));
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
}
const TARGET = "m-test01";
const systemToml = (text: string) => { mkdirSync(join(HOME, ".config/alta"), { recursive: true }); writeFileSync(join(HOME, ".config/alta/system.toml"), text); };
const guardState = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
const systemDoc = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/system.json"), "utf8"));
const proofObject = (proof: string) => `${TARGET}/machine/alta-os/proof/alive/${proof}`;
const ledger = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)); } catch { return []; } };

// The repairs alta-os carries for the providers its needs may take (generated from core/charts/needs.ts): always asked.
// Its channel prefers the local inbox (no repair); the mind recommends Claude.
const NEED_REPAIRS = [["need-claude-again", false, false], ["need-ollama-pull", true, false], ["need-ollama-restart", true, false], ["need-postgres-own-restart", true, false]];

describe("the guard loop, under ask", () => {
  const T = Date.parse("2026-12-06T03:00:00Z");
  // Every proof fails but the database's, the disk's, the memory's, OpenClaw's and the agent's instructions': these cases are about the Ollama repairs (the database has its own, tests/needs-database.test.ts).
  const fail = async (c: any) => ({ status: ["database", "instructions", "disk"].includes(c?.type) || ["openclaw", "memory"].includes(c?.id) ? "pass" : "fail" });
  const pass = async () => ({ status: "pass" });
  const ran: string[] = [];
  const run = async (r: { id: string }) => { ran.push(r.id); return { ok: true }; };
  let G: any, guard: any;
  beforeAll(async () => {
    installAltaOs();
    systemToml(`target = "${TARGET}"\nrepair = "ask"\n`);
    G = await import("../server/charts/grants.mjs" as any);
    guard = await import("../server/charts/guard.mjs" as any);
  });

  it("grace: one failure opens nothing yet", async () => {
    const rows = await guard.guardOnce({ caps: { repair: true }, now: T, check: fail, run });
    expect(rows.find((r: any) => r.proof === "ollama-up")).toMatchObject({ status: "fail", decision: "wait" });
    expect(ran).toEqual([]);
  });
  it("nothing granted: the repair is asked, once, in the ledger; nothing runs", async () => {
    const rows = await guard.guardOnce({ caps: { repair: true }, now: T + 300_000, check: fail, run });
    expect(rows.find((r: any) => r.proof === "ollama-up")).toMatchObject({ decision: "ask" });
    await guard.guardOnce({ caps: { repair: true }, now: T + 600_000, check: fail, run });
    expect(ledger().filter(l => l.proof === "ollama-up" && l.result === "asked")).toHaveLength(1);
    expect(ledger().find(l => l.proof === "ollama-up" && l.result === "asked")).toMatchObject({ reason: "not-granted", policy: "ask", target: TARGET, object: proofObject("ollama-up") });
    expect(ran).toEqual([]);
  });
  it("granted, but the machine switch is off: still asked", async () => {
    const g = G.grantRepair("alta-os", "restart-ollama");
    expect(g.grant).toMatchObject({ chart: "alta-os", repair: "restart-ollama", kind: "service.restart", expiresAt: null });
    expect(statSync(join(HOME, ".config/alta/grants.json")).mode & 0o777).toBe(0o600);
    await guard.guardOnce({ caps: {}, now: T + 900_000, check: fail, run });
    expect(ledger().at(-1)).toMatchObject({ result: "asked", reason: "switch-off" });
    expect(ran).toEqual([]);
  });
  it("granted and switched on: the guard runs it, and the ledger names the grant, never a value", async () => {
    const rows = await guard.guardOnce({ caps: { repair: true }, now: T + 1_200_000, check: fail, run });
    expect(rows.find((r: any) => r.proof === "ollama-up")).toMatchObject({ decision: "run", result: "ran" });
    expect(ran).toEqual(["restart-ollama"]);
    const l = ledger().find(x => x.result === "ran");
    expect(l).toMatchObject({ verb: "repair", marker: "DONE", chart: "alta-os", repair: "restart-ollama", kind: "service.restart", proof: "ollama-up", attempt: 1, class: "safe", policy: "ask", target: TARGET, object: proofObject("ollama-up") });
    expect(l.grant).toMatch(/^g_/);
    expect(Object.keys(l).sort()).toEqual(["at", "attempt", "chart", "class", "grant", "kind", "marker", "ms", "object", "policy", "proof", "repair", "result", "target", "ts", "ts_s", "verb"]);
  });
  it("success is only the proof passing again: then the incident closes", async () => {
    const rows = await guard.guardOnce({ caps: { repair: true }, now: T + 1_500_000, check: pass, run });
    expect(rows.find((r: any) => r.proof === "ollama-up")).toMatchObject({ status: "pass" });
    expect(ledger().at(-1)).toMatchObject({ result: "fixed", repair: "restart-ollama", class: "safe", policy: "ask", object: proofObject("ollama-up") });
    const st = JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
    expect(st.proofs["alta-os/ollama-up"]).toMatchObject({ failures: 0, incident: null });
  });
  it("revoke and pause are the owner's; a kind that is always asked cannot be granted", () => {
    expect(() => G.grantRepair("alta-os", "nope")).toThrow(/no repair nope/);
    expect(() => G.grantRepair("other", "x")).toThrow(/not installed/);
    expect(G.setPaused(true)).toEqual({ ok: true, paused: true });
    expect(G.readGrants().paused).toBe(true);
    G.setPaused(false);
    G.revokeRepair("alta-os", "restart-ollama");
    expect(G.readGrants().grants).toEqual([]);
    expect(G.repairsOf("alta-os").map((r: any) => [r.repair, r.grantable, r.granted])).toEqual([["clean-disk", true, false], ["restart-ollama", true, false], ["restart-memory", true, false], ["settings-openclaw", true, false], ["restart-openclaw", true, false], ["rollback-openclaw", true, false], ["link-runtime", true, false], ["restore-instructions", true, false], ["follow-automations", true, false], ...NEED_REPAIRS]);
  });
  it("a grant whose repair changed in a new version is void", () => {
    G.grantRepair("alta-os", "restart-ollama");
    const f = join(HOME, ".config/alta/grants.json");
    const g = JSON.parse(readFileSync(f, "utf8"));
    g.grants[0].digest = "0".repeat(64);
    writeFileSync(f, JSON.stringify(g));
    expect(G.repairsOf("alta-os").find((r: any) => r.repair === "restart-ollama")).toMatchObject({ granted: false, void: true });
    G.revokeRepair("alta-os", "restart-ollama");
  });
  it("a grants file that fails its check is never used, and never overwritten", () => {
    const f = join(HOME, ".config/alta/grants.json");
    writeFileSync(f, JSON.stringify({ schema: "alta.grants/0.1", paused: false, grants: [{ id: "g_bad1", chart: "alta-os", repair: "x", kind: "automation.rerun", digest: "0".repeat(64), grantedAt: "2026-12-05T09:00:00Z" }] }));
    // What the owner had paused is not known: nothing repairs by itself.
    expect(G.readGrants()).toMatchObject({ grants: [], broken: true, paused: true });
    expect(() => G.setPaused(true)).toThrow(/left as is/);
    writeFileSync(f, JSON.stringify({ schema: "alta.grants/0.1", paused: false, grants: [] }));
  });
});

describe("the guard loop, under auto (the default)", () => {
  // A new day, a clean guard state and ledger; nothing granted.
  const T = Date.parse("2026-12-08T03:00:00Z");
  const M = 60_000;
  // Every proof fails but the database's, the disk's, the memory's, OpenClaw's and the agent's instructions': these cases are about the Ollama repairs (the database has its own, tests/needs-database.test.ts).
  const fail = async (c: any) => ({ status: ["database", "instructions", "disk"].includes(c?.type) || ["openclaw", "memory"].includes(c?.id) ? "pass" : "fail" });
  const pass = async () => ({ status: "pass" });
  const ran: string[] = [];
  const run = async (r: { id: string }) => { ran.push(r.id); return { ok: true }; };
  let G: any, guard: any;
  const round = (at: number, check = fail, caps: Record<string, boolean> = { repair: true }) => guard.guardOnce({ caps, now: at, check, run });
  const row = (rows: any[], proof: string) => rows.find((r: any) => r.proof === proof);
  beforeAll(async () => {
    installAltaOs();
    rmSync(join(HOME, ".local/state/alta/guard"), { recursive: true, force: true });
    rmSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), { force: true });
    systemToml(`target = "${TARGET}"\n`);
    G = await import("../server/charts/grants.mjs" as any);
    guard = await import("../server/charts/guard.mjs" as any);
    expect(G.readGrants()).toMatchObject({ paused: false, grants: [] });
  });

  it("the policy: repair in system.toml, auto when absent; a value that is neither is read as ask", () => {
    const home = (text: string | null) => {
      const h = join(HOME, "policy-homes", String(Math.random()).slice(2));
      if (text !== null) { mkdirSync(join(h, ".config/alta"), { recursive: true }); writeFileSync(join(h, ".config/alta/system.toml"), text); }
      return h;
    };
    expect(G.readPolicy(home(null))).toEqual({ policy: "auto", problem: null });
    expect(G.readPolicy(home(`target = "m-x"\n`))).toEqual({ policy: "auto", problem: null });
    expect(G.readPolicy(home(`repair = "ask"  # careful\n`))).toEqual({ policy: "ask", problem: null });
    expect(G.readPolicy(home(`repair = "auto"\n`))).toEqual({ policy: "auto", problem: null });
    expect(G.readPolicy(home(`[guard]\nrepair = "ask"\n`))).toEqual({ policy: "auto", problem: null });
    expect(G.readPolicy(home(`repair = "off"\n`))).toMatchObject({ policy: "ask", problem: expect.stringMatching(/"auto" or "ask"/) });
    expect(G.readPolicy(home(`repair = ask\n`))).toMatchObject({ policy: "ask" });
    expect(G.readPolicy()).toEqual({ policy: "auto", problem: null });
  });

  it("the machine switch: allow_repair = true in system.toml, off when absent, false or not a boolean", () => {
    const home = (text: string | null) => {
      const h = join(HOME, "switch-homes", String(Math.random()).slice(2));
      if (text !== null) { mkdirSync(join(h, ".config/alta"), { recursive: true }); writeFileSync(join(h, ".config/alta/system.toml"), text); }
      return h;
    };
    expect(G.readSwitch(home(null))).toEqual({ on: false, problem: null });
    expect(G.readSwitch(home(`target = "m-x"\n`))).toEqual({ on: false, problem: null });
    expect(G.readSwitch(home(`allow_repair = true\n`))).toEqual({ on: true, problem: null });
    expect(G.readSwitch(home(`allow_repair = true # installer\n`))).toEqual({ on: true, problem: null });
    expect(G.readSwitch(home(`allow_repair = false\n`))).toEqual({ on: false, problem: null });
    expect(G.readSwitch(home(`[guard]\nallow_repair = true\n`))).toEqual({ on: false, problem: null });
    expect(G.readSwitch(home(`allow_repair = "true"\n`))).toMatchObject({ on: false, problem: expect.stringMatching(/true or false/) });
    expect(G.readSwitch(home(`allow_repair = yes\n`))).toMatchObject({ on: false, problem: expect.stringMatching(/true or false/) });
  });

  it("setPolicy writes repair in system.toml, keeps the other keys, the comments and the tables, mode 600", () => {
    const h = join(HOME, "policy-homes", "write");
    const f = join(h, ".config/alta/system.toml");
    const read = () => readFileSync(f, "utf8");
    mkdirSync(h, { recursive: true });
    // No install yet (no system.toml, or only the name the server wrote): refused, nothing written, so the fresh start
    // never takes the machine for an installed one.
    expect(() => G.setPolicy("ask", h)).toThrow(/not installed on this machine yet/);
    expect(existsSync(f)).toBe(false);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, `# the name\ntarget = "m-x"\n`, { mode: 0o600 });
    expect(() => G.setPolicy("ask", h)).toThrow(/not installed on this machine yet/);
    expect(read()).toBe(`# the name\ntarget = "m-x"\n`);
    writeFileSync(f, `target = "m-x"\nallow_repair = true\n`, { mode: 0o600 });
    expect(G.setPolicy("ask", h)).toEqual({ ok: true, policy: { value: "ask" } });
    expect(read()).toBe(`target = "m-x"\nallow_repair = true\nrepair = "ask"\n`);
    expect(statSync(f).mode & 0o777).toBe(0o600);
    writeFileSync(f, `# this machine\ntarget = "m-x"\nallow_repair = true\n\n[guard]\nrepair = "never"\n`, { mode: 0o600 });
    G.setPolicy("auto", h);
    expect(read()).toBe(`# this machine\ntarget = "m-x"\nallow_repair = true\nrepair = "auto"\n\n[guard]\nrepair = "never"\n`);
    G.setPolicy("ask", h);
    expect(read()).toBe(`# this machine\ntarget = "m-x"\nallow_repair = true\nrepair = "ask"\n\n[guard]\nrepair = "never"\n`);
    expect(G.readPolicy(h)).toEqual({ policy: "ask", problem: null });
    writeFileSync(f, `target = "m-x"\nrepair = off   # careful\nworld = "/w"`);
    expect(G.readPolicy(h).problem).toMatch(/"auto" or "ask"/);
    G.setPolicy("auto", h);
    expect(read()).toBe(`target = "m-x"\nrepair = "auto"  # careful\nworld = "/w"\n`);
    expect(G.readPolicy(h)).toEqual({ policy: "auto", problem: null });
    expect(statSync(f).mode & 0o777).toBe(0o600);
    for (const v of ["off", "", "AUTO", undefined, 1]) expect(() => G.setPolicy(v, h)).toThrow(/"auto" or "ask"/);
    expect(read()).toBe(`target = "m-x"\nrepair = "auto"  # careful\nworld = "/w"\n`);
  });

  it("a safe repair runs with no grant; the ledger names the object, the class, the policy and the machine, never a grant", async () => {
    expect(row(await round(T), "ollama-up")).toMatchObject({ decision: "wait" });
    expect(row(await round(T + 5 * M), "ollama-up")).toMatchObject({ decision: "run", result: "ran" });
    expect(ran).toContain("restart-ollama");
    const l = ledger().find(x => x.result === "ran" && x.repair === "restart-ollama");
    expect(l).toMatchObject({ marker: "DONE", chart: "alta-os", kind: "service.restart", proof: "ollama-up", attempt: 1, class: "safe", policy: "auto", target: TARGET, object: proofObject("ollama-up") });
    expect(Object.keys(l).sort()).toEqual(["at", "attempt", "chart", "class", "kind", "marker", "ms", "object", "policy", "proof", "repair", "result", "target", "ts", "ts_s", "verb"]);
    expect(systemDoc()).toMatchObject({ repair: "auto", target: TARGET });
  });

  it("a repair that is not safe is asked under auto, with its class (a person must sign in again)", () => {
    expect(ran).not.toContain("need-claude-again");
    expect(ledger().find(l => l.proof === "need-claude" && l.result === "asked")).toMatchObject({ marker: "ASK", reason: "not-safe", class: "person", repairs: ["need-claude-again"], policy: "auto", object: proofObject("need-claude") });
  });

  it("the switch off: still asked under auto, nothing runs", async () => {
    const before = ran.length;
    await round(T + 6 * M, fail, {});
    expect(ran).toHaveLength(before);
    expect(ledger().filter(l => l.proof === "ollama-up").at(-1)).toMatchObject({ result: "asked", reason: "switch-off", policy: "auto" });
  });

  it("the state keeps objects and since: since moves only when a status or its reason changes", async () => {
    const st = guardState();
    const o = st.objects[proofObject("ollama-up")];
    expect(o).toMatchObject({ health: expect.any(String), since: expect.any(String) });
    expect(Object.keys(o).every(k => ["sync", "health", "reason", "since"].includes(k))).toBe(true);
    const doc = systemDoc();
    for (const r of doc.releases) for (const x of r.objects) expect(st.objects[x.id]).toEqual({ ...(x.sync ? { sync: x.sync } : {}), health: x.health, ...(x.reason ? { reason: x.reason } : {}), since: x.since });
  });

  it("3 attempts, then the guard gives up: the proof's object is degraded with RepairGaveUp, its since moves, once in the ledger", async () => {
    expect(guardState().proofs["alta-os/ollama-up"].incident.asked).toBe("switch-off");
    await round(T + 10 * M);
    // A repair runs: the guard no longer asks (its todo closes).
    expect(guardState().proofs["alta-os/ollama-up"].incident.asked).toBeUndefined();
    await round(T + 15 * M);
    expect(ran.filter(r => r === "restart-ollama")).toHaveLength(3);
    const sinceBefore = guardState().objects[proofObject("ollama-up")].since;
    const rows = await round(T + 20 * M);
    expect(row(rows, "ollama-up")).toMatchObject({ decision: "give-up" });
    expect(ran.filter(r => r === "restart-ollama")).toHaveLength(3);
    const gave = ledger().filter(l => l.proof === "ollama-up" && l.result === "gave-up");
    expect(gave).toHaveLength(1);
    expect(gave[0]).toMatchObject({ marker: "FAIL", reason: "RepairGaveUp", policy: "auto", target: TARGET, object: proofObject("ollama-up") });
    const st = guardState();
    expect(st.proofs["alta-os/ollama-up"].incident.stop).toBe("RepairGaveUp");
    expect(st.objects[proofObject("ollama-up")]).toMatchObject({ health: "degraded", reason: "RepairGaveUp", since: new Date(T + 20 * M).toISOString() });
    expect(st.objects[proofObject("ollama-up")].since).not.toBe(sinceBefore);
    const obj = systemDoc().releases.find((r: any) => r.chart === "alta-os").objects.find((x: any) => x.id === proofObject("ollama-up"));
    expect(obj).toMatchObject({ health: "degraded", reason: "RepairGaveUp" });
    // The stop opens a todo: the step of the part the proof watches (RFC 0004 §5e and §6).
    expect(systemDoc().todo.find((x: any) => x.chart === "alta-os" && x.step === "part-memory")).toMatchObject({ why: "RepairGaveUp", needs: "person" });
    await round(T + 25 * M);
    expect(ledger().filter(l => l.proof === "ollama-up" && l.result === "gave-up")).toHaveLength(1);
    expect(guardState().objects[proofObject("ollama-up")].since).toBe(new Date(T + 20 * M).toISOString());
  });

  it("paused: every automatic repair stops; the object says RepairsPaused until the owner resumes", async () => {
    // A new incident for the proof: it passes once (fixed), then fails past its grace.
    await round(T + 30 * M, pass);
    expect(ledger().filter(l => l.proof === "ollama-up").at(-1)).toMatchObject({ result: "fixed", repair: "restart-ollama", class: "safe", policy: "auto", object: proofObject("ollama-up") });
    G.setPaused(true);
    await round(T + 35 * M);
    const rows = await round(T + 40 * M);
    expect(row(rows, "ollama-up")).toMatchObject({ decision: "ask" });
    expect(ledger().filter(l => l.proof === "ollama-up").at(-1)).toMatchObject({ result: "asked", reason: "paused", policy: "auto" });
    expect(guardState().objects[proofObject("ollama-up")]).toMatchObject({ health: "degraded", reason: "RepairsPaused" });
    G.setPaused(false);
    expect(row(await round(T + 45 * M), "ollama-up")).toMatchObject({ decision: "run", result: "ran" });
    expect(guardState().proofs["alta-os/ollama-up"].incident.stop).toBeUndefined();
  });

  it("a third incident of the proof in 24 h: flapping stops it (RepairFlapping); the line says the policy, now ask", async () => {
    systemToml(`target = "${TARGET}"\nrepair = "ask"\n`);
    await round(T + 50 * M, pass);
    const before = ran.length;
    await round(T + 55 * M);
    await round(T + 60 * M);
    expect(ran).toHaveLength(before);
    expect(ledger().filter(l => l.proof === "ollama-up").at(-1)).toMatchObject({ result: "asked", reason: "flapping", policy: "ask", object: proofObject("ollama-up") });
    expect(guardState().objects[proofObject("ollama-up")]).toMatchObject({ health: "degraded", reason: "RepairFlapping" });
    expect(systemDoc().repair).toBe("ask");
  });

  it("the owner asks for it again: the guard runs it at its next round, and flapping counts from there", async () => {
    systemToml(`target = "${TARGET}"\nrepair = "auto"\n`);
    const count = () => ran.filter(r => r === "restart-ollama").length, before = count();
    expect(row(await round(T + 65 * M), "ollama-up")).toMatchObject({ decision: "ask" });
    expect(count()).toBe(before);
    guard.ledger({ marker: "DONE", chart: "alta-os", repair: "restart-ollama", result: "again" }, T + 66 * M);
    expect(row(await round(T + 70 * M), "ollama-up")).toMatchObject({ decision: "run", result: "ran" });
    expect(guardState().objects[proofObject("ollama-up")].reason).toBeUndefined();
    expect(guardState().incidents.filter((i: any) => i.proof === "ollama-up")).toEqual([]);
    // Once: the attempts of the incident count again from this run.
    await round(T + 75 * M); await round(T + 80 * M);
    expect(row(await round(T + 85 * M), "ollama-up")).toMatchObject({ decision: "give-up" });
  });

  it("a policy that cannot be read is ask: one WARN line in the journal, not repeated while unchanged", async () => {
    const policyLines = () => ledger().filter(l => l.reason === "policy");
    systemToml(`target = "${TARGET}"\nrepair = "off"\n`);
    await round(T + 65 * M, pass);
    await round(T + 70 * M, pass);
    expect(policyLines()).toHaveLength(1);
    expect(policyLines()[0]).toMatchObject({ verb: "repair", marker: "WARN", result: "asked", reason: "policy", policy: "ask", target: TARGET, problem: expect.stringMatching(/"auto" or "ask"/) });
    expect(policyLines()[0].chart).toBeUndefined();
    expect(guardState().policyProblem).toMatch(/"auto" or "ask"/);
    expect(systemDoc().repair).toBe("ask");
    // Another problem: system.toml cannot be read (a folder in its place).
    const f = join(HOME, ".config/alta/system.toml");
    rmSync(f); mkdirSync(f);
    await round(T + 75 * M, pass);
    await round(T + 80 * M, pass);
    expect(policyLines()).toHaveLength(2);
    expect(policyLines()[1]).toMatchObject({ policy: "ask", problem: expect.stringMatching(/cannot be read/) });
    expect(policyLines()[1].target).toBeUndefined();
    rmSync(f, { recursive: true });
    systemToml(`target = "${TARGET}"\nrepair = "ask"\n`);
    await round(T + 85 * M, pass);
    expect(guardState().policyProblem).toBeUndefined();
    expect(policyLines()).toHaveLength(2);
  });

  it("the document written outside a round (after an install or a run) says the machine's policy too", async () => {
    const { refreshSystem } = await import("../server/system/refresh.mjs" as any);
    expect(await refreshSystem(T + 90 * M)).toMatchObject({ written: true });
    expect(systemDoc()).toMatchObject({ repair: "ask", at: new Date(T + 90 * M).toISOString() });
  });
});

describe("through the server and alta repairs", () => {
  // The port is the one the system picks: base and Origin are known once the server listens.
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const cli = async (...argv: string[]) => { const out: string[] = [], err: string[] = []; const code = await main([...argv, "--server", base], { out: s => out.push(s), err: s => err.push(s), cwd: ROOT }); return { code, out: out.join("\n"), err: err.join("\n") }; };
  beforeAll(async () => {
    srv = await launchServer(["--allow-install"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("alta install --values: the first read asks what is installed, a value not given yet is no problem there", async () => {
    const values = { name: "Nova", slug: "nova", "display-name": "Nova", language: "English", timezone: "Europe/Paris" };
    expect((await post("/api/charts/template", { id: "alta-os" })).body.problems).toContain("name: a value is needed");
    expect((await post("/api/charts/template", { id: "alta-os", partial: true })).status).toBe(200);
    const file = join(HOME, "alta-os-values.json");
    writeFileSync(file, JSON.stringify(values));
    // Read as on a machine where alta-os is not recorded yet (the record of the guard's tests set aside, then put back).
    const rec = join(HOME, ".local/state/alta/charts/alta-os"), aside = `${rec}.aside`;
    if (existsSync(rec)) renameSync(rec, aside);
    try {
      const r = await cli("install", "alta-os", "--values", file);
      expect(r.err).not.toContain("a value is needed");
      expect(r.out).toContain('name = "Nova"');
    } finally { if (existsSync(aside)) renameSync(aside, rec); }
  });

  it("the install plan lists the repairs, every box unticked; a box the owner ticks becomes a grant", async () => {
    // alta-os asks its values at install: the main agent's name and the owner's settings.
    const values = { name: "Nova", slug: "nova", "display-name": "Nova", language: "English", timezone: "Europe/Paris" };
    const t = await post("/api/charts/template", { id: "alta-os", values });
    expect(t.status, JSON.stringify(t.body)).toBe(200);
    expect(t.body.repairs.map((r: any) => [r.id, r.grantable, r.allowed])).toEqual([["clean-disk", true, false], ["restart-ollama", true, false], ["restart-memory", true, false], ["settings-openclaw", true, false], ["restart-openclaw", true, false], ["rollback-openclaw", true, false], ["link-runtime", true, false], ["restore-instructions", true, false], ["follow-automations", true, false], ...NEED_REPAIRS]);
    // The machine says ask (above): nothing runs by itself, the boxes are the owner's override.
    expect(t.body.repairPolicy).toBe("ask");
    expect(t.body.repairs.map((r: any) => [r.id, r.class, r.alone, r.asked])).toEqual([["clean-disk", "safe", false, "policy"], ["restart-ollama", "safe", false, "policy"], ["restart-memory", "safe", false, "policy"], ["settings-openclaw", "safe", false, "policy"], ["restart-openclaw", "safe", false, "policy"], ["rollback-openclaw", "safe", false, "policy"], ["link-runtime", "safe", false, "policy"], ["restore-instructions", "safe", false, "policy"], ["follow-automations", "safe", false, "policy"], ["need-claude-again", "person", false, "policy"], ["need-ollama-pull", "safe", false, "policy"], ["need-ollama-restart", "safe", false, "policy"], ["need-postgres-own-restart", "safe", false, "policy"]]);
    // Under auto (the default): the safe repairs run by itself and are reported; the consent step says so.
    systemToml(`target = "${TARGET}"\nrepair = "auto"\n`);
    const a0 = await post("/api/charts/template", { id: "alta-os", values });
    expect(a0.body.repairPolicy).toBe("auto");
    expect(a0.body.repairs.map((r: any) => [r.id, r.alone, r.asked ?? null])).toEqual([["clean-disk", true, null], ["restart-ollama", true, null], ["restart-memory", true, null], ["settings-openclaw", true, null], ["restart-openclaw", true, null], ["rollback-openclaw", true, null], ["link-runtime", true, null], ["restore-instructions", true, null], ["follow-automations", true, null], ["need-claude-again", false, "person"], ["need-ollama-pull", true, null], ["need-ollama-restart", true, null], ["need-postgres-own-restart", true, null]]);
    expect(a0.body.plan.install.steps[0].hint.en).toContain("Fixed without asking, and reported:\n- Free disk space\n- Restart Ollama");
    systemToml(`target = "${TARGET}"\nrepair = "ask"\n`);
    expect((await post("/api/charts/install", { id: "alta-os", values, grants: ["nope"] })).status).toBe(400);
    const a = await post("/api/charts/install", { id: "alta-os", values, grants: ["restart-ollama"] });
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    expect(a.body.grants).toEqual(["restart-ollama"]);
  });
  it("alta repairs list, grant, revoke, pause, resume, log", async () => {
    let r = await cli("repairs", "list");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/automatic repairs on this machine: off/);
    expect(r.out).toMatch(/alta-os +restart-ollama +service\.restart +safe +ask +allowed since/);
    expect(r.out).toMatch(/need-ollama-pull +model\.pull +safe +ask +asked \(you may allow it\)/);
    r = await cli("repairs", "grant", "alta-os", "need-ollama-pull");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/automatic repairs are off on this machine: allow_repair = true/);
    expect((await cli("repairs", "grant", "alta-os", "nope")).code).toBe(1);
    expect((await cli("repairs", "revoke", "alta-os", "need-ollama-pull")).code).toBe(0);
    r = await cli("repairs", "again", "alta-os", "restart-ollama");
    expect(r.code, r.err).toBe(0);
    expect(ledger().at(-1)).toMatchObject({ result: "again", chart: "alta-os", repair: "restart-ollama" });
    expect((await cli("repairs", "again", "alta-os", "nope")).code).toBe(1);
    expect((await cli("repairs", "pause")).out).toMatch(/paused/);
    expect((await (await fetch(`${base}/api/repairs`, { headers: H })).json()).paused).toBe(true);
    expect((await cli("repairs", "resume")).code).toBe(0);
    r = await cli("repairs", "log");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toContain("alta-os restart-ollama");
    expect(r.out).not.toContain("undefined");
    expect((await cli("repairs", "grant", "alta-os")).code).toBe(2);
    const j = JSON.parse((await cli("repairs", "list", "--json")).out);
    expect(j).toMatchObject({ allowRepair: { value: false }, paused: false, policy: { value: "ask" } });
    expect(j.capOn).toBeUndefined();
    expect(j.policy.problem).toBeUndefined();
  });
  it("GET /api/repairs shows the machine's policy, and its problem when system.toml cannot be read", async () => {
    const get = async () => (await (await fetch(`${base}/api/repairs`, { headers: H })).json()).policy;
    systemToml(`target = "${TARGET}"\nrepair = "never"\n`);
    expect(await get()).toEqual({ value: "ask", problem: expect.stringMatching(/"auto" or "ask"/) });
    systemToml(`target = "${TARGET}"\n`);
    expect(await get()).toEqual({ value: "auto" });
    systemToml(`target = "${TARGET}"\nrepair = "ask"\n`);
  });
  it("alta repairs policy shows the machine's policy and sets it through the server; list shows each repair's class and policy", async () => {
    const f = join(HOME, ".config/alta/system.toml");
    systemToml(`# named by the installer\ntarget = "${TARGET}"\nrepair = "ask"\n\n[models]\nembed = "x"\n`);
    let r = await cli("repairs", "policy");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/^repair policy on this machine: ask\n/);
    r = await cli("repairs", "list");
    expect(r.out).toMatch(/^repair policy on this machine: ask/m);
    expect(r.out).toMatch(/CHART +REPAIR +KIND +CLASS +POLICY +STATE/);
    expect(r.out).toMatch(/alta-os +need-ollama-pull +model\.pull +safe +ask +asked \(you may allow it\)/);
    expect(r.out).toMatch(/alta-os +need-claude-again +signin\.again +person +ask +always asked/);
    expect(JSON.parse((await cli("repairs", "list", "--json")).out).charts[0].repairs[0]).toMatchObject({ class: "safe", policy: "ask" });

    r = await cli("repairs", "policy", "auto");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/^repair policy on this machine: auto/);
    expect(readFileSync(f, "utf8")).toBe(`# named by the installer\ntarget = "${TARGET}"\nrepair = "auto"\n\n[models]\nembed = "x"\n`);
    expect(statSync(f).mode & 0o777).toBe(0o600);
    expect((await (await fetch(`${base}/api/repairs`, { headers: H })).json()).policy).toEqual({ value: "auto" });
    r = await cli("repairs", "list");
    expect(r.out).toMatch(/alta-os +need-ollama-pull +model\.pull +safe +auto +repaired by itself/);
    expect(r.out).toMatch(/alta-os +need-claude-again +signin\.again +person +auto +always asked/);

    r = await cli("repairs", "policy", "ask", "--json");
    expect(r.code, r.err).toBe(0);
    expect(JSON.parse(r.out)).toEqual({ policy: { value: "ask" }, allowRepair: { value: false } });
    expect(readFileSync(f, "utf8")).toMatch(/\nrepair = "ask"\n/);

    systemToml(`target = "${TARGET}"\nrepair = "never"\n`);
    r = await cli("repairs", "policy");
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/^repair policy on this machine: ask/);
    expect(r.out).toMatch(/repair in system\.toml must be "auto" or "ask"/);
    expect(r.out).toMatch(/alta repairs policy auto\|ask/);
    expect(JSON.parse((await cli("repairs", "policy", "--json")).out)).toEqual({ policy: { value: "ask", problem: expect.stringMatching(/"auto" or "ask"/) }, allowRepair: { value: false } });

    for (const bad of [["off"], ["auto", "ask"], ["Auto"]]) expect((await cli("repairs", "policy", ...bad)).code).toBe(2);
    expect(await post("/api/repairs/policy", { value: "off" })).toMatchObject({ status: 400 });
    expect((await fetch(`${base}/api/repairs/policy`, { method: "POST", headers: { "Content-Type": "application/json", Origin: base }, body: JSON.stringify({ value: "auto" }) })).status).toBe(403);
    expect(readFileSync(f, "utf8")).toBe(`target = "${TARGET}"\nrepair = "never"\n`);
    expect(await post("/api/repairs/policy", { value: "ask" })).toEqual({ status: 200, body: { ok: true, policy: { value: "ask" }, allowRepair: { value: false } } });
    expect(readFileSync(f, "utf8")).toBe(`target = "${TARGET}"\nrepair = "ask"\n`);
  });
  it("the machine switch is allow_repair in system.toml, what the guard job obeys, not this server's --allow-repair", async () => {
    // This server runs without --allow-repair; the switch shown is the file's, next to the policy.
    systemToml(`target = "${TARGET}"\nallow_repair = true  # written by the installer\nrepair = "auto"\n`);
    let r = await cli("repairs", "policy");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/^repair policy on this machine: auto\n/);
    expect(r.out).toMatch(/^automatic repairs on this machine: on$/m);
    r = await cli("repairs", "list");
    expect(r.out).toMatch(/^automatic repairs on this machine: on$/m);
    expect(r.out).toMatch(/alta-os +need-ollama-pull +model\.pull +safe +auto +repaired by itself, then reported/);
    expect((await (await fetch(`${base}/api/repairs`, { headers: H })).json()).allowRepair).toEqual({ value: true });
    expect((await cli("repairs", "pause")).code).toBe(0);
    expect((await cli("repairs", "policy")).out).toMatch(/^automatic repairs on this machine: paused/m);
    expect((await cli("repairs", "list")).out).toMatch(/need-ollama-pull +model\.pull +safe +auto +repaired by itself once automatic repairs are on/);
    expect((await cli("repairs", "resume")).code).toBe(0);
    // The policy is written; the switch stays the owner's and the installer's: never written by alta repairs policy.
    r = await cli("repairs", "policy", "ask");
    expect(r.out).toMatch(/^automatic repairs on this machine: on$/m);
    expect(readFileSync(join(HOME, ".config/alta/system.toml"), "utf8")).toBe(`target = "${TARGET}"\nallow_repair = true  # written by the installer\nrepair = "ask"\n`);
    systemToml(`target = "${TARGET}"\nallow_repair = false\nrepair = "ask"\n`);
    expect((await cli("repairs", "policy")).out).toMatch(/^automatic repairs on this machine: off \(allow_repair = true in ~\/\.config\/alta\/system\.toml turns them on\)/m);
    systemToml(`target = "${TARGET}"\nallow_repair = "yes"\nrepair = "ask"\n`);
    r = await cli("repairs", "policy");
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/allow_repair in system\.toml must be true or false: automatic repairs are off/);
    systemToml(`target = "${TARGET}"\nrepair = "ask"\n`);
  });
  it("removing a chart takes its grants away", async () => {
    expect((await post("/api/charts/remove", { id: "alta-os" })).status).toBe(200);
    expect((await post("/api/charts/forget", { id: "alta-os" })).status).toBe(200);
    expect(JSON.parse(readFileSync(join(HOME, ".config/alta/grants.json"), "utf8")).grants).toEqual([]);
  });
  it("server.mjs --guard-once: one round, then it exits; without --allow-repair it only reads", () => {
    installAltaOs();
    const r = spawnSync(process.execPath, [join(ROOT, "server/server.mjs"), "--guard-once"], { env: { ...process.env, ...env }, encoding: "utf8", timeout: 30000 });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/guard: \d+ proof\(s\), automatic repairs off \(--allow-repair\); \d{4}-\S+Z, \d+ s/);
  });
});
