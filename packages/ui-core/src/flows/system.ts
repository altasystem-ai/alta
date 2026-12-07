// The System view (PROVISIONAL): what runs on this machine, by chart and by object (agents, skills, automations,
// connections, proofs), grouped "to do", "installed" and "available". Pure: no DOM, no I/O.
//
// The document it reads is a proposal that is not in docs/standards yet: `alta.system/1`, which GET /api/system would
// serve (releases with their objects and their states, and `todo`, the steps of the install quests that wait). Until
// the standard and the route exist, the shapes below are written from that proposal and nothing in the library calls a
// route: the page gives a `SystemSource` (the demo's, `systemDemo()` in ./testing). When the standard has it, these
// types become re-exports of the core's and `SystemSource` reads GET /api/system and GET /api/charts.
//
// One vocabulary: every state is a condition of alta.chart/0.1 §14 (ConditionView); "available" is the catalog
// (GET /api/charts) minus what is installed. An object whose real state the runtime did not say is `Unknown`.
import type { ConditionState, ConditionView, ConditionWord, Reason, Text } from "../model";
import { conditionWord } from "../model";

export const SYSTEM_FORMAT = "alta.system/1";
/** The kinds of object a release carries. */
export const SYSTEM_KINDS = ["agent", "skill", "automation", "connection", "proof"] as const;
export type SystemKind = (typeof SYSTEM_KINDS)[number];
/** The tabs of the view, in order: the charts, then one per kind of object. */
export const SYSTEM_TABS = ["chart", ...SYSTEM_KINDS] as const;
export type SystemTab = (typeof SYSTEM_TABS)[number];
/** The groups of a tab, in order. */
export const SYSTEM_GROUPS = ["todo", "installed", "available"] as const;
export type SystemGroup = (typeof SYSTEM_GROUPS)[number];
/** The states that put a thing in "to do": the owner has something to answer, agree to or repair. */
export const SYSTEM_TODO_STATES: readonly ConditionState[] = ["Failed", "Drifted", "Blocked", "NeedsInput", "Planned"];
/** The word of a row: a condition's, or one of these. */
export const SYSTEM_WORDS = ["available", "on", "off"] as const;
export type SystemWord = ConditionWord | (typeof SYSTEM_WORDS)[number];
export type OnOff = "on" | "off" | "unknown";

// ------------------------------------------------------------------ the document (alta.system/1, proposed)

/** One object of a release, with its own state. */
export interface SystemObjectDoc {
  kind: SystemKind;
  id: string;
  title: Text;
  state: ConditionState;
  reason?: Reason;
  since?: string;
  /** One line under the name: an agent's `summary`, an automation's schedule, a proof's role and period. */
  summary?: Text;
  /** An automation: what the owner asked for, and what the runtime says. */
  wanted?: "on" | "off";
  seen?: OnOff;
  lastRun?: { at: string; ok: boolean };
  /** A proof: when it was last read, and what it saw (never a secret). */
  readAt?: string;
  detail?: string;
  /** A proof: the ids of the repairs it may try (alta.chart/0.1 §13). */
  repairs?: string[];
  /** A connection: the provider bound to the need. */
  provider?: string;
}
export interface SystemRelease {
  chart: string; version: string; revision: number;
  state: ConditionState; reason?: Reason; since?: string;
  objects: SystemObjectDoc[];
}
/** A step of an install quest that waits (its id as chartToQuests writes it), and why. */
export interface SystemTodo { chart: string; step: string; why: ConditionState; title: Text }
export interface SystemDoc { format: typeof SYSTEM_FORMAT; at: string; target: string; releases: SystemRelease[]; todo: SystemTodo[] }

/** A row of GET /api/charts, as far as the view reads it. */
export interface CatalogChart {
  id: string; version: string; kind: string; title?: Text; summary?: Text; origin?: string;
  /** The installed version, when it is. */
  installed?: string;
}

/** Where the view reads from: the owner's server, or the demo. */
export interface SystemSource {
  system(): Promise<SystemDoc>;
  charts(): Promise<CatalogChart[]>;
}

// ------------------------------------------------------------------ the view

/** What a row's action does: play a step of an install quest, open the install plan, or a repair. */
export interface SystemAction { chart: string; do: "step" | "install" | "repair"; step?: string; repair?: string; label?: Text }

export interface SystemItem {
  /** `chart:<id>`, or `<kind>:<chart>/<id>`. */
  key: string;
  kind: "chart" | SystemKind;
  id: string;
  /** The chart it comes from (itself for a chart). */
  chart: string;
  name: Text;
  /** The grey line under the name. */
  role: Text;
  /** The name of the chart it comes from. */
  chartName: Text;
  group: SystemGroup;
  /** Absent for a chart that is only available. */
  condition?: ConditionView;
  word: SystemWord;
  action?: SystemAction;
  /** A chart: its kind, origin and version; its release. */
  chartKind?: string; origin?: string; release?: SystemRelease; catalog?: CatalogChart;
  /** An object: the object itself. */
  object?: SystemObjectDoc;
  /** A chart: the steps that wait, and the keys of its objects. */
  todo?: SystemTodo[]; contents?: string[];
}

export interface SystemView { at?: string; target?: string; items: SystemItem[] }
export interface SystemGroupView { group: SystemGroup; items: SystemItem[] }

const chartKey = (id: string) => `chart:${id}`;
const objectKey = (chart: string, o: { kind: SystemKind; id: string }) => `${o.kind}:${chart}/${o.id}`;
const isTodo = (s: ConditionState) => SYSTEM_TODO_STATES.includes(s);
const cond = (x: { state: ConditionState; reason?: Reason; since?: string; detail?: string }): ConditionView =>
  ({ state: x.state, ...(x.reason ? { reason: x.reason } : {}), ...(x.since ? { since: x.since } : {}), ...(x.detail ? { detail: x.detail } : {}) });

/** The word of an object's row: an automation says on or off when it is not in trouble, else its condition's word. */
export function objectWord(o: SystemObjectDoc): SystemWord {
  if (o.kind === "automation" && o.seen === "off" && o.state !== "Failed" && o.state !== "Drifted") return "off";
  if (o.kind === "automation" && o.seen === "on" && o.state === "Ready") return "on";
  return conditionWord(o.state);
}

/**
 * The view of a document and the catalog: one item per chart (installed or available) and per object, each in its
 * group, with its action. The document's order is kept, then the catalog's for what is only available.
 */
export function systemView(doc: SystemDoc | undefined, catalog: readonly CatalogChart[] = []): SystemView {
  const items: SystemItem[] = [];
  const byId = new Map(catalog.map(c => [c.id, c]));
  const todos = doc?.todo ?? [];
  for (const r of doc?.releases ?? []) {
    const c = byId.get(r.chart);
    const name: Text = c?.title ?? r.chart;
    const waits = todos.filter(t => t.chart === r.chart);
    const first = waits[0];
    const contents = r.objects.map(o => objectKey(r.chart, o));
    items.push({
      key: chartKey(r.chart), kind: "chart", id: r.chart, chart: r.chart, name, role: c?.summary ?? "", chartName: name,
      group: isTodo(r.state) || waits.length ? "todo" : "installed", condition: cond(r), word: conditionWord(r.state),
      ...(first ? { action: { chart: r.chart, do: "step" as const, step: first.step, label: first.title } } : {}),
      chartKind: c?.kind, origin: c?.origin, release: r, ...(c ? { catalog: c } : {}), todo: waits, contents,
    });
    for (const o of r.objects) {
      const repair = o.kind === "proof" && o.state === "Drifted" ? o.repairs?.[0] : undefined;
      const action: SystemAction | undefined = !isTodo(o.state) ? undefined
        : repair ? { chart: r.chart, do: "repair", repair }
        : first ? { chart: r.chart, do: "step", step: first.step, label: first.title } : undefined;
      items.push({
        key: objectKey(r.chart, o), kind: o.kind, id: o.id, chart: r.chart, name: o.title ?? o.id, role: o.summary ?? o.provider ?? "",
        chartName: name, group: isTodo(o.state) ? "todo" : "installed", condition: cond(o), word: objectWord(o),
        ...(action ? { action } : {}), object: o,
      });
    }
  }
  const installed = new Set((doc?.releases ?? []).map(r => r.chart));
  for (const c of catalog) {
    if (installed.has(c.id)) continue;
    const name: Text = c.title ?? c.id;
    items.push({
      key: chartKey(c.id), kind: "chart", id: c.id, chart: c.id, name, role: c.summary ?? "", chartName: name,
      group: "available", word: "available", action: { chart: c.id, do: "install" }, chartKind: c.kind, origin: c.origin, catalog: c,
      todo: [], contents: [],
    });
  }
  return { ...(doc ? { at: doc.at, target: doc.target } : {}), items };
}

/** The items of one tab. */
export const tabItems = (v: SystemView, tab: SystemTab): SystemItem[] => v.items.filter(i => i.kind === tab);
/** How many items each tab has. */
export const tabCounts = (v: SystemView): Record<SystemTab, number> =>
  Object.fromEntries(SYSTEM_TABS.map(t => [t, tabItems(v, t).length])) as Record<SystemTab, number>;
/** The groups of one tab, in order, the empty ones left out. */
export function tabGroups(v: SystemView, tab: SystemTab): SystemGroupView[] {
  const list = tabItems(v, tab);
  return SYSTEM_GROUPS.map(group => ({ group, items: list.filter(i => i.group === group) })).filter(g => g.items.length);
}
/** One item by its key. */
export const itemOf = (v: SystemView, key: string | undefined | null): SystemItem | undefined => (key ? v.items.find(i => i.key === key) : undefined);

/** Reads a source: the document and the catalog together. */
export async function loadSystem(source: SystemSource): Promise<SystemView> {
  const [doc, catalog] = await Promise.all([source.system(), source.charts()]);
  if (doc?.format !== SYSTEM_FORMAT) throw Object.assign(new Error(`not ${SYSTEM_FORMAT}`), { code: "format" });
  return systemView(doc, catalog);
}
