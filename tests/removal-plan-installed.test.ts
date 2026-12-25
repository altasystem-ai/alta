// The removal plan of an installed instance is built from what its release holds (alta-chart §15): its installed chart,
// its values. A part whose `when` did not hold at install was never installed, so it has no undo step, even when the
// chart's default would turn it on (the plan `alta uninstall` prints). Temporary home, fakes (ALTA_SANDBOX=1).
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "alta-removal-plan-"));
const charts = mkdtempSync(join(tmpdir(), "alta-removal-plan-charts-"));

// morning-brief whose schedule is a mission, on by default.
const dir = join(charts, "morning-brief");
cpSync(join(ROOT, "examples/chart-agent/morning-brief"), dir, { recursive: true });
const c = JSON.parse(readFileSync(join(dir, "chart.json"), "utf8"));
c.values = { ...c.values, daily: { kind: "boolean", label: { en: "Every morning", fr: "Chaque matin" }, default: true } };
c.parts = c.parts.map((p: any) => (p.do === "automation.enable" ? { ...p, when: { value: "daily", is: [true] } } : p));
writeFileSync(join(dir, "chart.json"), JSON.stringify(c, null, 2));
const schedule = c.parts.find((p: any) => p.do === "automation.enable").id;

Object.assign(process.env, sandboxEnv(home, { ALTA_CHARTS: charts }));
const releases = await import("../server/lib/releases.mjs" as any);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const undoIds = (t: any) => t.plan.remove.steps.map((s: any) => s.id);

describe("the removal plan follows the release", () => {
  it("installed with a mission off: its part has no undo step, though the chart's default turns it on", async () => {
    // Not installed: the plan is the chart's, with its defaults.
    expect(undoIds(releases.template({ id: "morning-brief" }, mac))).toContain(`undo-${schedule}`);
    await releases.admit({ id: "morning-brief", values: { daily: false } }, mac);
    const t = releases.template({ id: "morning-brief" }, mac);
    expect(undoIds(t)).not.toContain(`undo-${schedule}`);
    expect(undoIds(t)).toContain("undo-agent");
    // The install plan offered for an upgrade still follows the values asked.
    expect(t.plan.install.steps.some((s: any) => s.id === `part-${schedule}`)).toBe(true);
  });
  it("its summary names the folder of the archive where an agent's workspace is copied, relative to the home, EN and FR", () => {
    const day = new Date().toISOString().slice(0, 10);
    const sum = releases.template({ id: "morning-brief" }, mac).plan.remove.summary;
    // morning-brief is a chart of the machine scope: its archive is alta-charts/<id>.
    expect(sum.en).toContain(`copied to the archive, in ~/.local/share/archive/${day}/alta-charts/morning-brief/, before the runtime deletes the agent`);
    expect(sum.fr).toContain(`copié aux archives, dans ~/.local/share/archive/${day}/alta-charts/morning-brief/, avant que le runtime efface l'agent`);
    expect(JSON.stringify(sum)).not.toContain(home);
  });
  it("installed with it on: its undo step is there", async () => {
    await releases.admit({ id: "morning-brief", values: { daily: true } }, mac);
    expect(undoIds(releases.template({ id: "morning-brief", values: { daily: false } }, mac))).toContain(`undo-${schedule}`);
  });
});

describe("the removal says what it leaves", () => {
  it("a part with no inverse is named as staying; a chart whose every part is undone says nothing", async () => {
    const { installPlan } = await import("../core/charts/plan");
    const summary = (id: string) => installPlan(JSON.parse(readFileSync(join(ROOT, `modules/${id}/chart.json`), "utf8")), {}).remove.summary;
    expect(summary("local-transcription").en).toContain("Stays on this machine as it was set: Transcription on this machine.");
    expect(summary("local-transcription").fr).toContain("Reste sur cette machine tel que réglé : La transcription sur cette machine.");
    expect(summary("ipad").en).not.toContain("Stays on this machine");
    expect(summary("sales").en).not.toContain("Stays on this machine");
  });
});
