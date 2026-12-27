// The pages a person can open, by the address's hash: Setup while the first install is not finished (the spaces once it
// is: App.tsx picks, from the system document's `setup.done`), System on #system (its pages below), Charts on #charts (what the
// agent can do next, the page of a chart added, the drawer that adds one), Flows on #flows, Apps on
// #apps (the apps for Alta OS, those to come, how to add one), and an app for Alta OS on #app/<app id>[/<nav id>]
// (rfcs/0017).
// `#setup/<chart>` is Setup over one chart's install (System's "See the plan"): the guide of one beat over its install
// quest. `#setup/<chart>/<step>` is Setup over that one step of the chart (a todo of System: do the step again), in the
// quest that serves it.
//
// Flows: `#flows` the list; `#flows/<flow>` a flow on its runs, `#flows/<flow>/graph` on its graph;
// `#flows/<flow>/runs/<run>` a run on its graph, `…/runs/<run>/engine` on the engine's own page, `…/runs/<run>/step/<key>`
// on its graph with that instance open (a row of "Waiting for an answer"). Ids are encoded as URI components.
//
// Spaces: `#spaces` the list; `#spaces/<space>` one space on its tab Team, `…/projects`, `…/knowledge`, `…/decisions`,
// `…/skills` its other tabs; `…/knowledge/<document>` a document, `…/decisions/<decision>`
// a decision open (its id URI-encoded); `…/create[/<draft>]` making an agent by talking; `…/agents/<chart>` the page of one instance, `…/agents/<chart>/<view>` that page
// on one of the tabs its chart declares (alta-os-extension-0.1); `…/projects/<project>` the page of one project; `…/add`
// and `…/add/<chart>` adding a chart to the space, `…/projects/<project>/add[/<chart>]` to a project. `#decisions` every decision that waits, all spaces, and `#decisions/<decision>` one open.
//
// Sessions: `#sessions` the sessions of the workspace shown; `#sessions/new` a new one; `#sessions/id/<id>` one session
// (its id URI-encoded). Each may name its workspace (`?space=<space>`, which makes it the one shown), and a new one
// the project it starts in (`&project=<project>`). `#sessions/side` up to four sessions side by side, the ones its query names
// (`?space=<space>&ids=<id>,<id>`; none named: the sessions the server holds open).
//
// Home: `#home`, what waits in the workspace shown: the page the window opens on once the machine is set up.
//
// Dashboards: `#dashboards` the dashboards the agents of the workspace shown made; `#dashboards/<id>` one open.
//
// Automations: `#automations` what the agents of the workspace shown do on their own, as a list; `#automations/week`
// the same over the days of a week; `#automations/new` a new one (`?project=<project>`: in that project);
// `#automations/id/<id>` one automation, `…/change` its form.
//
// Memory: `#memory` the graph of the memory of the workspace shown; `#memory/timeline`, `…/pages`, `…/questions`,
// `…/sources`, `…/voice` its other views. `#memory/<graph, timeline or pages>/<page>` that view with one page open,
// `#memory/questions/<decision>` a question open (ids URI-encoded).
export const PAGES = ["setup", "home", "system", "charts", "flows", "spaces", "sessions", "dashboards", "automations", "memory", "decisions", "apps", "app"] as const;
export type Page = (typeof PAGES)[number];
/** An address that opens no page: none, or a page that does not exist. The window goes where it opens (App.tsx). */
export const noPage = (hash: string): boolean => !(PAGES as readonly string[]).includes(hash.slice(1).split(/[/?]/)[0]);
export const pageOf = (hash: string): Page => {
  const p = hash.slice(1).split(/[/?]/)[0];
  return (PAGES as readonly string[]).includes(p) ? (p as Page) : "home";
};
// An instance of a space other than `default` names its space: `#setup/<chart>/<step>?space=<space>` (as `#charts…` does).
const SETUP = /^#setup\/([a-z0-9][a-z0-9-]{0,63})(?:\/([a-z0-9][a-z0-9-]{0,63}))?(?:\?space=([a-z][a-z0-9-]{1,31}))?$/;
/** The chart whose install `#setup/<chart>` (or one step of it, `#setup/<chart>/<step>`) asks for, or undefined. */
export const chartOf = (hash: string): string | undefined => SETUP.exec(hash)?.[1];
/** The step of the chart `#setup/<chart>/<step>` asks for, or undefined. */
export const stepOf = (hash: string): string | undefined => SETUP.exec(hash)?.[2];
/** The space of the instance `#setup/<chart>…?space=<space>` asks for; undefined for the machine scope and `default`. */
export const setupSpaceOf = (hash: string): string | undefined => SETUP.exec(hash)?.[3];
/** The address of Setup over a chart, or one of its steps, of an instance of `space` (left out: the machine scope, `default`). */
export const setupHash = (chart: string, step?: string, space?: string): string =>
  `#setup/${chart}${step ? `/${step}` : ""}${space && space !== "default" && space !== "machine" ? `?space=${space}` : ""}`;

/**
 * What `#charts…` opens: the catalog (`#charts`), the page of a chart added (`#charts/<chart>`), or the drawer that adds
 * one (`#charts/<chart>/add`), its update to the catalog's version (`#charts/<chart>/update`), or its removal
 * (`#charts/<chart>/remove`: its remove quest, step by step). The update, the removal and the change of a value of an instance of a space name that space: `#charts/<chart>/remove?space=<space>`,
 * `#charts/<chart>/change/<value>?space=<space>` (alta-spaces-0.1 §7: every chart route takes `space`).
 */
/** `tab`: the catalog's tab (`#charts?tab=added`, `#charts?tab=updates`; none: Discover). */
export interface ChartsRoute { chart?: string; act?: "add" | "remove" | "update" | "change"; value?: string; space?: string; tab?: "added" | "updates" }
const CHARTS_TAB = /^#charts\/?\?tab=(added|updates|discover)$/;
const CHARTS = /^#charts(?:\/([a-z0-9][a-z0-9-]{0,63})(?:\/(add|(remove|update|change\/([a-z0-9][a-z0-9-]{0,63}))(?:\?space=([a-z][a-z0-9-]{1,31}))?))?)?\/?$/;
export function chartsRouteOf(hash: string): ChartsRoute {
  const tab = CHARTS_TAB.exec(hash)?.[1];
  if (tab) return tab === "discover" ? {} : { tab: tab as "added" | "updates" };
  const m = CHARTS.exec(hash);
  if (!m?.[1]) return {};
  const space = m[5] ? { space: m[5] } : {};
  if (m[4]) return { chart: m[1], act: "change", value: m[4], ...space };
  return { chart: m[1], ...(m[2] ? { act: (m[3] ?? m[2]) as "add" | "remove" | "update" } : {}), ...space };
}
export const chartsHash = (r: ChartsRoute) =>
  (!r.chart && r.tab ? `#charts?tab=${r.tab}` : r.chart ? `#charts/${r.chart}${r.act === "change" && r.value ? `/change/${r.value}` : r.act && r.act !== "change" ? `/${r.act}` : ""}${r.space && (r.act === "remove" || r.act === "update" || (r.act === "change" && r.value)) ? `?space=${r.space}` : ""}` : "#charts");

/** What `#flows…` opens: the list (no flow), a flow on a tab, or a run on a tab with maybe one instance open. */
export interface FlowsRoute { flow?: string; run?: string; tab: "runs" | "graph" | "engine"; key?: string }
const SEG = "([^/]{1,200})";
const FLOWS = new RegExp(`^#flows(?:/${SEG}(?:/(graph|runs/${SEG}(?:/(engine|step/${SEG}))?))?)?/?$`);
const dec = (s: string | undefined) => { if (s === undefined) return undefined; try { return decodeURIComponent(s); } catch { return undefined; } };
/** The flows route of a hash (`{ tab: "runs" }` alone: the list); undefined when the hash is not a flows one. */
export function flowsRouteOf(hash: string): FlowsRoute | undefined {
  const m = FLOWS.exec(hash);
  if (!m) return pageOf(hash) === "flows" ? { tab: "runs" } : undefined;
  const [, flow, sub, run, more, key] = m;
  if (!flow) return { tab: "runs" };
  if (!run) return { flow: dec(flow), tab: sub === "graph" ? "graph" : "runs" };
  return { flow: dec(flow), run: dec(run), tab: more === "engine" ? "engine" : "graph", ...(key ? { key: dec(key) } : {}) };
}
/** The hash of a flows route (the inverse of flowsRouteOf). */
export function flowsHash(r: Partial<FlowsRoute>): string {
  const e = encodeURIComponent;
  if (!r.flow) return "#flows";
  if (!r.run) return `#flows/${e(r.flow)}${r.tab === "graph" ? "/graph" : ""}`;
  const base = `#flows/${e(r.flow)}/runs/${e(r.run)}`;
  return r.tab === "engine" ? `${base}/engine` : r.key ? `${base}/step/${e(r.key)}` : base;
}

/**
 * What `#system…` opens: System's overview (`#system`), one of its pages (`#system/channels`, `…/sources`,
 * `…/accounts`, `…/machine`; `#system/notifications` with, under it, `…/messages`, `…/week`, `…/new`, `…/mode/<id>`), or what runs object by object (`#system/objects`, the library's list). Under a page of
 * connections, `#system/<page>/<connection id>[/<more>…]` is reserved for one connection's own page: the id is the
 * document's (`provider/telegram`, `chart/google`, `chart/google@bakery`, `sites/bakery`: two segments), the segments
 * after it are that page's own (`tail`). The System frame picks the component (desktop/src/system/connection-pages.ts).
 */
export const SYSTEM_VIEWS = ["overview", "channels", "notifications", "sources", "accounts", "machine", "objects"] as const;
export type SystemView = (typeof SYSTEM_VIEWS)[number];
/** The pages of System that list connections, with the kind of connection each lists (alta.system/1 §3b). */
export const CONNECTION_VIEWS = { channels: "channel", sources: "source", accounts: "account" } as const;
export type ConnectionView = keyof typeof CONNECTION_VIEWS;
export interface SystemRoute { view: SystemView; connection?: string; tail?: string[] }
const SYSTEM = /^#system(?:\/(channels|notifications|sources|accounts|machine|objects)(?:\/(.*?))?)?\/?$/;
/** A connection's id, as alta.system/1 writes it (core/system/connections.ts CONNECTION_ID). */
const CONNECTION_ID = /^(?:provider\/[a-z][a-z0-9-]{0,31}|chart\/[a-z][a-z0-9-]{1,40}(?:@[a-z][a-z0-9-]{1,31})?|sites\/[a-z][a-z0-9-]{1,31})$/;
/** The pages under Notifications: the messages, the week, a new mode, one mode. */
const NOTIFICATIONS = /^(?:messages|week|new|mode\/([a-z][a-z0-9-]{0,40}))$/;
/** The system route of a hash; undefined when the hash is not a system one. A system hash this page does not know: the overview. */
export function systemRouteOf(hash: string): SystemRoute | undefined {
  const m = SYSTEM.exec(hash);
  if (!m) return pageOf(hash) === "system" ? { view: "overview" } : undefined;
  const view = (m[1] ?? "overview") as SystemView;
  if (view === "notifications" && m[2]) {
    const t = NOTIFICATIONS.exec(m[2]);
    return { view, ...(t ? { tail: t[1] ? ["mode", t[1]] : [m[2]] } : {}) };
  }
  if (!m[2] || !(view in CONNECTION_VIEWS)) return { view };
  const segs = m[2].split("/").map(x => dec(x));
  if (segs.some(x => x === undefined || x === "")) return { view };
  const id = `${segs[0]}/${segs[1] ?? ""}`;
  if (!CONNECTION_ID.test(id)) return { view };
  const tail = segs.slice(2) as string[];
  return { view, connection: id, ...(tail.length ? { tail } : {}) };
}
/** The hash of a system route (the inverse of systemRouteOf). */
export function systemHash(r: SystemRoute = { view: "overview" }): string {
  if (r.view === "overview") return "#system";
  const base = `#system/${r.view}`;
  if (r.view === "notifications") return [base, ...(r.tail ?? [])].join("/");
  if (!r.connection || !(r.view in CONNECTION_VIEWS)) return base;
  return `${base}/${r.connection}${r.tail?.length ? `/${r.tail.map(encodeURIComponent).join("/")}` : ""}`;
}
/** The page of System a kind of connection is listed on: a part of the machine on Machine. */
export const connectionViewOf = (kind: "channel" | "source" | "account" | "machine"): ConnectionView | "machine" =>
  kind === "machine" ? "machine" : (Object.entries(CONNECTION_VIEWS).find(([, k]) => k === kind)![0]) as ConnectionView;

/** What `#app/<app id>[/<nav id>]` opens: an app, on one of its nav entries (its first when none is named). */
export interface AppRoute { app: string; nav?: string }
const APP = /^#app\/([a-z][a-z0-9.-]{0,130})(?:\/([a-z][a-z0-9-]{0,31}))?$/;
export function appRouteOf(hash: string): AppRoute | undefined {
  const m = APP.exec(hash);
  return m ? { app: m[1], ...(m[2] ? { nav: m[2] } : {}) } : undefined;
}
export const appHash = (r: AppRoute) => `#app/${r.app}${r.nav ? `/${r.nav}` : ""}`;

/** The tabs of one project besides its overview (RFC 0042). */
export const PROJECT_TABS = ["sessions", "automations", "context"] as const;
export type ProjectTab = (typeof PROJECT_TABS)[number];
/** The tabs of one space. */
export const SPACE_TABS = ["team", "projects", "knowledge", "skills", "decisions", "activity"] as const;
export type SpaceTab = (typeof SPACE_TABS)[number];
/**
 * What `#spaces…` opens: the list; one space on a tab, maybe with one document or decision open; the page of
 * one instance; the page of one project (RFC 0029); or adding a chart to the space or to one of its projects (maybe
 * one chart picked).
 */
export type SpacesRoute =
  | { view: "list" }
  | { view: "space"; space: string; tab: SpaceTab; doc?: string; decision?: string; /** The tab Skills: the skill open. */ skill?: string; /** The tab Activity: the owner's day shown (YYYY-MM-DD); absent: today. */ day?: string }
  | { view: "instance"; space: string; chart: string; tab?: string }
  | { view: "project"; space: string; project: string; /** `…/projects/<project>/sessions`, `…/automations`, `…/context`; absent: its overview. */ tab?: ProjectTab }
  | { view: "add"; space: string; chart?: string; project?: string }
  /** Making an agent by talking (alta-agent-draft-0.1); a draft already begun names it. */
  | { view: "create"; space: string; draft?: string };
const SPACE_SEG = "([a-z][a-z0-9-]{1,31})";
const CHART_SEG = "([a-z0-9][a-z0-9-]{0,63})";
/** The id of a view a chart declares (alta-os-extension-0.1: OS_VIEW_ID). */
const VIEW_SEG = "([a-z][a-z0-9-]{0,31})";
const SPACES = new RegExp(`^#spaces(?:/${SPACE_SEG}(?:/(?:(knowledge|decisions|activity)(?:/${SEG})?|projects(?:/${SPACE_SEG}(?:/(add|sessions|automations|context)(?:/${CHART_SEG})?)?)?|agents/${CHART_SEG}(?:/${VIEW_SEG})?|(add)(?:/${CHART_SEG})?|team|skills(?:/${CHART_SEG})?))?)?/?$`);
const CREATE = new RegExp(`^#spaces/${SPACE_SEG}/create(?:/([a-z0-9]{8}))?/?$`);
/** The spaces route of a hash; undefined when the hash is not a spaces one. A spaces hash this page does not know: the list. */
export function spacesRouteOf(hash: string): SpacesRoute | undefined {
  const made = CREATE.exec(hash);
  if (made) return { view: "create", space: made[1], ...(made[2] ? { draft: made[2] } : {}) };
  const m = SPACES.exec(hash);
  if (!m) return pageOf(hash) === "spaces" ? { view: "list" } : undefined;
  const [, space, tab, item, project, projectAdd, projectChart, chart, view, add, addChart, skill] = m;
  if (!space) return { view: "list" };
  if (project) return projectAdd === "add" ? { view: "add", space, project, ...(projectChart ? { chart: projectChart } : {}) }
    : { view: "project", space, project, ...(projectAdd && !projectChart ? { tab: projectAdd as ProjectTab } : {}) };
  if (/^#spaces\/[^/]+\/projects\/?$/.test(hash)) return { view: "space", space, tab: "projects" };
  if (chart) return { view: "instance", space, chart, ...(view ? { tab: view } : {}) };
  if (add) return { view: "add", space, ...(addChart ? { chart: addChart } : {}) };
  if (/^#spaces\/[^/]+\/skills(\/|$)/.test(hash)) return { view: "space", space, tab: "skills", ...(skill ? { skill } : {}) };
  if (!tab) return { view: "space", space, tab: "team" };
  const t = tab as "knowledge" | "decisions" | "activity";
  const one = dec(item);
  if (item !== undefined && one === undefined) return { view: "space", space, tab: t };
  if (t === "activity") return { view: "space", space, tab: t, ...(one !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(one) ? { day: one } : {}) };
  const key = t === "knowledge" ? "doc" : "decision";
  return { view: "space", space, tab: t, ...(one !== undefined ? { [key]: one } : {}) };
}
/** The hash of a spaces route (the inverse of spacesRouteOf). */
export function spacesHash(r: SpacesRoute): string {
  const e = encodeURIComponent;
  if (r.view === "list") return "#spaces";
  const base = `#spaces/${r.space}`;
  if (r.view === "create") return `${base}/create${r.draft ? `/${r.draft}` : ""}`;
  if (r.view === "instance") return `${base}/agents/${r.chart}${r.tab ? `/${r.tab}` : ""}`;
  if (r.view === "project") return `${base}/projects/${r.project}${r.tab ? `/${r.tab}` : ""}`;
  if (r.view === "add") return `${r.project ? `${base}/projects/${r.project}` : base}/add${r.chart ? `/${r.chart}` : ""}`;
  if (r.tab === "team") return base;
  if (r.tab === "projects") return `${base}/projects`;
  const one = r.tab === "knowledge" ? r.doc : r.tab === "activity" ? r.day : r.tab === "skills" ? r.skill : r.decision;
  return `${base}/${r.tab}${one !== undefined ? `/${e(one)}` : ""}`;
}

/** What `#decisions…` opens: every decision that waits, all spaces, maybe one open (its id URI-encoded). */
export interface DecisionsRoute { decision?: string }
const DECISIONS = new RegExp(`^#decisions(?:/${SEG})?/?$`);
/** The decisions route of a hash; undefined when the hash is not a decisions one. */
export function decisionsRouteOf(hash: string): DecisionsRoute | undefined {
  const m = DECISIONS.exec(hash);
  if (!m) return pageOf(hash) === "decisions" ? {} : undefined;
  const d = dec(m[1]);
  return d !== undefined ? { decision: d } : {};
}
/** The hash of a decisions route (the inverse of decisionsRouteOf). */
export const decisionsHash = (r: DecisionsRoute = {}) => (r.decision !== undefined ? `#decisions/${encodeURIComponent(r.decision)}` : "#decisions");

/** What `#sessions…` opens: the list, a new session, one session, or sessions side by side. `space`: the workspace it names. */
export type SessionsRoute =
  | { view: "list"; space?: string }
  | { view: "new"; space?: string; project?: string; /** The chart whose agent it starts with. */ agent?: string }
  | { view: "session"; id: string; space?: string }
  | { view: "side"; ids: string[]; space?: string };
const SESSIONS = new RegExp(`^#sessions(?:/(?:(new)|(side)|id/([^/?]{1,400})))?/?(?:\\?(?:space=${SPACE_SEG})?(?:&project=${SPACE_SEG})?(?:&agent=${CHART_SEG})?(?:&?ids=([^&]{0,2500}))?)?$`);
/** The sessions route of a hash; undefined when the hash is not a sessions one. A sessions hash this page does not know: the list. */
export function sessionsRouteOf(hash: string): SessionsRoute | undefined {
  const m = SESSIONS.exec(hash);
  if (!m) return pageOf(hash) === "sessions" ? { view: "list" } : undefined;
  const [, fresh, side, one, space, project, agent, ids] = m;
  const at = space ? { space } : {};
  if (fresh) return { view: "new", ...at, ...(space && project ? { project } : {}), ...(space && agent ? { agent } : {}) };
  if (side) return { view: "side", ids: (ids ?? "").split(",").map(x => dec(x) ?? "").filter(Boolean), ...at };
  const id = dec(one);
  return id !== undefined ? { view: "session", id, ...at } : { view: "list", ...at };
}
/** The hash of a sessions route (the inverse of sessionsRouteOf). */
export function sessionsHash(r: SessionsRoute = { view: "list" }): string {
  const q = [...(r.space ? [`space=${r.space}`] : []), ...(r.view === "new" && r.space && r.project ? [`project=${r.project}`] : []),
    ...(r.view === "new" && r.space && r.agent ? [`agent=${r.agent}`] : []),
    ...(r.view === "side" && r.ids.length ? [`ids=${r.ids.map(encodeURIComponent).join(",")}`] : [])].join("&");
  return `#sessions${r.view === "new" ? "/new" : r.view === "side" ? "/side" : r.view === "session" ? `/id/${encodeURIComponent(r.id)}` : ""}${q ? `?${q}` : ""}`;
}

/** What `#dashboards…` opens: the gallery, maybe one dashboard open (its id, as the server gives it). */
export interface DashboardsRoute { id?: string }
const DASHBOARDS = /^#dashboards(?:\/([a-z0-9~-]{1,200}))?\/?$/;
/** The dashboards route of a hash; undefined when the hash is not a dashboards one. */
export function dashboardsRouteOf(hash: string): DashboardsRoute | undefined {
  const m = DASHBOARDS.exec(hash);
  if (!m) return pageOf(hash) === "dashboards" ? {} : undefined;
  return m[1] ? { id: m[1] } : {};
}
/** The hash of a dashboards route (the inverse of dashboardsRouteOf). */
export const dashboardsHash = (r: DashboardsRoute = {}) => (r.id ? `#dashboards/${r.id}` : "#dashboards");

/** What `#automations…` opens: the list, the week, a new automation (maybe in a project), one automation, or its form. */
export type AutomationsRoute =
  | { view: "list" }
  | { view: "week" }
  | { view: "new"; project?: string }
  | { view: "one"; id: string; change?: boolean };
const AUTOMATIONS = new RegExp(`^#automations(?:/(?:(week)|(new)(?:\\?project=${SPACE_SEG})?|id/([A-Za-z0-9_-]{1,200})(/change)?))?/?$`);
/** The automations route of a hash; undefined when the hash is not an automations one. An automations hash this page does not know: the list. */
export function automationsRouteOf(hash: string): AutomationsRoute | undefined {
  const m = AUTOMATIONS.exec(hash);
  if (!m) return pageOf(hash) === "automations" ? { view: "list" } : undefined;
  const [, week, fresh, project, id, change] = m;
  if (week) return { view: "week" };
  if (fresh) return { view: "new", ...(project ? { project } : {}) };
  if (id) return { view: "one", id, ...(change ? { change: true } : {}) };
  return { view: "list" };
}
/** The hash of an automations route (the inverse of automationsRouteOf). */
export function automationsHash(r: AutomationsRoute = { view: "list" }): string {
  if (r.view === "week") return "#automations/week";
  if (r.view === "new") return `#automations/new${r.project ? `?project=${r.project}` : ""}`;
  if (r.view === "one") return `#automations/id/${r.id}${r.change ? "/change" : ""}`;
  return "#automations";
}

/** The views of the page Memory. */
export const MEMORY_TABS = ["graph", "timeline", "pages", "questions", "sources", "voice"] as const;
export type MemoryTab = (typeof MEMORY_TABS)[number];
/** What `#memory…` opens: a view, maybe with one page (or one question) open, its id decoded. */
export interface MemoryRoute { tab: MemoryTab; id?: string }
const MEMORY = new RegExp(`^#memory(?:/(?:(graph|timeline|pages|questions)(?:/${SEG})?|(sources|voice)))?/?$`);
/** The memory route of a hash; undefined when the hash is not a memory one. A memory hash this page does not know: the graph. */
export function memoryRouteOf(hash: string): MemoryRoute | undefined {
  const m = MEMORY.exec(hash);
  if (!m) return pageOf(hash) === "memory" ? { tab: "graph" } : undefined;
  const id = dec(m[2]);
  return { tab: (m[1] ?? m[3] ?? "graph") as MemoryTab, ...(id !== undefined ? { id } : {}) };
}
/** The hash of a memory route (the inverse of memoryRouteOf). */
export const memoryHash = (r: MemoryRoute = { tab: "graph" }): string =>
  (r.id !== undefined ? `#memory/${r.tab}/${encodeURIComponent(r.id)}` : r.tab === "graph" ? "#memory" : `#memory/${r.tab}`);
