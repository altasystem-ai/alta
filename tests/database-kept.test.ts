// The Postgres an installed chart keeps its data in stays its provider when the machine is read while that Postgres is
// stopped or says nothing (RFC 0015): an update is planned and its steps run with it, never with a new, empty one.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { installPlan } from "../core/charts/plan";
import { chartAt } from "./helpers/charts";
import { bind, hostHolding } from "../core/charts/needs";

const home = mkdtempSync(join(tmpdir(), "alta-database-kept-"));
Object.assign(process.env, sandboxEnv(home));
const R = await import("../server/lib/releases.mjs" as any);
const { describeHost } = await import("../server/lib/mode.mjs" as any);

const engine = join(import.meta.dirname, "..", "engine"), chart = chartAt(join(engine, "chart.json"));
const holds = (found: string[]) => writeFileSync(join(home, ".fake-host-found.json"), JSON.stringify({ found }));
const release = (bindings: object) => {
  const d = join(home, ".local/state/alta/charts/alta-os");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.0.1", revision: 3, digest: "x", values: { agent: "openclaw", name: "Nova", slug: "nova", "display-name": "Nova", language: "English", timezone: "Europe/Paris" }, bindings, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: engine, render: {} }));
};
/** The arguments the memory's step would run with. */
const memoryArgs = () => {
  const f = R.fromChart("alta-os", describeHost()), found: any[] = [];
  const walk = (x: any) => { if (x && typeof x === "object") { if (x.do === "setup.alta-apply" && x.args?.part === "memory") found.push(x.args); Object.values(x).forEach(walk); } };
  walk(installPlan(f.chart, f.options));
  return found;
};
const BOUND = { mind: "claude", channel: "telegram", embeddings: "ollama", rerank: "memory-order", database: "postgres-existing", alert: "telegram" };

describe("a Postgres that does not answer when the machine is read", () => {
  beforeEach(() => { release(BOUND); holds([]); });
  it("the steps of the installed chart still name it", () => {
    expect(memoryArgs()).toEqual([expect.objectContaining({ database: "existing" })]);
    holds(["postgres"]);
    expect(memoryArgs()).toEqual([expect.objectContaining({ database: "existing" })]);
  });
  it("the plan of an update is not refused for it, and keeps it", () => {
    const p = R.updatePlan({ id: "alta-os" }, describeHost());
    expect(p.to.version).toBe(chart.version);
    expect(p.refused).toBeUndefined();
    expect(p.asks.en).toContain("Data kept in the Postgres already on this machine");
  });
  it("a machine where none was ever chosen gets a dedicated one", () => {
    const host = describeHost();
    expect(hostHolding(host, { database: "postgres-own" })).toBe(host);
    expect(bind(chart, {}, host).database).toMatchObject({ provider: "postgres-own", candidates: ["postgres-own"] });
  });
});
