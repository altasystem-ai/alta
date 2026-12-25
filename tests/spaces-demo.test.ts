// The demo machine's example space (`bakery`, "Corner Bakery"): what a server started with --demo answers on every
// route the pages of spaces read, all from content/demo (the machine's document, the queue of decisions, the threads)
// and content/demo/space (the knowledge), and every change refused. The demo files pass their checks.
// A temporary home, the fakes, the sandbox: nothing of the developer's machine is read.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ROOT, startServer, type Running } from "./helpers/server";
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
