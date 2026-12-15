// Alta OS's extension of a chart (core/os/extension.ts, docs/standards/alta-os-extension-0.1.md): the tabs of the page of
// an instance. Its validator against the chart (kinds, flows, values it declares), its texts and counts, an unknown
// kind of section, what `osViewsOf` serves (nothing for a chart whose extension breaks a rule), the SDK's rules, schema
// and pages for it, and the charts of the repository that carry it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { extensionProblems } from "../core/charts/extensions";
import { OS_EXTENSION, osProblems, osViewsOf } from "../core/os/extension";
import { explain, ruleInfo, SCHEMAS, validateSchema } from "../packages/sdk/src/index";

const ROOT = join(import.meta.dirname, "..");
const T = (en: string, fr = en) => ({ en, fr });

/** A chart with what the views may name: two kinds it writes, two flows, two values. */
const base = (views: unknown, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: "studio", flows: ["flows/notes", "flows/review"],
  knowledge: { writes: [{ kind: "note", title: T("Note") }, { kind: "report", title: T("Report") }] },
  values: { day: { kind: "string", label: T("Day") }, paused: { kind: "boolean", label: T("Paused") } },
  extensions: { "alta.os": { views } },
  ...extra,
});
const good = () => [{
  id: "notes", title: T("Notes", "Notes"), lead: T("The notes of the week.", "Les notes de la semaine."),
  sections: [
    { kind: "documents", title: T("Written", "Écrites"), kinds: ["note", "report"] },
    { kind: "flows", title: T("Work", "Travail"), flows: ["notes"] },
    { kind: "decisions", title: T("To decide", "À décider"), flows: ["notes", "review"] },
    { kind: "values", title: T("Settings", "Réglages"), values: ["day"] },
  ],
}];
const problemsOf = (views: unknown, extra: Record<string, unknown> = {}) => {
  const c = base(views, extra);
  return osProblems((c.extensions as Record<string, Record<string, unknown>>)["alta.os"], c);
};
const rules = (views: unknown, extra?: Record<string, unknown>) => problemsOf(views, extra).map(p => p.rule);

describe("the extension alta.os", () => {
  it("accepts views that name what the chart declares, and serves them", () => {
    expect(problemsOf(good())).toEqual([]);
    expect(osViewsOf(base(good()))?.map(v => v.id)).toEqual(["notes"]);
    // Through the registry: a chart that carries it is read, not left out as unknown.
    expect(extensionProblems(base(good()), { known: [OS_EXTENSION] })).toEqual([]);
  });

  it("refuses an id the chart does not declare: a kind, a flow, a value", () => {
    const v = good();
    v[0].sections[0] = { kind: "documents", title: T("W"), kinds: ["article"] };
    v[0].sections[1] = { kind: "flows", title: T("W"), flows: ["blog"] };
    v[0].sections[3] = { kind: "values", title: T("W"), values: ["budget"] };
    const p = problemsOf(v);
    expect(p.map(x => x.rule)).toEqual(["os.kind", "os.flow", "os.value"]);
    expect(p[0].field).toBe('extensions["alta.os"].views[0].sections[0].kinds');
    expect(p[1].msg).toContain("notes, review");
    // A chart that declares no flow says so.
    expect(problemsOf(good(), { flows: undefined }).map(x => x.msg).filter(m => m.includes("declares none"))).toHaveLength(3);
  });

  it("refuses an unknown kind of section, and a key its kind does not take", () => {
    const v = good();
    (v[0].sections as unknown[]).push({ kind: "html", title: T("Free"), html: "<b>x</b>" });
    v[0].sections[1] = { kind: "flows", title: T("W"), flows: ["notes"], url: "https://x" } as never;
    expect(rules(v)).toEqual(["os.section", "os.section"]);
    expect(problemsOf(v)[1].msg).toContain("html is not a kind of section");
  });

  it("checks the texts: both languages, not empty, not too long", () => {
    const v = good();
    v[0].title = { en: "Notes" } as never;
    v[0].lead = T("x".repeat(241), "court");
    v[0].sections[0].title = { en: "W", fr: "" };
    expect(rules(v)).toEqual(["os.text", "os.text", "os.text"]);
    expect(problemsOf(v)[1].field).toBe('extensions["alta.os"].views[0].lead.en');
  });

  it("checks the counts, the ids and the keys", () => {
    expect(rules([])).toEqual(["os.extension"]);
    expect(rules(Array.from({ length: 7 }, (_, i) => ({ ...good()[0], id: `v${i}` })))).toEqual(["os.extension"]);
    expect(rules([good()[0], good()[0]])).toEqual(["os.view"]);
    expect(rules([{ ...good()[0], id: "Notes" }])).toEqual(["os.view"]);
    expect(rules([{ ...good()[0], sections: [] }])).toEqual(["os.view"]);
    expect(rules([{ ...good()[0], icon: "x" }])).toEqual(["os.view"]);
    expect(rules([{ ...good()[0], sections: [{ kind: "flows", title: T("W"), flows: ["notes", "notes"] }] }])).toEqual(["os.section"]);
    expect(rules([{ ...good()[0], sections: [{ kind: "flows", title: T("W"), flows: [] }] }])).toEqual(["os.section"]);
    const c = base(good());
    (c.extensions as Record<string, Record<string, unknown>>)["alta.os"].tabs = [];
    expect(osProblems((c.extensions as Record<string, Record<string, unknown>>)["alta.os"], c).map(p => p.rule)).toEqual(["os.extension"]);
  });

  it("serves nothing for a chart whose extension breaks a rule, or that has none", () => {
    const v = good();
    v[0].sections[1] = { kind: "flows", title: T("W"), flows: ["blog"] };
    expect(osViewsOf(base(v))).toBeUndefined();
    expect(osViewsOf({ id: "x" })).toBeUndefined();
    expect(osViewsOf(null)).toBeUndefined();
  });

  it("is known to the SDK: rules with a fix and a page, located in the chart, and a schema", () => {
    for (const id of ["os.extension", "os.view", "os.text", "os.section", "os.kind", "os.flow", "os.value"]) {
      const r = ruleInfo(id);
      expect(r?.fix, id).toBeTruthy();
      expect(r?.space).toBe("protocol");
    }
    const c = base([{ ...good()[0], sections: [{ kind: "values", title: T("W"), values: ["budget"] }] }]);
    const [p] = explain("chart", [`extensions["alta.os"].views[0].sections[0].values: budget is not one of its values (values) (os.value)`], c);
    expect(p).toMatchObject({ rule: "os.value", guide: "docs/standards/alta-os-extension-0.1.md", field: 'extensions["alta.os"].views[0].sections[0].values' });
    const schema = SCHEMAS["alta.os-extension"];
    expect(validateSchema(schema, { views: good() })).toEqual([]);
    expect(validateSchema(schema, { views: [{ ...good()[0], sections: [{ kind: "html", title: T("x"), html: "x" }] }] }).length).toBeGreaterThan(0);
  });

  it("the charts of the repository that carry it pass, and their views are served", () => {
    for (const dir of ["modules/marketing-machine", "examples/space/marketing"]) {
      const c = JSON.parse(readFileSync(join(ROOT, dir, "chart.json"), "utf8")) as Chart;
      expect(chartProblems(c).filter(p => p.rule.startsWith("os.") || p.rule.startsWith("chart.extension")), dir).toEqual([]);
      expect(osViewsOf(c)?.length, dir).toBeGreaterThan(0);
    }
    const mk = osViewsOf(JSON.parse(readFileSync(join(ROOT, "modules/marketing-machine/chart.json"), "utf8")))!;
    expect(mk.map(v => [v.id, v.title.fr])).toEqual([["content", "Contenus"], ["search", "Référencement"], ["ads", "Publicité"]]);
  });
});
