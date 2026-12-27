// The left bar of Alta OS: its name, its parts, what is recent, and the workspace shown. One level, and it never
// scrolls: the projects and the sessions listed are as many as fit, their title opens the whole list. What it lists
// follows the machine's document (alta.system/1 `setup`, read once for the window, desktop/src/system/source.ts), never
// a count of the page:
//   - while the first install is not finished (or no document is read for this machine yet): Setup alone, its
//     page saying how far it is, and the language;
//   - while a line of the install goes on in the background (`setup.behind`): "Downloading" first, with its percentage;
//   - once it is: "New session" (⌘N / Ctrl+N), Home (with the decisions that wait in the workspace shown,
//     `waiting.spaces[<id>]` of GET /api/decisions), Dashboards, Automations (with those that failed), Memory and Team;
//     the projects of the workspace shown (the document's) and its sessions (the rows of GET /api/sessions: those that
//     wait and those that run first, as the server marks them, with how many wait), each with "+"; then, at the foot,
//     Settings with the count of what is left to do (`todo.length`), the alert mode of now, and the workspace shown.
// A part that holds several pages lists them as tabs at the top of each (parts.ts, PartHead.tsx). Decisions and
// Activity open from Home. Setup is then no longer in the menu: a step to do again opens from Settings. While the
// document cannot be read at all (the server does not answer), every part is listed, those of a workspace for
// `default`. The language is changed in Settings, This Mac. An update of the Mac app to make shows above the workspace.
import { useCallback, useRef, useState } from "react";
import { tr, type Key, type Lang } from "../i18n/strings";
import { DEFAULT_SPACE, recentSessions, waitingSessions, type SessionRow } from "@altasystem/ui-core";
import { sessionsHash, spacesHash, type SessionsRoute } from "./pages";
import { partOf, type Part, type Place } from "./parts";
import type { SystemDoc } from "../system/source";
import { setupOnly } from "../system/source";
import { restWords, type Rest } from "../setup/rest";
import { ModePicker } from "../alerts/ModePicker";
import type { AlertsSource } from "../alerts/source";
import { UpdateCard } from "./UpdateCard";
import { WorkspacePicker } from "./WorkspacePicker";
import { useCurrentSpace } from "./workspace";

/** What one row of the menu takes, and the two titles with the room between them (styles.css `.nav-recent`). */
const ROW = 28, TITLES = 66;
/** The most projects, and the most sessions, the menu lists, however tall the window. */
export const MENU_ROWS = 8;
/** How many projects and how many sessions `rows` rows hold: half each, what one leaves going to the other. */
export function menuRows(rows: number, projects: number, sessions: number): { projects: number; sessions: number } {
  const p = Math.min(projects, MENU_ROWS), s = Math.min(sessions, MENU_ROWS), n = Math.max(rows, 0);
  const mine = Math.min(p, Math.max(Math.floor(n / 2), n - s));
  return { projects: mine, sessions: Math.min(s, n - mine) };
}
/** The rows that fit where the projects and the sessions are, followed as the window and the menu change. */
function useRows(): [number, (e: HTMLElement | null) => void] {
  const [rows, setRows] = useState(6), watch = useRef<ResizeObserver>(undefined);
  const ref = useCallback((e: HTMLElement | null) => {
    watch.current?.disconnect();
    if (!e) return;
    const read = () => setRows(Math.floor((e.clientHeight - TITLES) / ROW));
    read();
    watch.current = new ResizeObserver(read);
    watch.current.observe(e);
  }, []);
  return [rows, ref];
}
/** The shortcut of "New session", as the keyboard of this machine writes it. */
export const newSessionKeys = (): string => (typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "") ? "⌘N" : "Ctrl+N");
function Glyph({ name }: { name: string }) {
  // Plain line glyphs in the alta look: 1.5 px strokes, square ends.
  const p: Record<string, string> = {
    "nav.setup": "M4 4h12v12H4z M7 10l2 2 4-4",
    // Two sliders: what is set.
    "nav.settings": "M3 6h8 M15 6h2 M11 4v4h4V4z M3 14h2 M9 14h8 M5 12v4h4v-4z",
    // Two heads and shoulders: the team.
    "nav.team": "M5 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M11 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M3 16c0-3 2-4.5 4-4.5s4 1.5 4 4.5 M11 11.5c2 0 4 1.5 4 4.5",
    // A house: what waits.
    "nav.home": "M3 9l7-6 7 6v8H3z M8 17v-5h4v5",
    // Four tiles of two sizes: the dashboards.
    "nav.dashboards": "M3 3h6v8H3z M11 3h6v4h-6z M11 9h6v8h-6z M3 13h6v4H3z",
    // A clock: what runs on its own, and when.
    "nav.automations": "M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0 M10 6v4l3 2",
    // Four points and what links them: the memory.
    "nav.memory": "M3 3h4v4H3z M13 5h4v4h-4z M4 13h4v4H4z M13 13h4v4h-4z M7 5l6 2 M5 7l1 6 M8 15h5 M15 9v4",
  };
  return (
    <svg className="glyph" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={p[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

/** Whether a place is the address of its part itself, not something in it. */
const isRoot = (part: Part, { page, spaces: r, system }: Place): boolean =>
  part === "team" ? page === "spaces" && r?.view === "space" && r.tab === "team" : part === "settings" ? page === "system" && system?.view === "overview" : page === part;

export function Sidebar({ setUp, rest, lang, setLang, demo, place, token, system, sessionsRoute, sessions, spaceWaiting, automationsLook = 0, alerts }: {
  /** The first setup is over: the whole menu. */ setUp: boolean; /** What still installs in the background. */ rest?: Rest; lang: Lang; setLang(l: Lang): void; demo: boolean;
  /** Where the window is. */ place: Place; token?: string;
  /** The machine's document, as the window read it. */
  system: SystemDoc;
  /** The page of sessions shown, when one is. */
  sessionsRoute?: SessionsRoute;
  /** The sessions of the workspace shown, as GET /api/sessions lists them; undefined while they are not read. */
  sessions?: readonly SessionRow[];
  /** How many automations of the workspace shown failed the last time they ran. */
  automationsLook?: number;
  /** The owner's alert modes. */
  alerts: AlertsSource;
  /** The decisions that wait in one space; undefined without a queue. */
  spaceWaiting?: (space: string) => number | undefined;
}) {
  const { page } = place;
  // The demo shows the menu of a machine set up, whatever its document says.
  const first = !demo && !setUp && setupOnly(system);
  const all = !demo && system.state === "error";
  const doc = system.state === "ready" ? system.doc : undefined;
  const space = useCurrentSpace(doc?.spaces);
  const spaceId = space?.id ?? DEFAULT_SPACE;
  const [rows, recent] = useRows();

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
  // One part: marked as the page shown while its own address is, as holding it on any other of its pages.
  const part = partOf(place);
  const words = (n: number, one: Key, many: Key) => (n === 1 ? tr(lang, one) : tr(lang, many, { n }));
  const entry = (id: Part, href: string, count = 0, said = "") => (
    <li key={id} className={count > 0 ? "nav-with-count" : undefined}>
      <a className="nav-item" aria-current={part !== id ? undefined : isRoot(id, place) ? "page" : "true"} href={href}><Glyph name={`nav.${id}`} /><span>{tr(lang, `nav.${id}`)}</span></a>
      {count > 0 && <span className="nav-count" role="note" aria-label={said} title={said}>{count}</span>}
    </li>
  );
  const waitingD = spaceWaiting?.(spaceId) ?? 0;
  const todo = doc?.todo.length ?? 0;
  const plus = <svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path d="M10 4v12 M4 10h12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>;
  // The title of a list opens the whole of it: the menu holds only what fits.
  const title = (id: string, name: Key, href: string, on: boolean) => (
    <h2 className="nav-group-title" id={id}><a data-part={`${id.slice(4)}-all`} aria-current={on ? "page" : undefined} href={href} title={tr(lang, "nav.seeAll")}>{tr(lang, name)} <span aria-hidden="true">›</span></a></h2>
  );
  const sRoute = page === "sessions" ? sessionsRoute : undefined;
  const listed = recentSessions(sessions ?? [], MENU_ROWS), projects = space?.projects ?? [];
  const fit = menuRows(rows, projects.length, listed.length);
  // The projects of the workspace shown, as the document names them.
  const route = page === "spaces" ? place.spaces : undefined;
  const projectsHref = spacesHash({ view: "space", space: spaceId, tab: "projects" });
  const projectOn = route && route.view !== "list" && route.space === spaceId && (route.view === "project" || route.view === "add") ? route.project : undefined;
  const projectsGroup = (
    <section className="nav-group" aria-labelledby="nav-projects" data-part="nav-projects">
      <div className="nav-group-head">
        {title("nav-projects", "nav.projects", projectsHref, route?.view === "space" && route.tab === "projects")}
        <a className="nav-group-add" href={projectsHref} aria-label={tr(lang, "nav.newProject")} title={tr(lang, "nav.newProject")}>{plus}</a>
      </div>
      {fit.projects > 0 && <ul className="nav-rows">
        {projects.slice(0, fit.projects).map(p => (
          <li key={p.id}>
            <a className="nav-row" data-project={p.id} aria-current={projectOn === p.id ? "page" : undefined} href={spacesHash({ view: "project", space: spaceId, project: p.id })}><span className="nav-row-name">{p.title}</span></a>
          </li>
        ))}
      </ul>}
    </section>
  );
  // Its sessions: those that wait and those that run first, as the server marks them.
  const waitingN = waitingSessions(sessions ?? []);
  const waitingWords = words(waitingN, "nav.sessionsWaitingOne", "nav.sessionsWaiting");
  const newHref = sessionsHash({ view: "new", space: spaceId });
  const sessionsGroup = (
    <section className="nav-group" aria-labelledby="nav-sessions" data-part="nav-sessions">
      <div className="nav-group-head">
        {title("nav-sessions", "nav.sessions", sessionsHash({ view: "list", space: spaceId }), sRoute?.view === "list" || sRoute?.view === "side")}
        {waitingN > 0 && <span className="nav-group-count" role="note" aria-label={waitingWords} title={waitingWords}>{waitingN}</span>}
        <a className="nav-group-add" href={newHref} aria-label={tr(lang, "nav.newSession")} title={tr(lang, "nav.newSession")}>{plus}</a>
      </div>
      {fit.sessions > 0 && <ul className="nav-rows">
        {listed.slice(0, fit.sessions).map(r => (
          <li key={r.id}>
            <a className="nav-row" data-session={r.id} data-state={r.state} aria-current={sRoute?.view === "session" && sRoute.id === r.id ? "page" : undefined} href={sessionsHash({ view: "session", id: r.id, space: r.space })}>
              <span className="session-mark" data-state={r.state ?? "idle"} role={r.state ? "img" : undefined} aria-hidden={r.state ? undefined : true} aria-label={r.state ? tr(lang, `nav.session.${r.state}` as const) : undefined} />
              <span className="nav-row-name">{r.title || tr(lang, "nav.sessionUntitled")}</span>
            </a>
          </li>
        ))}
      </ul>}
    </section>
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
            <ul className="nav">
              {behindEntry}{all && setupEntry}
              {entry("home", "#home", waitingD, words(waitingD, "nav.waitingOne", "nav.waiting"))}
              {entry("dashboards", "#dashboards")}
              {entry("automations", "#automations", automationsLook, words(automationsLook, "nav.automationsLookOne", "nav.automationsLook"))}
              {entry("memory", "#memory")}
              {entry("team", spacesHash({ view: "space", space: spaceId, tab: "team" }))}
            </ul>
            <div className="nav-recent" ref={recent}>{projectsGroup}{sessionsGroup}</div>
            <ul className="nav">{entry("settings", "#system", todo, words(todo, "nav.todoOne", "nav.todo"))}</ul>
          </>
        )}
      </nav>
      {!demo && <UpdateCard lang={lang} token={token} />}
      {!first && system.state === "ready" && <ModePicker lang={lang} source={alerts} />}
      {!first && doc && space && <WorkspacePicker lang={lang} spaces={doc.spaces} current={space} waiting={spaceWaiting} />}
      {(demo || first || page === "setup") && (
        <div className="sidebar-foot">
          {demo && <p className="demo-badge" title={tr(lang, "demo.note")}>{tr(lang, "demo.badge")}</p>}
          {(first || page === "setup") && (
            <div className="lang" role="group" aria-label={tr(lang, "lang.label")}>
              {(["en", "fr"] as const).map(l => (
                <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
