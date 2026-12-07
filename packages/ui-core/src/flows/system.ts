// The System view: what runs on this machine, by chart and by object (agents, skills, automations, connections,
// proofs), grouped "to do", "installed", "available", and "outside any chart" where the page asks for it. Pure: no
// DOM, no I/O.
//
// It reads the system state document `alta.system/1` (RFC 0004, section 4: one document per machine, computed by the
// core, served by GET /api/system) and the catalog of GET /api/charts for what is available. Until the core's
// `core/system/document.ts` is on main, the shapes below are declared from the RFC and nothing here calls a route: the
// page gives a `SystemSource` (the demo's, `systemDemo()` in ./testing). Once it is merged, these types become
// re-exports of the core's and `SystemSource` reads the two routes.
//
// Two axes (RFC 0004 §2): `sync` (does what is seen match what is wanted?) and `health` (does it work?). An object
// carries both, with the reason, message and since when of the axis that is not fine. The view never computes a
// state: it shows the document's. `unknown` is a state of its own (the runtime's `observe` may answer it), never a
// guess. Repairs are `auto` by default: an object's last repair is shown, what the guard could not do is in `todo`.
import { REASONS, type Reason, type Text } from "../model";

export const SYSTEM_FORMAT = "alta.system/1";
/** The kinds of object a release carries. */
export const SYSTEM_KINDS = ["agent", "skill", "automation", "connection", "proof"] as const;
export type SystemKind = (typeof SYSTEM_KINDS)[number];
/** The tabs of the view, in order: the charts, then one per kind of object. */
export const SYSTEM_TABS = ["chart", ...SYSTEM_KINDS] as const;
export type SystemTab = (typeof SYSTEM_TABS)[number];
/** The groups of a tab, in order. `outside`: what runs on the runtime with no owner label (shown on request, D9). */
export const SYSTEM_GROUPS = ["todo", "installed", "available", "outside"] as const;
export type SystemGroup = (typeof SYSTEM_GROUPS)[number];
/** Does what is seen match what is wanted? */
export const SYNC_STATES = ["synced", "out-of-sync", "unknown"] as const;
export type SyncState = (typeof SYNC_STATES)[number];
/** Does it work? */
export const HEALTH_STATES = ["healthy", "progressing", "degraded", "missing", "unknown"] as const;
export type HealthState = (typeof HEALTH_STATES)[number];
/** The guard's repair policy: repair by itself what needs nobody (the default everywhere), or ask each time. */
export type RepairPolicy = "auto" | "ask";
/** The reasons RFC 0004 adds to the closed list of alta.chart/0.1 §14, for a difference between wanted and seen. */
export const SYNC_REASONS = ["ObjectMissing", "ObjectModified", "ObjectExtra", "PartDrift", "NotObserved"] as const;
export type SystemReason = Reason | (typeof SYNC_REASONS)[number];
export const SYSTEM_REASONS: readonly string[] = [...REASONS, ...SYNC_REASONS];
/** A line of the guard's journal (alta.chart/0.1 §13): what a repair did. */
export const REPAIR_RESULTS = ["ran", "failed", "fixed", "asked", "gave-up", "paused"] as const;
export type RepairResult = (typeof REPAIR_RESULTS)[number];
/** What a todo needs that no repair can give. */
export const TODO_NEEDS = ["person", "money", "data"] as const;

/** The mark of each value, drawn with the condition marks of alta.chart/0.1 §14 (one set of marks and colours). */
export const HEALTH_MARK = { healthy: "Ready", progressing: "Running", degraded: "Drifted", missing: "Failed", unknown: "Unknown" } as const;
export const SYNC_MARK = { synced: "Ready", "out-of-sync": "Planned", unknown: "Unknown" } as const;

// ------------------------------------------------------------------ the document (alta.system/1, RFC 0004 §4)

export interface SystemObjectDoc {
  kind: SystemKind;
  /** `<target>/<chart>/<kind>/<local id>`: unique across machines. */
  id: string;
  title: Text;
  /** Absent on an `alive` or `ready` proof. */
  sync?: SyncState;
  health: HealthState;
  reason?: SystemReason;
  message?: string;
  since: string;
  /** The compared field when out of sync; an automation's "on" | "off" always. */
  wanted?: string;
  seen?: string;
  lastRun?: { at: string; ok: boolean };
  readAt?: string;
  repairs?: string[];
  lastRepair?: { at: string; repair: string; kind: string; result: RepairResult };
  /** PROPOSED (RFC 0004 §7, words not ids): an agent's `summary`, an automation's schedule. Not in §4 yet. */
  summary?: Text;
}
export interface SystemRelease {
  chart: string; version: string; revision: number;
  pinned?: true;
  observedRevision?: number;
  target: string;
  sync: SyncState; health: HealthState;
  objects: SystemObjectDoc[];
}
export interface SystemOutside { kind: "agent" | "skill" | "automation"; id: string; name?: string }
export interface SystemTodo { chart: string; step: string; title: Text; why: SystemReason; needs: (typeof TODO_NEEDS)[number] }
export interface SystemDoc {
  format: typeof SYSTEM_FORMAT; at: string; target: string; repair: RepairPolicy;
  releases: SystemRelease[];
  outside?: SystemOutside[];
  todo: SystemTodo[];
}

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

/** What a row's action does: do a step of the chart's install quest again, open the install plan, or a repair. */
export interface SystemAction { chart: string; do: "step" | "install" | "repair"; step?: string; repair?: string; label?: Text }

export interface SystemItem {
  /** `chart:<id>`, an object's own id, or `outside/<kind>/<id>`. */
  key: string;
  kind: "chart" | SystemKind;
  /** The local id. */
  id: string;
  /** The chart it comes from (itself for a chart); empty outside any chart. */
  chart: string;
  name: Text;
  /** The grey line under the name. */
  role: Text;
  chartName: Text;
  group: SystemGroup;
  /** The two axes; absent for a chart only available and for what is outside any chart (it has no state). */
  sync?: SyncState; health?: HealthState;
  reason?: SystemReason; message?: string; since?: string;
  /** "available" for a chart only available. */
  available?: true;
  action?: SystemAction;
  /** A chart: its kind, origin and release; its todos and the keys of its objects. */
  chartKind?: string; origin?: string; release?: SystemRelease; catalog?: CatalogChart;
  todo?: SystemTodo[]; contents?: string[];
  /** An object: the object itself. */
  object?: SystemObjectDoc;
}

export interface SystemView { at?: string; target?: string; repair: RepairPolicy; items: SystemItem[] }
export interface SystemGroupView { group: SystemGroup; items: SystemItem[] }

const chartKey = (id: string) => `chart:${id}`;
/** The local id of an object id `<target>/<chart>/<kind>/<local id>` (a proof's local id may hold a slash). */
export const localId = (id: string) => id.split("/").slice(3).join("/") || id;
/** Waits for the owner: it does not work, or what is wanted is not in place. */
export const needsOwner = (x: { sync?: SyncState; health?: HealthState }) =>
  x.health === "degraded" || x.health === "missing" || x.sync === "out-of-sync";

/**
 * The view of a document and the catalog: one item per chart (installed or available) and per object, each in its
 * group, with its action; then what runs outside any chart. The document's order is kept, then the catalog's.
 */
export function systemView(doc: SystemDoc | undefined, catalog: readonly CatalogChart[] = []): SystemView {
  const items: SystemItem[] = [];
  const byId = new Map(catalog.map(c => [c.id, c]));
  const todos = doc?.todo ?? [];
  const policy = doc?.repair ?? "auto";
  for (const r of doc?.releases ?? []) {
    const c = byId.get(r.chart);
    const name: Text = c?.title ?? r.chart;
    const waits = todos.filter(t => t.chart === r.chart);
    const step = waits[0] ? { chart: r.chart, do: "step" as const, step: waits[0].step, label: waits[0].title } : undefined;
    items.push({
      key: chartKey(r.chart), kind: "chart", id: r.chart, chart: r.chart, name, role: c?.summary ?? "", chartName: name,
      group: needsOwner(r) || waits.length ? "todo" : "installed", sync: r.sync, health: r.health,
      ...(step ? { action: step } : {}), chartKind: c?.kind, origin: c?.origin, release: r, ...(c ? { catalog: c } : {}),
      todo: waits, contents: r.objects.map(o => o.id),
    });
    for (const o of r.objects) {
      // Under `ask`, a proof that fails offers its first repair; else the chart's step that is left to do.
      const repair = policy === "ask" && o.kind === "proof" && o.health === "degraded" ? o.repairs?.[0] : undefined;
      const action: SystemAction | undefined = !needsOwner(o) ? undefined : repair ? { chart: r.chart, do: "repair", repair } : step;
      items.push({
        key: o.id, kind: o.kind, id: localId(o.id), chart: r.chart, name: o.title ?? localId(o.id), role: o.summary ?? "", chartName: name,
        group: needsOwner(o) ? "todo" : "installed", ...(o.sync ? { sync: o.sync } : {}), health: o.health,
        ...(o.reason ? { reason: o.reason } : {}), ...(o.message ? { message: o.message } : {}), since: o.since,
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
      group: "available", available: true, action: { chart: c.id, do: "install" }, chartKind: c.kind, origin: c.origin, catalog: c,
      todo: [], contents: [],
    });
  }
  for (const o of doc?.outside ?? []) {
    items.push({ key: `outside/${o.kind}/${o.id}`, kind: o.kind, id: o.id, chart: "", name: o.name ?? o.id, role: "", chartName: "", group: "outside" });
  }
  return { ...(doc ? { at: doc.at, target: doc.target } : {}), repair: policy, items };
}

/** The items of one tab (`outside`: with what runs outside any chart, which a game leaves out). */
export const tabItems = (v: SystemView, tab: SystemTab, o: { outside?: boolean } = {}): SystemItem[] =>
  v.items.filter(i => i.kind === tab && (o.outside || i.group !== "outside"));
/** How many items each tab has. */
export const tabCounts = (v: SystemView, o: { outside?: boolean } = {}): Record<SystemTab, number> =>
  Object.fromEntries(SYSTEM_TABS.map(t => [t, tabItems(v, t, o).length])) as Record<SystemTab, number>;
/** The groups of one tab, in order, the empty ones left out. */
export function tabGroups(v: SystemView, tab: SystemTab, o: { outside?: boolean } = {}): SystemGroupView[] {
  const list = tabItems(v, tab, o);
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
