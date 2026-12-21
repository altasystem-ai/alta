// The dashboards without a server (the static demo, the tests): the example space's three, from the same files a
// server started with --demo answers from (content/demo/dashboards.demo.json and the manifests beside the pages).
// The pages themselves are files of the demo: `frames` gives the address of each, by name (the page that shows them
// knows where its own files are). Nothing talks to a server.
import index from "../../../../content/demo/dashboards.demo.json";
import orders from "../../../../content/demo/dashboards/orders-week.json";
import visits from "../../../../content/demo/dashboards/site-visits.json";
import invoices from "../../../../content/demo/dashboards/pending-invoices.json";
import type { DashboardRow, DashboardsSource } from "../flows/dashboards";
import type { Text } from "../model";

const MANIFESTS: Record<string, { title: Text }> = { "orders-week": orders, "site-visits": visits, "pending-invoices": invoices };
type Entry = { name: string; agent?: DashboardRow["agent"]; project?: DashboardRow["project"]; minutesAgo?: number };
/** The demo's index: the space, and where each dashboard is. */
export const DEMO_DASHBOARDS = index as unknown as { space: string; dashboards: Entry[] };

export function dashboardsDemo(o: { frames?: Readonly<Record<string, string>>; now?: () => number } = {}): DashboardsSource {
  const now = o.now ?? (() => Date.now());
  return {
    list: async space => (space !== DEMO_DASHBOARDS.space ? [] : DEMO_DASHBOARDS.dashboards.filter(d => MANIFESTS[d.name]).map(d => ({
      id: d.project ? `p~${d.project.id}~${d.name}` : `a~${d.agent!.chart}~${d.agent!.agent}~${d.name}`,
      space, title: MANIFESTS[d.name].title, ...(d.agent ? { agent: d.agent } : {}), ...(d.project ? { project: d.project } : {}),
      updatedAt: new Date(now() - (d.minutesAgo ?? 0) * 60_000).toISOString(), bytes: 0, frame: o.frames?.[d.name] ?? `dashboards/${d.name}.html`,
    }))),
    mode: () => "demo",
  };
}
