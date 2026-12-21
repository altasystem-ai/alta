// The left bar of Alta OS: its name, its pages, the workspace shown and the language. What it lists follows the
// machine's document (alta.system/1 `setup`, read once for the window, desktop/src/system/source.ts), never a count of
// the page:
//   - while the first install is not finished (or no document is read for this machine yet): Setup alone, with how far
//     it is (`setup.steps - setup.left` of `setup.steps`);
//   - once it is, three parts, a line between them: what runs in the workspace shown (Decisions, with the decisions
//     that wait in it, `waiting.spaces[<id>]` of GET /api/decisions; Threads; Activity; Projects), what is installed in
//     it (Team, Knowledge, Charts), and the machine (Flows, Apps: while an app with several entries is open, its
//     entries follow under it; System: its five pages under it while it is open, Overview with the count of todos,
//     Channels, Sources, Accounts, Machine; else the count of todos, `todo.length`, when there is any).
// Setup is then no longer in the menu: a step to do again opens from System's overview. While the document cannot be
// read at all (the server does not answer), every page is listed, those of a workspace for `default`. At the foot, the
// workspace shown and the way to change it (WorkspacePicker), the Mac app's version and its updates (UpdateCard), and
// the language.
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import { DEFAULT_SPACE } from "@altasystem/ui-core";
import { appHash, spacesHash, systemHash, type Page, type SpaceTab, type SpacesRoute, type SystemRoute, type SystemView } from "./pages";
import { t as tSpace } from "../spaces/strings";
import type { App } from "../apps/apps";
import type { SystemDoc } from "../system/source";
import { setupOnly } from "../system/source";
import { UpdateCard } from "./UpdateCard";
import { WorkspacePicker } from "./WorkspacePicker";
import { useCurrentSpace } from "./workspace";

/** What runs in the workspace shown, then what is installed in it (Charts closes that part). */
const RUNS: SpaceTab[] = ["decisions", "threads", "activity", "projects"];
const INSTALLED: SpaceTab[] = ["team", "knowledge"];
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
    // A tick: what waits for a yes.
    "decisions": "M3 10l4 4 10-10",
    // A speech bubble: the threads.
    "threads": "M3 4h14v9H8l-4 3v-3H3z",
    // A pulse: what happened.
    "activity": "M2.5 10h4l2-5 3 10 2-5h4",
    // Three tiles and a plus: the apps, and room for one more.
    "nav.apps": "M3 3h6v6H3z M11 3h6v6h-6z M3 11h6v6H3z M14 11.5v5 M11.5 14h5",
  };
  return (
    <svg className="glyph" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={p[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

export function Sidebar({ lang, setLang, demo, page, apps, current, token, system, systemRoute, spacesRoute, spaceWaiting }: {
  lang: Lang; setLang(l: Lang): void; demo: boolean; page: Page; apps: App[]; current?: { app: string; nav: string }; token?: string;
  /** The machine's document, as the window read it. */
  system: SystemDoc;
  /** The page of System shown, when System is open. */
  systemRoute?: SystemRoute;
  /** The page of a workspace shown, when one is. */
  spacesRoute?: SpacesRoute;
  /** The decisions that wait in one space; undefined without a queue. */
  spaceWaiting?: (space: string) => number | undefined;
}) {
  const open = current ? apps.find(a => a.id === current.app) : undefined;
  const isOn = (p: Page) => page === p || (p === "apps" && page === "app");
  // The demo shows the menu of a machine set up, whatever its document says.
  const first = !demo && setupOnly(system);
  const all = !demo && system.state === "error";
  const doc = system.state === "ready" ? system.doc : undefined;
  const todo = doc?.todo.length ?? 0;
  const todoWords = todo === 1 ? tr(lang, "nav.todoOne") : tr(lang, "nav.todo", { n: todo });
  const setup = doc?.setup;
  const space = useCurrentSpace(doc?.spaces);

  const setupEntry = (
    <li key="setup" className={setup && first ? "nav-with-count" : undefined}>
      <a className="nav-item" aria-current={page === "setup" ? "page" : undefined} href="#setup">
        <Glyph name="nav.setup" />
        <span>{tr(lang, "nav.setup")}</span>
      </a>
      {setup && first && setup.steps > 0 && (
        <span className="nav-count nav-count-quiet" role="note" aria-label={tr(lang, "nav.setupProgressLabel", { done: setup.steps - setup.left, steps: setup.steps })}>
          {tr(lang, "nav.setupProgress", { done: setup.steps - setup.left, steps: setup.steps })}
        </span>
      )}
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
  const spaceEntry = (tab: SpaceTab) => {
    const n = tab === "decisions" ? spaceWaiting?.(spaceId) ?? 0 : 0;
    const words = n === 1 ? tr(lang, "nav.waitingOne") : tr(lang, "nav.waiting", { n });
    return (
      <li key={tab} className={n > 0 ? "nav-with-count" : undefined}>
        <a className="nav-item" aria-current={tabOn(tab)} href={spacesHash({ view: "space", space: spaceId, tab })}>
          <Glyph name={tab} />
          <span>{tSpace(lang, `tab.${tab}` as const)}</span>
        </a>
        {n > 0 && <span className="nav-count" role="note" aria-label={words} title={words}>{n}</span>}
      </li>
    );
  };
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
            <ul className="nav">{all && setupEntry}{RUNS.map(spaceEntry)}</ul>
            <hr className="nav-sep" />
            <ul className="nav">{INSTALLED.map(spaceEntry)}{pageEntry({ page: "charts", key: "nav.charts" })}</ul>
            <hr className="nav-sep" />
            <ul className="nav">{MACHINE.map(pageEntry)}{systemEntry}</ul>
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
