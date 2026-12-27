// The flows API (server/routes/flows.mjs, alta-flow-0.1 §12): a sandboxed server with --allow-flows, a temporary flows
// home holding the example translate-review, the fake `claude` of tests/fakes/flow-agent as every agent. A run is
// started, read and answered through the API; files never leave their folder; actions need the capability; the demo
// serves content/demo/flows.demo.json as scripts/flows-demo.mjs builds it.
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, startServer, type Running } from "./helpers/server";

const EXAMPLE = join(ROOT, "examples/flow/translate-review");
const FAKE_CLAUDE = join(ROOT, "tests/fakes/flow-agent/claude");
const T = { "X-Alta-Token": "test-token" };

let srv: Running;
let home = "";
let serverEnv: Record<string, string> = {};
const flowsHome = () => join(home, "flows");

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const h: Record<string, string> = { ...T, ...headers };
  if (method !== "GET") h.Origin ??= srv.base;
  if (method === "POST") h["Content-Type"] ??= "application/json";
  const r = await fetch(srv.base + path, { method, headers: h, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const get = (p: string) => call("GET", p);
async function until<T>(f: () => Promise<T>, ok: (v: T) => boolean, ms = 8000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) { const v = await f(); if (ok(v) || Date.now() > end) return v; await new Promise(r => setTimeout(r, 100)); }
}

beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "alta-flows-api-"));
  const env = sandboxEnv(home, { ALTA_FLOWS_HOME: flowsHome(), ALTA_FLOW_AGENTS: "claude", ALTA_FLOW_CLAUDE: FAKE_CLAUDE, INNGEST_BASE_URL: "http://127.0.0.1:9" });
  serverEnv = env;
  const r = spawnSync(process.execPath, [join(ROOT, "server/flows/cli.mjs"), "add", EXAMPLE], { env: { ...process.env, ...env }, encoding: "utf8" });
  expect(r.status).toBe(0);
  // A symbolic link inside the added flow's folder, pointing out of it: never served.
  symlinkSync("/etc/hosts", join(flowsHome(), "flows/translate-review/briefs/out.md"));
  srv = await launchServer(["--allow-flows"], { env, home });
}, 20000);
afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true }); });

describe("/api/flows: reading", () => {
  it("lets a page frame the engines' own interfaces, as the server was configured, and nothing else", async () => {
    // INNGEST_BASE_URL=http://127.0.0.1:9 for this server: its origin, beside the page's own.
    const csp = (await fetch(srv.base + "/api/flows", { headers: T })).headers.get("content-security-policy") ?? "";
    expect(csp).toMatch(/frame-src 'self' http:\/\/127\.0\.0\.1:9;/);
    // Framed only by a page of the same origin: Alta OS's page shows an app's page in a frame (rfcs/0017).
    expect(csp).toContain("frame-ancestors 'self'");
    const { cspOf, frameOrigins } = await import("../server/http.mjs");
    expect(frameOrigins(["http://127.0.0.1:8288/", "https://inngest.example.com/x?y", "javascript:alert(1)", "not a url", "file:///etc"])).toEqual(["http://127.0.0.1:8288", "https://inngest.example.com"]);
    expect(cspOf([])).toContain("frame-src 'self';");
  });

  it("refuses a request without the token", async () => {
    expect((await fetch(srv.base + "/api/flows")).status).toBe(403);
  });

  it("lists the flows of the machine, the engines and what the page may do", async () => {
    const r = await get("/api/flows");
    expect(r.status).toBe(200);
    expect(r.body.can).toEqual({ write: true });
    expect(r.body.demo).toBeUndefined();
    expect(r.body.engines).toEqual([
      { id: "local", title: { en: "Local engine", fr: "Moteur local" }, available: true, default: true },
      { id: "inngest", title: { en: "Inngest", fr: "Inngest" }, available: false },
    ]);
    const [f] = r.body.flows;
    expect(f).toMatchObject({ id: "translate-review", version: "0.1.0", steps: 5, by: { agent: 2, script: 2, human: 1 }, problems: [], runs: { total: 0 } });
    expect(f.unapproved).toContain("scripts/measure.mjs");
    expect(r.body.asking).toEqual([]);
  });

  it("one flow: the flow, its files, its warnings; a file of its folder, never out of it", async () => {
    const r = await get("/api/flows/translate-review");
    expect(r.status).toBe(200);
    expect(r.body.flow.id).toBe("translate-review");
    expect(r.body.files).toContain("briefs/translate.md");
    expect(r.body.files).not.toContain("briefs/out.md");
    expect(r.body.summary.id).toBe("translate-review");
    const brief = await get("/api/flows/translate-review/file?path=briefs/translate.md");
    expect(brief.status).toBe(200);
    expect(brief.body).toMatchObject({ path: "briefs/translate.md", size: expect.any(Number), text: expect.stringContaining("") });
    for (const p of ["briefs/out.md", "../../approvals.json", "/etc/hosts", "briefs/../flow.json", ".hidden", "briefs"]) expect((await get(`/api/flows/translate-review/file?path=${encodeURIComponent(p)}`)).status).toBe(404);
    expect((await get("/api/flows/nothing-here")).status).toBe(404);
    expect((await get("/api/flows/Bad_Id")).status).toBe(400);
  });
});

describe("/api/flows: a run, from the start to the end", () => {
  let runId = "";
  let upload = "";

  it("refuses to start before the scripts are approved", async () => {
    const r = await call("POST", "/api/flows/translate-review/runs", { inputs: {} });
    expect(r.status).toBe(409);
    expect(r.body.error).toBe("not approved");
    expect(r.body.unapproved).toContain("scripts/bundle.mjs");
  });

  it("approves the folder as it was shown, not another", async () => {
    const d = await get("/api/flows/translate-review/digests");
    expect(Object.keys(d.body.files)).toContain("scripts/measure.mjs");
    const wrong = await call("POST", "/api/flows/translate-review/approve", { files: { ...d.body.files, "flow.json": "0".repeat(64) } });
    expect(wrong.status).toBe(409);
    const ok = await call("POST", "/api/flows/translate-review/approve", { files: d.body.files });
    expect(ok).toEqual({ status: 200, body: { unapproved: [] } });
  });

  it("takes a file sent with PUT, and only such a file as an input", async () => {
    expect((await call("PUT", "/api/flows/uploads/texte.md", "x", { Origin: "http://evil.example" })).status).toBe(403);
    expect((await call("PUT", `/api/flows/uploads/${encodeURIComponent("../x.md")}`, "x")).status).toBe(400);
    const u = await call("PUT", "/api/flows/uploads/texte.md", "# Titre\nun deux trois\n", { "Content-Type": "text/markdown" });
    expect(u.status).toBe(201);
    upload = u.body.path;
    expect(upload.startsWith(join(flowsHome(), "uploads"))).toBe(true);
    const outside = join(home, "elsewhere.md");
    writeFileSync(outside, "x");
    const r = await call("POST", "/api/flows/translate-review/runs", { inputs: { source: outside, languages: ["en", "nl"] } });
    expect(r.status).toBe(400);
    expect(r.body.problems[0]).toMatch(/not a file sent to this server/);
    const bad = await call("POST", "/api/flows/translate-review/runs", { inputs: { source: upload, languages: ["fr"] }, title: "x".repeat(81), engine: "moon" });
    expect(bad.status).toBe(400);
    expect(bad.body.problems).toEqual(expect.arrayContaining([expect.stringMatching(/^languages/), expect.stringMatching(/^title/), expect.stringMatching(/^engine/)]));
  });

  it("starts a run on the local engine, with its title; the run moves to the people", async () => {
    const r = await call("POST", "/api/flows/translate-review/runs", { inputs: { source: upload, languages: ["en", "nl"] }, title: "Fiche sécurité" });
    expect(r.status).toBe(201);
    expect(r.body.run).toMatchObject({ title: "Fiche sécurité", flow: { id: "translate-review", version: "0.1.0" }, engine: "local", progress: { total: 8 } });
    runId = r.body.run.id;
    const d = await until(() => get(`/api/flows/runs/${runId}`), v => v.body?.run?.state === "asking");
    expect(d.body.run.state).toBe("asking");
    expect(d.body.run.title).toBe("Fiche sécurité");
    expect(d.body.summary).toMatchObject({ state: "asking", asking: 2, progress: { done: 5, total: 8 } });
    expect(d.body.flow.id).toBe("translate-review");
    expect(d.body.files).toEqual(expect.arrayContaining(["inputs/source/texte.md", "work/draft@en/text.md", "work/stats/words.json"]));
    expect(d.body.dashboard).toBeUndefined();
    const idx = await get("/api/flows");
    expect(idx.body.asking.map((a: any) => a.key).sort()).toEqual(["approve@en", "approve@nl"]);
    expect(idx.body.asking.find((a: any) => a.item === "en")).toMatchObject({ run: runId, runTitle: "Fiche sécurité", flow: "translate-review", step: "approve", item: "en", ask: "review", to: { en: "the reviewer", fr: "la personne qui relit" } });
    expect(idx.body.flows[0].last.id).toBe(runId);
    expect((await get("/api/flows/runs?flow=translate-review")).body.runs.map((x: any) => x.id)).toEqual([runId]);
    expect((await get("/api/flows/runs?flow=other")).body.runs).toEqual([]);
  });

  it("serves a file of the run's folder, never run.json or a path out of it", async () => {
    const f = await get(`/api/flows/runs/${runId}/file?path=${encodeURIComponent("work/draft@en/text.md")}`);
    expect(f.body).toMatchObject({ path: "work/draft@en/text.md", text: expect.stringContaining("[en]") });
    for (const p of ["run.json", "../../approvals.json", "work/../run.json", "logs/x"]) expect((await get(`/api/flows/runs/${runId}/file?path=${encodeURIComponent(p)}`)).status).toBe(404);
    expect((await get("/api/flows/runs/20261209-nothin")).status).toBe(404);
  });

  it("takes people's answers: refuses a no without a comment, a step that does not wait", async () => {
    expect((await call("POST", `/api/flows/runs/${runId}/answer`, { key: "approve@en", decision: "no" })).status).toBe(400);
    expect((await call("POST", `/api/flows/runs/${runId}/answer`, { key: "measure", decision: "yes" })).status).toBe(409);
    expect((await call("POST", `/api/flows/runs/${runId}/answer`, { key: "nothing", decision: "yes" })).status).toBe(400);
    // Who answered is the server's to say, never the body's.
    const by = await call("POST", `/api/flows/runs/${runId}/answer`, { key: "approve@en", decision: "yes", by: "Claire" });
    expect(by.status).toBe(400);
    expect(by.body.problems[0]).toMatch(/^by: /);
    // A page of a browser (Sec-Fetch-Site) is the owner's; another program is the command line.
    const a = await call("POST", `/api/flows/runs/${runId}/answer`, { key: "approve@en", decision: "yes" }, { "Sec-Fetch-Site": "same-origin" });
    expect(a.status).toBe(200);
    expect(a.body.run.asking).toBe(1);
    await call("POST", `/api/flows/runs/${runId}/answer`, { key: "approve@nl", decision: "yes" });
    const steps = (await get(`/api/flows/runs/${runId}`)).body.run.steps;
    expect(steps["approve@en"].by).toBe("owner");
    expect(steps["approve@nl"].by).toBe("cli");
    const d = await until(() => get(`/api/flows/runs/${runId}`), v => v.body?.run?.state === "done");
    expect(d.body.summary).toMatchObject({ state: "done", progress: { done: 8, total: 8 }, asking: 0 });
    expect(d.body.files).toEqual(expect.arrayContaining(["work/result/en.md", "work/result/nl.md"]));
    expect((await call("POST", `/api/flows/runs/${runId}/cancel`)).status).toBe(409);
  });

  it("cancels a run that waits", async () => {
    const u = await call("PUT", "/api/flows/uploads/autre.txt", "un deux\n");
    const r = await call("POST", "/api/flows/translate-review/runs", { inputs: { source: u.body.path, languages: ["en"] } });
    expect(r.status).toBe(201);
    await until(() => get(`/api/flows/runs/${r.body.run.id}`), v => v.body?.run?.state === "asking");
    const c = await call("POST", `/api/flows/runs/${r.body.run.id}/cancel`);
    expect(c.body.run.state).toBe("cancelled");
    expect(c.body.run.asking).toBe(0);
    const idx = (await get("/api/flows")).body;
    expect(idx.flows[0].runs).toMatchObject({ total: 2, done: 1, cancelled: 1, asking: 0 });
    // The run document stays as it was (§6): the person's step still says asking; the views never count it as waiting.
    const one = (await get(`/api/flows/runs/${r.body.run.id}`)).body;
    expect(Object.values(one.run.steps).some((x: any) => x.state === "asking")).toBe(true);
    expect(one.summary.asking).toBe(0);
    expect(idx.asking.filter((a: any) => a.run === r.body.run.id)).toEqual([]);
  });

  it("refuses Inngest when it does not answer", async () => {
    const u = await call("PUT", "/api/flows/uploads/b.md", "b\n");
    const r = await call("POST", "/api/flows/translate-review/runs", { inputs: { source: u.body.path, languages: ["en"] }, engine: "inngest" });
    expect(r).toEqual({ status: 409, body: { error: "engine not available", engine: "inngest" } });
  });

  it("takes up a failed run of a space on Inngest: the flow is named with its space, the new event kept", async () => {
    const sent: any[] = [];
    const inngest = createServer((req, res) => { let b = ""; req.on("data", c => { b += c; }); req.on("end", () => { if (req.method === "POST") sent.push(JSON.parse(b)); res.setHeader("content-type", "application/json"); res.end('{"ids":["01EVENTNEW0001"]}'); }); });
    await new Promise<void>(r => inngest.listen(0, "127.0.0.1", () => r()));
    const runs = join(flowsHome(), "runs"), id = "20261222-spacer";
    const from = readdirSync(runs)[0];
    const ledger = join(flowsHome(), "ledger");
    for (const d of [runs, ledger]) cpSync(join(d, from), join(d, id), { recursive: true });
    const run = JSON.parse(readFileSync(join(ledger, id, "run.json"), "utf8"));
    const key = Object.keys(run.steps)[0];
    writeFileSync(join(ledger, id, "run.json"), JSON.stringify({ ...run, id, engine: "inngest", space: "atelier", state: "failed", error: "x", steps: { ...run.steps, [key]: { ...run.steps[key], state: "failed", error: "x" } } }));
    const other = await launchServer(["--allow-flows"], { env: { ...serverEnv, INNGEST_BASE_URL: `http://127.0.0.1:${(inngest.address() as any).port}` }, home });
    try {
      const r = await fetch(`${other.base}/api/flows/runs/${id}/retry`, { method: "POST", headers: { ...T, Origin: other.base, "Content-Type": "application/json" }, body: "{}" });
      expect(r.status).toBe(200);
      expect(sent).toEqual([{ name: "alta/flow.start", data: { run: id, flow: "atelier--translate-review" } }]);
      expect(JSON.parse(readFileSync(join(ledger, id, "engine.json"), "utf8")).event).toBe("01EVENTNEW0001");
    } finally { await other.stop(); inngest.close(); for (const d of [runs, ledger]) rmSync(join(d, id), { recursive: true, force: true }); }
  });
});

describe("/api/flows in demo, and without --allow-flows", () => {
  let demo: Running;
  beforeAll(async () => { demo = await startServer(); }, 20000);
  afterAll(() => demo?.stop());
  const dget = async (p: string) => { const r = await fetch(demo.base + p, { headers: T }); return { status: r.status, body: await r.json() }; };

  it("serves the demo: the two examples and the eight flows of its space, their runs, the people asked", async () => {
    const idx = await dget("/api/flows");
    expect(idx.body.demo).toBe(true);
    expect(idx.body.can).toEqual({ write: false });
    expect(idx.body.flows.map((f: any) => f.id)).toEqual(["course-localization", "translate-review", "seo-audit", "blog-daily", "ai-visibility", "ads-review", "ads-create", "marketing-week"]);
    expect(idx.body.flows.slice(2).filter((f: any) => f.runs.total).map((f: any) => [f.key, f.space, f.chart, f.runs.asking])).toEqual([["bakery--seo-audit", "bakery", "marketing-machine", 1], ["bakery--ads-create", "bakery", "marketing-machine", 1]]);
    expect(idx.body.flows.slice(2).every((f: any) => f.space === "bakery" && f.chart === "marketing-machine" && f.key === `bakery--${f.id}`)).toBe(true);
    // A pick of the space's run: what it offers, as the engine would read it, and an item's file.
    const pick = await dget("/api/flows/runs/wk51-bakery-seo/pick?key=choose");
    expect(pick.body).toMatchObject({ key: "choose", folder: "work/fixes", min: 0, max: 6 });
    expect(pick.body.items).toHaveLength(6);
    expect((await dget(`/api/flows/runs/wk51-bakery-seo/file?path=${encodeURIComponent(`work/fixes/${pick.body.items[0].file}`)}`)).body.text).toContain("Proposed:");
    expect((await dget("/api/flows/bakery--seo-audit")).body.flow.id).toBe("seo-audit");
    const runs = (await dget("/api/flows/runs?flow=course-localization")).body.runs;
    expect(runs.map((r: any) => r.state).sort()).toEqual(["asking", "cancelled", "done", "failed", "running"]);
    const one = await dget(`/api/flows/runs/${runs[0].id}`);
    expect(one.body.run.id).toBe(runs[0].id);
    expect((await dget("/api/flows/course-localization/file?path=briefs/translate.md")).body.text.length).toBeGreaterThan(10);
    expect((await dget("/api/flows/translate-review/digests")).body.files["scripts/measure.mjs"]).toMatch(/^[0-9a-f]{64}$/);
  });

  it("turns every action off", async () => {
    const r = await fetch(demo.base + "/api/flows/course-localization/runs", { method: "POST", headers: { ...T, Origin: demo.base, "Content-Type": "application/json" }, body: "{}" });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ error: "turned off", cap: "flows", flag: "--allow-flows" });
  });

  it("is what scripts/flows-demo.mjs builds", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/flows-demo.mjs"), "--check"], { encoding: "utf8" });
    expect(r.stderr).toBe("");
    expect(r.status).toBe(0);
  });
});

describe("a start on Inngest waits for the worker to serve the flow", () => {
  it("notServed: null when the worker serves it, or does not answer; the reason when it still does not after the wait", async () => {
    const http = await import("node:http");
    const { notServed } = await import("../server/flows/inngest.mjs" as any);
    let flows: string[] = [];
    let asked = 0;
    const worker = http.createServer((req, res) => {
      asked++;
      if (asked === 3) flows = ["late"];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ worker: "alta-flows", flows }));
    });
    await new Promise<void>(res => worker.listen(0, "127.0.0.1", res));
    const before = process.env.ALTA_FLOW_WORKER_PORT;
    process.env.ALTA_FLOW_WORKER_PORT = String((worker.address() as { port: number }).port);
    try {
      // Served on the third look: the start waited for it.
      expect(await notServed("late", { waitMs: 5000, everyMs: 20 })).toBeNull();
      expect(asked).toBe(3);
      // Never served: refused with the reason, after the wait.
      expect(await notServed("absent", { waitMs: 60, everyMs: 20 })).toMatch(/^the worker does not serve the flow absent/);
      // Something else on the port, or nothing: not a reason to refuse.
      flows = undefined as never;
      expect(await notServed("late", { waitMs: 60, everyMs: 20 })).toBeNull();
    } finally {
      await new Promise(res => worker.close(res));
      expect(await notServed("late", { waitMs: 60, everyMs: 20 })).toBeNull();
      if (before === undefined) delete process.env.ALTA_FLOW_WORKER_PORT; else process.env.ALTA_FLOW_WORKER_PORT = before;
    }
  });
});
