// A bundle chart (kind `bundle`, RFC 0037): a whole service in one install. Its rules (chart.bundle,
// chart.bundle-roles), its install plan (one consent, one step per member, the generated ready proofs), its expanded
// chart, and its members in the machine's document.

import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { bundleMembers, bundleProblems, bundleReady, bundleChosen } from "../core/charts/bundle";
import { installPlan, planConsent, type PlanConsent } from "../core/charts/plan";
import { expandChart } from "../core/charts/bindings";
import { chartScope } from "../core/spaces/spaces";
import { bundleMemberStates } from "../core/system/document";
import { RULES } from "../packages/sdk/src/rules";

const T = (en: string, fr = en) => ({ en, fr });
const BUNDLE = {
  schema: "alta.chart/engine", id: "sales-team-pack", version: "0.1.0", kind: "bundle",
  title: T("Sales team", "Équipe commerciale"), summary: T("A sales team in one install.", "Une équipe commerciale en une installation."),
  author: "you", license: "MIT", price: "free", origin: "alta",
  support: { platforms: [{ os: "macos" }, { os: "linux" }] }, capabilities: [], parts: [],
  requires: { charts: [{ id: "sales-lead", version: "^0.1.0" }, { id: "prospector", version: "^0.1.0" }, { id: "rev-ops", version: "^0.1.0", optional: true }] },
};
const member = (id: string, roles: Record<string, string>, requires: string[] = []) => ({ id, kind: "agent", version: "0.1.0", requires: {}, space: { roles, ...(requires.length ? { requires } : {}) } });
const OTHERS = [member("sales-lead", { lead: "boss" }), member("prospector", { prospecting: "finder" }, ["lead"]), member("rev-ops", { ops: "ops" }, ["lead"])];
const rules = (c: unknown, others?: unknown[]) => chartProblems(c, others ? { others: others as never } : {}).filter(p => p.level !== "warning").map(p => p.rule);

describe("the format", () => {
  it("a bundle with 2 to 12 members and nothing of its own passes, alone and against the catalog", () => {
    expect(rules(BUNDLE)).toEqual([]);
    expect(rules(BUNDLE, OTHERS)).toEqual([]);
    expect(chartScope(BUNDLE)).toBe("space");
  });
  it("refuses a section of its own, a capability, declared proofs, too few members, a member twice, only optional ones", () => {
    expect(rules({ ...BUNDLE, agents: [{ id: "x" }] })).toContain("chart.bundle");
    expect(rules({ ...BUNDLE, needs: { mind: {} } })).toContain("chart.bundle");
    expect(rules({ ...BUNDLE, capabilities: ["agents"] })).toContain("chart.bundle");
    expect(rules({ ...BUNDLE, proofs: { ready: [{ type: "chart", id: "sales-lead" }] } })).toContain("chart.bundle");
    expect(rules({ ...BUNDLE, requires: { charts: [{ id: "sales-lead", version: "^0.1.0" }] } })).toContain("chart.bundle");
    expect(rules({ ...BUNDLE, requires: { charts: [{ id: "sales-lead", version: "^0.1.0" }, { id: "sales-lead", version: "^0.1.0" }] } })).toContain("chart.bundle");
    expect(rules({ ...BUNDLE, requires: { charts: [{ id: "a-one", version: "^0.1.0", optional: true }, { id: "a-two", version: "^0.1.0", optional: true }] } })).toContain("chart.bundle");
  });
  it("against the catalog: a kind it cannot hold, two members of one role", () => {
    expect(bundleProblems(BUNDLE, OTHERS.slice(0, 2))).toEqual([]);   // a member it does not know: said by the server and the registry
    expect(bundleProblems(BUNDLE, [...OTHERS.slice(0, 2), { id: "rev-ops", kind: "bundle" }]).map(p => p.rule)).toContain("chart.bundle");
    expect(bundleProblems(BUNDLE, [...OTHERS.slice(0, 2), member("rev-ops", { lead: "other" })]).map(p => p.rule)).toContain("chart.bundle-roles");
    const late = bundleProblems({ ...BUNDLE, requires: { charts: [{ id: "prospector", version: "^0.1.0" }, { id: "sales-lead", version: "^0.1.0" }] } }, OTHERS);
    expect(late).toEqual([expect.objectContaining({ rule: "chart.bundle-roles", level: "warning" })]);
  });
  it("its rules are documented in the SDK", () => {
    for (const id of ["chart.bundle", "chart.bundle-roles"]) expect(RULES.some(r => r.id === id), id).toBe(true);
  });
});

describe("the members and the ready proofs", () => {
  it("lists its members in order; an optional one may be left out; the ready proofs are one chart check per member that is not optional", () => {
    expect(bundleMembers(BUNDLE).map(m => m.id)).toEqual(["sales-lead", "prospector", "rev-ops"]);
    expect(bundleChosen(BUNDLE, ["rev-ops"]).map(m => m.id)).toEqual(["sales-lead", "prospector"]);
    expect(bundleChosen(BUNDLE, ["prospector"]).map(m => m.id)).toEqual(["sales-lead", "prospector", "rev-ops"]);
    expect(bundleReady(BUNDLE)).toEqual([{ type: "chart", id: "sales-lead", version: "^0.1.0" }, { type: "chart", id: "prospector", version: "^0.1.0" }]);
    expect(expandChart(BUNDLE as unknown as Chart, {}).proofs?.ready).toEqual(bundleReady(BUNDLE));
  });
});

describe("the install plan", () => {
  const consent = (asks: string, level: "low" | "medium" | "high", online: string[] = []): PlanConsent => ({
    title: T("What this asks for"), text: T(asks), asks: { en: [asks], fr: [asks] }, risk: { level, reasons: [] }, needs: [], needLines: { en: ["Thinking with Claude"], fr: ["Réfléchir avec Claude"] },
    online: { en: online, fr: online }, repairs: { en: [], fr: [] }, mcp: { en: [], fr: [] }, knowledge: { en: [], fr: [] }, threads: { en: [], fr: [] }, personalize: { en: [], fr: [] },
  });
  const members = [
    { chart: { ...OTHERS[0], title: T("Sales lead", "Responsable commercial") } as unknown as Chart, consent: consent("1 agent: Boss", "medium", ["Claude"]) },
    { chart: { ...OTHERS[1], title: T("Prospector", "Prospecteur") } as unknown as Chart, consent: consent("1 agent: Finder", "high", ["Claude"]) },
  ];
  it("one consent that sums the members', one step per member, then the ready proofs", () => {
    const plan = installPlan(BUNDLE as unknown as Chart, { members, space: "ventes", installed: {} });
    expect(plan.install.steps.map(s => s.id)).toEqual(["consent", "member-sales-lead", "member-prospector", "member-rev-ops", "ready-1", "ready-2"]);
    expect(plan.install.steps[1]).toMatchObject({ kind: "check", title: { en: "Install Sales lead", fr: "Installer « Responsable commercial »" }, check: { type: "chart", id: "sales-lead", version: "^0.1.0", space: "ventes" }, selector: "member:sales-lead" });
    const c = planConsent(BUNDLE as unknown as Chart, { members });
    expect(c.risk.level).toBe("high");
    expect(c.online.en).toEqual(["Claude"]);
    expect(c.needLines.en).toEqual(["Thinking with Claude"]);
    expect(c.text.en).toContain("Sales team installs 3 charts");
    expect(c.text.fr).toContain("- Prospecteur : 1 agent: Finder");
    expect(plan.remove.steps).toEqual([]);
  });
  it("a member already here asks nothing; an optional member left out has no step and is said", () => {
    const plan = installPlan(BUNDLE as unknown as Chart, { members, installed: { "sales-lead": "0.1.2" }, without: ["rev-ops"] });
    expect(plan.install.steps.map(s => s.id)).toEqual(["consent", "member-sales-lead", "member-prospector", "ready-1", "ready-2"]);
    const c = planConsent(BUNDLE as unknown as Chart, { members, installed: { "sales-lead": "0.1.2" }, without: ["rev-ops"] });
    expect(c.asks.en).toEqual(["Prospector: 1 agent: Finder", "Sales lead: already here"]);
    expect(c.text.en).toContain("Left out: rev-ops.");
  });
});

describe("the machine's document", () => {
  it("says each member's instance in the bundle's space, or that it is not installed", () => {
    const rel = (chart: string, space: string) => ({ chart, space, version: "0.1.0", sync: "synced" as const, health: "healthy" as const });
    expect(bundleMemberStates(bundleMembers(BUNDLE), "ventes", [rel("sales-lead", "ventes"), rel("prospector", "default")])).toEqual([
      { chart: "sales-lead", installed: true, version: "0.1.0", sync: "synced", health: "healthy" },
      { chart: "prospector", installed: false },
      { chart: "rev-ops", optional: true, installed: false },
    ]);
  });
});
