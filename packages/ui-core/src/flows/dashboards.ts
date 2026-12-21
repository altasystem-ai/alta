// The dashboards the agents of a space made (alta-dashboard-0.1), over the owner's server: a page lists them and shows
// each one in a frame. The page of a dashboard is an agent's own file: the frame gives it nothing (DASHBOARD_SANDBOX),
// and the server serves it under a policy that lets no request leave it.
//
//   GET /api/dashboards?space=…   the dashboards of the space, the newest first
//
//   dashboardsSource({ token })   the owner's server; dashboardsDemo() (testing/) without one.
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { Text } from "../model";

/** One dashboard of the list. Every word of it is shown as text. */
export interface DashboardRow {
  id: string; space: string; title: Text;
  /** The agent that made it, when it is one of the space. */
  agent?: { chart: string; agent: string; title: Text };
  /** The project whose folder holds it. */
  project?: { id: string; title: string };
  /** ISO time its data was last written. */
  updatedAt: string;
  bytes: number;
  /** The address of its page, for a frame: a path of the server (or, in the demo, of the page's own files). */
  frame: string;
}
export interface DashboardsSource {
  list(space: string): Promise<DashboardRow[]>;
  mode(): "live" | "demo";
}

/** The `sandbox` of the frame that shows a dashboard: its scripts run in an origin of its own, and nothing else is allowed. */
export const DASHBOARD_SANDBOX = "allow-scripts";
/** The address a frame opens: the row's `frame`, then the language shown as its fragment (a page may read it, `:target`). */
export const dashboardFrameSrc = (row: Pick<DashboardRow, "frame">, lang: "en" | "fr", base = ""): string => `${base.replace(/\/$/, "")}${row.frame}#${lang}`;

export function dashboardsSource(o: ClientOptions = {}): DashboardsSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return dashboardsSourceOver(fetchTransport(o), { token });
}
/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function dashboardsSourceOver(transport: Transport, o: { token?: () => string } = {}): DashboardsSource {
  const call = callerOver(transport, o);
  return {
    list: space => call<{ dashboards: DashboardRow[] }>("GET", `/api/dashboards?space=${encodeURIComponent(space)}`).then(r => r.dashboards ?? []),
    mode: () => "live",
  };
}

/** The places the dashboards of a list are in, for a filter: the space's own (an agent's folder), then each project once, in the order met. */
export function dashboardPlaces(rows: readonly DashboardRow[]): { space: boolean; projects: { id: string; title: string }[] } {
  const projects = new Map<string, { id: string; title: string }>();
  for (const r of rows) if (r.project && !projects.has(r.project.id)) projects.set(r.project.id, r.project);
  return { space: rows.some(r => !r.project), projects: [...projects.values()] };
}
/** The rows of one place: `""` every one, `"space"` those of no project, else those of that project. */
export const dashboardsIn = (rows: readonly DashboardRow[], place: string): DashboardRow[] =>
  rows.filter(r => place === "" || (place === "space" ? !r.project : r.project?.id === place));
