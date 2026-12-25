// The tabs of the page of an instance in the UI library (packages/ui-core/src/flows/spaces-views.ts): the tabs a chart
// declares (served checked by GET /api/charts, `views`), and what each kind of section picks from the answers the page
// reads, over the demo (the space bakery and its member marketing-machine) and over small inputs.
import { describe, expect, it } from "vitest";
import { flowKey, instanceTabs, sectionDecisions, sectionDocuments, sectionFlows, sectionValues, viewOf, chartDetailOf, type DocumentRow } from "../packages/ui-core/src/index";
import { flowsDemo } from "../packages/ui-core/src/testing/flows-demo";
import { spacesDemo } from "../packages/ui-core/src/testing/spaces-demo";
import { systemDemo } from "../packages/ui-core/src/testing/system-demo";

const SPACE = "bakery", CHART = "marketing-machine";

describe("the tabs of the page of an instance", () => {
  it("a chart's views give the tabs, the common one first; no view, no tab", async () => {
    const charts = await systemDemo().charts();
    const mk = charts.find(c => c.id === CHART)!;
    expect(instanceTabs(mk).map(t => t.id ?? "overview")).toEqual(["overview", "content", "search", "ads"]);
    expect(instanceTabs(mk)[2].title).toEqual({ en: "Search", fr: "Référencement" });
    expect(instanceTabs(charts.find(c => c.id === "team-lead"))).toEqual([]);
    expect(instanceTabs(undefined)).toEqual([]);
    expect(viewOf(mk, "ads")?.title.fr).toBe("Publicité");
    expect(viewOf(mk, "nope")).toBeUndefined();
    expect(viewOf(mk, undefined)).toBeUndefined();
  });

  it("each section of the demo's tabs picks what the routes answer", async () => {
    const mk = (await systemDemo().charts()).find(c => c.id === CHART)!;
    const s = spacesDemo();
    const rows = await s.documents(SPACE, { by: CHART });
    const queue = await s.decisions(SPACE);
    const index = await flowsDemo().index();
    const ads = viewOf(mk, "ads")!;
    const search = viewOf(mk, "search")!;
    const sec = <K extends string>(v: typeof ads, kind: K) => v.sections.find(x => x.kind === kind) as Extract<typeof v.sections[number], { kind: K }>;

    expect(sectionDocuments(rows, CHART, sec(ads, "documents").kinds).map(r => r.id)).toEqual(["d-20261214-r2f6ad", "d-20261208-p5m1sv"]);
    expect(sectionDocuments(rows, CHART, sec(search, "documents").kinds).map(r => r.kind)).toEqual(["marketing-machine.seo-audit", "marketing-machine.ai-visibility"]);
    expect(sectionDecisions(queue, SPACE, CHART, sec(ads, "decisions").flows).map(d => d.id)).toEqual(["step:wk51-bakery-ads:golive"]);
    expect(sectionDecisions(queue, SPACE, CHART, sec(search, "decisions").flows).map(d => d.id)).toEqual(["step:wk51-bakery-seo:choose"]);
    const flows = sectionFlows(index, SPACE, CHART, sec(ads, "flows").flows);
    expect(flows.map(f => [f.id, f.key, f.flow?.runs.total])).toEqual([["ads-review", "bakery--ads-review", 0], ["ads-create", "bakery--ads-create", 1]]);
    const detail = chartDetailOf(mk, await systemDemo().system(), []);
    expect(sectionValues(detail.settings, sec(ads, "values").values).map(v => [v.id, v.value])).toEqual([["ads-review", { en: "Off", fr: "Non" }], ["ads-create", { en: "Off", fr: "Non" }]]);
  });

  it("only filters and sorts: another chart's rows, another space, a flow the machine does not list", () => {
    const row = (id: string, kind: string, at: string, by = CHART) => ({ id, kind, at, by, title: id }) as DocumentRow;
    expect(sectionDocuments([row("a", `${CHART}.article`, "2026-01-01"), row("b", `${CHART}.article`, "2026-02-01"), row("c", "other.article", "2026-03-01", "other"), row("d", `${CHART}.week`, "2026-03-01")], CHART, ["article"]).map(r => r.id)).toEqual(["b", "a"]);
    expect(sectionFlows({ flows: [] }, SPACE, CHART, ["blog-daily"])).toEqual([{ id: "blog-daily", key: "bakery--blog-daily" }]);
    expect(flowKey("default", "blog-daily")).toBe("blog-daily");
    const d = (space: string, chart: string, flow: string) => ({ id: `${space}-${flow}`, space, chart, ref: { run: "r", flow, key: "k" } });
    expect(sectionDecisions({ open: [d(SPACE, CHART, "seo-audit"), d("other", CHART, "seo-audit"), d(SPACE, CHART, "ads-create")] as never }, SPACE, CHART, ["seo-audit"]).map(x => x.id)).toEqual(["bakery-seo-audit"]);
    expect(sectionValues([{ id: "b", label: "B", value: "1" }, { id: "a", label: "A", value: "2" }], ["a", "zz", "b"]).map(v => v.id)).toEqual(["a", "b"]);
  });
});
