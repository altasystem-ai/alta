// Where the page of dashboards reads from: the owner's server (GET /api/dashboards, with the token this tab keeps),
// or, without a server (the page opened alone), the UI library's demo: the example space's three dashboards, whose
// pages are files of this build.
import { dashboardsSource, type DashboardsSource } from "@altasystem/ui-core";
import { dashboardsDemo } from "@altasystem/ui-core/testing";
import { takeToken, type Session } from "../journey/session";
import orders from "../../../content/demo/dashboards/orders-week.html?url";
import visits from "../../../content/demo/dashboards/site-visits.html?url";
import invoices from "../../../content/demo/dashboards/pending-invoices.html?url";

const sources = new WeakMap<Session, DashboardsSource>();

export function dashboardsSourceOf(session: Session): DashboardsSource {
  let s = sources.get(session);
  if (!s) {
    s = session.demo ? dashboardsDemo({ frames: { "orders-week": orders, "site-visits": visits, "pending-invoices": invoices } }) : dashboardsSource({ token: () => takeToken() });
    sources.set(session, s);
  }
  return s;
}

/** How often the gallery reads the list again. */
export const DASHBOARDS_POLL_MS = 60_000;
