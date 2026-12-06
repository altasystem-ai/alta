// The catalogue window (client/features/market): its logic without the page (the query, the version a chart page acts
// on, whether "Install" can run and the sentence when it cannot, the risk reasons, the files a chart names), its texts
// in both languages, and the server calls it relies on, against a temporary home with the example repository.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AUDIT_STATUSES, LOCALITIES, LOCALITY_CHECKS, RISKS, TIERS } from "../core/charts/index-format";
import { CAPABILITIES } from "../core/runs/executors";
import { filesOf, installState, NO_FILTERS, pullCommand, queryOf, riskReasons, safeLink, targetVersion, type MarketVersion } from "../client/features/market/model";
import { spawn } from "node:child_process";
import { sandboxEnv, startServer, ROOT, type Running } from "./helpers/server";

const FIXTURE = join(ROOT, "examples", "charts-repo");
const en = JSON.parse(readFileSync(join(ROOT, "content/copy/en/market.json"), "utf8")) as Record<string, string>;
const fr = JSON.parse(readFileSync(join(ROOT, "content/copy/fr/market.json"), "utf8")) as Record<string, string>;

const ver = (o: Partial<MarketVersion> = {}): MarketVersion => ({
  version: "1.0.0", created: "2026-12-05T00:00:00Z", services: [], capabilities: [], audit: { status: "pass" }, installable: true, pulled: false, installed: false, ...o,
});
const chart = (versions: MarketVersion[], o: Record<string, unknown> = {}) => ({ id: "night-reading", versions, ...o });

describe("market window: logic", () => {
  it("builds the query of GET /api/market from the filters, leaving empty ones out", () => {
    expect(queryOf(NO_FILTERS)).toBe("");
    expect(queryOf({ words: "  tea   timer ", fits: true, locality: "local", tier: "verified", free: true })).toBe("?words=tea+timer&locality=local&tier=verified&free=1&fits=1");
    expect(queryOf({ ...NO_FILTERS, locality: "moon" as never, tier: "gold" as never })).toBe("");
  });

  it("acts on the installed version, else the pulled one, else the newest installable one", () => {
    const a = ver({ version: "2.0.0", installable: false, audit: { status: "pending" } }), b = ver({ version: "1.1.0" }), c = ver({ version: "1.0.0", pulled: true });
    expect(targetVersion({ versions: [a, b, c] })?.version).toBe("1.0.0");
    expect(targetVersion({ versions: [a, b], installableVersion: "1.1.0" })?.version).toBe("1.1.0");
    expect(targetVersion({ versions: [a, b, { ...c, pulled: false, installed: true }] })?.version).toBe("1.0.0");
    expect(targetVersion({ versions: [] })).toBeUndefined();
  });

  it("Install: ready only when reviewed, pulled, fitting this machine and allowed by the server", () => {
    const ok = { canInstall: true };
    expect(installState(chart([ver({ pulled: true })]), ok)).toEqual({ state: "ready", version: "1.0.0" });
    expect(installState(chart([ver({ installed: true })]), ok)).toEqual({ state: "installed", version: "1.0.0" });
    // Not on this machine: the command to copy, never a download from the game.
    expect(installState(chart([ver()]), ok)).toEqual({ state: "pull", version: "1.0.0" });
    // The review first, even for a pulled chart.
    expect(installState(chart([ver({ pulled: true, audit: { status: "pending" }, installable: false })]), ok)).toMatchObject({ state: "blocked", key: "market.why.pending" });
    expect(installState(chart([ver({ audit: { status: "malicious" } })]), ok)).toMatchObject({ key: "market.why.malicious" });
    expect(installState(chart([ver({ audit: { status: "error" } })]), ok)).toMatchObject({ key: "market.why.error" });
    expect(installState(chart([ver({ withdrawn: { at: "2026-12-01T00:00:00Z", reason: { en: "x", fr: "x" } } })]), ok)).toEqual({ state: "blocked", key: "market.why.withdrawn", vars: { date: "2026-12-01" } });
    expect(installState(chart([ver({ pulled: true })], { deprecated: true }), ok)).toMatchObject({ key: "market.why.deprecated" });
    expect(installState(chart([ver({ pulled: true })]), { canInstall: true, fits: { ok: false, reason: "OsNotListed", detail: "windows is not listed" } })).toEqual({ state: "blocked", key: "market.why.machine", vars: { detail: "windows is not listed" } });
    expect(installState(chart([ver({ pulled: true })]), { canInstall: true, invalid: true })).toMatchObject({ key: "market.why.invalid" });
    expect(installState(chart([ver({ pulled: true })]), { canInstall: false })).toMatchObject({ key: "market.why.capOff" });
    expect(installState(chart([ver({ pulled: true, audit: { status: "warn" } })]), ok)).toEqual({ state: "ready", version: "1.0.0", note: "market.note.warn" });
    expect(installState(chart([ver({ pulled: true, audit: { status: "review" } })]), ok)).toEqual({ state: "ready", version: "1.0.0", note: "market.note.review" });
    expect(installState(chart([]), ok)).toMatchObject({ key: "market.why.noVersion" });
  });

  it("gives the pull command with the version and the repository", () => {
    expect(pullCommand("sky-notes", "0.1.0", "demo")).toBe("alta pull sky-notes@0.1.0 --repo demo");
  });

  it("risk reasons: every rule from the pulled chart; what the index lists before", () => {
    const v = ver({ capabilities: ["install"], services: [{ id: "claude", name: "Claude", hosts: ["claude.ai"], phase: ["run"], required: false, account: "paid" }] });
    const partial = riskReasons(v, "agent");
    expect(partial.complete).toBe(false);
    expect(partial.reasons.map(r => r.rule)).toEqual(["risk.install", "risk.run-service"]);
    expect(partial.reasons[0].fr).toMatch(/installe/);
    const full = riskReasons(v, "agent", { kind: "agent", capabilities: ["install"], agents: [{ id: "a", permissions: { exec: { mode: "allowlist" } } }] });
    expect(full.complete).toBe(true);
    expect(full.reasons.map(r => r.rule)).toEqual(["risk.exec", "risk.install"]);
    expect(riskReasons(ver(), "quest-pack").reasons).toEqual([]);
    // A capability `setup` read alone would say high; the index, computed from the whole chart, says medium.
    const listed = ver({ risk: "medium", capabilities: ["install", "setup"] });
    expect(riskReasons(listed, "agent").reasons.map(r => r.rule)).toEqual(["risk.install"]);
    expect(riskReasons({ ...listed, risk: undefined }, "agent").reasons.map(r => r.rule)).toEqual(["risk.setup", "risk.install"]);
  });

  it("lists the files a pulled chart names, paths only", () => {
    expect(filesOf(undefined)).toEqual([]);
    const f = filesOf({ id: "x", origin: "community", agents: [{ id: "brief", files: ["SOUL.md", "AGENTS.md"] }], skills: [{ path: "skills/notes" }, "plain"], automations: [{ message: "automations/daily.md" }] });
    expect(f.map(x => x.path)).toEqual(["chart.json", "agents/brief/SOUL.md", "agents/brief/AGENTS.md", "skills/notes", "automations/daily.md"]);
  });

  it("shows only https links", () => {
    expect(safeLink("https://charts.example.org/report")).toBe("https://charts.example.org/report");
    expect(safeLink("javascript:alert(1)")).toBeNull();
    expect(safeLink("http://charts.example.org/report")).toBeNull();
    expect(safeLink(undefined)).toBeNull();
  });
});

describe("market window: texts", () => {
  it("has the same keys in English and French, none empty", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const [k, v] of [...Object.entries(en), ...Object.entries(fr)]) expect(v.trim(), k).not.toBe("");
  });

  it("has a text for every key the window builds", () => {
    const src = ["index.ts", "page.ts", "model.ts"].map(f => readFileSync(join(ROOT, "client/features/market", f), "utf8")).join("\n");
    const literal = [...src.matchAll(/"(market\.[A-Za-z0-9.-]+)"/g)].map(m => m[1]).filter(k => !k.endsWith("."));
    const built = [
      ...LOCALITIES.map(l => `market.loc.${l}`), "market.loc.none", ...TIERS.map(t => `market.tier.${t}`), ...RISKS.map(r => `market.risk.${r}`),
      ...AUDIT_STATUSES.map(s => `market.audit.${s}`), ...LOCALITY_CHECKS.map(c => `market.check.${c}`), ...CAPABILITIES.map(c => `market.cap.${c}`),
      ...["withdrawn", "pending", "error", "malicious", "deprecated"].map(r => `market.why.${r}`),
      "market.price.free", "market.price.paid", "market.svc.run", "market.svc.install", ...["none", "free", "paid"].map(a => `market.svc.account.${a}`),
    ];
    const missing = [...new Set([...literal, ...built])].filter(k => !(k in en));
    expect(missing).toEqual([]);
  });

  it("French says tu, never vous", () => {
    for (const [k, v] of Object.entries(fr)) expect(/\bvous\b|\bvotre\b|\bvos\b/i.test(v), k).toBe(false);
  });
});

describe("market window: the server calls it makes", () => {
  let srv: Running, off: Running;
  const H = { "X-World-Token": "test-token", "Content-Type": "application/json" };
  const seed = () => {
    const home = mkdtempSync(join(tmpdir(), "alta-market-window-"));
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z", unsigned: true }] }));
    mkdirSync(join(home, ".cache/alta/repos/demo"), { recursive: true });
    writeFileSync(join(home, ".cache/alta/repos/demo/index.json"), readFileSync(join(FIXTURE, "index.json")));
    writeFileSync(join(home, ".cache/alta/repos/demo/meta.json"), JSON.stringify({ updatedAt: "2026-12-05T01:00:00Z" }));
    cpSync(join(FIXTURE, "charts/night-reading"), join(home, ".local/share/alta/charts/demo/night-reading"), { recursive: true });
    return home;
  };
  /** A server out of demo mode (the demo leaves the charts' quests out), in a temporary home. */
  async function live(args: string[], home: string): Promise<Running> {
    const port = 20000 + Math.floor(Math.random() * 20000);
    const proc = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(port), ...args], { env: { ...process.env, ...sandboxEnv(home) }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    proc.stdout!.on("data", (c: Buffer) => { out += c; }); proc.stderr!.on("data", (c: Buffer) => { out += c; });
    for (let i = 0; i < 160 && !/World server on/.test(out); i++) await new Promise(r => setTimeout(r, 50));
    if (!/World server on/.test(out)) { proc.kill(); throw new Error(out); }
    return { port, home, base: `http://127.0.0.1:${port}`, proc, out: () => out, stop: () => proc.kill() };
  }
  beforeAll(async () => {
    srv = await live(["--allow-install"], seed());
    off = await startServer([], { WORLD_HOME: seed() });
  }, 20000);
  // The temporary homes stay in the system's temporary folder (nothing is deleted).
  afterAll(() => { srv?.stop(); off?.stop(); });

  const call = async (s: Running, path: string, body?: unknown) => {
    const r = await fetch(s.base + path, body === undefined ? { headers: H } : { method: "POST", headers: { ...H, Origin: s.base }, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };

  it("filters as the window asks, and reads a pulled chart without installing it", async () => {
    expect((await call(srv, `/api/market${queryOf({ ...NO_FILTERS, locality: "local" })}`)).body.charts.map((c: any) => c.id)).toEqual(["night-reading"]);
    expect((await call(srv, `/api/market${queryOf({ ...NO_FILTERS, free: true, fits: true })}`)).body.charts.length).toBeGreaterThan(0);
    const t = await call(srv, "/api/charts/template", { id: "night-reading" });
    expect(t.status).toBe(200);
    expect(t.body.installable).toEqual({ ok: true });
    expect(filesOf(t.body.chart).map(f => f.path)).toEqual(["chart.json"]);
  });

  it("Install starts the install quest of the pulled chart; a server without the capability refuses", async () => {
    expect((await call(off, "/api/charts/install", { id: "night-reading" })).status).toBe(403);
    const r = await call(srv, "/api/charts/install", { id: "night-reading" });
    expect(r.status).toBe(200);
    expect(r.body.quest).toBe("core.night-reading.install");
    await new Promise(res => setTimeout(res, 2100));
    const game = (await call(srv, "/api/game?fresh=1")).body;
    const uids = game.game.branches.flatMap((b: any) => b.quests.map((q: any) => q.uid));
    expect(uids).toContain("core.night-reading.install");
    const m = (await call(srv, "/api/market")).body;
    expect(m.charts.find((c: any) => c.id === "night-reading").versions[0]).toMatchObject({ installed: true });
  });
});
