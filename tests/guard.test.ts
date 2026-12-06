// The guard loop and the owner's grants (docs/standards/alta-chart-0.1.md §13), in a temporary home with the fakes:
// a round reads the alive proofs, asks while nothing is granted or the machine switch is off, runs only a granted
// repair, counts success only when the proof passes again, and writes the Guardian's ledger. Then the same through the
// server's API and `alta repairs`, and `server.mjs --guard-once` as the job runs it.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { main } from "../tools/cli/src/main";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.WORLD_HOME;
Object.assign(process.env, env);

function installAltaOs() {
  const d = join(HOME, ".local/state/alta/charts/alta-os");
  mkdirSync(d, { recursive: true });
  const c = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
}
const ledger = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)); } catch { return []; } };

// The repairs alta-os carries for the providers its needs may take (generated from core/charts/needs.ts): always asked.
const NEED_REPAIRS = [["need-claude-again", false, false], ["need-telegram-reconnect", false, false], ["need-telegram-pair", false, false]];

describe("the guard loop", () => {
  const T = Date.parse("2026-12-06T03:00:00Z");
  const fail = async () => ({ status: "fail" });
  const pass = async () => ({ status: "pass" });
  const ran: string[] = [];
  const run = async (r: { id: string }) => { ran.push(r.id); return { ok: true }; };
  let G: any, guard: any;
  beforeAll(async () => {
    installAltaOs();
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
    expect(l).toMatchObject({ verb: "repair", marker: "DONE", chart: "alta-os", repair: "restart-ollama", kind: "service.restart", proof: "ollama-up", attempt: 1 });
    expect(l.grant).toMatch(/^g_/);
    expect(Object.keys(l).sort()).toEqual(["at", "attempt", "chart", "grant", "kind", "marker", "ms", "proof", "repair", "result", "ts", "ts_s", "verb"]);
  });
  it("success is only the proof passing again: then the incident closes", async () => {
    const rows = await guard.guardOnce({ caps: { repair: true }, now: T + 1_500_000, check: pass, run });
    expect(rows.find((r: any) => r.proof === "ollama-up")).toMatchObject({ status: "pass" });
    expect(ledger().at(-1)).toMatchObject({ result: "fixed", repair: "restart-ollama" });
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
    expect(G.repairsOf("alta-os").map((r: any) => [r.repair, r.grantable, r.granted])).toEqual([["restart-ollama", true, false], ["pull-embeddings", true, false], ["recover-gateway", true, false], ...NEED_REPAIRS]);
  });
  it("a grant whose repair changed in a new version is void", () => {
    G.grantRepair("alta-os", "restart-ollama");
    const f = join(HOME, ".config/alta/grants.json");
    const g = JSON.parse(readFileSync(f, "utf8"));
    g.grants[0].digest = "0".repeat(64);
    writeFileSync(f, JSON.stringify(g));
    expect(G.repairsOf("alta-os")[0]).toMatchObject({ granted: false, void: true });
    G.revokeRepair("alta-os", "restart-ollama");
  });
  it("a grants file that fails its check is never used, and never overwritten", () => {
    const f = join(HOME, ".config/alta/grants.json");
    writeFileSync(f, JSON.stringify({ schema: "alta.grants/0.1", paused: false, grants: [{ id: "g_bad1", chart: "alta-os", repair: "x", kind: "automation.rerun", digest: "0".repeat(64), grantedAt: "2026-12-05T09:00:00Z" }] }));
    expect(G.readGrants()).toMatchObject({ grants: [], broken: true });
    expect(() => G.setPaused(true)).toThrow(/left as is/);
    writeFileSync(f, JSON.stringify({ schema: "alta.grants/0.1", paused: false, grants: [] }));
  });
});

describe("through the server and alta repairs", () => {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const base = `http://127.0.0.1:${port}`;
  const H = { "X-World-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  let proc: any;
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const cli = async (...argv: string[]) => { const out: string[] = [], err: string[] = []; const code = await main([...argv, "--server", base], { out: s => out.push(s), err: s => err.push(s), cwd: ROOT }); return { code, out: out.join("\n"), err: err.join("\n") }; };
  beforeAll(async () => {
    proc = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(port), "--allow-install"], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    proc.stdout.on("data", (c: Buffer) => { out += c; }); proc.stderr.on("data", (c: Buffer) => { out += c; });
    for (let i = 0; i < 160 && !/World server on/.test(out); i++) await new Promise(r => setTimeout(r, 50));
    if (!/World server on/.test(out)) throw new Error(out);
  });
  afterAll(() => proc?.kill());

  it("the install plan lists the repairs, every box unticked; a box the owner ticks becomes a grant", async () => {
    const t = await post("/api/charts/template", { id: "alta-os" });
    expect(t.status, JSON.stringify(t.body)).toBe(200);
    expect(t.body.repairs.map((r: any) => [r.id, r.grantable, r.allowed])).toEqual([["restart-ollama", true, false], ["pull-embeddings", true, false], ["recover-gateway", true, false], ...NEED_REPAIRS]);
    expect((await post("/api/charts/install", { id: "alta-os", grants: ["nope"] })).status).toBe(400);
    const a = await post("/api/charts/install", { id: "alta-os", grants: ["restart-ollama"] });
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    expect(a.body.grants).toEqual(["restart-ollama"]);
  });
  it("alta repairs list, grant, revoke, pause, resume, log", async () => {
    let r = await cli("repairs", "list");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/automatic repairs on this machine: off/);
    expect(r.out).toMatch(/alta-os +restart-ollama +service\.restart +allowed since/);
    expect(r.out).toMatch(/pull-embeddings +model\.pull +asked \(you may allow it\)/);
    r = await cli("repairs", "grant", "alta-os", "pull-embeddings");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/--allow-repair/);
    expect((await cli("repairs", "grant", "alta-os", "nope")).code).toBe(1);
    expect((await cli("repairs", "revoke", "alta-os", "pull-embeddings")).code).toBe(0);
    expect((await cli("repairs", "pause")).out).toMatch(/paused/);
    expect((await (await fetch(`${base}/api/repairs`, { headers: H })).json()).paused).toBe(true);
    expect((await cli("repairs", "resume")).code).toBe(0);
    expect((await cli("repairs", "log")).code).toBe(0);
    expect((await cli("repairs", "grant", "alta-os")).code).toBe(2);
    const j = JSON.parse((await cli("repairs", "list", "--json")).out);
    expect(j).toMatchObject({ capOn: false, paused: false });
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
    expect(r.stdout).toMatch(/guard: \d+ proof\(s\), automatic repairs off \(--allow-repair\)/);
  });
});
