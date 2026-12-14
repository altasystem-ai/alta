// Automatic updates of the installed charts (docs/standards/alta-chart-0.1.md §14, "Automatic updates"): in a
// temporary home with the fakes, a chart installed at 1.0.0 whose catalog now has 1.1.0 is upgraded with its values,
// its history record says `auto`; a pinned release (updates turned off) stays; nothing is done when the catalog has no
// newer version. The chart page's "Lately" says the update was made by itself.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { updateDue } from "../core/charts/catalog";
import { chartDetailOf } from "../packages/ui-core/src/flows/charts";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "alta-auto-update-"));
const charts = join(home, "charts"), folder = join(charts, "morning-brief");
cpSync(join(ROOT, "examples/chart-agent/morning-brief"), folder, { recursive: true });
Object.assign(process.env, sandboxEnv(home, { ALTA_CHARTS: charts }));
const releases = await import("../server/lib/releases.mjs" as any);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const setVersion = (v: string) => { const f = join(folder, "chart.json"); const c = JSON.parse(readFileSync(f, "utf8")); writeFileSync(f, JSON.stringify({ ...c, version: v }, null, 2)); };
const rel = () => JSON.parse(readFileSync(join(home, ".local/state/alta/charts/morning-brief/release.json"), "utf8"));

describe("updateDue (pure)", () => {
  it("a newer version, a release neither pinned nor being removed", () => {
    expect(updateDue({ version: "1.0.0" }, "1.1.0")).toBe(true);
    expect(updateDue({ version: "1.1.0" }, "1.1.0")).toBe(false);
    expect(updateDue({ version: "1.1.0" }, "1.0.0")).toBe(false);
    expect(updateDue({ version: "1.0.0", pinned: true }, "1.1.0")).toBe(false);
    expect(updateDue({ version: "1.0.0", removing: true }, "1.1.0")).toBe(false);
    expect(updateDue(null, "1.1.0")).toBe(false);
    expect(updateDue({ version: "1.0.0" }, undefined)).toBe(false);
  });
});

describe("updateDueCharts", () => {
  it("upgrades a release behind the catalog with its values, and leaves a pinned one", async () => {
    setVersion("1.0.0");
    await releases.admit({ id: "morning-brief", values: { hour: "06:45" } }, mac);
    expect(await releases.updateDueCharts(mac)).toEqual([]);
    setVersion("1.1.0");
    releases.pin("morning-brief", "Automatic updates turned off on the chart's page");
    expect(await releases.updateDueCharts(mac)).toEqual([]);
    expect(rel().version).toBe("1.0.0");
    releases.unpin("morning-brief");
    expect(await releases.updateDueCharts(mac)).toEqual([{ id: "morning-brief", from: "1.0.0", to: "1.1.0", ok: true }]);
    expect(rel()).toMatchObject({ version: "1.1.0", revision: 2, reason: "upgrade", auto: true, values: { hour: "06:45" } });
    expect(releases.history("morning-brief").at(-1)).toMatchObject({ revision: 2, reason: "upgrade", auto: true });
    expect(await releases.updateDueCharts(mac)).toEqual([]);
  });
  it("never updates in the background a version that asks for more (a widening): it waits for the owner", async () => {
    const f = join(folder, "chart.json"), c = JSON.parse(readFileSync(f, "utf8"));
    writeFileSync(f, JSON.stringify({ ...c, version: "1.2.0", capabilities: [...c.capabilities, "setup"] }, null, 2));
    const [row] = await releases.updateDueCharts(mac);
    expect(row).toMatchObject({ id: "morning-brief", from: "1.1.0", to: "1.2.0", ok: false, error: "Widens" });
    expect(row.widens).toContain("capability setup");
    expect(rel().version).toBe("1.1.0");
  });
});

describe("the chart page", () => {
  it("says an update was made by itself, and its switch is on unless pinned", () => {
    const row = { id: "x", version: "1.1.0", kind: "agent", title: { en: "X", fr: "X" }, installed: "1.1.0" } as never;
    const history = [
      { chart: "x", revision: 1, version: "1.0.0", digest: "", valuesDigest: "", date: "2026-12-01T10:00:00Z", reason: "install" as const },
      { chart: "x", revision: 2, version: "1.1.0", digest: "", valuesDigest: "", date: "2026-12-02T10:00:00Z", reason: "upgrade" as const, auto: true as const },
    ];
    const d = chartDetailOf(row, null, history);
    expect(d.lately[0]).toMatchObject({ kind: "upgrade", version: "1.1.0", auto: true });
    expect(d.pinned).toBeUndefined();
  });
});
