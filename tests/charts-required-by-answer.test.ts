// A chart required for one answer only (alta-chart §7, `requires.charts[].when`): the briefs sent to a reMarkable
// bring its connector, those sent to an iPad the iPad's. On 2026-12-21, Brief connected the reMarkable by itself and
// the Sources page listed none.
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkChart, type Chart } from "../core/charts/chart";
import { connectsOf } from "../core/charts/connects";
import { listingOf, usesOf } from "../core/charts/listing";
import { installPlan } from "../core/charts/plan";
import { requiredCharts } from "../core/charts/requires";
import { connectionRows, type ConnRelease } from "../core/system/connections";
import { answeredRequires, chartGuideOf, setupUses } from "../packages/ui-core/src/flows/charts";
import { nextOf, questionsOf, rowsOf } from "../packages/ui-core/src/flows/screens";
import type { JourneyView } from "../packages/ui-core/src/flows/journey";

const ROOT = join(import.meta.dirname, "..");
const chart = (id: string) => JSON.parse(readFileSync(join(ROOT, "modules", id, "chart.json"), "utf8")) as Chart;
const brief = chart("briefing"), tablet = chart("remarkable"), ipad = chart("ipad");
const charts = { remarkable: tablet, ipad };

describe("requires.charts[].when", () => {
  it("holds for the value chosen, or its default", () => {
    expect(requiredCharts(brief).map(r => r.id)).toEqual(["alta-os", "remarkable"]);
    expect(requiredCharts(brief, { "delivery-target": "ipad" }).map(r => r.id)).toEqual(["alta-os", "ipad"]);
  });

  it("the plan asks for that chart right after the answer, before any part", () => {
    const steps = (v: string, installed = {}) => installPlan(brief, { values: { "delivery-target": v }, installed: { "alta-os": "0.9.4", "local-voice": "0.1.5", ...installed } }).install.steps.map(s => s.id);
    const a = steps("ipad");
    expect(a.filter(x => x.startsWith("requires-"))).toEqual(["requires-ipad"]);
    expect(a.indexOf("requires-ipad")).toBe(a.indexOf("value-delivery-target") + 1);
    expect(a.indexOf("requires-ipad")).toBeLessThan(a.indexOf("part-install"));
    expect(steps("remarkable").filter(x => x.startsWith("requires-"))).toEqual(["requires-remarkable"]);
    expect(steps("remarkable", { remarkable: "0.3.4" }).filter(x => x.startsWith("requires-"))).toEqual([]);
  });

  it("lint: a value of the chart, with its answers", () => {
    const w = (when: unknown) => checkChart({ ...brief, requires: { charts: [{ id: "ipad", version: ">=0.1.0", when }] } } as never).filter(p => p.startsWith("requires")).map(p => `${/\((.+)\)$/.exec(p)?.[1]} ${p.split(": ")[0]}`);
    expect(w({ value: "delivery-target", is: ["ipad"] })).toEqual([]);
    expect(w({ value: "delivery-target", is: ["paper"] })).toEqual(["chart.when requires.charts[0].when"]);
    expect(w({ value: "nothing", is: ["ipad"] })).toEqual(["chart.when requires.charts[0].when"]);
    expect(w({ need: "mind" })).toEqual(["chart.when requires.charts[0].when"]);
  });

  it("the catalog row says which answer asks for it", () => {
    const when = { value: "delivery-target", is: ["ipad"] };
    expect(listingOf(brief).comesWith.find(x => x.id === "ipad")).toEqual({ id: "ipad", when });
    expect(usesOf(brief, { charts }).find(u => "chart" in u && u.chart === "ipad")).toMatchObject({ connects: "source", connected: false, when });
  });

  it("every chart of the repo that signs in to a source's account requires that source for the same answer", () => {
    const all = readdirSync(join(ROOT, "modules")).filter(id => existsSync(join(ROOT, "modules", id, "chart.json"))).map(chart);
    const key = (s: { use: string; args?: Record<string, unknown> }) => (s.use === "signin.cli" ? `${s.use} ${String(s.args?.tool)}` : "");
    const sources = all.filter(c => connectsOf(c)?.kind === "source");
    const missing = all.filter(c => !connectsOf(c)).flatMap(c => Object.values(c.signins ?? {}).flatMap(s => sources
      .filter(o => key(s as never) && Object.values(o.signins ?? {}).some(x => key(x as never) === key(s as never)))
      .filter(o => !(c.requires?.charts ?? []).some(r => r.id === o.id && JSON.stringify(r.when) === JSON.stringify(s.when))).map(o => `${c.id} → ${o.id}`)));
    expect(missing).toEqual([]);
  });
});

describe("the Sources page", () => {
  const rel = (c: Chart, values = {}): ConnRelease => ({ chart: c.id, space: "machine", ...(connectsOf(c) ? { connects: connectsOf(c) } : {}), requires: requiredCharts(c, values).map(r => r.id), health: "healthy" });
  const catalog = [tablet, ipad].map(c => ({ id: c.id, title: c.title as never, connects: connectsOf(c)! }));
  const sources = (target: string, source: Chart) => connectionRows({ releases: [rel(brief, { "delivery-target": target }), rel(source)], catalog, spaces: [] }).filter(r => r.chart).map(r => [r.chart, r.status, r.usedBy]);
  it("lists the source that came with the chart, connected and used by it, for each answer", () => {
    expect(sources("remarkable", tablet)).toEqual([["remarkable", "connected", ["machine/briefing"]], ["ipad", "available", []]]);
    expect(sources("ipad", ipad)).toEqual([["ipad", "connected", ["machine/briefing"]], ["remarkable", "available", []]]);
  });
});

describe("the drawer that adds the chart", () => {
  const catalog = [brief, tablet, ipad].map(c => ({ id: c.id, title: c.title, ...listingOf(c, undefined, {}, { charts }), values: c.values, signins: Object.entries(c.signins ?? {}).map(([id, s]) => ({ id, use: s.use, ...(s.when ? { when: s.when } : {}) })) })) as never[];
  const ids = ["remarkable", "ipad", "briefing"];
  const quests = ids.map(id => ({ uid: `core.${id}.install`, steps: installPlan({ briefing: brief, remarkable: tablet, ipad }[id]!, { installed: { "alta-os": "0.9.4" } }).install.steps }));
  const guide = chartGuideOf({ game: { branches: [{ quests }] } }, ids, catalog) as { screens: Parameters<typeof rowsOf>[0] };
  const view = { steps: quests.flatMap((q, i) => q.steps.map(s => ({ beat: ids[i], step: s.id, kind: s.id.startsWith("signin-") ? "signin" : "value", state: "todo", def: s }))) } as unknown as JourneyView;
  const with_ = (target: string) => ({ "briefing/value-delivery-target": target });

  it("knows both before the answer is given", () => expect(answeredRequires(catalog, "briefing").map(r => r.id)).toEqual(["remarkable", "ipad", "local-voice", "email"]));
  it("installs the source of the answer only, and connects the tablet once", () => {
    const rows = (target: string) => rowsOf(guide.screens, view, with_(target)).flatMap(r => r.row.steps);
    expect(rows("remarkable")).toContain("remarkable/part-install");
    expect(rows("remarkable").filter(s => /signin-remarkable/.test(s))).toEqual(["briefing/signin-remarkable"]);
    expect(rows("ipad")).toContain("ipad/part-install");
    expect(rows("ipad").some(s => /remarkable/.test(s))).toBe(false);
  });
  it("the install never enters the chart of the other answer, not even its consent", () => {
    const first = (target: string) => nextOf(guide.screens, view, rowsOf(guide.screens, view, with_(target)), with_(target))?.beat;
    expect(first("remarkable")).toBe("remarkable");
    expect(first("ipad")).toBe("ipad");
    expect(questionsOf(guide.screens, view, undefined, with_("ipad")).every(q => q.asks.every(a => !a.ask.step.startsWith("remarkable/")))).toBe(true);
  });
  it("what it uses says the answer that asks for it", () =>
    expect(setupUses(catalog[0], catalog).find(u => u.key === "chart:ipad")?.when).toEqual({ step: "briefing/value-delivery-target", is: ["ipad"] }));
});

// A chart an answer brings may require another one: it comes with that answer too, never with the others.
describe("the drawer, for an answer whose chart requires another (the briefs by email, through Google)", () => {
  const email = chart("email"), google = chart("google");
  const target = brief.values!["delivery-target"];
  const mailed = { ...brief,
    values: { ...brief.values, "delivery-target": { ...target, choices: [...target.choices!, { id: "email", label: { en: "Email", fr: "Email" } }] } },
    requires: { ...brief.requires, charts: [...brief.requires!.charts!, { id: "email", version: ">=0.1.0", when: { value: "delivery-target", is: ["email"] } }] } } as Chart;
  const all: Record<string, Chart> = { remarkable: tablet, ipad, google, email, briefing: mailed };
  const catalog = Object.values(all).map(c => ({ id: c.id, title: c.title, ...listingOf(c, undefined, {}, { charts: all }), values: c.values, signins: Object.entries(c.signins ?? {}).map(([id, s]) => ({ id, use: s.use, ...(s.when ? { when: s.when } : {}) })) })) as never[];
  const asked = answeredRequires(catalog, "briefing"), ids = [...asked.map(r => r.id).filter(id => all[id]), "briefing"];
  const quests = ids.map(id => ({ uid: `core.${id}.install`, steps: installPlan(all[id], { installed: { "alta-os": "0.9.4" } }).install.steps }));
  const guide = chartGuideOf({ game: { branches: [{ quests }] } }, ids, catalog) as { screens: Parameters<typeof rowsOf>[0] };
  const view = { steps: quests.flatMap((q, i) => q.steps.map(s => ({ beat: ids[i], step: s.id, kind: s.id.startsWith("signin-") ? "signin" : "value", state: "todo", def: s }))) } as unknown as JourneyView;
  const with_ = (t: string) => ({ "briefing/value-delivery-target": t });
  const rows = (t: string) => rowsOf(guide.screens, view, with_(t)).flatMap(r => r.row.steps);
  const asks = (t: string) => questionsOf(guide.screens, view, undefined, with_(t)).flatMap(q => q.asks.map(a => a.ask.step));

  it("Google comes with the email, before it", () => expect(asked.filter(r => ["google", "email"].includes(r.id))).toEqual([
    { id: "google", when: { value: "delivery-target", is: ["email"] } }, { id: "email", when: { value: "delivery-target", is: ["email"] } }]));
  it("by email: Google, the permission to send, the module, and the address asked", () => {
    expect(rows("email")).toEqual(expect.arrayContaining(["google/part-install", "google/signin-google", "email/part-install", "email/signin-send", "briefing/part-install"]));
    expect(asks("email")).toContain("email/value-address");
  });
  it("on a tablet: neither Google nor an address", () => {
    for (const t of ["remarkable", "ipad"]) {
      expect(rows(t).filter(s => /^(google|email)\//.test(s))).toEqual([]);
      expect(asks(t).filter(s => /^(google|email)\//.test(s))).toEqual([]);
    }
  });
});
