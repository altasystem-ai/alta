// The parts of the menu (Sidebar.tsx) and what each holds. The menu has one level: Home, Dashboards, Automations,
// Memory, Team and Settings. A part that holds several pages lists them as tabs at the top of each (PartHead.tsx):
//   - Automations: what runs on its own (`#automations…`), and the flows (`#flows…`);
//   - Memory: its own views (memory/tabs.tsx), and the documents of the workspace (`…/knowledge`);
//   - Team: the agents of the workspace, their skills (`…/skills`), and what can be added (`#charts…`);
//   - Settings: what is left to do (`#system`), the channels, the sources, the accounts, this Mac, the apps (`#apps`;
//     an app open has its own entries as tabs, under its name).
// The projects, the sessions, the decisions and the activity of a day belong to no part; a guide that fills the page
// (adding a chart, making an agent) shows no tabs.
import type { Key } from "../i18n/strings";
import { spacesHash, systemHash, type ChartsRoute, type Page, type SpacesRoute, type SystemRoute, type SystemView } from "./pages";

export type Part = "home" | "dashboards" | "automations" | "memory" | "team" | "settings";
/** Where the window is: the page, and the route of the pages that have several. */
export interface Place { page: Page; spaces?: SpacesRoute; charts?: ChartsRoute; system?: SystemRoute }

/** The part of the menu a place belongs to; undefined when it belongs to none. */
export function partOf({ page, spaces: r }: Place): Part | undefined {
  if (page === "home" || page === "dashboards" || page === "automations" || page === "memory") return page;
  if (page === "flows") return "automations";
  if (page === "charts") return "team";
  if (page === "system" || page === "apps" || page === "app") return "settings";
  if (page !== "spaces" || !r) return undefined;
  if (r.view === "space") return r.tab === "knowledge" ? "memory" : r.tab === "team" || r.tab === "skills" ? "team" : undefined;
  return r.view === "instance" || r.view === "create" || (r.view === "add" && !r.project) ? "team" : undefined;
}

/** One tab: its address, its name, and whether it is the page shown (`page`) or holds it (`true`). */
export interface PartTab { id: string; key: Key; href: string; on?: "page" | "true" }

/** The pages of Settings that are System's, in the order of the tabs. */
const SYSTEM_TABS: { view: Exclude<SystemView, "objects">; key: Key }[] = [
  { view: "overview", key: "nav.system.overview" }, { view: "channels", key: "nav.system.channels" }, { view: "notifications", key: "nav.system.notifications" }, { view: "sources", key: "nav.system.sources" },
  { view: "accounts", key: "nav.system.accounts" }, { view: "machine", key: "nav.system.machine" },
];

/** The tabs of a place, for the workspace `space`; none where the part has one page, or draws its own (Memory, an app). */
export function tabsOf(place: Place, space: string): PartTab[] {
  const { page, spaces: r, charts, system } = place;
  const at = (here: boolean, bare = true): PartTab["on"] => (here ? (bare ? "page" : "true") : undefined);
  switch (partOf(place)) {
    case "automations": return [
      { id: "automations", key: "nav.automations.planned", href: "#automations", on: at(page === "automations") },
      { id: "flows", key: "nav.flows", href: "#flows", on: at(page === "flows") },
    ];
    case "team": {
      if (r?.view === "create" || charts?.act) return [];
      const skills = r?.view === "space" && r.tab === "skills";
      return [
        { id: "team", key: "nav.team.agents", href: spacesHash({ view: "space", space, tab: "team" }), on: at(page === "spaces" && !skills, r?.view === "space") },
        { id: "skills", key: "nav.team.skills", href: spacesHash({ view: "space", space, tab: "skills" }), on: at(skills) },
        { id: "charts", key: "nav.team.add", href: "#charts", on: at(page === "charts", !charts?.chart) },
      ];
    }
    case "settings": return page === "app" ? [] : [
      ...SYSTEM_TABS.map(({ view, key }) => ({
        id: view, key, href: systemHash({ view }),
        on: at(page === "system" && (system?.view === view || (view === "overview" && system?.view === "objects")), !system?.connection && !system?.tail && system?.view !== "objects"),
      })),
      { id: "apps", key: "nav.apps" as const, href: "#apps", on: at(page === "apps") },
    ];
    default: return [];
  }
}
