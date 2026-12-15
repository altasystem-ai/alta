// The tabs of the page of one instance (docs/standards/alta-os-extension-0.1.md): what a chart declares in
// `extensions["alta.os"]` (served checked by GET /api/charts, `views`), and what each section of a tab shows from the
// answers the page already reads: the documents (GET …/documents?by=<chart>), the flows (GET /api/flows), the queue
// (alta-decisions-0.1 §7), the values of the release (GET /api/charts and /api/charts/history). The functions below
// only pick, filter and sort those answers: nothing here computes the machine's state, and nothing here knows a chart.
import type { OsSection, OsView } from "../../../../core/os/extension";
import { DEFAULT_SPACE } from "../../../../core/spaces/space-id";
import type { Text } from "../model";
import type { DetailSetting } from "./charts";
import type { FlowsIndex, FlowSummary } from "./flows";
import type { Decision, Decisions, DocumentRow } from "./spaces";
import type { ListedChart } from "./system";
import { flowOfInstance } from "./spaces-threads";

export type { OsSection, OsView };

/** A tab of the page: the common one (`id` undefined) first, then the chart's views in order. */
export interface InstanceTab { id?: string; title?: Text }

/** The tabs of the page of an instance: none when the chart declares no view (the page then shows no tab bar). */
export function instanceTabs(listed: Pick<ListedChart, "views"> | null | undefined): InstanceTab[] {
  const views = listed?.views ?? [];
  return views.length ? [{}, ...views.map(v => ({ id: v.id, title: { ...v.title } as Text }))] : [];
}

/** The view an address names, or undefined (the common tab) when the chart does not declare it. */
export const viewOf = (listed: Pick<ListedChart, "views"> | null | undefined, id: string | undefined): OsView | undefined =>
  id === undefined ? undefined : listed?.views?.find(v => v.id === id);

/** A chart's own kind of document on the machine: `<chart>.<kind>` (alta-knowledge-0.1). */
const machineKind = (chart: string, kind: string) => `${chart}.${kind}`;

/** The documents of a section `documents`: the rows of the instance whose kind is listed, newest first. */
export function sectionDocuments(rows: readonly DocumentRow[], chart: string, kinds: readonly string[]): DocumentRow[] {
  const want = new Set(kinds.map(k => machineKind(chart, k)));
  return rows.filter(r => r.by === chart && want.has(r.kind)).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1));
}

/** The key of an instance's flow in the routes: `<space>--<flow>`, its id in the space `default`. */
export const flowKey = (space: string, flow: string) => (space === DEFAULT_SPACE ? flow : `${space}--${flow}`);

/** One row of a section `flows`: the flow listed, and its summary when the machine lists it. */
export interface SectionFlow { id: string; key: string; flow?: FlowSummary }
/** The flows of a section `flows`, in the order the chart lists them. */
export function sectionFlows(index: Pick<FlowsIndex, "flows"> | null | undefined, space: string, chart: string, ids: readonly string[]): SectionFlow[] {
  const mine = (index?.flows ?? []).filter(f => flowOfInstance(f, space, chart));
  return ids.map(id => {
    const flow = mine.find(f => f.id === id);
    return { id, key: flow?.key ?? flowKey(space, id), ...(flow ? { flow } : {}) };
  });
}

/** What waits from the flows of a section `decisions`: the queue's items of the instance whose `ref.flow` is listed. */
export function sectionDecisions(queue: Pick<Decisions, "open"> | null | undefined, space: string, chart: string, ids: readonly string[]): Decision[] {
  const want = new Set(ids.flatMap(id => [id, flowKey(space, id)]));
  return (queue?.open ?? []).filter(d => {
    const flow = d.ref && "flow" in d.ref ? (d.ref as { flow?: unknown }).flow : undefined;
    return d.space === space && d.chart === chart && typeof flow === "string" && want.has(flow);
  });
}

/** The values of a section `values`, in the order listed, as the page of the release shows them (a value it does not show is left out). */
export function sectionValues(settings: readonly DetailSetting[] | null | undefined, ids: readonly string[]): DetailSetting[] {
  return ids.flatMap(id => (settings ?? []).filter(s => s.id === id));
}
