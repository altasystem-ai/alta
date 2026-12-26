// The JSON Schema of Alta OS's extension of a chart (`extensions["alta.os"]` of a chart.json,
// docs/standards/alta-os-extension-0.1.md): the tabs of the page of an instance and the memory it keeps, with a description on every field. A
// schema of its own, not a part of alta.chart: the chart format checks only the envelope of an extension. What needs
// the chart (a kind, a flow or a value it declares) is checked by the extension's validator (core/os/extension.ts), and
// `alta lint` is the reference.

import { MAX_LEAD, MAX_SECTION_IDS, MAX_SECTION_TITLE, MAX_SECTIONS, MAX_VIEW_TITLE, MAX_VIEWS, OS_VIEW_ID } from "../../../core/os/extension";

type Schema = { [k: string]: unknown };
const d = (description: string, s: Schema): Schema => ({ ...s, description });
const obj = (properties: Record<string, Schema>, required: string[] = []): Schema => ({ type: "object", properties, ...(required.length ? { required } : {}), additionalProperties: false });
const text = (what: string, max: number): Schema => d(what, obj({
  en: d("The English text.", { type: "string", minLength: 1, maxLength: max }),
  fr: d("The French text.", { type: "string", minLength: 1, maxLength: max }),
}, ["en", "fr"]));
const ids = (what: string): Schema => d(what, { type: "array", items: { type: "string", minLength: 1 }, minItems: 1, maxItems: MAX_SECTION_IDS, uniqueItems: true });
const section = (kind: string, what: string, list: string, listWhat: string): Schema => d(what, obj({
  kind: d("The kind of section.", { const: kind }),
  title: text("The section's title.", MAX_SECTION_TITLE),
  [list]: ids(listWhat),
}, ["kind", "title", list]));

export const OS_EXTENSION_DEFS: Record<string, Schema> = {
  osExtension: d("Alta OS's extension of a chart (docs/standards/alta-os-extension-0.1.md): the tabs of the page of an instance, the memory it keeps; data never run.", {
    type: "object",
    properties: {
      $comment: d("A note for people; ignored and never shown.", { type: "string" }),
      views: d("The tabs, in order, after the common tab.", { type: "array", minItems: 1, maxItems: MAX_VIEWS, items: { $ref: "#/$defs/osView" } }),
      memory: d("The chart keeps the owner's memory (docs/standards/alta-memory-0.2.md): the flows the page Memory starts.", obj({
        import: d("The flow that reads a folder of sources (the id of `flows/<id>`).", { type: "string", minLength: 1 }),
        follow: d("The flow that looks at the sources on its own.", { type: "string", minLength: 1 }),
        ask: ids("The flows that put what waits to the owner."),
        note: d("The flow that keeps a sentence the owner adds to a page; its inputs are `page` (the id of the page) and `said` (the sentence).", { type: "string", minLength: 1 }),
        settle: d("The flow that applies what the owner decides of a line of a page; its inputs are `page`, `row` (the number of the line), `decision` (`keep`, `drop` or `correct`) and `said` (the sentence of a correction).", { type: "string", minLength: 1 }),
      }, ["import"])),
    },
    anyOf: [{ required: ["views"] }, { required: ["memory"] }],
    additionalProperties: false,
  }),
  osView: d("One tab of the page of an instance.", obj({
    id: d("Its id, the last segment of the page's address; unique in the chart.", { type: "string", pattern: OS_VIEW_ID.source }),
    title: text("Its title, on the tab.", MAX_VIEW_TITLE),
    lead: text("A sentence under the tab's title.", MAX_LEAD),
    sections: d("Its sections, in order.", { type: "array", minItems: 1, maxItems: MAX_SECTIONS, items: { anyOf: [{ $ref: "#/$defs/osDocuments" }, { $ref: "#/$defs/osFlows" }, { $ref: "#/$defs/osDecisions" }, { $ref: "#/$defs/osValues" }] } }),
  }, ["id", "title", "sections"])),
  osDocuments: section("documents", "The documents of the space the instance wrote, of the kinds listed, newest first.", "kinds", "Kinds of documents the chart writes (`knowledge.writes[].kind`)."),
  osFlows: section("flows", "The flows listed, each with its runs and its last run.", "flows", "Flows the chart ships (the id of `flows/<id>`)."),
  osDecisions: section("decisions", "What waits for the owner from the flows listed.", "flows", "Flows the chart ships (the id of `flows/<id>`)."),
  osValues: section("values", "The values listed, as the release holds them, each with the way to change it.", "values", "Keys of the chart's `values`."),
};
