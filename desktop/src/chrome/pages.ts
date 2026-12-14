// The pages a person can open, by the address's hash: Setup by default, System on #system, Charts on #charts (what the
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
export const PAGES = ["setup", "system", "charts", "flows", "apps", "app"] as const;
export type Page = (typeof PAGES)[number];
export const pageOf = (hash: string): Page => {
  const p = hash.slice(1).split("/")[0];
  return (PAGES as readonly string[]).includes(p) ? (p as Page) : "setup";
};
const SETUP = /^#setup\/([a-z0-9][a-z0-9-]{0,63})(?:\/([a-z0-9][a-z0-9-]{0,63}))?$/;
/** The chart whose install `#setup/<chart>` (or one step of it, `#setup/<chart>/<step>`) asks for, or undefined. */
export const chartOf = (hash: string): string | undefined => SETUP.exec(hash)?.[1];
/** The step of the chart `#setup/<chart>/<step>` asks for, or undefined. */
export const stepOf = (hash: string): string | undefined => SETUP.exec(hash)?.[2];

/**
 * What `#charts…` opens: the catalog (`#charts`), the page of a chart added (`#charts/<chart>`), or the drawer that adds
 * one (`#charts/<chart>/add`), or its removal (`#charts/<chart>/remove`: its remove quest, step by step).
 */
export interface ChartsRoute { chart?: string; act?: "add" | "remove" | "change"; value?: string }
const CHARTS = /^#charts(?:\/([a-z0-9][a-z0-9-]{0,63})(?:\/(add|remove|change\/([a-z0-9][a-z0-9-]{0,63})))?)?\/?$/;
export function chartsRouteOf(hash: string): ChartsRoute {
  const m = CHARTS.exec(hash);
  if (!m?.[1]) return {};
  if (m[3]) return { chart: m[1], act: "change", value: m[3] };
  return { chart: m[1], ...(m[2] ? { act: m[2] as "add" | "remove" } : {}) };
}
export const chartsHash = (r: ChartsRoute) =>
  (r.chart ? `#charts/${r.chart}${r.act === "change" && r.value ? `/change/${r.value}` : r.act && r.act !== "change" ? `/${r.act}` : ""}` : "#charts");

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

/** What `#app/<app id>[/<nav id>]` opens: an app, on one of its nav entries (its first when none is named). */
export interface AppRoute { app: string; nav?: string }
const APP = /^#app\/([a-z][a-z0-9.-]{0,130})(?:\/([a-z][a-z0-9-]{0,31}))?$/;
export function appRouteOf(hash: string): AppRoute | undefined {
  const m = APP.exec(hash);
  return m ? { app: m[1], ...(m[2] ? { nav: m[2] } : {}) } : undefined;
}
export const appHash = (r: AppRoute) => `#app/${r.app}${r.nav ? `/${r.nav}` : ""}`;
