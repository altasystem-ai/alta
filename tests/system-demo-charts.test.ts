// In demo, every chart of the demo system document (content/demo/system.demo.json, served by GET /api/system) is in
// the demo catalogue served by GET /api/charts: the Company System view shows a chart's title from the catalogue, and
// a chart missing there would show as a bare id.
// A temporary home, the fakes, the sandbox; no chart folder but the repository's own (ALTA_CHARTS empty).
import { rmSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startServer, type Running } from "./helpers/server";

const H = { "X-Alta-Token": "test-token" };
let demo: Running;
beforeAll(async () => { demo = await startServer([], { ALTA_CHARTS: "" }); }, 20000);
afterAll(async () => { await demo?.stop(); rmSync(demo?.home ?? "", { recursive: true, force: true }); });

describe("the demo system document and the demo catalogue", () => {
  it("names only charts of the demo catalogue", async () => {
    const system = await (await fetch(demo.base + "/api/system", { headers: H })).json();
    const { charts } = await (await fetch(demo.base + "/api/charts", { headers: H })).json();
    const catalogue = new Set((charts as { id: string }[]).map(c => c.id));
    const named = [...system.releases, ...system.todo].map((x: { chart: string }) => x.chart);
    expect(system.releases.length).toBeGreaterThan(0);
    expect(named.filter(id => !catalogue.has(id))).toEqual([]);
  });
});
