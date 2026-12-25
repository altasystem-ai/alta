// The demo machine's example space (`bakery`, "Corner Bakery"): what a server started with --demo answers on every
// route the pages of spaces read, all from content/demo (the machine's document, the queue of decisions, the threads)
// and content/demo/space (the knowledge), and every change refused. The demo files pass their checks.
// A temporary home, the fakes, the sandbox: nothing of the developer's machine is read.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, startServer, type Running } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import { checkDecisions } from "../core/decisions/queue";
import { checkThread } from "../core/threads/thread";

const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const T = { "X-Alta-Token": "test-token" };
let srv: Running;
beforeAll(async () => { srv = await startServer(); }, 20000);
afterAll(() => srv?.stop());
const get = async (path: string) => { const r = await fetch(srv.base + path, { headers: T }); return { status: r.status, body: await r.json() }; };
const post = async (path: string, body: unknown = {}) => (await fetch(srv.base + path, { method: "POST", headers: { ...T, Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify(body) })).status;

describe("the demo files", () => {
  it("content/demo/knowledge.demo.json is what scripts/knowledge-demo.mjs builds", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "scripts/knowledge-demo.mjs"), "--check"], { encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
  });
  it("pass their checks", () => {
    expect(checkSystem(json("content/demo/system.demo.json"))).toEqual([]);
    expect(checkDecisions(json("content/demo/decisions.demo.json"))).toEqual([]);
    for (const t of json("content/demo/threads.demo.json").threads) expect(checkThread(t), t.id).toEqual([]);
  });
  it("name one space beside default, its lead and a member, and only charts of the space in its items", () => {
    const sys = json("content/demo/system.demo.json");
    expect(sys.spaces.map((s: { id: string }) => s.id)).toEqual(["default", "bakery"]);
    expect(sys.releases.filter((r: { space: string; project?: string }) => r.space === "bakery" && r.project === undefined).map((r: { chart: string }) => r.chart)).toEqual(["team-lead", "marketing-machine"]);
    const charts = new Set(sys.releases.map((r: { chart: string }) => r.chart));
    const q = json("content/demo/decisions.demo.json");
    for (const d of [...q.open, ...q.closed]) {
      if (d.space) expect(d.space, d.id).toBe("bakery");
      if (d.chart) expect(charts.has(d.chart), d.id).toBe(true);
    }
    for (const t of json("content/demo/threads.demo.json").threads) for (const side of [t.from, t.to]) expect(charts.has(side.chart), t.id).toBe(true);
  });
});

describe("a demo server", () => {
  it("lists the example space in the machine's document, with its lead and its knowledge", async () => {
    const { body } = await get("/api/system");
    const bakery = body.spaces.find((s: { id: string }) => s.id === "bakery");
    expect(bakery).toMatchObject({ title: "Corner Bakery", roles: { lead: { chart: "team-lead", agent: "director" } } });
    expect(new Set(bakery.knowledge.blocks.map((b: { state: string }) => b.state))).toEqual(new Set(["confirmed", "proposed", "empty"]));
  });
  it("serves the queue with what waits, counted by the server", async () => {
    const all = await get("/api/decisions");
    expect(all.body.waiting).toEqual({ total: 3, spaces: { bakery: 2 } });
    const asks = (await get("/api/decisions?space=bakery")).body.open.map((d: { ask: string }) => d.ask);
    expect(asks).toEqual(["pick", "pick", "confirm"]);
    // Each step that waits is a run the demo holds, with what its pick offers.
    for (const d of (await get("/api/decisions?space=bakery")).body.open.filter((x: { kind: string }) => x.kind === "step")) {
      expect((await get(`/api/flows/runs/${d.ref.run}`)).body.run.steps[d.ref.key].state).toBe("asking");
      expect((await get(`/api/flows/runs/${d.ref.run}/pick?key=${d.ref.key}`)).body.items).toHaveLength(d.count);
    }
  });
  it("serves the threads of the space, one open and one closed, and their turns", async () => {
    const list = await get("/api/threads?space=bakery");
    expect(list.status).toBe(200);
    expect(list.body.threads.map((t: { state: string }) => t.state)).toEqual(["waiting", "closed"]);
    expect(list.body.counts).toMatchObject({ waiting: 1, paused: false });
    expect((await get("/api/threads?space=bakery&state=closed")).body.threads).toHaveLength(1);
    expect((await get("/api/threads?space=default")).body.threads).toEqual([]);
    const one = await get(`/api/threads/${list.body.threads[1].id}`);
    expect(one.body.turns).toHaveLength(4);
    expect((await get("/api/threads/th-000000000000")).status).toBe(404);
  });
  it("serves the tabs a chart declares for the page of its instance, checked (alta-os-extension-0.1)", async () => {
    const charts = (await get("/api/charts?space=bakery")).body.charts as { id: string; views?: { id: string }[] }[];
    expect(charts.find(c => c.id === "marketing-machine")?.views?.map(v => v.id)).toEqual(["content", "search", "ads"]);
    expect(charts.find(c => c.id === "team-lead")?.views).toBeUndefined();
  });
  it("serves the knowledge of the space", async () => {
    // Seven documents of its agents, and the result of its closed thread.
    expect((await get("/api/spaces/bakery/documents")).body.rows).toHaveLength(8);
    expect((await get("/api/spaces/bakery/documents?thread=th-k3v9q2m7x1pa")).body.rows.map((r: { id: string }) => r.id)).toEqual(["d-20261214-t4r7nd"]);
    expect((await get("/api/spaces/bakery/documents/d-20261214-k3p9qa")).body.header.kind).toBe("marketing-machine.article");
  });
  it("gives the titles of every id the knowledge names, so that a page shows none (alta-knowledge-0.1 §9)", async () => {
    const profile = (await get("/api/spaces/bakery/profile")).body, page = (await get("/api/spaces/bakery/documents")).body;
    const one = (await get("/api/spaces/bakery/documents/d-20261214-k3p9qa")).body;
    expect(page.titles).toEqual(profile.titles);
    expect(one.titles).toEqual(profile.titles);
    const { kinds, charts, agents, blocks } = profile.titles;
    for (const k of page.choices.kinds) expect(kinds[k], k).toMatchObject({ en: expect.any(String), fr: expect.any(String) });
    for (const x of page.choices.by) if (x !== "owner" && x !== "engine") expect(charts[x], x).toBeDefined();
    for (const r of page.rows) {
      if (r.agent) expect(agents[`${r.by}/${r.agent}`], r.id).toBeDefined();
      for (const b of r.about ?? []) expect(blocks[b], b).toBeDefined();
    }
    for (const b of Object.values(profile.blocks) as { declared: string[] }[]) for (const c of b.declared) expect(charts[c], c).toBeDefined();
  });
  it("serves the install of every chart its catalog offers, so that a page to add one opens", async () => {
    const charts = (await get("/api/charts")).body.charts as { id: string; installable?: { ok: boolean } }[];
    const ids = charts.filter(c => c.installable?.ok).map(c => c.id);
    expect(ids).toContain("local-voice");
    const missing: string[] = [];
    for (const id of ids) {
      const g = (await get(`/api/game?install=${id}`)).body.game;
      const q = g.branches.flatMap((b: { quests: { uid?: string; steps: { id: string }[] }[] }) => b.quests).find((x: { uid?: string }) => x.uid === `core.${id}.install`);
      if (!q?.steps.length) missing.push(id);
    }
    expect(missing).toEqual([]);
  });
  it("changes nothing", async () => {
    expect(await post(`/api/threads/th-p7w2n5c8r4ze/stop`)).toBe(403);
    expect(await post("/api/threads/pause", { space: "bakery", paused: true })).toBe(403);
    expect(await post("/api/spaces", { id: "atelier", title: "Atelier" })).toBe(403);
    expect(await post("/api/spaces/bakery/title", { title: "Bakery" })).toBe(403);
    expect(await post("/api/spaces/bakery/remove/plan")).toBe(403);
    expect(await post("/api/decisions/later", { id: "step:wk51-bakery-seo:choose", until: "2026-12-15T09:00:00Z" })).toBe(403);
  });
});

describe("a demo server on a machine that has its own", () => {
  // The owner's own game, repairs, telemetry answer and releases, in the home the demo runs in.
  const home = mkdtempSync(join(tmpdir(), "alta-demo-own-"));
  const own: Record<string, string> = {
    ".local/share/alta/world/save.json": JSON.stringify({ v: 2, lang: "fr", log: { "core.real-quest": { n: 1, xp: 50, last: "2026-12-01T10:00:00Z" } } }),
    ".config/alta/system.toml": 'target = "maya"\nallow_repair = true\nrepair = "ask"\n',
    ".config/alta/telemetry.json": JSON.stringify({ schema: "alta.telemetry/0.1", answer: "no" }),
    ".local/state/alta/charts/alta-os/release.json": JSON.stringify({ chart: "alta-os", version: "0.1.0", folder: "/nowhere", revision: 1, space: "machine", values: { name: "a private name" }, conditions: {} }),
  };
  let demo: Running;
  const send = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(demo.base + path, { method, headers: { ...T, Origin: demo.base, "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json() };
  };
  beforeAll(async () => {
    for (const [f, text] of Object.entries(own)) { mkdirSync(dirname(join(home, f)), { recursive: true }); writeFileSync(join(home, f), text); }
    demo = await launchServer(["--demo"], { env: sandboxEnv(home), home });
  }, 20000);
  afterAll(() => demo?.stop());

  it("keeps a game of its own, and reads none of the owner's", async () => {
    expect((await send("GET", "/api/save")).body).toEqual({});
    expect((await send("POST", "/api/save", { v: 2, lang: "en" })).status).toBe(200);
    expect((await send("GET", "/api/save")).body).toEqual({ v: 2, lang: "en" });
    const history = await send("GET", "/api/charts/history?id=alta-os");
    expect(history.body).toMatchObject({ chart: "alta-os", current: null, releases: [] });
    const off = { status: 403, body: { error: "turned off", demo: true } };
    expect(await send("GET", "/api/repairs")).toEqual(off);
    expect(await send("GET", "/api/telemetry")).toEqual(off);
    expect(await send("POST", "/api/telemetry", { answer: "yes" })).toEqual(off);
    expect(await send("POST", "/api/telemetry/event", { event: "quest.completed" })).toEqual(off);
    expect(await send("POST", "/api/repairs/policy", { value: "auto" })).toEqual(off);
    for (const verb of ["grant", "revoke", "again", "pause", "resume", "seen"]) expect(await send("POST", `/api/repairs/${verb}`, { chart: "alta-os", repair: "link-runtime" }), verb).toEqual(off);
    for (const [f, text] of Object.entries(own)) expect(readFileSync(join(home, f), "utf8"), f).toBe(text);
    expect(existsSync(join(home, ".config/alta/grants.json"))).toBe(false);
  });
});

describe("the capabilities of a demo (server/lib/caps.mjs)", () => {
  it("none, whatever the flags, but in the sandbox, where every program is a fake", async () => {
    const { capsOf, CAP_NAMES } = await import("../server/lib/caps.mjs" as any);
    const on = (o: object) => CAP_NAMES.filter((n: string) => capsOf({ demo: false, sandbox: false, hosted: false, has: () => true, ...o })[n]);
    expect(on({})).toEqual(CAP_NAMES);
    expect(on({ demo: true })).toEqual([]);
    expect(on({ demo: true, hosted: true, has: () => false })).toEqual([]);
    expect(on({ demo: true, sandbox: true })).toEqual(CAP_NAMES);
    expect(on({ hosted: true, has: () => false })).toEqual(["ask", "install"]);
  });
});
