import { describe, expect, it } from "vitest";
// @ts-expect-error a plain .mjs script
import { staleCharts } from "../scripts/ci/check-chart-versions.mjs";

describe("a chart of modules/ that changes carries a new version", () => {
  const v: Record<string, Record<string, string>> = { base: { briefing: "0.2.0", google: "0.3.1" }, head: { briefing: "0.2.0", google: "0.3.2", fresh: "0.1.0" } };
  const at = (rev: string, id: string) => v[rev][id];
  it("names a chart changed with the same version", () => {
    expect(staleCharts(["modules/briefing/sunrise.py", "modules/google/chart.json", "modules/fresh/chart.json", "README.md"], at, "base", "head"))
      .toEqual([{ id: "briefing", version: "0.2.0" }]);
  });
  it("passes when nothing under modules/ changed", () => {
    expect(staleCharts(["server/lib/charts.mjs"], at, "base", "head")).toEqual([]);
  });
});
