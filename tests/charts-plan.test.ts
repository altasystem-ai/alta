// The install plan of a chart (core/charts/plan.ts, alta-chart §15): the protocol's own output, made of steps and
// validated by the protocol's own step rules (`planProblems`, checkStep). It knows nothing of quests: the game renders
// it as quests (core/quests/from-chart.ts), with the same steps and ids.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Chart } from "../core/charts/chart";
import { checkChart } from "../core/charts/chart";
import { installPlan, planConsent, planProblems } from "../core/charts/plan";
import { isGeneratedStepId } from "../core/charts/plan-ids";
import { REF_HOSTS } from "../core/platform/platform";
import { chartToQuests, planToQuests } from "../core/quests/from-chart";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const chartOf = (p: string) => chartAt(join(ROOT, p, "chart.json")) as Chart;
/** Every chart folder of the repository that passes `alta lint` (the folders a catalog offers, and the examples). */
const folders = (): string[] => {
  const out: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (existsSync(join(ROOT, dir, "chart.json"))) out.push(dir);
    if (depth === 0) return;
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules") walk(`${dir}/${e.name}`, depth - 1);
  };
  for (const top of ["engine", "agents", "modules", "runtimes", "examples"]) walk(top, 2);
  return out.filter(p => !checkChart(chartOf(p)).length);
};

describe("installPlan", () => {
  const all = folders();
  it("reads the charts of the repository", () => expect(all.length).toBeGreaterThan(5));
  // The values a chart asks with no default, answered as the owner would (a step that runs with a value's answer is
  // complete once the value is answered: its value step comes first).
  const VALUES: Record<string, Record<string, unknown>> = { engine: { name: "Nova", slug: "ana", "display-name": "Ana" }, "examples/chart-team/studio": { folder: "~/Drafts" } };
  for (const p of all) it(`${p}: every step passes the step rules, on every reference host`, () => {
    const c = chartOf(p);
    for (const host of [undefined, REF_HOSTS.local, REF_HOSTS["hosted-free"]]) {
      const plan = installPlan(c, { host, values: VALUES[p], rollback: { from: "0.0.1" } });
      expect(planProblems(plan)).toEqual([]);
      expect(plan.install.steps.every(s => isGeneratedStepId(s.id) && typeof s.selector === "string")).toBe(true);
    }
  });

  it("is made of steps only: no quest uid, act, giver or reward, and the same steps the game's quests show", () => {
    const c = chartOf("examples/chart-agent/morning-brief");
    const plan = installPlan(c, { rollback: { from: "0.9.0" } });
    expect(Object.keys(plan).sort()).toEqual(["chart", "install", "remove", "rollback", "summary", "title", "version"]);
    expect(JSON.stringify(plan)).not.toMatch(/"(uid|act|giver|reward|branch)"/);
    expect(plan.install.steps[0]).toMatchObject({ id: "consent", kind: "choice", selector: "consent" });
    expect(plan.rollback!.steps[0]).toMatchObject({ id: "consent", title: { en: "Go back to this version" } });
    expect(plan.remove.steps.every(s => s.id.startsWith("undo-"))).toBe(true);
    // The game's quests are the plan, wrapped: same steps, same order, same words.
    const f = chartToQuests(c, { removing: true, rollback: { from: "0.9.0" } });
    expect(f).toEqual(planToQuests(plan, { removing: true }));
    expect(f.quests.map(q => q.uid)).toEqual([`core.${c.id}.install`, `core.${c.id}.rollback`, `core.${c.id}.remove`]);
    expect(f.quests[0].steps).toEqual(plan.install.steps);
    expect(f.quests[0].title).toEqual(plan.install.title);
  });

  it("gives its consent as data: the words of the consent step, its risk, needs and online services", () => {
    const c = chartOf("examples/chart-agent/morning-brief");
    const consent = planConsent(c);
    const step = installPlan(c).install.steps[0];
    expect(consent.title).toEqual(step.title);
    expect(consent.text).toEqual(step.hint);
    expect(consent.risk.level).toMatch(/^(low|medium|high)$/);
    expect(Array.isArray(consent.needs)).toBe(true);
    expect(Array.isArray(consent.online.en)).toBe(true);
  });

  it("says a step that breaks the step rules, under its section", () => {
    const plan = installPlan(chartOf("examples/chart-agent/morning-brief"));
    const bad = { ...plan, install: { ...plan.install, steps: [...plan.install.steps, { id: "part-x", kind: "action", title: { en: "x", fr: "x" }, run: { do: "nope" } } as never, plan.install.steps[0]] } };
    expect(planProblems(bad)).toEqual([
      "morning-brief.install/part-x: run.do nope is not an executor",
      "morning-brief.install/consent: step id twice",
    ]);
  });
});
