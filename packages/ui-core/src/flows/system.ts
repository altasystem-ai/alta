// The System view: what runs on this machine, by chart and by object (agents, skills, automations, connections,
// proofs), grouped "to do", "installed", "available", and "outside any chart" where the page asks for it. Pure: no
// DOM, no I/O.
//
// It reads the system state document `alta.system/1` (docs/standards/alta-system-1.md, RFC 0004: one document per
// machine, computed by the core, served by GET /api/system) and the catalog of GET /api/charts for what is available.
// The document's shapes are the core's (core/system/document.ts), re-exported here, never copied.
//
// Two axes: `sync` (does what is seen match what is wanted?) and `health` (does it work?). An object carries both,
// with the reason and since when of the axis that is not fine (never its `message`, a technical detail). The view never computes a state: it shows the
// document's. `unknown` is a state of its own (the runtime's `observe` may answer it), never a guess. Repairs are
// `auto` by default: an object's last repair is shown, what the guard could not do is in `todo`. The view never picks
// a repair or guesses which object a todo is for: a todo goes to the object its step names exactly, else to its chart.
import {
  HEALTH_STATUSES, OBJECT_KINDS, REPAIR_RESULTS, SYNC_REASONS, SYNC_STATUSES, SYSTEM_FORMAT, SYSTEM_REASONS, TODO_NEEDS, checkSystem,
  type Alert, type Compared, type HealthStatus, type ObjectKind, type OutsideObject, type Reason, type RepairPolicy, type RepairResult,
  type SyncStatus, type SystemDocument, type SystemObject, type SystemRelease, type Todo,
} from "../../../../core/system/document";
import type { ChartListing } from "../../../../core/charts/listing";
import type { ConditionReason } from "../../../../core/charts/conditions";
import type { Binding } from "../../../../core/charts/needs";
import type { OsView } from "../../../../core/os/extension";
import type { Text } from "../model";
import { AltaError, callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { BindingPlan, BindingResult } from "./accounts";

export {
  HEALTH_STATUSES, OBJECT_KINDS, REPAIR_RESULTS, SYNC_REASONS, SYNC_STATUSES, SYSTEM_FORMAT, SYSTEM_REASONS, TODO_NEEDS, checkSystem,
};
export type {
  Alert as SystemAlert, Compared, HealthStatus, ObjectKind, OutsideObject, Reason as SystemReason, RepairPolicy, RepairResult, SyncStatus, SystemDocument,
  SystemObject, SystemRelease, Todo,
};

/** The tabs of the view, in order: the charts, then one per kind of object. */
export const SYSTEM_TABS = ["chart", ...OBJECT_KINDS] as const;
export type SystemTab = (typeof SYSTEM_TABS)[number];
/** The groups of a tab, in order. `outside`: what runs on the runtime with no owner label (shown on request). */
export const SYSTEM_GROUPS = ["todo", "installed", "available", "outside"] as const;
export type SystemGroup = (typeof SYSTEM_GROUPS)[number];

/** The mark of each value, drawn with the condition marks of alta-chart-extensions-0.2 §14 (one set of marks and colours). */
export const HEALTH_MARK = { healthy: "Ready", progressing: "Running", degraded: "Drifted", missing: "Failed", unknown: "Unknown" } as const;
export const SYNC_MARK = { synced: "Ready", "out-of-sync": "Planned", unknown: "Unknown" } as const;

/** A row of GET /api/charts, as far as the view reads it. */
export interface CatalogChart {
  id: string; version: string; kind: string; title?: Text; summary?: Text; origin?: string;
  /** The installed version, when it is. */
  installed?: string;
  /** The chart's agents (`{ id, name, summary? }`; a system chart's main agent last, `main`, without a summary): what
   *  an available chart would bring, and the grey line of an installed agent when its object has no `summary`. */
  agents?: { id: string; name: Text; summary?: Text }[];
  /** Its values as the chart declares them, and its needs bound for this machine (RFC 0018). */
  values?: Record<string, unknown>;
  needs?: Record<string, Binding>;
  /** Whether it can be added on this machine, and why not. */
  installable?: { ok: true } | { ok: false; reason: ConditionReason; detail: string };
  /** The tabs of the page of an instance (`extensions["alta.os"]`, alta-os-extension-0.1), as the server checked them. */
  views?: OsView[];
  /** For each flow a section of `views` lists: its title, and the value that turns it on (alta-os-extension-0.1 §3). */
  viewFlows?: Record<string, { title?: Text; value?: string }>;
  /** Installed at a lower version than the catalog's: `pinned` while its automatic updates are off, `asks` when
   *  it asks for more than was agreed to (it waits for the owner's update), `due` until the next automatic one takes it. */
  update?: "due" | "asks" | "pinned" | "left";
  /** The server runs the steps of its new revision now. */
  driven?: boolean;
}
/** A row as a catalog reads it (RFC 0019, core/charts/listing.ts): the card, the previews, what comes with it, why not here. */
export type ListedChart = CatalogChart & Partial<ChartListing>;
export type { ChartListing };

/** Where the view reads from: the owner's server, or the demo. */
export interface SystemSource {
  /** The document, or null while the server has none for this machine yet (no name, or not written yet). */
  system(): Promise<SystemDocument | null>;
  charts(): Promise<ListedChart[]>;
  /** A chart's icon or one of its previews (GET /api/charts/file), to show; undefined when there is none to read. */
  file?(chart: string, file: string): Promise<Blob | undefined>;
  /** What it answered last: the server's document, or the demo's (shown as such). None: the server's. */
  mode?(): "live" | "demo" | undefined;
  /** What changing the machine's default of a kind to a provider does (POST /api/system/binding/plan), read only. */
  bindingPlan?(kind: string, provider: string): Promise<BindingPlan>;
  /** The owner agrees to that plan (POST /api/system/binding): the default written, each instance that follows changed. */
  bind?(kind: string, provider: string, revisions: Record<string, number>): Promise<BindingResult>;
  /** Every sign-in's proof read again now (POST /api/system/signins/check, read only), then the document written again. `ask`: each account is first asked to its provider, which alone knows a token it revoked. */
  checkSignins?(opts?: { ask?: boolean }): Promise<{ read: number; written: boolean }>;
  /** The runtime's logins of each account read again now (POST /api/system/accounts/check), then the document written again. */
  checkAccounts?(): Promise<{ written: boolean }>;
}

/**
 * After how long a document is out of date: three rounds of the guard, which writes it every 5 minutes
 * (alta-chart §13). A reader never shows an old document as fresh (alta.system/1 §1): past this, it says so.
 */
export const SYSTEM_STALE_MINUTES = 15;
/** Whether a document computed `at` is out of date `now` (an `at` that is not a date is out of date). */
export const isStale = (at: string, now: number = Date.now()): boolean => {
  const t = Date.parse(at);
  return !Number.isFinite(t) || now - t > SYSTEM_STALE_MINUTES * 60_000;
};

// ------------------------------------------------------------------ the view

/** What a row's action does: do a step of the chart's install quest again (a todo), or open the install plan. */
/** `space`: the space of the instance a step belongs to, when it is not `default` nor the machine scope. */
export interface SystemAction { chart: string; do: "step" | "install"; step?: string; space?: string; label?: Text; /** The connection the todo is about (its Resume may open that connection's page). */ connection?: string }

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
  reason?: Reason; since?: string;
  /** "available" for a chart only available. */
  available?: true;
  action?: SystemAction;
  /** A chart: its kind, origin and release; the keys of its objects. */
  chartKind?: string; origin?: string; release?: SystemRelease; catalog?: CatalogChart;
  contents?: string[];
  /** A chart: all its todos. An object: the todo whose step names it exactly. */
  todo?: Todo[];
  /** An object: the object itself. */
  object?: SystemObject;
}

export interface SystemView {
  /** When the document was computed (shown, with "out of date" past SYSTEM_STALE_MINUTES). */
  at?: string; target?: string; repair: RepairPolicy; items: SystemItem[];
  /** Where the guard tells the owner outside the game (the document's `alert`): said only when it is not `ready`. */
  alert?: Alert;
  /** The server has no document for this machine yet: only what is available is shown, and it says so. */
  unread?: true;
  /** The document is the demo's, not this machine's: shown as such. */
  demo?: true;
}
export interface SystemGroupView { group: SystemGroup; items: SystemItem[] }

const chartKey = (id: string) => `chart:${id}`;
/** The local id of an object id `<target>/<space or machine>/<chart>/<kind>/<local id>` (a proof's local id may hold a slash). */
export const localId = (id: string) => id.split("/").slice(4).join("/") || id;
/**
 * The object a todo's step names exactly, by its local id (alta.system/1 §6): `part-<id>` the part's own proof
 * `part/<id>`, `ready-<n>` the proof `ready/<n>`, `need-<id>` the connection `<id>`, `signin-<id>` the connection `signin-<id>`. Any other step names no object.
 */
export function todoObject(step: string): { kind: ObjectKind; local: string } | undefined {
  const m = /^(part|ready|need|signin)-(.+)$/.exec(step);
  if (!m) return undefined;
  // A sign-in of the provider table (`signin-need-<id>`) keeps an account several charts use: it names no object.
  if (m[1] === "signin") return m[2].startsWith("need-") ? undefined : { kind: "connection", local: step };
  return m[1] === "need" ? { kind: "connection", local: m[2] } : { kind: "proof", local: `${m[1]}/${m[2]}` };
}
const stepAction = (chart: string, t: Todo): SystemAction => ({ chart, do: "step", step: t.step, ...(t.space && t.space !== "default" && t.space !== "machine" ? { space: t.space } : {}), ...(t.connection ? { connection: t.connection } : {}), label: t.title });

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
    // "To do" is "has a todo": the document's, never a reading of the states here.
    const waits = todos.filter(t => t.chart === r.chart);
    items.push({
      key: chartKey(r.chart), kind: "chart", id: r.chart, chart: r.chart, name, role: c?.summary ?? "", chartName: name,
      group: waits.length ? "todo" : "installed", sync: r.sync, health: r.health,
      ...(waits[0] ? { action: stepAction(r.chart, waits[0]) } : {}), chartKind: c?.kind, origin: c?.origin, release: r,
      ...(c ? { catalog: c } : {}), todo: waits, contents: r.objects.map(o => o.id),
    });
    for (const o of r.objects) {
      const own = waits.filter(t => { const x = todoObject(t.step); return !!x && x.kind === o.kind && x.local === localId(o.id); });
      items.push({
        key: o.id, kind: o.kind, id: localId(o.id), chart: r.chart, name: o.title ?? localId(o.id),
        // Its own `summary`, else its chart's agent summary from the catalog, else nothing.
        role: o.summary || (o.kind === "agent" && c?.agents?.find(a => a.id === localId(o.id))?.summary) || "", chartName: name,
        group: own.length ? "todo" : "installed", ...(o.sync ? { sync: o.sync } : {}), health: o.health,
        ...(o.reason ? { reason: o.reason } : {}), since: o.since,
        ...(own[0] ? { action: stepAction(r.chart, own[0]), todo: own } : {}), object: o,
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
  return { ...(doc ? { at: doc.at, target: doc.target, alert: doc.alert } : {}), repair: policy, items };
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
  const demo = source.mode?.() === "demo" ? { demo: true as const } : {};
  if (doc === null) return { ...systemView(undefined, catalog), unread: true, ...demo };
  const problems = checkSystem(doc);
  if (problems.length) throw Object.assign(new Error(`not ${SYSTEM_FORMAT}`), { code: "format", problems });
  return { ...systemView(doc, catalog), ...demo };
}

// ------------------------------------------------------------------ the sources

const UNREAD = new Set(["NoTarget", "NoDocument"]);

/** The owner's server: GET /api/system (the document) and GET /api/charts (the catalog), with the page's token. */
export function systemSource(o: ClientOptions = {}): SystemSource {
  const base = (o.baseUrl ?? "").replace(/\/$/, "");
  const doFetch = o.fetch ?? (typeof fetch === "function" ? fetch.bind(globalThis) : undefined);
  return {
    ...systemSourceOver(fetchTransport(o), o),
    // Read with the token (an <img src> could not send it), shown from a blob.
    async file(chart, file) {
      if (!doFetch) throw new AltaError(0, "network");
      const token = (typeof o.token === "function" ? o.token() : o.token) ?? "";
      const r = await doFetch(`${base}/api/charts/file?id=${encodeURIComponent(chart)}&file=${encodeURIComponent(file)}`, { headers: token ? { "X-Alta-Token": token } : {}, credentials: "same-origin" });
      if (r.status === 404) return undefined;
      if (!r.ok) throw new AltaError(r.status, "error");
      return r.blob();
    },
  };
}
/** The same over any transport (the tests give theirs). */
export function systemSourceOver(transport: Transport, o: Pick<ClientOptions, "token"> = {}): SystemSource {
  const call = callerOver(transport, { token: () => (typeof o.token === "function" ? o.token() : o.token) ?? "" });
  return {
    // A 404 with the route's reason (NoTarget, NoDocument): the route is there, the machine is not read yet. A 500
    // Invalid too: the file an older Alta wrote, being written again.
    system: () => call<SystemDocument>("GET", "/api/system").catch(e => {
      const err = e as AltaError;
      if ((err.status === 404 && UNREAD.has(err.reason ?? "")) || (err.status === 500 && err.reason === "Invalid")) return null;
      throw e;
    }),
    charts: () => call<{ charts?: ListedChart[] }>("GET", "/api/charts").then(r => r.charts ?? []),
    bindingPlan: (kind, provider) => call<BindingPlan>("POST", "/api/system/binding/plan", { kind, provider }),
    bind: (kind, provider, revisions) => call<BindingResult>("POST", "/api/system/binding", { kind, provider, revisions }),
    checkSignins: opts => call<{ read: number; written: boolean }>("POST", "/api/system/signins/check", opts?.ask ? { ask: true } : {}),
    checkAccounts: () => call<{ written: boolean }>("POST", "/api/system/accounts/check", {}),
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
    file: async (chart, file) => { if (!mode) await reading; return (mode === "demo" ? demo : live).file?.(chart, file); },
    bindingPlan: async (kind, provider) => { if (!mode) await reading; const s = mode === "demo" ? demo : live; if (!s.bindingPlan) throw new Error("no plan"); return s.bindingPlan(kind, provider); },
    bind: async (kind, provider, revisions) => { if (!mode) await reading; const s = mode === "demo" ? demo : live; if (!s.bind) throw new Error("no agreement"); return s.bind(kind, provider, revisions); },
    // The demo reads nothing of a machine: its sign-ins stay as its document says them.
    checkSignins: async opts => { if (!mode) await reading; return mode === "demo" ? { read: 0, written: false } : live.checkSignins ? live.checkSignins(opts) : { read: 0, written: false }; },
    checkAccounts: async () => { if (!mode) await reading; return mode === "demo" ? { written: false } : live.checkAccounts ? live.checkAccounts() : { written: false }; },
    mode: () => mode,
  };
}
