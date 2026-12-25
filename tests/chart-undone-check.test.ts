// chart { id, undone }: the proof of a step of a chart's removal (alta-chart-extensions-0.2 §15, runs-routes-checks). The release
// being removed notes each step whose run ended well; the check reads that note and nothing else.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { checkProblems } from "../core/steps/checks";
import { installPlan } from "../core/charts/plan";
import { chartAt } from "./helpers/charts";

const home = mkdtempSync(join(tmpdir(), "alta-undone-"));
afterAll(() => rmSync(home, { recursive: true, force: true }));
const write = (rec: Record<string, unknown>) => {
  const dir = join(home, ".local/state/alta/charts/demo-chart");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: "demo-chart", version: "1.0.0", ...rec }));
};

describe("chart { id, undone }", () => {
  it("passes only for a step the release being removed notes as run", async () => {
    const { default: chart } = await import("../server/checks/chart.mjs");
    const k = { type: "chart", id: "demo-chart", undone: "undo-writer" };
    write({});
    expect((await chart(k, { home })).status).toBe("fail");
    write({ removing: true, undone: { "undo-other": "2026-12-14T10:00:00Z" } });
    expect((await chart(k, { home })).status).toBe("fail");
    // A note on a release that is not being removed proves nothing.
    write({ undone: { "undo-writer": "2026-12-14T10:00:00Z" } });
    expect((await chart(k, { home })).status).toBe("fail");
    write({ removing: true, undone: { "undo-writer": "2026-12-14T10:00:00Z" } });
    const r = await chart(k, { home });
    expect(r.status).toBe("pass");
    expect(r.detail).not.toContain("2026");
    expect((await chart({ type: "chart", id: "demo-chart", undone: "writer" }, { home })).status).toBe("unverifiable");
  });

  it("is refused with a value, a need or a version, or with an id that is not a removal step", () => {
    expect(checkProblems("c", { type: "chart", id: "demo-chart", undone: "undo-writer" })).toEqual([]);
    for (const bad of [{ undone: "writer" }, { undone: "undo-writer", value: "name" }, { undone: "undo-writer", need: "mind" }, { undone: "undo-writer", version: "^1" }])
      expect(checkProblems("c", { type: "chart", id: "demo-chart", ...bad }).join(" ")).toContain("undone");
  });

  it("every step of a removal plan carries it", () => {
    const chart = chartAt(join(__dirname, "../modules/team-lead/chart.json"));
    const plan = installPlan(chart, { space: "atelier" });
    expect(plan.remove.steps.length).toBeGreaterThan(0);
    for (const s of plan.remove.steps) expect(s.check).toEqual({ type: "chart", id: "team-lead", undone: s.id, space: "atelier" });
  });
});
