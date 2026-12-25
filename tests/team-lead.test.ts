// The chart team-lead (modules/team-lead): the director of a space. It passes alta lint with no warning, its install
// plan and its consent say what it does, its flows are valid and start on what the contract says, and the ids the
// other charts of a space rely on (the contract between the lead and its members) cannot drift.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { installPlan, planConsent, planProblems } from "../core/charts/plan";
import { outwardAnswerers } from "../core/charts/threads";
import { chartScope } from "../core/spaces/spaces";
import { checkFlow, flowWarnings } from "../core/flows/flow";
import { readChartFolder } from "../packages/sdk/src/node";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const DIR = join(ROOT, "modules/team-lead");
const chart = (): any => chartAt(join(DIR, "chart.json"));
const flow = (id: string): any => JSON.parse(readFileSync(join(DIR, "flows", id, "flow.json"), "utf8"));
const filesOf = (dir: string, at = ""): string[] => readdirSync(join(dir, at), { withFileTypes: true })
  .flatMap(e => (e.isDirectory() ? filesOf(dir, join(at, e.name)) : [join(at, e.name)]));
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/** The contract between the lead and the members of a space: what a member chart may rely on. */
const CONTRACT = {
  id: "team-lead", kind: "agent", category: "work", scope: "space", roles: { lead: "director" },
  agent: "director",
  blocks: ["offer", "audience", "positioning", "goals", "voice", "material"],
  kinds: ["weekly-report", "decision-note", "handover"],
  events: ["brief.completed", "report.requested", "report.sent"],
  requestedFacts: ["week"],
};

describe("team-lead passes alta lint", () => {
  it("no error and no warning, with its files", () => {
    expect(chartProblems(chart(), { files: readChartFolder(DIR), folder: "team-lead" } as never)).toEqual([]);
  });
  it("is installed in a space, and its director answers threads with no outward tool", () => {
    const c = chart();
    expect(chartScope(c)).toBe("space");
    expect(outwardAnswerers(c)).toEqual([]);
    const allow = c.agents[0].permissions.tools.allow;
    for (const t of ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose", "thread.open", "thread.read", "mcp.alta.event_emit"]) expect(allow).toContain(t);
    for (const t of ["channel.send", "web.fetch", "web.search", "web.browse", "shell.run"]) expect(allow).not.toContain(t);
    expect(Object.keys(c.needs).sort()).toEqual(["channel", "mind"]);
    expect(c.mcp).toBeUndefined();
    expect(c.external).toBeUndefined();
  });
});

describe("the contract with the members of a space", () => {
  const c = chart();
  it("id, kind, category, scope and role", () => {
    expect(c.id).toBe(CONTRACT.id);
    expect(c.kind).toBe(CONTRACT.kind);
    expect(c.categories).toEqual([CONTRACT.category]);
    expect(c.space).toEqual({ scope: CONTRACT.scope, roles: CONTRACT.roles, main: "lead" });
    expect(c.agents.map((a: any) => a.id)).toEqual([CONTRACT.agent]);
  });
  it("the six space blocks, each with a title, a hint and a question in English and French", () => {
    expect(c.knowledge.blocks.map((b: any) => b.id)).toEqual(CONTRACT.blocks);
    for (const b of c.knowledge.blocks) {
      expect(b.scope, b.id).toBe("space");
      for (const k of ["title", "hint", "ask"]) { expect(b[k].en, `${b.id}.${k}`).toBeTruthy(); expect(b[k].fr, `${b.id}.${k}`).toBeTruthy(); }
    }
    expect(c.knowledge.reads).toBeUndefined();
  });
  it("the kinds of documents it writes", () => {
    expect(c.knowledge.writes.map((k: any) => k.kind)).toEqual(CONTRACT.kinds);
  });
  it("threads: opens with any member, answers any member, takes no task", () => {
    const t = c.agents[0].threads;
    expect(t.open).toEqual([{ role: "member" }]);
    expect(t.answer).toEqual([{ role: "member" }]);
    expect(t.tasks).toBeUndefined();
  });
  it("the events of the contract, with the facts a member's flow reads", () => {
    const names = c.events.map((e: any) => e.name);
    for (const n of CONTRACT.events) expect(names).toContain(n);
    expect(c.events.find((e: any) => e.name === "report.requested").needs).toEqual(CONTRACT.requestedFacts);
  });
  it("the weekly report waits for the members' own documents: it starts on report.requested, after a fixed time, and reads kinds ending in .week", () => {
    const f = flow("weekly-report");
    expect(f.on).toEqual([{ event: "chart.team-lead.report.requested", inputs: { week: { from: "week" } }, quiet: "2h" }]);
    expect(f.steps[0].emits).toEqual([{ event: "chart.team-lead.report.sent", data: { week: { from: "week" } } }]);
    expect(readFileSync(join(DIR, "plugins/workspace-lead/skills/lead-weekly-report/SKILL.md"), "utf8")).toContain("`.week`");
  });
});

describe("the flows", () => {
  for (const id of ["weekly-report", "ask-owner"]) it(`${id} is valid, with no warning`, () => {
    const f = flow(id);
    const env = { files: filesOf(join(DIR, "flows", id)), agents: chart().agents.map((a: any) => a.id) };
    expect(checkFlow(f, env)).toEqual([]);
    expect(flowWarnings(f, env)).toEqual([]);
    expect(f.chart).toBe("team-lead");
  });
  it("ask-owner asks the owner in the queue of decisions (a person's text step), once a day at most, then keeps a decision note", () => {
    const f = flow("ask-owner");
    expect(f.on[0]).toMatchObject({ event: "chart.team-lead.decision.needed", inputs: { question: { from: "file" } }, limit: { runs: 1, per: "24h", over: "drop" } });
    expect(f.steps.map((s: any) => [s.id, s.by, s.ask])).toEqual([["answer", "human", "text"], ["record", "agent", undefined]]);
    expect(f.steps[1].tools).toContain("knowledge.write");
    expect(chart().events.find((e: any) => e.name === "decision.needed").needs).toEqual(["file"]);
  });
  it("no text the director is given tells it to send a message to the owner by itself", () => {
    const texts = filesOf(DIR).filter(p => p.endsWith(".md") && p !== "README.md").map(p => readFileSync(join(DIR, p), "utf8")).join("\n");
    expect(texts).not.toMatch(/channel\.send|channel_send/);
  });
});

describe("the install plan and the consent", () => {
  it("installs the director, the one automation of the chosen day, and the two flows", () => {
    const ids = (values?: Record<string, string>) => (installPlan(chart(), values ? { values } : {}) as any).install.steps.map((s: any) => s.id);
    const monday = ids();
    expect(planProblems(installPlan(chart()))).toEqual([]);
    for (const id of ["part-agent-director", "value-report-day", "part-auto-report-monday", "part-weekly-report", "part-ask-owner"]) expect(monday).toContain(id);
    expect(monday.filter((s: string) => s.startsWith("part-auto-report-"))).toEqual(["part-auto-report-monday"]);
    expect(ids({ "report-day": "friday" }).filter((s: string) => s.startsWith("part-auto-report-"))).toEqual(["part-auto-report-friday"]);
  });
  it("one automation per day, each the same message, at 06:00 owner's time, only on its day", () => {
    const c = chart();
    expect(c.automations.map((a: any) => a.key)).toEqual(DAYS.map(d => `report-${d}`));
    for (const [i, a] of c.automations.entries()) {
      expect(a.schedule).toEqual({ cron: `0 6 * * ${(i + 1) % 7}`, tz: "owner" });
      expect(a.when).toEqual({ value: "report-day", is: [DAYS[i]] });
    }
    const texts = new Set(DAYS.map(d => readFileSync(join(DIR, `automations/report-${d}.message.md`), "utf8")));
    expect(texts.size).toBe(1);
    expect([...texts][0]).toContain("report.requested");
  });
  it("the consent says what it reads, proposes and writes, and whom it talks to, in English and French", () => {
    const k = planConsent(chart());
    expect(k.knowledge.en).toContain("Can propose: Offer, Audience, Positioning, Goals, Voice and rules, Material. Only the owner confirms.");
    expect(k.knowledge.fr).toContain("Peut proposer : Offre, Cible, Positionnement, Objectifs, Style et règles, Matière. Seul le propriétaire confirme.");
    expect(k.knowledge.en).toContain("Writes documents: Weekly report, Decision note, Work handed over.");
    expect(k.threads.en).toEqual(["Ada:", "- Can ask for work from: the members of the space.", "- Can be asked by: the members of the space.", "- Can open up to 6 threads a day, 8 turns each."]);
    expect(k.threads.fr[1]).toBe("- Peut demander du travail à : les membres de l'espace.");
  });
});
