// GET /api/market and /api/market/chart: what the repositories added on this machine offer, read from the cached
// indexes and the pulled charts of a temporary home. The server downloads nothing; the token is required.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startServer, ROOT, type Running } from "./helpers/server";

const FIXTURE = join(ROOT, "examples", "charts-repo");
let srv: Running;
let home = "";
const H = { "X-Alta-Token": "test-token" };

beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "alta-market-test-"));
  const index = JSON.parse(readFileSync(join(FIXTURE, "index.json"), "utf8"));
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z", unsigned: true }] }));
  mkdirSync(join(home, ".cache/alta/repos/demo"), { recursive: true });
  writeFileSync(join(home, ".cache/alta/repos/demo/index.json"), JSON.stringify(index));
  writeFileSync(join(home, ".cache/alta/repos/demo/meta.json"), JSON.stringify({ updatedAt: "2026-12-05T01:00:00Z", signature: "absent-allowed" }));
  // A chart pulled from it (what `alta pull` leaves).
  cpSync(join(FIXTURE, "charts/night-reading"), join(home, ".local/share/alta/charts/demo/night-reading"), { recursive: true });
  srv = await startServer([], { ALTA_USER_HOME: home });
}, 20000);

afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true }); });

const get = async (p: string, headers: Record<string, string> = H) => { const r = await fetch(srv.base + p, { headers }); return { status: r.status, body: await r.json() }; };

describe("/api/market", () => {
  it("refuses a request without the token", async () => {
    expect((await get("/api/market", {})).status).toBe(403);
    expect((await get("/api/market/chart?id=night-reading", {})).status).toBe(403);
  });

  it("lists the cached index: installable, pulled, installed per version", async () => {
    const r = await get("/api/market");
    expect(r.status).toBe(200);
    expect(r.body.repos).toEqual([{ name: "demo", url: "https://charts.example.org/index.json", updated: "2026-12-05T01:00:00Z", title: { en: "Example charts", fr: "Charts d'exemple" }, tier: "community", charts: 3 }]);
    const by = Object.fromEntries(r.body.charts.map((c: any) => [c.id, c]));
    expect(Object.keys(by)).toEqual(["night-reading", "sky-notes", "tea-timer"]);
    expect(by["night-reading"].versions).toEqual([expect.objectContaining({ version: "1.0.0", installable: true, pulled: true, installed: false, locality: "local" })]);
    expect(by["tea-timer"].versions[0]).toMatchObject({ installable: false, why: expect.stringMatching(/review is not finished/), pulled: false });
    expect(by["sky-notes"]).toMatchObject({ tier: "verified", publisher: "quiet-lab" });
  });

  it("filters by locality, words, kind and tier; refuses an unknown locality", async () => {
    expect((await get("/api/market?locality=local")).body.charts.map((c: any) => c.id)).toEqual(["night-reading", "sky-notes", "tea-timer"]);
    expect((await get("/api/market?words=tea")).body.charts.map((c: any) => c.id)).toEqual(["tea-timer"]);
    expect((await get("/api/market?kind=agent&tier=verified")).body.charts.map((c: any) => c.id)).toEqual(["sky-notes", "tea-timer"]);
    expect((await get("/api/market?locality=moon")).status).toBe(400);
  });

  it("one chart, every version; 404 for an unknown one", async () => {
    const r = await get("/api/market/chart?id=sky-notes&repo=demo");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ id: "sky-notes", repo: { name: "demo", report: "https://charts.example.org/report" }, publisherName: "Quiet Lab", tier: "verified", versions: [{ version: "0.1.0", installable: true }] });
    expect((await get("/api/market/chart?id=nothing-here")).status).toBe(404);
    expect((await get("/api/market/chart?id=../x")).status).toBe(400);
  });

  it("the pulled chart is offered by the catalog, like the charts of this repository", async () => {
    const list = (await get("/api/charts")).body.charts;
    expect(list.map((c: any) => c.id)).toContain("night-reading");
  });
});

describe("/api/market without repos.json", () => {
  let bare: Running; let h = "";
  beforeAll(async () => {
    h = mkdtempSync(join(tmpdir(), "alta-market-default-"));
    // What `alta repo update` leaves on a machine that added no repository: the official catalogue's cache only.
    const index = JSON.parse(readFileSync(join(FIXTURE, "index.json"), "utf8"));
    mkdirSync(join(h, ".cache/alta/repos/alta"), { recursive: true });
    writeFileSync(join(h, ".cache/alta/repos/alta/index.json"), JSON.stringify(index));
    writeFileSync(join(h, ".cache/alta/repos/alta/meta.json"), JSON.stringify({ updatedAt: "2026-12-06T01:00:00Z", signature: "verified" }));
    bare = await startServer([], { ALTA_USER_HOME: h });
  }, 20000);
  afterAll(async () => { await bare?.stop(); rmSync(h, { recursive: true, force: true }); });

  it("reads the official catalogue, as the alta command does", async () => {
    const r = await fetch(bare.base + "/api/market", { headers: H });
    const body = await r.json();
    expect(r.status).toBe(200);
    expect(body.repos).toEqual([expect.objectContaining({ name: "alta", url: "https://registry.altasystem.ai/index.json", charts: 3 })]);
    expect(body.charts.map((c: any) => c.id)).toContain("night-reading");
  });
});
