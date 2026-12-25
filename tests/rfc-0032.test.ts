// RFC 0032: the machine's main agent holds the role lead of the space default (`main.roles` of a system chart), and a
// chart whose `space.main` names that role lends its agent to the main agent there (team-lead: the directing of the
// main agent, an option). The validators, the checks of a space, the plan, the machine's document, and the OpenClaw
// adapter giving the main agent skills and automations then taking them back, its config byte for byte the same.
// Temporary home, fakes (ALTA_SANDBOX=1).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { installPlan } from "../core/charts/plan";
import { chartMainRole, mainHolder, mainRoles, onMainAgents, onMainCheck, rolesMissing, rolesNeeded, rolesTaken } from "../core/spaces/spaces";
import { spaceRows, systemProblems } from "../core/system/document";
import { schemaFor, validateSchema } from "../packages/sdk/src/schemas";
import { sandboxEnv } from "./helpers/server";
import { readJson, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "alta-rfc-0032-"));
Object.assign(process.env, sandboxEnv(home, {}));
const R = await import("../server/runtimes/index.mjs" as any);

const read = (p: string) => readJson(join(ROOT, p));
const engine = () => read("engine/chart.json");
const teamLead = () => read("modules/team-lead/chart.json");
const marketing = () => read("modules/marketing-machine/chart.json");
const rules = (c: unknown, rule: string) => chartProblems(c as never).filter(p => p.rule === rule).map(p => `${p.field}: ${p.msg}`);

describe("the validators and the schema", () => {
  it("the machine chart gives its main agent the role lead of default; team-lead lends its director to it", () => {
    expect(mainRoles(engine())).toEqual({ default: "lead" });
    expect(chartMainRole(teamLead())).toBe("lead");
    for (const c of [engine(), teamLead()]) {
      expect(chartProblems(c).filter(p => p.level !== "warning")).toEqual([]);
      expect(validateSchema(schemaFor("alta.chart/0.2")!, writtenAt(join(ROOT, c.id === "alta-os" ? "engine" : "modules/team-lead"))).filter(e => /main|space/.test(e))).toEqual([]);
    }
  });
  it("main.roles: one entry, the space default, a role (chart.main-role)", () => {
    const at = (roles: unknown) => rules({ ...engine(), main: { ...engine().main, roles } }, "chart.main-role");
    expect(at({ default: "lead" })).toEqual([]);
    expect(at({ atelier: "lead" })[0]).toMatch(/only the space default/);
    expect(at({ default: "member" })[0]).toMatch(/never member/);
    expect(at({ default: "lead", other: "x" })[0]).toMatch(/one entry/);
    expect(at("lead")[0]).toMatch(/default/);
  });
  it("space.main names a role of the chart's own roles (chart.space)", () => {
    const c = JSON.parse(JSON.stringify(teamLead()));   // read as it stands, not as its file
    expect(rules({ ...c, space: { ...c.space, main: "boss" } }, "chart.space").join()).toMatch(/space\.main: boss: a role of this chart's space.roles/);
    expect(rules({ ...c, space: { scope: "space", main: "lead" } }, "chart.space").join()).toMatch(/space.main/);
  });
});

describe("the checks of a space with the main agent as a holder", () => {
  const holder = mainHolder([engine()], "default")!;
  it("is the machine chart's agent main, in default only", () => {
    expect(holder).toEqual({ id: "alta-os", space: { roles: { lead: "main" } } });
    expect(mainHolder([engine()], "atelier")).toBeNull();
    expect(mainHolder([teamLead()], "default")).toBeNull();
  });
  it("a member that requires lead is satisfied; a second lead is refused; team-lead goes on the main agent", () => {
    expect(rolesMissing(marketing(), [holder])).toEqual([]);
    expect(rolesMissing(marketing(), [])).toEqual(["lead"]);
    expect(rolesTaken({ id: "other", space: { roles: { lead: "boss" } } }, [holder])).toEqual([{ role: "lead", chart: "alta-os", agent: "main" }]);
    expect(rolesTaken(teamLead(), [holder])).toEqual([]);
    expect(onMainAgents(teamLead(), [holder])).toEqual(["director"]);
    expect(onMainAgents(teamLead(), [])).toEqual([]);
    // Removing team-lead (directing off) leaves the member led by the main agent.
    expect(rolesNeeded(teamLead(), [holder, teamLead(), marketing()])).toEqual([]);
  });
  it("a proof of the lent agent reads main", () => {
    expect(onMainCheck(["director"], { type: "agent", id: "director" })).toEqual({ type: "agent", id: "main" });
    expect(onMainCheck(["director"], { type: "skill", name: "x", agent: "director" })).toEqual({ type: "skill", name: "x", agent: "main" });
    expect(onMainCheck(["director"], { type: "all", of: [{ type: "agent", id: "director" }] })).toEqual({ type: "all", of: [{ type: "agent", id: "main" }] });
    expect(onMainCheck([], { type: "agent", id: "director" })).toEqual({ type: "agent", id: "director" });
  });
});

describe("the plan of team-lead on the main agent", () => {
  const plan = installPlan(teamLead() as never, { space: "default", onMain: ["director"], values: { "report-day": "monday" } });
  it("agent.create and its undo say main: true, with the main agent's words; the proofs read main", () => {
    const create = plan.install.steps.find(s => s.id === "part-agent-director") as any;
    expect(create.run).toEqual({ do: "agent.create", args: { agent: "director", chart: "team-lead", main: true } });
    expect(create.title).toEqual({ en: "Give the main agent the work of director", fr: "Donner à l'agent principal le travail de director" });
    expect(JSON.stringify(create.check)).toContain('"id":"main"');
    expect(JSON.stringify(create.check)).not.toContain('"id":"director"');
    const undo = plan.remove!.steps.find(s => s.id === "undo-agent-director") as any;
    expect(undo.run).toEqual({ do: "agent.archive", args: { agent: "director", chart: "team-lead", main: true } });
    expect(undo.title.en).toBe("Take the work of director back from the main agent");
  });
  it("in another space, the agent is created as before", () => {
    const p = installPlan(teamLead() as never, { space: "atelier", values: { "report-day": "monday" } });
    expect((p.install.steps.find(s => s.id === "part-agent-director") as any).run.args).toEqual({ agent: "director", chart: "team-lead", space: "atelier" });
  });
});

describe("the machine's document", () => {
  const rel = (chart: string, space: string) => ({ chart, space, sync: "synced" as const, health: "healthy" as const });
  const charts = [engine(), teamLead(), marketing()];
  it("default: the main agent holds lead; idle while no release lends it its work; through once team-lead does", () => {
    const off = spaceRows([{ id: "default", title: "This machine" }], [rel("alta-os", "machine"), rel("marketing-machine", "default")], charts)[0];
    expect(off.roles).toEqual({ lead: { chart: "alta-os", agent: "main" } });
    expect(off.idle).toEqual([{ chart: "marketing-machine", role: "lead" }]);
    expect(off.missing).toBeUndefined();
    const on = spaceRows([{ id: "default", title: "This machine" }], [rel("alta-os", "machine"), rel("marketing-machine", "default"), rel("team-lead", "default")], charts)[0];
    expect(on.roles).toEqual({ lead: { chart: "alta-os", agent: "main", through: "team-lead" } });
    expect(on.idle).toBeUndefined();
  });
  it("another space: team-lead's director holds lead, as before", () => {
    const row = spaceRows([{ id: "default", title: "This machine" }, { id: "atelier", title: "Atelier" }], [rel("alta-os", "machine"), rel("team-lead", "atelier")], charts)[1];
    expect(row.roles).toEqual({ lead: { chart: "team-lead", agent: "director" } });
  });
  it("the validator takes a holder main of the machine scope and refuses a stray through or idle", () => {
    const doc = JSON.parse(readFileSync(join(ROOT, "content/demo/system.demo.json"), "utf8"));
    expect(systemProblems(doc).filter(p => p.rule === "system.space")).toEqual([]);
    const bad = structuredClone(doc);
    bad.spaces[0].roles = { lead: { chart: "alta-os", agent: "main", through: "nope" } };
    bad.spaces[0].idle = [{ chart: "alta-os", role: "lead" }];
    const said = systemProblems(bad).filter(p => p.rule === "system.space").map(p => p.field);
    expect(said).toEqual(expect.arrayContaining(["spaces[0].roles.lead.through", "spaces[0].idle[0]"]));
  });
});

describe("OpenClaw: the main agent gets the work, then gives it back, its config the same", () => {
  it("skills and automations only, never agents add, set-identity or config set; then taken back", async () => {
    const skill = join(home, "chart", "skills", "lead-interview");
    mkdirSync(skill, { recursive: true });
    writeFileSync(join(skill, "SKILL.md"), "---\nname: lead-interview\n---\n# Interview\n");
    const cfg = join(home, ".fake-openclaw-config.json");
    writeFileSync(cfg, JSON.stringify({ "agents.entries.main.tools": { profile: "full" }, "agents.entries.main.identity": { name: "Altaïs" } }));
    const before = readFileSync(cfg, "utf8");
    const automation = { key: "report-monday", title: { en: "Weekly report", fr: "Rapport" }, when: { cron: "0 6 * * 1" }, text: "Write the report.", optional: false };
    const input = { chart: "team-lead", agent: "main", main: true, owner: { chart: "team-lead", revision: 1, space: "default" }, files: [], skills: [{ id: "lead-interview", dir: skill }], automations: [automation],
      step: { do: "agent.create", args: { chart: "team-lead", agent: "director", main: true } } };
    expect(await R.call("openclaw", "agent.render", input, "validate")).toEqual([]);
    const card = await R.call("openclaw", "agent.render", input, "plan");
    expect(card.title).toEqual({ en: "Give the main agent its work", fr: "Donner son travail à l'agent principal" });
    expect(card.body.en).toContain("Nothing else of it changes");
    const r = await R.call("openclaw", "agent.render", input, "apply", { log() {} });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(existsSync(join(home, ".openclaw/workspace/skills/lead-interview/SKILL.md"))).toBe(true);
    const jobs = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-cron.json"), "utf8"));
    expect(jobs().find((j: any) => j.declarationKey === "report-monday")).toMatchObject({ agentId: "main", enabled: false });
    expect(readFileSync(cfg, "utf8")).toBe(before);
    expect(readdirSync(join(home, ".openclaw")).some(n => n.startsWith("workspace-"))).toBe(false);
    // Taken back (agent.remove with main: true): the skill to the archive, the automation removed, the config untouched.
    const back = { chart: "team-lead", agent: "main", main: true, skills: ["lead-interview"], automations: ["report-monday"], step: { do: "agent.archive", args: { chart: "team-lead", agent: "director", main: true } } };
    expect((await R.call("openclaw", "agent.remove", back, "plan")).title.en).toBe("Take its work back from the main agent");
    const b = await R.call("openclaw", "agent.remove", back, "apply", { log() {} });
    expect(b.ok, JSON.stringify(b)).toBe(true);
    expect(existsSync(join(home, ".openclaw/workspace/skills/lead-interview"))).toBe(false);
    expect(b.archived?.[0]).toMatch(/skill-lead-interview\./);
    expect(jobs().some((j: any) => j.declarationKey === "report-monday")).toBe(false);
    expect(readFileSync(cfg, "utf8")).toBe(before);
  });
  it("another agent gets a plugin's skills and tools, then gives them back, and stays (alta-plugin-0.1 §8)", async () => {
    const skill = join(home, "plugin", "skills", "note");
    mkdirSync(skill, { recursive: true });
    writeFileSync(join(skill, "SKILL.md"), "---\nname: note\n---\n# Note\n");
    const host = { owner: { chart: "desk", revision: 1 }, tools: { allow: ["files.read"], deny: ["shell.run"] }, instanceAgents: ["triage"] };
    const step = (id: string) => ({ do: id, args: { chart: "notes", agent: "main-agent", host: "triage" } });
    const input = { chart: "notes", agent: "triage", host, owner: { chart: "notes", revision: 1 }, files: [], skills: [{ id: "note", dir: skill }], tools: { allow: ["mcp.notes.*"], deny: [] }, step: step("agent.create") };
    expect(await R.call("openclaw", "agent.render", input, "validate")).toEqual([]);
    const missing = await R.call("openclaw", "agent.render", input, "apply", { log() {} });
    expect([missing.ok, missing.error]).toEqual([false, "OpenClaw has no agent triage"]);
    const made = { chart: "desk", agent: "triage", owner: host.owner, files: [{ path: "SOUL.md", text: "Triage.\n" }], tools: host.tools, instanceAgents: ["triage"], step: { do: "agent.create", args: { chart: "desk", agent: "triage" } } };
    expect((await R.call("openclaw", "agent.render", made, "apply", { log() {} })).ok).toBe(true);
    const tools = () => JSON.parse(readFileSync(join(home, ".fake-openclaw-config.json"), "utf8"))["agents.entries.triage.tools"];
    const before = tools(), at = join(home, ".openclaw/workspace-triage");
    const given = await R.call("openclaw", "agent.render", input, "apply", { log() {} });
    expect(given.ok, JSON.stringify(given)).toBe(true);
    expect(tools()).toEqual({ ...before, allow: [...before.allow, "notes__*"] });
    expect(existsSync(join(at, "skills/note/SKILL.md"))).toBe(true);
    const back = await R.call("openclaw", "agent.remove", { chart: "notes", agent: "triage", host, skills: ["note"], step: step("agent.archive") }, "apply", { log() {} });
    expect(back.ok, JSON.stringify(back)).toBe(true);
    expect(tools()).toEqual(before);
    expect([existsSync(join(at, "skills/note")), existsSync(join(at, "SOUL.md"))]).toEqual([false, true]);
    // Hermes writes no agent already there: refused, and its profile never put away with the plugin.
    expect((await R.call("hermes", "agent.render", input, "validate")).join()).toContain("host: Hermes");
    expect((await R.call("hermes", "agent.remove", { chart: "notes", agent: "triage", host, step: step("agent.archive") }, "apply", { log() {} })).ok).toBe(false);
  });
  it("refuses the agent main without main: true", async () => {
    const p = await R.call("openclaw", "agent.render", { chart: "x", agent: "main", files: [], step: { do: "agent.create", args: { chart: "x", agent: "main" } } }, "validate");
    expect(p.join()).toMatch(/main is the runtime's own main agent/);
  });
});
