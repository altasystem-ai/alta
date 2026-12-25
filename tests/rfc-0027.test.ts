// RFC 0027: an agent of a chart gets the chart's own skills its entry lists (`agents[].skills`): the validator checks
// the slugs, the server adds them to the RenderInput ({ id, dir }), the OpenClaw adapter copies them into the agent's
// workspace, and a new revision whose skills changed writes the agent again. Temporary home, fakes (ALTA_SANDBOX=1).
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { schemaFor, validateSchema } from "../packages/sdk/src/schemas";
import { sandboxEnv } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "alta-rfc-0027-"));
Object.assign(process.env, sandboxEnv(home, {}));
const R = await import("../server/runtimes/index.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);
const state = join(home, ".local/state/alta");

/** A copy of the example morning-brief whose agent gets two skills of its own. */
function chartFolder(): string {
  const dir = join(mkdtempSync(join(tmpdir(), "alta-rfc-0027-chart-")), "morning-brief");
  cpSync(join(ROOT, "examples/chart-agent/morning-brief"), dir, { recursive: true });
  const c = JSON.parse(readFileSync(join(dir, "chart.json"), "utf8"));
  c.skills = [{ slug: "tea", path: "skills/tea" }, { slug: "walks", path: "skills/walks" }];
  c.agents[0].skills = ["tea", "walks"];
  writeFileSync(join(dir, "chart.json"), JSON.stringify(c, null, 2));
  for (const s of ["tea", "walks"]) { mkdirSync(join(dir, "skills", s, "notes"), { recursive: true }); writeFileSync(join(dir, "skills", s, "SKILL.md"), `---\nname: ${s}\n---\n# ${s}\n`); writeFileSync(join(dir, "skills", s, "notes", "one.md"), "a note\n"); }
  return dir;
}
const brief = (): any => JSON.parse(readFileSync(join(ROOT, "examples/chart-agent/morning-brief/chart.json"), "utf8"));
const agentRules = (c: unknown) => chartProblems(c as never).filter(p => p.rule === "chart.agent").map(p => `${p.field}: ${p.msg}`);

describe("the validator and the schema", () => {
  it("an agent lists the chart's own skills by slug", () => {
    const c = { ...brief(), skills: [{ slug: "tea", path: "skills/tea" }] };
    c.agents = [{ ...c.agents[0], skills: ["tea"] }];
    expect(agentRules(c)).toEqual([]);
    expect(validateSchema(schemaFor("alta.chart/0.2")!, c)).toEqual([]);
  });
  it("refuses a slug the chart does not ship, a hub skill, and a slug listed twice", () => {
    const c = { ...brief(), skills: [{ slug: "tea", path: "skills/tea" }, { ref: "@someone/walks", version: "1.0.0", sha256: "0".repeat(64) }] };
    c.agents = [{ ...c.agents[0], skills: ["tea", "walks", "coffee", "tea"] }];
    const p = agentRules(c);
    expect(p.some(x => x.startsWith("agents[0].skills[1]: walks is not a skill of this chart"))).toBe(true);
    expect(p.some(x => x.startsWith("agents[0].skills[2]: coffee is not a skill of this chart"))).toBe(true);
    expect(p).toContain("agents[0].skills[3]: tea is listed twice");
    expect(agentRules({ ...c, agents: [{ ...c.agents[0], skills: "tea" }] })).toContain("agents[0].skills: a list of the slugs of the chart's own skills");
  });
});

describe("a skill of the chart is given to an agent (chart.skill-unlisted)", () => {
  const unlisted = (c: unknown) => chartProblems(c as never).filter(p => p.rule === "chart.skill-unlisted");
  it("refuses a skill of a chart with agents that no agent lists and no part installs; says where to list it", () => {
    const c = { ...brief(), skills: [{ slug: "tea", path: "skills/tea" }, { slug: "walks", path: "skills/walks" }] };
    c.agents = [{ ...c.agents[0], skills: ["tea"] }];
    const p = unlisted(c);
    expect(p.map(x => [x.field, x.severity ?? "error"])).toEqual([["skills[1]", "error"]]);
    expect(p[0].msg).toBe(`walks is given to no agent: list it in the skills of the agent that uses it (agents[].skills), such as "skills": ["walks"] in ${c.agents[0].id}`);
    // Listed: nothing to say. A hub skill is a part's (skill.install), never an agent's list.
    expect(unlisted({ ...c, agents: [{ ...c.agents[0], skills: ["tea", "walks"] }] })).toEqual([]);
    expect(unlisted({ ...c, skills: [{ ref: "@someone/walks", version: "1.0.0", sha256: "0".repeat(64) }], agents: [{ ...c.agents[0], skills: undefined }] })).toEqual([]);
  });
  it("a module's skills are installed by the engine's modules part; a chart without agents is not concerned", () => {
    const c = { ...brief(), skills: [{ slug: "tea", path: "skills/tea" }], parts: [...brief().parts, { id: "install", do: "workflow.install", args: { id: "briefing" }, proof: [{ type: "module", id: "briefing" }] }] };
    expect(unlisted(c)).toEqual([]);
    expect(unlisted({ ...brief(), agents: undefined, skills: [{ slug: "tea", path: "skills/tea" }] })).toEqual([]);
  });
  it("every chart of modules/ gives its skills", async () => {
    const { readdirSync } = await import("node:fs");
    for (const id of readdirSync(join(ROOT, "modules"))) {
      const f = join(ROOT, "modules", id, "chart.json");
      if (!existsSync(f)) continue;
      expect(unlisted(JSON.parse(readFileSync(f, "utf8"))).map(p => p.msg), id).toEqual([]);
    }
  });
});

describe("the step that creates the agent is proven only when the agent has its skills", () => {
  it("its check adds skill { name, agent } for each skill the agent lists, by its runtime name in a space", async () => {
    const { agentSkillChecks } = await import("../core/charts/plan");
    const { runtimeCheck } = await import("../core/spaces/spaces");
    const c = { ...brief(), skills: [{ slug: "tea", path: "skills/tea" }, { slug: "walks", path: "skills/walks" }] };
    c.agents = [{ ...c.agents[0], skills: ["tea", "walks"] }];
    const part = c.parts.find((p: any) => p.do === "agent.create");
    const id = c.agents[0].id;
    expect(agentSkillChecks(c, part)).toEqual([{ type: "skill", name: "tea", agent: id }, { type: "skill", name: "walks", agent: id }]);
    // A skill its proofs already check is not added twice; another executor adds none.
    expect(agentSkillChecks(c, { ...part, proof: [...part.proof, { type: "skill", name: "tea", agent: id }] })).toEqual([{ type: "skill", name: "walks", agent: id }]);
    expect(agentSkillChecks(c, { do: "flow.add", args: { flow: "x" } } as never)).toEqual([]);
    expect(runtimeCheck("atelier", { type: "skill", name: "tea", agent: id })).toEqual({ type: "skill", name: "tea", agent: `atelier--${id}` });
    expect(runtimeCheck("default", { type: "skill", name: "tea", agent: id })).toEqual({ type: "skill", name: "tea", agent: id });
  });
});

describe("agent.create gives the agent its skills", () => {
  const folder = chartFolder();
  mkdirSync(join(state, "charts", "morning-brief"), { recursive: true });
  writeFileSync(join(state, "charts", "morning-brief", "release.json"), JSON.stringify({ chart: "morning-brief", version: "0.4.0", digest: "0".repeat(64), values: {}, installedAt: "2026-12-01T00:00:00Z", conditions: {}, folder }));

  it("the RenderInput carries each skill as { id, dir }, the folder of the installed chart", () => {
    const i = renderInput({ chart: "morning-brief", agent: "brief" });
    expect(i.skills).toEqual([{ id: "tea", dir: join(folder, "skills/tea") }, { id: "walks", dir: join(folder, "skills/walks") }]);
  });
  it("OpenClaw: the card counts them, the apply copies them into <workspace>/skills/<id>/, links left out", async () => {
    symlinkSync("/etc/hosts", join(folder, "skills", "tea", "hosts"));
    const i = renderInput({ chart: "morning-brief", agent: "brief" });
    const card = await R.call("openclaw", "agent.render", i, "plan");
    expect(card.body.en).toMatch(/^Its 3 text files and 2 skills go into its own folder/);
    expect(card.body.fr).toMatch(/^Ses 3 fichiers texte et 2 compétences/);
    const r = await R.call("openclaw", "agent.render", i, "apply", { log() {} });
    expect(r.ok).toBe(true);
    const ws = join(home, ".openclaw", "workspace-brief");
    expect(readFileSync(join(ws, "skills", "tea", "SKILL.md"), "utf8")).toMatch(/# tea/);
    expect(existsSync(join(ws, "skills", "walks", "notes", "one.md"))).toBe(true);
    expect(existsSync(join(ws, "skills", "tea", "hosts"))).toBe(false);
  });
});
