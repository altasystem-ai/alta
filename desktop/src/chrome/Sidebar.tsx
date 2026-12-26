// The left bar of Alta OS: its name, its pages, the workspace shown and the language. What it lists follows the
// machine's document (alta.system/1 `setup`, read once for the window, desktop/src/system/source.ts), never a count of
// the page:
//   - while the first install is not finished (or no document is read for this machine yet): Setup alone, its
//     page saying how far it is;
//   - while a line of the install goes on in the background (`setup.behind`): "Downloading" first, with its percentage;
//   - once it is: "New session" (⌘N / Ctrl+N), Home (with the decisions that wait in the workspace shown,
//     `waiting.spaces[<id>]` of GET /api/decisions), Dashboards, Automations and Memory, the projects of the workspace shown (the document's,
//     "See all" and "+" open the tab Projects), its sessions (the rows of GET /api/sessions: those that wait and those
//     that run first, as the server marks them, with how many wait; "See all" opens the Sessions page, "+" a new
//     session), a line, and "Configure", folded: what is installed in the workspace (Team, Knowledge, Threads, Charts)
//     and the machine (Flows, Apps: while an app with several entries is open, its entries follow under it; System: its
//     five pages under it while it is open, Overview with the count of todos, Channels, Sources, Accounts, Machine).
//     Folded, Configure shows the count of todos (`todo.length`) when there is any; it is open while one of its pages
//     is the one shown. Decisions and Activity open from Home.
// Setup is then no longer in the menu: a step to do again opens from System's overview. While the document cannot be
// read at all (the server does not answer), every page is listed, those of a workspace for `default`. At the foot, the
// workspace shown and the way to change it (WorkspacePicker), the Mac app's version and its updates (UpdateCard), and
// the language.
import { useEffect, useState } from "react";
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import { DEFAULT_SPACE, recentSessions, waitingSessions, type SessionRow } from "@altasystem/ui-core";
import { appHash, sessionsHash, spacesHash, systemHash, type Page, type SessionsRoute, type SpaceTab, type SpacesRoute, type SystemRoute, type SystemView } from "./pages";
import { t as tSpace } from "../spaces/strings";
import type { App } from "../apps/apps";
import type { SystemDoc } from "../system/source";
import { setupOnly } from "../system/source";
import { restWords, type Rest } from "../setup/rest";
import { UpdateCard } from "./UpdateCard";
import { WorkspacePicker } from "./WorkspacePicker";
import { useCurrentSpace } from "./workspace";

/** The most sessions the menu lists. */
export const MENU_SESSIONS = 5;
/** The shortcut of "New session", as the keyboard of this machine writes it. */
export const newSessionKeys = (): string => (typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "") ? "⌘N" : "Ctrl+N");
/** What is installed in the workspace shown (Charts closes that part). */
const INSTALLED: SpaceTab[] = ["team", "knowledge", "skills", "threads"];
/** The machine's pages, before System. */
const MACHINE: { page: Page; key: Key }[] = [{ page: "flows", key: "nav.flows" }, { page: "apps", key: "nav.apps" }];
/** System's pages, in the menu's order. */
export const SYSTEM_PAGES: { view: Exclude<SystemView, "objects">; key: Key }[] = [
  { view: "overview", key: "nav.system.overview" }, { view: "channels", key: "nav.system.channels" }, { view: "sources", key: "nav.system.sources" },
  { view: "accounts", key: "nav.system.accounts" }, { view: "machine", key: "nav.system.machine" },
];

function Glyph({ name }: { name: string }) {
  // Plain line glyphs in the alta look: 1.5 px strokes, square ends.
  const p: Record<string, string> = {
    "nav.setup": "M4 4h12v12H4z M7 10l2 2 4-4",
    // A wheel and its spokes: what is set.
    "nav.system": "M7.5 10a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0 M10 2.5v3 M10 14.5v3 M2.5 10h3 M14.5 10h3 M4.7 4.7l2.1 2.1 M13.2 13.2l2.1 2.1 M4.7 15.3l2.1-2.1 M13.2 6.8l2.1-2.1",
    // Four squares, the last one being added: what the agent can do next.
    "nav.charts": "M3 3h6v6H3z M11 3h6v6h-6z M3 11h6v6H3z M14 11v6 M11 14h6",
    // Two steps joined: a box, a line down and across, another box.
    "nav.flows": "M3 3h6v5H3z M11 12h6v5h-6z M6 8v6.5h5",
    // Two heads and shoulders: the team.
    "team": "M5 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M11 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M3 16c0-3 2-4.5 4-4.5s4 1.5 4 4.5 M11 11.5c2 0 4 1.5 4 4.5",
    // A folder: a project.
    "projects": "M3 5h5l1.5 2H17v9H3z",
    // A page with its lines: what the workspace knows.
    "knowledge": "M4 3h9l3 3v11H4z M7 8h6 M7 11h6 M7 14h4",
    // A cap: what the agents learned.
    "skills": "M2 8l8-4 8 4-8 4z M5.5 10v4c2.5 2 6.5 2 9 0v-4 M18 8v5",
    // A tick: what waits for a yes.
    "decisions": "M3 10l4 4 10-10",
    // A speech bubble: the threads.
    "threads": "M3 4h14v9H8l-4 3v-3H3z",
    // A pulse: what happened.
    "activity": "M2.5 10h4l2-5 3 10 2-5h4",
    // A house: what waits.
    "nav.home": "M3 9l7-6 7 6v8H3z M8 17v-5h4v5",
    // Four tiles of two sizes: the dashboards.
    "nav.dashboards": "M3 3h6v8H3z M11 3h6v4h-6z M11 9h6v8h-6z M3 13h6v4H3z",
    // A clock: what runs on its own, and when.
    "nav.automations": "M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0 M10 6v4l3 2",
    // Four points and what links them: the memory.
    "nav.memory": "M3 3h4v4H3z M13 5h4v4h-4z M4 13h4v4H4z M13 13h4v4h-4z M7 5l6 2 M5 7l1 6 M8 15h5 M15 9v4",
    // Three tiles and a plus: the apps, and room for one more.
    "nav.apps": "M3 3h6v6H3z M11 3h6v6h-6z M3 11h6v6H3z M14 11.5v5 M11.5 14h5",
  };
  return (
    <svg className="glyph" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={p[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

export function Sidebar({ setUp, rest, lang, setLang, demo, page, apps, current, token, system, systemRoute, spacesRoute, sessionsRoute, sessions, spaceWaiting, automationsLook = 0 }: {
  /** The first setup is over: the whole menu. */ setUp: boolean; /** What still installs in the background. */ rest?: Rest; lang: Lang; setLang(l: Lang): void; demo: boolean; page: Page; apps: App[]; current?: { app: string; nav: string }; token?: string;
  /** The machine's document, as the window read it. */
  system: SystemDoc;
  /** The page of System shown, when System is open. */
  systemRoute?: SystemRoute;
  /** The page of a workspace shown, when one is. */
  spacesRoute?: SpacesRoute;
  /** The page of sessions shown, when one is. */
  sessionsRoute?: SessionsRoute;
  /** The sessions of the workspace shown, as GET /api/sessions lists them; undefined while they are not read. */
  sessions?: readonly SessionRow[];
  /** How many automations of the workspace shown failed the last time they ran. */
  automationsLook?: number;
  /** The decisions that wait in one space; undefined without a queue. */
  spaceWaiting?: (space: string) => number | undefined;
}) {
  const open = current ? apps.find(a => a.id === current.app) : undefined;
  const isOn = (p: Page) => page === p || (p === "apps" && page === "app");
  // The demo shows the menu of a machine set up, whatever its document says.
  const first = !demo && !setUp && setupOnly(system);
  const all = !demo && system.state === "error";
  const doc = system.state === "ready" ? system.doc : undefined;
  const todo = doc?.todo.length ?? 0;
  const todoWords = todo === 1 ? tr(lang, "nav.todoOne") : tr(lang, "nav.todo", { n: todo });
  const space = useCurrentSpace(doc?.spaces);

  const setupEntry = (
    <li key="setup">
      <a className="nav-item" aria-current={page === "setup" ? "page" : undefined} href="#setup">
        <Glyph name="nav.setup" />
        <span>{tr(lang, "nav.setup")}</span>
      </a>
    </li>
  );
  // What still installs in the background: always in the menu, with how far it is or that it stopped.
  const behindCount = rest && (rest.stopped || rest.waits ? tr(lang, "nav.behindStopped") : rest.percent ? tr(lang, "ready.restPercent", { n: String(rest.percent) }) : undefined);
  const behindEntry = rest && (
    <li key="behind" className="nav-with-count" data-part="nav-behind" title={restWords(lang, rest) || undefined}>
      <a className="nav-item" aria-current={page === "setup" ? "page" : undefined} href="#setup"><Glyph name="nav.setup" /><span>{tr(lang, "nav.behind")}</span></a>
      {behindCount && <span className={rest.stopped || rest.waits ? "nav-count" : "nav-count nav-count-quiet"} role="note" aria-label={restWords(lang, rest)}>{behindCount}</span>}
    </li>
  );
  // The page of the workspace shown, and whether it is that page itself or something in it (a document, an agent, a
  // project, a chart being added).
  const spaceId = space?.id ?? DEFAULT_SPACE;
  const route = page === "spaces" ? spacesRoute : undefined;
  const tabOn = (tab: SpaceTab): "page" | "true" | undefined => {
    if (!route || route.view === "list" || route.space !== spaceId) return undefined;
    const at: SpaceTab = route.view === "space" ? route.tab : route.view === "project" || (route.view === "add" && route.project) ? "projects" : "team";
    if (at !== tab) return undefined;
    const bare = route.view === "space" && !route.doc && !route.thread && !route.decision && !route.day;
    return bare ? "page" : "true";
  };
  const spaceEntry = (tab: SpaceTab) => (
    <li key={tab}>
      <a className="nav-item" aria-current={tabOn(tab)} href={spacesHash({ view: "space", space: spaceId, tab })}>
        <Glyph name={tab} />
        <span>{tSpace(lang, `tab.${tab}` as const)}</span>
      </a>
    </li>
  );
  // Home, with the decisions that wait in the workspace shown, and the dashboards.
  const waitingD = spaceWaiting?.(spaceId) ?? 0;
  const waitingDWords = waitingD === 1 ? tr(lang, "nav.waitingOne") : tr(lang, "nav.waiting", { n: waitingD });
  const lookWords = automationsLook === 1 ? tr(lang, "nav.automationsLookOne") : tr(lang, "nav.automationsLook", { n: automationsLook });
  const topEntries = (
    <>
      <li className={waitingD > 0 ? "nav-with-count" : undefined}>
        <a className="nav-item" aria-current={page === "home" ? "page" : undefined} href="#home"><Glyph name="nav.home" /><span>{tr(lang, "nav.home")}</span></a>
        {waitingD > 0 && <span className="nav-count" role="note" aria-label={waitingDWords} title={waitingDWords}>{waitingD}</span>}
      </li>
      <li>
        <a className="nav-item" aria-current={page === "dashboards" ? "page" : undefined} href="#dashboards"><Glyph name="nav.dashboards" /><span>{tr(lang, "nav.dashboards")}</span></a>
      </li>
      <li className={automationsLook > 0 ? "nav-with-count" : undefined}>
        <a className="nav-item" aria-current={page === "automations" ? "page" : undefined} href="#automations"><Glyph name="nav.automations" /><span>{tr(lang, "nav.automations")}</span></a>
        {automationsLook > 0 && <span className="nav-count" role="note" aria-label={lookWords} title={lookWords}>{automationsLook}</span>}
      </li>
      <li>
        <a className="nav-item" aria-current={page === "memory" ? "page" : undefined} href="#memory"><Glyph name="nav.memory" /><span>{tr(lang, "nav.memory")}</span></a>
      </li>
    </>
  );
  const plus = <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path d="M10 4v12 M4 10h12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>;
  const more = (href: string, on: boolean, part: string) => (
    <li><a className="nav-row nav-more" data-part={part} aria-current={on ? "page" : undefined} href={href}>{tr(lang, "nav.seeAll")} <span aria-hidden="true">→</span></a></li>
  );
  // The projects of the workspace shown, as the document names them.
  const projectsHref = spacesHash({ view: "space", space: spaceId, tab: "projects" });
  const projectOn = route && route.view !== "list" && route.space === spaceId && (route.view === "project" || route.view === "add") ? route.project : undefined;
  const projectsGroup = (
    <section className="nav-group" aria-labelledby="nav-projects" data-part="nav-projects">
      <div className="nav-group-head">
        <h2 className="nav-group-title" id="nav-projects">{tr(lang, "nav.projects")}</h2>
        <a className="nav-group-add" href={projectsHref} aria-label={tr(lang, "nav.newProject")} title={tr(lang, "nav.newProject")}>{plus}</a>
      </div>
      <ul className="nav">
        {(space?.projects ?? []).map(p => (
          <li key={p.id}>
            <a className="nav-row" data-project={p.id} aria-current={projectOn === p.id ? "page" : undefined} href={spacesHash({ view: "project", space: spaceId, project: p.id })}><span className="nav-row-name">{p.title}</span></a>
          </li>
        ))}
        {more(projectsHref, tabOn("projects") === "page", "projects-all")}
      </ul>
    </section>
  );
  // Its sessions: those that wait and those that run first, as the server marks them.
  const sRoute = page === "sessions" ? sessionsRoute : undefined;
  const waitingN = waitingSessions(sessions ?? []);
  const waitingWords = waitingN === 1 ? tr(lang, "nav.sessionsWaitingOne") : tr(lang, "nav.sessionsWaiting", { n: waitingN });
  const newHref = sessionsHash({ view: "new", space: spaceId });
  const sessionsGroup = (
    <section className="nav-group" aria-labelledby="nav-sessions" data-part="nav-sessions">
      <div className="nav-group-head">
        <h2 className="nav-group-title" id="nav-sessions">{tr(lang, "nav.sessions")}</h2>
        {waitingN > 0 && <span className="nav-group-count" role="note" aria-label={waitingWords} title={waitingWords}>{waitingN}</span>}
        <a className="nav-group-add" href={newHref} aria-label={tr(lang, "nav.newSession")} title={tr(lang, "nav.newSession")}>{plus}</a>
      </div>
      <ul className="nav">
        {recentSessions(sessions ?? [], MENU_SESSIONS).map(r => (
          <li key={r.id}>
            <a className="nav-row" data-session={r.id} data-state={r.state} aria-current={sRoute?.view === "session" && sRoute.id === r.id ? "page" : undefined} href={sessionsHash({ view: "session", id: r.id, space: r.space })}>
              <span className="session-mark" data-state={r.state ?? "idle"} role={r.state ? "img" : undefined} aria-hidden={r.state ? undefined : true} aria-label={r.state ? tr(lang, `nav.session.${r.state}` as const) : undefined} />
              <span className="nav-row-name">{r.title || tr(lang, "nav.sessionUntitled")}</span>
            </a>
          </li>
        ))}
        {more(sessionsHash({ view: "list", space: spaceId }), sRoute?.view === "list" || sRoute?.view === "side", "sessions-all")}
      </ul>
    </section>
  );
  const pageEntry = (n: { page: Page; key: Key }) => (
    <li key={n.page}>
      <a className="nav-item" aria-current={isOn(n.page) ? (page === "app" ? "true" : "page") : undefined} href={`#${n.page}`}>
        <Glyph name={n.key} />
        <span>{tr(lang, n.key)}</span>
      </a>
      {n.page === "apps" && open && (
        <ul className="nav nav-subs">
          {open.nav.length > 1
            ? open.nav.map(e => (
              <li key={e.id}>
                <a className="nav-item nav-sub" aria-current={current?.nav === e.id ? "page" : undefined} href={appHash({ app: open.id, nav: e.id })}>
                  <span>{textIn(open.name, lang)} · {textIn(e.label, lang)}</span>
                </a>
              </li>
            ))
            : (
              <li>
                <a className="nav-item nav-sub" aria-current="page" href={appHash({ app: open.id })}>
                  <span>{textIn(open.name, lang)}</span>
                </a>
              </li>
            )}
        </ul>
      )}
    </li>
  );
  const systemOpen = page === "system";
  const systemEntry = (
    <li key="system" className={!systemOpen && todo > 0 ? "nav-with-count" : undefined}>
      <a className={`nav-item${systemOpen ? " nav-parent" : ""}`} aria-current={systemOpen ? "true" : undefined} href="#system">
        <Glyph name="nav.system" />
        <span>{tr(lang, "nav.system")}</span>
      </a>
      {!systemOpen && todo > 0 && (
        <a className="nav-count" href="#system" aria-label={todoWords} title={todoWords}>{todo}</a>
      )}
      {systemOpen && (
        <ul className="nav nav-subs" aria-label={tr(lang, "nav.systemPages")}>
          {SYSTEM_PAGES.map(s => {
            const on = systemRoute?.view === s.view || (s.view === "overview" && systemRoute?.view === "objects");
            return (
              <li key={s.view} className={s.view === "overview" && todo > 0 ? "nav-with-count" : undefined}>
                <a className="nav-item nav-sub" aria-current={on ? (systemRoute?.connection || systemRoute?.view === "objects" ? "true" : "page") : undefined} href={systemHash({ view: s.view })}>
                  <span>{tr(lang, s.key)}</span>
                </a>
                {s.view === "overview" && todo > 0 && (
                  <span className="nav-count nav-count-quiet" role="note" aria-label={todoWords} title={todoWords}>{todo}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
  // Configure: open while one of its pages is the one shown, else as the owner left it.
  const inConfigure = systemOpen || page === "charts" || page === "flows" || isOn("apps") || INSTALLED.some(tab => tabOn(tab) !== undefined);
  const [toggled, setToggled] = useState<boolean>();
  useEffect(() => setToggled(undefined), [inConfigure]);
  const configOpen = toggled ?? (inConfigure || all);
  const configure = (
    <div className={`nav-fold${!configOpen && todo > 0 ? " nav-with-count" : ""}`} data-part="nav-configure">
      <button type="button" className="nav-item nav-fold-button" aria-expanded={configOpen} aria-controls="nav-configure" onClick={() => setToggled(!configOpen)}>
        <Glyph name="nav.system" />
        <span>{tr(lang, "nav.configure")}</span>
        <svg className="nav-fold-mark" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d={configOpen ? "M5 8l5 5 5-5" : "M8 5l5 5-5 5"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>
      </button>
      {!configOpen && todo > 0 && <span className="nav-count" role="note" aria-label={todoWords} title={todoWords}>{todo}</span>}
      {configOpen && <ul className="nav" id="nav-configure">{INSTALLED.map(spaceEntry)}{pageEntry({ page: "charts", key: "nav.charts" })}{MACHINE.map(pageEntry)}{systemEntry}</ul>}
    </div>
  );
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">{tr(lang, "app.name")}</span>
      </div>
      <nav aria-label={tr(lang, "nav.label")}>
        {system.state === "loading" && !demo ? null : first ? (
          <ul className="nav">{setupEntry}</ul>
        ) : (
          <>
            <a className="nav-new" href={newHref} aria-current={sRoute?.view === "new" ? "page" : undefined} aria-keyshortcuts="Meta+N Control+N">
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 4v12 M4 10h12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>
              <span className="nav-new-name">{tr(lang, "nav.newSession")}</span>
              <kbd className="nav-new-keys">{newSessionKeys()}</kbd>
            </a>
            <ul className="nav">{behindEntry}{all && setupEntry}{topEntries}</ul>
            {projectsGroup}
            {sessionsGroup}
            <hr className="nav-sep" />
            {configure}
          </>
        )}
      </nav>
      {!first && doc && space && <WorkspacePicker lang={lang} spaces={doc.spaces} current={space} waiting={spaceWaiting} />}
      {!demo && <UpdateCard lang={lang} token={token} />}
      <div className="sidebar-foot">
        {demo && <p className="demo-badge" title={tr(lang, "demo.note")}>{tr(lang, "demo.badge")}</p>}
        <div className="lang" role="group" aria-label={tr(lang, "lang.label")}>
          {(["en", "fr"] as const).map(l => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>
    </aside>
  );
}
