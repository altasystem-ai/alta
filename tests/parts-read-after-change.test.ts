// A new revision of a release starts with no condition: its parts are read at once (server/charts/guard.mjs readPartsNow),
// not at the guard's next round. On 2026-12-21 a chart whose setting changed said "Unknown" for minutes.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME!;
Object.assign(process.env, env);
const DIR = join(HOME, ".local/state/alta/charts/briefing"), FILE = join(DIR, "release.json");
const conditions = () => JSON.parse(readFileSync(FILE, "utf8")).conditions as Record<string, { state: string }>;
const release = (c: Record<string, unknown> = {}) => {
  mkdirSync(DIR, { recursive: true });
  const folder = join(ROOT, "modules/briefing"), version = chartAt(join(folder, "chart.json")).version;
  writeFileSync(FILE, JSON.stringify({ chart: "briefing", version, revision: 2, digest: "x", values: { "delivery-target": "ipad" }, installedAt: "2026-12-21T15:00:00Z", conditions: c, folder, render: {} }));
};

describe("the parts of a new revision", () => {
  let guard: { readPartsNow(id: string, scope: string, o: { check: (c: unknown) => unknown }): Promise<boolean>; statePath(): string };
  beforeAll(async () => { guard = await import("../server/charts/guard.mjs" as string); });
  beforeEach(() => release());

  it("Ready when every check passes; the guard's own state is not written", async () => {
    expect(await guard.readPartsNow("briefing", "machine", { check: () => ({ status: "pass" }) })).toBe(true);
    expect(conditions()["part-install"]?.state).toBe("Ready");
    expect(existsSync(guard.statePath())).toBe(false);
  });
  it("nothing written when a check fails, cannot be read or throws", async () => {
    for (const check of [() => ({ status: "fail" }), () => ({ status: "unverifiable" }), () => { throw new Error("no"); }])
      expect(await guard.readPartsNow("briefing", "machine", { check })).toBe(false);
    expect(conditions()).toEqual({});
  });
  it("a condition the run engine wrote stands, before the reading or during it", async () => {
    release({ "part-install": { state: "Running", since: "2026-12-21T15:00:00Z" } });
    await guard.readPartsNow("briefing", "machine", { check: () => ({ status: "pass" }) });
    expect(conditions()["part-install"].state).toBe("Running");
    release();
    await guard.readPartsNow("briefing", "machine", { check: () => { release({ "part-install": { state: "Failed", since: "2026-12-21T15:00:00Z" } }); return { status: "pass" }; } });
    expect(conditions()["part-install"].state).toBe("Failed");
  });
  it("a chart that is not installed: nothing", async () => {
    expect(await guard.readPartsNow("ipad", "machine", { check: () => ({ status: "pass" }) })).toBe(false);
  });
});
