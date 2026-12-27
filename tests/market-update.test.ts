// POST /api/market/update: the owner's press in the page updates the catalog through the `alta` command the server
// carries (server/lib/catalog-update.mjs, alta-index-0.1 §9a): the index of a repository served on 127.0.0.1, then each
// chart not pulled yet, checked; nothing installed. In a temporary home with the fakes; nothing leaves 127.0.0.1.
import { createServer, type Server } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildIndex } from "../tools/cli/src/index-build";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const FIXTURE = join(ROOT, "examples", "charts-repo");
const files = new Map<string, Uint8Array>();
let http: Server, port = 0;
const temps: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "alta-market-update-")); temps.push(d); return d; };

const savedHttp = process.env.ALTA_TEST_HTTP;
async function serveRepo() {
  process.env.ALTA_TEST_HTTP = "1"; // the index's archive addresses on 127.0.0.1
  http = createServer((req, res) => {
    const b = files.get(String(req.url));
    if (!b) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": b.length });
    res.end(Buffer.from(b));
  });
  await new Promise<void>(r => http.listen(0, "127.0.0.1", () => r()));
  port = (http.address() as { port: number }).port;
  const out = tmp();
  const built = await buildIndex(FIXTURE, { out: join(out, "index.json"), archives: `http://127.0.0.1:${port}/archives`, checkouts: join(FIXTURE, "checkouts"), commit: "3".repeat(40), now: "2026-12-05T00:00:00Z" }, ROOT);
  expect(built.problems).toEqual([]);
  for (const f of readdirSync(join(out, "archives"))) files.set(`/archives/${f}`, new Uint8Array(readFileSync(join(out, "archives", f))));
  files.set("/index.json", new TextEncoder().encode(JSON.stringify(built.index)));
}

const homeWithRepo = () => {
  const home = tmp();
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/repos.json"), JSON.stringify({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: `http://127.0.0.1:${port}/index.json`, added: "2026-12-05T00:00:00Z", unsigned: true }] }));
  return home;
};

beforeAll(serveRepo, 60_000);
afterAll(() => { if (savedHttp === undefined) delete process.env.ALTA_TEST_HTTP; else process.env.ALTA_TEST_HTTP = savedHttp; http?.close(); for (const d of temps) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); });

describe("the update of the catalog from the page", () => {
  let srv: Running | undefined, base = "", home = "";
  const H = () => ({ "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" });
  beforeAll(async () => {
    home = homeWithRepo();
    srv = await launchServer(["--allow-install"], { env: sandboxEnv(home, { ALTA_TEST_HTTP: "1" }) });
    base = srv.base;
  }, 30_000);
  afterAll(() => srv?.stop());

  it("says its plan before the press: the repository never read, what it writes", async () => {
    const r = await fetch(base + "/api/market/update", { headers: H() });
    const b = await r.json();
    expect(r.status).toBe(200);
    expect(b).toMatchObject({ state: "idle", repos: [{ name: "demo", url: `http://127.0.0.1:${port}/index.json`, charts: 0 }], missing: 0, writes: [".cache/alta/repos", ".local/share/alta/charts"] });
    expect(b.repos[0].updated).toBeUndefined();
    expect(existsSync(join(home, ".cache/alta/repos/demo"))).toBe(false);
  });

  it("on the press: the index, then each installable chart pulled and checked; nothing installed", async () => {
    const r = await fetch(base + "/api/market/update", { method: "POST", headers: H(), body: "{}" });
    expect(r.status).toBe(200);
    expect((await r.json()).state).toBe("running");
    let b: any;
    for (let i = 0; i < 240; i++) {
      b = await (await fetch(base + "/api/market/update", { headers: H() })).json();
      if (b.state !== "running") break;
      await new Promise(x => setTimeout(x, 250));
    }
    expect(b.state, JSON.stringify(b)).toBe("done");
    // The fixture's installable charts (tea-timer's review is pending: not installable, not pulled).
    expect(b.failed).toEqual([]);
    expect(readdirSync(join(home, ".local/share/alta/charts/demo")).sort()).toEqual(["night-reading", "sky-notes"]);
    expect(b.repos[0]).toMatchObject({ name: "demo", charts: 3, updated: expect.any(String) });
    expect(b.missing).toBe(0);
    // The catalog offers them; no release was written.
    const charts = (await (await fetch(base + "/api/charts", { headers: H() })).json()).charts.map((c: any) => c.id);
    expect(charts).toEqual(expect.arrayContaining(["night-reading", "sky-notes"]));
    expect(existsSync(join(home, ".local/state/alta/releases/night-reading.json"))).toBe(false);
  }, 90_000);
});

describe("the server's own reading", () => {
  it("never reads a repository whose index is not signed", async () => {
    const home = homeWithRepo();
    const srv = await launchServer(["--allow-install"], { env: sandboxEnv(home, { ALTA_TEST_HTTP: "1", ALTA_CATALOG_ALONE: "1", ALTA_CHART_UPDATES_AFTER_MS: "100" }) });
    try {
      await new Promise(r => setTimeout(r, 2500));
      expect(existsSync(join(home, ".cache/alta/repos/demo"))).toBe(false);
    } finally { await srv.stop(); }
  }, 30_000);
});

describe("two repositories, one that does not answer", () => {
  it("the other is read, and the update ends", async () => {
    const home = homeWithRepo(), file = join(home, ".config/alta/repos.json");
    const kept = JSON.parse(readFileSync(file, "utf8"));
    kept.repos.unshift({ ...kept.repos[0], name: "away", url: `http://127.0.0.1:${port}/away/index.json` });
    writeFileSync(file, JSON.stringify(kept));
    const srv = await launchServer(["--allow-install"], { env: sandboxEnv(home, { ALTA_TEST_HTTP: "1" }) });
    try {
      const H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
      await fetch(srv.base + "/api/market/update", { method: "POST", headers: H, body: "{}" });
      let b: any;
      for (let i = 0; i < 240; i++) {
        b = await (await fetch(srv.base + "/api/market/update", { headers: H })).json();
        if (b.state !== "running") break;
        await new Promise(x => setTimeout(x, 250));
      }
      expect(b.state, JSON.stringify(b)).toBe("done");
      expect(readdirSync(join(home, ".local/share/alta/charts/demo")).sort()).toEqual(["night-reading", "sky-notes"]);
    } finally { await srv.stop(); }
  }, 90_000);
});

describe("without --allow-install", () => {
  let srv: Running | undefined, base = "";
  beforeAll(async () => {
    srv = await launchServer([], { env: sandboxEnv(homeWithRepo(), { ALTA_TEST_HTTP: "1" }) });
    base = srv.base;
  }, 30_000);
  afterAll(() => srv?.stop());

  it("reads the plan, refuses the press", async () => {
    const H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
    expect((await fetch(base + "/api/market/update", { headers: H })).status).toBe(200);
    const r = await fetch(base + "/api/market/update", { method: "POST", headers: H, body: "{}" });
    expect(r.status).toBe(403);
  });
});
