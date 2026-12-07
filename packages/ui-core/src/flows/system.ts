// The System view: what runs on this machine, by chart and by object (agents, skills, automations, connections,
// proofs), grouped "to do", "installed", "available", and "outside any chart" where the page asks for it. Pure: no
// DOM, no I/O.
//
// It reads the system state document `alta.system/1` (docs/standards/alta-system-1.md, RFC 0004: one document per
// machine, computed by the core, served by GET /api/system) and the catalog of GET /api/charts for what is available.
// The document's shapes are the core's (core/system/document.ts), re-exported here, never copied.
//
// Two axes: `sync` (does what is seen match what is wanted?) and `health` (does it work?). An object carries both,
// with the reason, message and since when of the axis that is not fine. The view never computes a state: it shows the
// document's. `unknown` is a state of its own (the runtime's `observe` may answer it), never a guess. Repairs are
// `auto` by default: an object's last repair is shown, what the guard could not do is in `todo`.
import {
  HEALTH_STATUSES, OBJECT_KINDS, REPAIR_RESULTS, SYNC_REASONS, SYNC_STATUSES, SYSTEM_FORMAT, SYSTEM_REASONS, TODO_NEEDS, checkSystem,
  type Compared, type HealthStatus, type ObjectKind, type OutsideObject, type Reason, type RepairPolicy, type RepairResult,
  type SyncStatus, type SystemDocument, type SystemObject, type SystemRelease, type Todo,
} from "../../../../core/system/document";
import type { Text } from "../model";
import { callerOver, fetchTransport, type AltaError, type ClientOptions, type Transport } from "../client";

export {
  HEALTH_STATUSES, OBJECT_KINDS, REPAIR_RESULTS, SYNC_REASONS, SYNC_STATUSES, SYSTEM_FORMAT, SYSTEM_REASONS, TODO_NEEDS, checkSystem,
};
export type {
  Compared, HealthStatus, ObjectKind, OutsideObject, Reason as SystemReason, RepairPolicy, RepairResult, SyncStatus, SystemDocument,
  SystemObject, SystemRelease, Todo,
};

/** The tabs of the view, in order: the charts, then one per kind of object. */
export const SYSTEM_TABS = ["chart", ...OBJECT_KINDS] as const;
export type SystemTab = (typeof SYSTEM_TABS)[number];
/** The groups of a tab, in order. `outside`: what runs on the runtime with no owner label (shown on request). */
export const SYSTEM_GROUPS = ["todo", "installed", "available", "outside"] as const;
export type SystemGroup = (typeof SYSTEM_GROUPS)[number];

/** The mark of each value, drawn with the condition marks of alta.chart/0.1 §14 (one set of marks and colours). */
export const HEALTH_MARK = { healthy: "Ready", progressing: "Running", degraded: "Drifted", missing: "Failed", unknown: "Unknown" } as const;
export const SYNC_MARK = { synced: "Ready", "out-of-sync": "Planned", unknown: "Unknown" } as const;

/** A row of GET /api/charts, as far as the view reads it. */
export interface CatalogChart {
  id: string; version: string; kind: string; title?: Text; summary?: Text; origin?: string;
  /** The installed version, when it is. */
  installed?: string;
  /** PROPOSED (not served yet): the chart's agents, with their `summary` (alta-chart `agents[].summary`): what an
   *  available chart holds, and the grey line of an installed agent when its object has no `summary`. */
  agents?: { id: string; name?: Text; summary?: Text }[];
}

/** Where the view reads from: the owner's server, or the demo. */
export interface SystemSource {
  /** The document, or null while the server has none for this machine yet (no name, or not written yet). */
  system(): Promise<SystemDocument | null>;
  charts(): Promise<CatalogChart[]>;
}

// ------------------------------------------------------------------ the view

/** What a row's action does: do a step of the chart's install quest again, open the install plan, or a repair. */
export interface SystemAction { chart: string; do: "step" | "install" | "repair"; step?: string; repair?: string; label?: Text }

export interface SystemItem {
  /** `chart:<id>`, an object's own id, or `outside/<kind>/<id>`. */
  key: string;
  kind: "chart" | ObjectKind;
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
  sync?: SyncStatus; health?: HealthStatus;
  reason?: Reason; message?: string; since?: string;
  /** "available" for a chart only available. */
  available?: true;
  action?: SystemAction;
  /** A chart: its kind, origin and release; its todos and the keys of its objects. */
  chartKind?: string; origin?: string; release?: SystemRelease; catalog?: CatalogChart;
  todo?: Todo[]; contents?: string[];
  /** An object: the object itself. */
  object?: SystemObject;
}

export interface SystemView {
  at?: string; target?: string; repair: RepairPolicy; items: SystemItem[];
  /** The server has no document for this machine yet: only what is available is shown, and it says so. */
  unread?: true;
}
export interface SystemGroupView { group: SystemGroup; items: SystemItem[] }

const chartKey = (id: string) => `chart:${id}`;
/** The local id of an object id `<target>/<chart>/<kind>/<local id>` (a proof's local id may hold a slash). */
export const localId = (id: string) => id.split("/").slice(3).join("/") || id;
/** Waits for the owner: it does not work, or what is wanted is not in place. */
export const needsOwner = (x: { sync?: SyncStatus; health?: HealthStatus }) =>
  x.health === "degraded" || x.health === "missing" || x.sync === "out-of-sync";

/**
 * The view of a document and the catalog: one item per chart (installed or available) and per object, each in its
 * group, with its action; then what runs outside any chart. The document's order is kept, then the catalog's.
 */
export function systemView(doc: SystemDocument | undefined, catalog: readonly CatalogChart[] = []): SystemView {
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
      // Its own step (a part proof `part/<id>` and the step `part-<id>`), else the one that answers its reason, else the
      // chart's first.
      const own = waits.find(t => t.step === localId(o.id).replace("/", "-")) ?? waits.find(t => t.why === o.reason);
      const its = own ? { chart: r.chart, do: "step" as const, step: own.step, label: own.title } : step;
      const action: SystemAction | undefined = !needsOwner(o) ? undefined : repair ? { chart: r.chart, do: "repair", repair } : its;
      items.push({
        key: o.id, kind: o.kind, id: localId(o.id), chart: r.chart, name: o.title ?? localId(o.id),
        // PROPOSED: the object's own `summary` (not in alta.system/1 yet), else its chart's agent summary.
        role: (o as SystemObject & { summary?: Text }).summary || (o.kind === "agent" && c?.agents?.find(a => a.id === localId(o.id))?.summary) || "", chartName: name,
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

/** Reads a source: the document and the catalog together. A document that is not a valid alta.system/1 is refused. */
export async function loadSystem(source: SystemSource): Promise<SystemView> {
  const [doc, catalog] = await Promise.all([source.system(), source.charts()]);
  if (doc === null) return { ...systemView(undefined, catalog), unread: true };
  const problems = checkSystem(doc);
  if (problems.length) throw Object.assign(new Error(`not ${SYSTEM_FORMAT}`), { code: "format", problems });
  return systemView(doc, catalog);
}

// ------------------------------------------------------------------ the sources

const UNREAD = new Set(["NoTarget", "NoDocument"]);

/** The owner's server: GET /api/system (the document) and GET /api/charts (the catalog), with the page's token. */
export function systemSource(o: ClientOptions = {}): SystemSource {
  return systemSourceOver(fetchTransport(o), o);
}
/** The same over any transport (the tests give theirs). */
export function systemSourceOver(transport: Transport, o: Pick<ClientOptions, "token"> = {}): SystemSource {
  const call = callerOver(transport, { token: () => (typeof o.token === "function" ? o.token() : o.token) ?? "" });
  return {
    // A 404 with the route's reason (NoTarget, NoDocument): the route is there, the machine is not read yet.
    system: () => call<SystemDocument>("GET", "/api/system").catch(e => {
      if ((e as AltaError).status === 404 && UNREAD.has((e as AltaError).reason ?? "")) return null;
      throw e;
    }),
    charts: () => call<{ charts?: CatalogChart[] }>("GET", "/api/charts").then(r => r.charts ?? []),
  };
}

/**
 * The server's document as soon as it serves one, else the demo's: a server that has no GET /api/system route answers
 * a bare 404, and the view shows the demo (`said("demo")`) rather than an error. A server whose route says the machine
 * is not read yet (a 404 with its reason) is the server's answer, not the demo's. Any other failure stays an error.
 * Once the route answers, the server is read from then on (`said("live")`).
 */
export function liveOrDemo(live: SystemSource, demo: SystemSource, said: (mode: "live" | "demo") => void = () => {}): SystemSource {
  let mode: "live" | "demo" | undefined;
  const pick = async <T>(read: (s: SystemSource) => Promise<T>): Promise<T> => {
    if (mode === "demo") return read(demo);
    try {
      const r = await read(live);
      if (mode !== "live") { mode = "live"; said("live"); }
      return r;
    } catch (e) {
      if ((e as { status?: number }).status !== 404 || mode === "live") throw e;
      mode = "demo"; said("demo");
      return read(demo);
    }
  };
  let reading: Promise<unknown> | undefined;
  return {
    system: () => { const p = pick(s => s.system()); reading = p.catch(() => {}); return p; },
    // The document decides: the catalog is read from the same side once it is known.
    charts: async () => { if (!mode) await reading; return mode === "demo" ? demo.charts() : live.charts(); },
  };
}
