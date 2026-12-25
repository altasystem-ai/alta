// GET /api/system (RFC 0004 §4, lot 1e): this machine's alta.system/1 document, read only, behind the token; 404 while
// the machine has no name or no document is written for it; a file that fails checkSystem is never served. An install
// through /api/charts writes the document again at once (from the guard's last state), with no guard round, and so
// does a run of the run engine that wrote (within a second, once for a burst).
// In demo, the demo document (content/demo/system.demo.json), `at` set to the moment it is served, whatever this home holds.
// A temporary home, the fakes, the sandbox; nothing runs on this machine.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, pastFirstDocument, sandboxEnv, startServer, ROOT, type Running } from "./helpers/server";
import { checkSystem } from "../core/system/document";

const FIXTURE = join(ROOT, "examples", "charts-repo", "charts", "night-reading");
const H = { "X-Alta-Token": "test-token" };
let srv: Running;
let home = "";
const docPath = () => join(home, ".local/state/alta/system.json");
const setTarget = (name: string | null) => {
  const f = join(home, ".config/alta/system.toml");
  if (name === null) { rmSync(f, { force: true }); return; }
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(f, `target = "${name}"\n`);
};
const get = async (headers: Record<string, string> = H) => { const r = await fetch(srv.base + "/api/system", { headers }); return { status: r.status, body: await r.json() }; };
const post = async (p: string, body: unknown) => {
  const r = await fetch(srv.base + p, { method: "POST", headers: { ...H, "Content-Type": "application/json", Origin: srv.base }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
/** GET /api/system until `ok` holds (the document is written in the background), 4 s at most. */
const until = async (ok: (r: { status: number; body: any }) => boolean) => {
  let r = await get();
  for (let i = 0; i < 40 && !ok(r); i++) { await new Promise(res => setTimeout(res, 100)); r = await get(); }
  return r;
};
const doc = (target: string, at: string) => ({ format: "alta.system/1", at, target, repair: "auto", alert: { status: "none" }, spaces: [{ id: "default", title: "This machine", sync: "unknown", health: "unknown", roles: {} }], releases: [], todo: [], connections: [], setup: { done: false, steps: 0, left: 0 }, defaults: [] });

beforeAll(async () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: mkdtempSync(join(tmpdir(), "system-route-charts-")) });
  home = env.ALTA_USER_HOME;
  cpSync(FIXTURE, join(env.ALTA_CHARTS, "night-reading"), { recursive: true });
  srv = await launchServer(["--allow-install", "--allow-setup"], { env, home });
  await pastFirstDocument(home);
}, 30000);
afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });   // a program the server started may still be writing there

describe("GET /api/system", () => {
  it("refuses a request without the token", async () => {
    expect((await get({})).status).toBe(403);
  });

  it("a machine with no name: 404 NoTarget, even when an old document is there", async () => {
    setTarget(null);
    mkdirSync(join(home, ".local/state/alta"), { recursive: true });
    writeFileSync(docPath(), JSON.stringify(doc("m-old001", "2026-12-01T00:00:00.000Z")));
    const r = await get();
    expect(r.status).toBe(404);
    expect(r.body).toMatchObject({ reason: "NoTarget", problem: expect.stringMatching(/system\.toml/) });
  });

  it("no document, or one written under another name: 404 NoDocument", async () => {
    setTarget("m-test01");
    expect((await get()).body).toMatchObject({ reason: "NoDocument" });
    rmSync(docPath());
    const r = await get();
    expect(r).toMatchObject({ status: 404, body: { reason: "NoDocument" } });
  });

  it("serves the document as written, old or not: its `at` says when it was computed", async () => {
    const d = doc("m-test01", "2026-12-01T00:00:00.000Z");
    writeFileSync(docPath(), JSON.stringify(d));
    const r = await get();
    expect(r.status).toBe(200);
    expect(r.body).toEqual(d);
  });

  it("never serves a document that fails checkSystem: an older Alta's is written again at once, then served", async () => {
    writeFileSync(docPath(), JSON.stringify({ ...doc("m-test01", "2026-12-01T00:00:00.000Z"), secret: "x" }));
    const r = await get();
    expect(r.status).toBe(200);
    expect(r.body.secret).toBeUndefined();
    expect(r.body.target).toBe("m-test01");
    expect(JSON.parse(readFileSync(docPath(), "utf8")).secret).toBeUndefined();
    // The fresh write the server queued behind it (a second later) would put a valid document back over the next one:
    // wait until the document stays the same for two seconds, so that no write is still on its way.
    const at = () => { try { return JSON.parse(readFileSync(docPath(), "utf8")).at; } catch { return undefined; } };
    for (let last = at(), same = 0, i = 0; same < 20 && i < 150; i++) {
      await new Promise(res => setTimeout(res, 100));
      const now = at();
      same = now === last ? same + 1 : 0;
      last = now;
    }
    writeFileSync(docPath(), "{ not json");
    expect((await get()).body.reason).toBe("NoDocument");
  });

  it("an install writes the document again at once; an uninstall too", async () => {
    rmSync(docPath(), { force: true });
    const i = await post("/api/charts/install", { id: "night-reading" });
    expect(i.status).toBe(200);
    // Written at once with the last observation the server holds (the request never waits for the runtime), then
    // again with a fresh one in the background.
    const r = await until(x => x.status === 200 && x.body.releases?.length === 1);
    expect(r.status).toBe(200);
    expect(checkSystem(r.body)).toEqual([]);
    expect(r.body.target).toBe("m-test01");
    expect(r.body.releases.map((x: any) => [x.chart, x.revision])).toEqual([["night-reading", 1]]);
    const file = JSON.parse(readFileSync(docPath(), "utf8"));
    expect(file.releases.map((x: any) => [x.chart, x.revision])).toEqual([["night-reading", 1]]);
    expect((await post("/api/charts/remove", { id: "night-reading" })).status).toBe(200);
    expect((await until(x => x.body.releases?.length === 0)).body.releases).toEqual([]);
    expect((await post("/api/charts/forget", { id: "night-reading" })).status).toBe(200);
    expect((await until(x => x.body.releases?.length === 0)).body.releases).toEqual([]);
  });

  it("a run that wrote rewrites the document within a second", async () => {
    rmSync(docPath(), { force: true });
    const p = await post("/api/runs/plan", { executor: "runtime.config-set", args: { path: "talk.provider", value: "system" } });
    expect(p.status).toBe(200);
    const r = await post("/api/runs/run", { planId: p.body.planId, agree: true });
    expect(r.status).toBe(200);
    let got = { status: 0, body: {} as any };
    for (let i = 0; i < 40 && got.status !== 200; i++) { await new Promise(res => setTimeout(res, 100)); got = await get(); }
    expect(got.status).toBe(200);
    expect(checkSystem(got.body)).toEqual([]);
    expect(got.body.target).toBe("m-test01");
  });
});

describe("GET /api/system in demo", () => {
  let demo: Running;
  beforeAll(async () => { demo = await startServer(); }, 20000);
  afterAll(async () => { await demo?.stop(); rmSync(demo?.home ?? "", { recursive: true, force: true }); });

  it("serves the demo document, checked, as fresh, and reads nothing of the home", async () => {
    // A home with no machine name and a document of its own: neither is read in demo.
    mkdirSync(join(demo.home, ".local/state/alta"), { recursive: true });
    writeFileSync(join(demo.home, ".local/state/alta/system.json"), JSON.stringify(doc("m-home01", "2026-12-01T00:00:00.000Z")));
    const before = Date.now();
    const r = await fetch(demo.base + "/api/system", { headers: H });
    const body = await r.json();
    expect(r.status).toBe(200);
    expect(checkSystem(body)).toEqual([]);
    const demoDoc = JSON.parse(readFileSync(join(ROOT, "content/demo/system.demo.json"), "utf8"));
    expect({ ...body, at: demoDoc.at }).toEqual(demoDoc);
    expect(Date.parse(body.at)).toBeGreaterThanOrEqual(before - 1000);
    expect(Date.parse(body.at)).toBeLessThanOrEqual(Date.now() + 1000);
  });
});
