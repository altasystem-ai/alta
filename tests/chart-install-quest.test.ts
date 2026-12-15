// A guide plays the install of any chart of the catalog (alta-onboarding-0.3, "A chart's install"): GET
// /api/game?install=<chart> serves its generated install quest (`core.<chart>.install`) before any release, its consent
// first; the consent writes revision 1, and the same quest is then served from the release. In a temporary home with
// the fakes.
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { installQuestChart } from "../core/quests/from-chart";
import { checkOnboarding } from "../core/onboarding/onboarding";
import { guideInstalls } from "../packages/ui-core/src/index";

const ROOT = join(import.meta.dirname, "..");

describe("the install quest of a chart of the catalog, on ask", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const game = async (q = "") => (await (await fetch(`${base}/api/game${q}`, { headers: H })).json());
  const quest = (g: any, uid: string) => g.game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === uid);

  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("not served unless asked; asked: consent first, then the chart's steps; an unknown id is left out", async () => {
    expect(quest(await game(), "core.teaser-editor.install")).toBeUndefined();
    const g = await game("?install=teaser-editor,nope-chart,Bad_Id");
    const q = quest(g, "core.teaser-editor.install");
    expect(q?.steps[0]).toMatchObject({ id: "consent", check: { type: "chart", id: "teaser-editor" } });
    expect(q.steps.length).toBeGreaterThan(1);
    expect(quest(g, "core.nope-chart.install")).toBeUndefined();
  });

  it("the consent writes the release; the same quest is then served from it, asked or not", async () => {
    const r = await fetch(`${base}/api/charts/consent`, { method: "POST", headers: H, body: JSON.stringify({ id: "teaser-editor" }) });
    expect(r.status).toBe(200);
    const g = await game("?install=teaser-editor");
    expect(quest(g, "core.teaser-editor.install")?.steps[0].id).toBe("consent");
    expect(quest(await game(), "core.teaser-editor.install")).toBeDefined();
  });
});

describe("a guide names it, the lint and the client read it", () => {
  it("core.<chart>.install names the chart; anything else names none", () => {
    expect(installQuestChart("core.briefing.install")).toBe("briefing");
    for (const x of ["core.wake", "x.briefing.install", "core.Brief.install", 7]) expect(installQuestChart(x)).toBeUndefined();
  });
  it("the client asks for the charts its beats play", () => {
    expect(guideInstalls({ beats: [{ quest: "core.wake" }, { quest: "core.briefing.install" }, { quest: "core.briefing.install" }] })).toEqual(["briefing"]);
  });
  it("lint: accepted for a chart the lint knows (0.3), refused otherwise", () => {
    const guide = (v: string) => ({ schema: `alta.onboarding/${v}`, beats: [{ id: "b", kind: "quest", quest: "core.briefing.install" }] });
    const charts = [{ id: "briefing" }] as never;
    expect(checkOnboarding(guide("0.3"), new Set(), undefined, { charts })).not.toContain("b: unknown quest core.briefing.install");
    expect(checkOnboarding(guide("0.3"), new Set(), undefined, {})).toContain("b: unknown quest core.briefing.install");
    expect(checkOnboarding(guide("0.2"), new Set(), undefined, { charts })).toContain("b: unknown quest core.briefing.install");
  });
});
