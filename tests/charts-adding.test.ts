// A chart being added (alta-chart §14, "Before the agreement"): its answers are kept, and nothing is installed before
// the owner confirms. On 2026-12-24, closing the add of Briefs after its first question left it listed as added, with
// its parts "Missing".
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const home = mkdtempSync(join(tmpdir(), "alta-adding-"));
const host = { os: "macos", arch: "arm64", version: "15.0", mode: "local", has: [] };
const at = (chart: string, file: string) => join(home, ".local/state/alta/charts", chart, file);
type Any = any; // eslint-disable-line
let R: Any, L: Any, check: Any;

beforeAll(async () => {
  vi.stubEnv("HOME", home); vi.stubEnv("ALTA_SANDBOX", "1"); vi.resetModules();
  R = await import("../server/lib/releases.mjs"); L = await import("../server/lib/charts.mjs");
  check = (await import("../server/checks/chart.mjs")).default;
});
afterAll(() => { vi.unstubAllEnvs(); rmSync(home, { recursive: true, force: true }); });

const steps = async () => {
  const x = R.catalogInstall("remarkable", host) ;
  const { installPlan } = await import("../core/charts/plan");
  return x && installPlan(x.chart, x.options).install.steps;
};

describe("a chart being added", () => {
  it("keeps the answers and installs nothing", async () => {
    expect(await R.consent({ id: "briefing", adding: true }, host)).toMatchObject({ written: false, adding: true });
    expect(await R.answer({ id: "briefing", value: "delivery-target", answer: "ipad" }, host)).toMatchObject({ ok: true, adding: true });
    expect(existsSync(at("briefing", "release.json"))).toBe(false);
    expect(L.instances()).toEqual([]);
    expect(R.installed()).toEqual({});
    expect(R.catalog(host).find((c: Any) => c.id === "briefing").installed).toBeUndefined();
    expect(R.isAdding("briefing")).toBe(true);
  });
  it("its own steps read the answers kept; anyone else's proof says it is not installed", async () => {
    const plan = R.catalogInstall("briefing", host);
    expect(plan.options.values["delivery-target"]).toBe("ipad");
    expect((await check({ id: "briefing", adding: true }, { home })).status).toBe("pass");
    expect((await check({ id: "briefing", value: "delivery-target", adding: true }, { home })).status).toBe("pass");
    expect((await check({ id: "briefing", value: "morning-time", adding: true }, { home })).status).toBe("pass");
    // A question the answers leave out has none.
    expect((await check({ id: "briefing", value: "audio", adding: true }, { home })).status).toBe("fail");
    expect((await check({ id: "briefing" }, { home })).status).toBe("fail");
  });
  it("an answer its rules refuse is refused", async () => {
    await expect(R.answer({ id: "briefing", value: "delivery-target", answer: "paper" }, host)).rejects.toMatchObject({ status: 400 });
    await expect(R.answer({ id: "remarkable", value: "x", answer: "y" }, host)).rejects.toMatchObject({ status: 409 });
  });
  it("only the steps of an install not agreed to carry `adding`", async () => {
    expect((await steps())!.some((s: Any) => s.check?.adding)).toBe(false);
    await R.consent({ id: "remarkable", adding: true }, host);
    expect((await steps())!.find((s: Any) => s.id === "consent")!.check).toEqual({ type: "chart", id: "remarkable", adding: true });
  });
  it("opened again, the answers stay; confirmed, they are the release's first revision", async () => {
    await R.consent({ id: "briefing", adding: true }, host);
    expect(await R.consent({ id: "briefing" }, host)).toMatchObject({ written: true, revision: 1 });
    expect(JSON.parse(readFileSync(at("briefing", "release.json"), "utf8"))).toMatchObject({ revision: 1, reason: "install", values: { "delivery-target": "ipad" } });
    expect(existsSync(at("briefing", "adding.json"))).toBe(false);
    expect(L.instances()).toEqual([{ scope: "machine", id: "briefing" }]);
    expect(await R.consent({ id: "briefing", adding: true }, host)).toMatchObject({ written: false, revision: 1 });
  });
  it("a chart of kind system is agreed to as its setup opens", async () => {
    await R.consent({ id: "alta-os", adding: true }, host);
    expect(existsSync(at("alta-os", "release.json"))).toBe(true);
  });
});
