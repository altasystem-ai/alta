// A skill of a chart that belongs to a mission (alta-chart §9, "A skill can belong to a value"): a skill `{ slug, path,
// when }` is given to its agents only while its value holds. The validator checks the condition, the step of
// agent.create checks only the skills that hold, the RenderInput carries only those, and a value changed later writes
// the agent again. Temporary home, fakes (ALTA_SANDBOX=1); never the real setup.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agentSkills, chartProblems } from "../core/charts/chart";
import { agentSkillChecks } from "../core/charts/plan";
import { schemaFor, validateSchema } from "../packages/sdk/src/schemas";
import { sandboxEnv } from "./helpers/server";
import { chartAt, writeShape, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "alta-skill-when-"));
const charts = mkdtempSync(join(tmpdir(), "alta-skill-when-charts-"));

/** morning-brief with two skills of its own: `tea` always, `walks` only while the boolean value `walking` is on. */
function chart(): any {
  const c = chartAt(join(ROOT, "examples/chart-agent/morning-brief/chart.json"));
  c.values = { ...c.values, walking: { kind: "boolean", label: { en: "Walks", fr: "Marches" }, default: false } };
  c.skills = [{ slug: "tea", path: "skills/tea" }, { slug: "walks", path: "skills/walks", when: { value: "walking", is: [true] } }];
  c.agents[0].skills = ["tea", "walks"];
  return c;
}
const dir = join(charts, "morning-brief");
cpSync(join(ROOT, "examples/chart-agent/morning-brief"), dir, { recursive: true });
writeShape(dir, chart());
for (const s of ["tea", "walks"]) { mkdirSync(join(dir, "skills", s), { recursive: true }); writeFileSync(join(dir, "skills", s, "SKILL.md"), `---\nname: ${s}\n---\n# ${s}\n`); }

Object.assign(process.env, sandboxEnv(home, { ALTA_CHARTS: charts }));
const releases = await import("../server/lib/releases.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const when = (c: unknown) => chartProblems(c as never).filter(p => p.rule === "chart.when").map(p => `${p.field}: ${p.msg}`);

describe("the format", () => {
  it("a skill of its own may carry a when on a value; the validator and the schema take it, as a plugin with a when", () => {
    expect(chartProblems(chart()).filter(p => (p.severity ?? "error") === "error")).toEqual([]);
    expect(validateSchema(schemaFor("alta.chart/0.2")!, writtenAt(dir))).toEqual([]);
  });
  it("refuses a when on an unknown value, and a when on a pinned skill", () => {
    const c = chart();
    c.skills[1].when = { value: "running", is: [true] };
    expect(when(c).some(x => x.startsWith("skills[1].when:"))).toBe(true);
    const d = chart();
    d.skills.push({ ref: "@someone/naps", version: "1.0.0", sha256: "0".repeat(64), when: { value: "walking", is: [true] } });
    expect(when(d)).toContain("skills[2].when: a pinned skill is installed by a part skill.install: write the when on that part");
  });
});

describe("a skill whose when does not hold is not wanted", () => {
  it("agentSkills and the check of agent.create follow the values", () => {
    const c = chart(), part = c.parts.find((p: any) => p.do === "agent.create"), id = c.agents[0].id;
    expect(agentSkills(c, id, { walking: false })).toEqual(["tea"]);
    expect(agentSkills(c, id, { walking: true })).toEqual(["tea", "walks"]);
    expect(agentSkillChecks(c, part, { walking: false })).toEqual([{ type: "skill", name: "tea", agent: id }]);
    expect(agentSkillChecks(c, part, { walking: true })).toEqual([{ type: "skill", name: "tea", agent: id }, { type: "skill", name: "walks", agent: id }]);
  });

  it("installed with the value off: the RenderInput gives only the skills that hold; turning it on writes the agent again", async () => {
    await releases.admit({ id: "morning-brief", values: { walking: false } }, mac);
    expect(renderInput({ chart: "morning-brief", agent: "brief" }).skills.map((s: any) => s.id)).toEqual(["tea"]);
    // The same values: nothing to write again. The value turned on: the agent is written again, with the skill.
    expect(releases.template({ id: "morning-brief", values: { walking: false } }, mac).rewrite).toEqual([]);
    expect(releases.template({ id: "morning-brief", values: { walking: true } }, mac).rewrite).toEqual(["part-agent-brief"]);
    await releases.admit({ id: "morning-brief", values: { walking: true } }, mac);
    expect(renderInput({ chart: "morning-brief", agent: "brief" }).skills.map((s: any) => s.id)).toEqual(["tea", "walks"]);
    // Turned off again: the agent is written again without it.
    expect(releases.template({ id: "morning-brief", values: { walking: false } }, mac).rewrite).toEqual(["part-agent-brief"]);
  });

  it("marketing-machine: each mission's skill holds only while its mission is on", () => {
    const c = chartAt(join(ROOT, "modules/marketing-machine/chart.json"));
    const agent = c.agents[0].id;
    const off = Object.fromEntries(Object.entries(c.values).filter(([, v]: any) => v.kind === "boolean").map(([k]) => [k, false]));
    expect(agentSkills(c, agent, { ...off, "seo-audit": true })).toEqual(["seo-audit"]);
    expect(agentSkills(c, agent, off)).toEqual([]);
  });
});
