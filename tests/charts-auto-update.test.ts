// Automatic updates of the installed charts (docs/standards/alta-chart-extensions-0.2.md §14, "Automatic updates"): in a
// temporary home with the fakes, a chart installed at 1.0.0 whose catalog now has 1.1.0 is upgraded with its values,
// its history record says `auto`; a pinned release (updates turned off) stays; nothing is done when the catalog has no
// newer version. The chart page's "Lately" says the update was made by itself.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { leftVersion, updateDue } from "../core/charts/catalog";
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
/** A chart as its author writes it, with its engine's extension changed. */
const engine = (c: any, f: (e: any) => void) => { const e = { ...c.extensions["ai.altasystem.engine"] }; f(e); return { ...c, extensions: { ...c.extensions, "ai.altasystem.engine": e } }; };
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
  it("never the version the owner went back from, nor one below it; a version above it, yes", () => {
    expect(updateDue({ version: "1.0.0", left: "1.2.0" }, "1.2.0")).toBe(false);
    expect(updateDue({ version: "1.0.0", left: "1.2.0" }, "1.1.0")).toBe(false);
    expect(updateDue({ version: "1.0.0", left: "1.2.0" }, "1.2.1")).toBe(true);
  });
  it("the version left: the highest one, kept by every revision below it, gone once it is installed again", () => {
    expect(leftVersion({ version: "1.2.0" }, "1.1.0", "rollback")).toBe("1.2.0");
    expect(leftVersion({ version: "1.1.0", left: "1.2.0" }, "1.0.0", "rollback")).toBe("1.2.0");
    expect(leftVersion({ version: "1.0.0", left: "1.2.0" }, "1.0.0", "change")).toBe("1.2.0");
    expect(leftVersion({ version: "1.0.0", left: "1.2.0" }, "1.1.0", "upgrade")).toBe("1.2.0");
    expect(leftVersion({ version: "1.0.0", left: "1.2.0" }, "1.2.0", "upgrade")).toBeUndefined();
    expect(leftVersion({ version: "1.0.0", left: "1.2.0" }, "1.3.0", "upgrade")).toBeUndefined();
    expect(leftVersion({ version: "1.0.0" }, "1.1.0", "rollback"), "going back to a higher version leaves none").toBeUndefined();
    expect(leftVersion(null, "1.0.0", "install")).toBeUndefined();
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
    writeFileSync(f, JSON.stringify(({ ...c, version: "1.2.0", needs: { ...c.needs, channel: {} } }), null, 2));
    const [row] = await releases.updateDueCharts(mac);
    expect(row).toMatchObject({ id: "morning-brief", from: "1.1.0", to: "1.2.0", ok: false, error: "Widens" });
    expect(row.widens).toContain("need channel:inbox");
    expect(rel().version).toBe("1.1.0");
  });
  it("says that it waits, shows what it asks for, and the owner's update installs it with the release's values", async () => {
    const row = () => releases.catalog(mac).find((c: any) => c.id === "morning-brief");
    expect(row()).toMatchObject({ version: "1.2.0", installed: "1.1.0", update: "asks" });
    const p = releases.updatePlan({ id: "morning-brief" }, mac);
    expect(p).toMatchObject({ from: { version: "1.1.0", revision: 2 }, to: { version: "1.2.0" }, widens: ["need channel:inbox"] });
    expect(p.asks.en).toMatch(/morning/i);
    expect(p.asks.fr).not.toBe(p.asks.en);
    expect(p).not.toHaveProperty("refused");
    expect(rel().version, "the plan writes nothing").toBe("1.1.0");
    await expect(releases.update({ id: "morning-brief", version: "1.2.0", revision: 1 }, mac)).rejects.toMatchObject({ status: 409, body: { reason: "Stale" } });
    await expect(releases.update({ id: "morning-brief", version: "1.3.0", revision: 2 }, mac)).rejects.toMatchObject({ body: { reason: "Stale" } });
    await releases.update({ id: "morning-brief", version: "1.2.0", revision: 2 }, mac);
    expect(rel()).toMatchObject({ version: "1.2.0", revision: 3, reason: "upgrade", values: { hour: "06:45" } });
    expect(rel()).not.toHaveProperty("auto");
    expect(row()).not.toHaveProperty("update");
    expect(() => releases.updatePlan({ id: "morning-brief" }, mac)).toThrow(/up to date/);
  });
  it("the plan names what the installed version did not ask for", async () => {
    const f = join(folder, "chart.json"), c = JSON.parse(readFileSync(f, "utf8"));
    const service = { id: "extra", name: "Extra", purpose: { en: "Reads the extra feed", fr: "Lit le flux en plus" }, hosts: ["extra.example.com"], data: ["prompts"], phase: ["run"], required: false };
    writeFileSync(f, JSON.stringify(engine({ ...c, version: "1.2.1" }, e => { e.external = { ...e.external, services: [...(e.external?.services ?? []), service] }; }), null, 2));
    const p = releases.updatePlan({ id: "morning-brief" }, mac);
    expect(p.widens).toContain("service extra");
    expect(p.adds.en.some((l: string) => l.includes("Extra"))).toBe(true);
    expect(p.adds.fr.some((l: string) => l.includes("Lit le flux en plus"))).toBe(true);
    writeFileSync(f, JSON.stringify(c, null, 2));
  });
});

describe("an upgrade to a version that dropped a value", () => {
  it("leaves the dropped value behind, by the owner's upgrade as by itself; a key no release holds is still refused", async () => {
    const f = join(folder, "chart.json"), c = JSON.parse(readFileSync(f, "utf8"));
    const extra = { type: "boolean", ask: { en: "A weekend edition", fr: "Une édition du week-end" }, default: false };
    writeFileSync(f, JSON.stringify({ ...c, questions: { ...c.questions, weekend: extra } }, null, 2));
    await releases.admit({ id: "morning-brief", values: { ...rel().values, weekend: true } }, mac);
    expect(rel()).toMatchObject({ version: "1.2.0", values: { weekend: true } });
    writeFileSync(f, JSON.stringify({ ...c, version: "1.3.0" }, null, 2));
    // What a client sends for an upgrade: the release's values, as they are.
    expect(releases.template({ id: "morning-brief", values: rel().values }, mac).values).not.toHaveProperty("weekend");
    await releases.admit({ id: "morning-brief", values: rel().values }, mac);
    expect(rel().version).toBe("1.3.0");
    expect(rel().values).not.toHaveProperty("weekend");
    expect(rel().values.hour).toBe("06:45");
    await expect(releases.admit({ id: "morning-brief", values: { ...rel().values, nope: 1 } }, mac)).rejects.toMatchObject({ status: 400 });
  });
});

describe("after a rollback", () => {
  it("the version left does not come back by itself; a newer one does, or the owner's update", async () => {
    const row = () => releases.catalog(mac).find((c: any) => c.id === "morning-brief");
    const start = rel().version;
    setVersion("2.0.0");
    expect(await releases.updateDueCharts(mac)).toMatchObject([{ to: "2.0.0", ok: true }]);
    await releases.rollback({ id: "morning-brief" }, mac);
    expect(rel()).toMatchObject({ version: start, reason: "rollback", left: "2.0.0" });
    expect(await releases.updateDueCharts(mac)).toEqual([]);
    expect(rel().version).toBe(start);
    expect(row()).toMatchObject({ version: "2.0.0", installed: start, update: "left" });
    // Turning the updates off and on again is no choice of a version.
    releases.pin("morning-brief", "a test");
    expect(row()).toMatchObject({ update: "pinned" });
    releases.unpin("morning-brief");
    expect(await releases.updateDueCharts(mac)).toEqual([]);
    // The owner's own update.
    await releases.update({ id: "morning-brief", version: "2.0.0", revision: rel().revision }, mac);
    expect(rel().version).toBe("2.0.0");
    expect(rel()).not.toHaveProperty("left");
    // Left again, then a newer version.
    await releases.rollback({ id: "morning-brief" }, mac);
    setVersion("2.0.1");
    expect(row()).toMatchObject({ update: "due" });
    expect(await releases.updateDueCharts(mac)).toMatchObject([{ from: start, to: "2.0.1", ok: true }]);
    expect(rel()).not.toHaveProperty("left");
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
