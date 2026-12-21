// What every page and tab of a space receives from the shell (SpacesPage.tsx): the source of the routes, the space as
// the list shows it, the machine's document as last read. A part written apart (the tabs Knowledge, Decisions and
// Threads, the page of one instance, adding a chart) takes these props and nothing else from the shell, so that it
// never needs to edit App.tsx, chrome/pages.ts, chrome/Sidebar.tsx or i18n/strings.ts.
import type { AltaClient, InstanceRow, ProjectRow, SpaceRow, SpacesSource, SystemDocument } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";

export interface SpaceProps {
  lang: Lang;
  /** The routes of spaces, knowledge, decisions and threads (or the demo's, read only). */
  source: SpacesSource;
  /** The space as the list shows it: the document's fields, its instances (the lead first), what waits. */
  space: SpaceRow;
  /** The machine's document as last read (GET /api/system). */
  system: SystemDocument;
  /** The demo's source without a server: nothing can change, the page says it shows an example. */
  example: boolean;
  /** Opens an address of the page (sets location.hash): build it with spacesHash / decisionsHash of chrome/pages. */
  go(hash: string): void;
  /** Reads the machine's document and the queue again (after a gesture that changed them). */
  refresh(): void;
  /** The client of the run engine, for an action's plan card (the search by meaning of the tab Knowledge). */
  client?: AltaClient;
}

/** The page of one instance (`#spaces/<space>/agents/<chart>[/<view>]`). `instance` is undefined when the space has no such chart. */
export interface InstanceProps extends SpaceProps {
  chart: string; instance?: InstanceRow;
  /** The tab its chart declares that the address names (`…/agents/<chart>/<view>`); undefined: the common tab. */
  tab?: string;
}

/** Adding a chart to a space (`#spaces/<space>/add`, `#spaces/<space>/add/<chart>`): the session, for the charts'
 *  catalog and the setup drawer (as ChartsPage uses them). */
export interface AddChartProps extends SpaceProps { session: Session; chart?: string; /** Installing in this project (`#spaces/<space>/projects/<project>/add…`, RFC 0029 §3). */ project?: ProjectRow }

/** The page of one project (`#spaces/<space>/projects/<project>`, RFC 0029). `project` is undefined when the space has
 *  no such project; the session, for the catalog of the project. */
export interface ProjectProps extends SpaceProps { session: Session; projectId: string; project?: ProjectRow; /** The tab the address names (RFC 0042); undefined: its overview. */ tab?: "sessions" | "automations" | "context" }
