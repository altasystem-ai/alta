// The left bar of Alta OS: its name, its pages (Setup, System, Charts, Flows, Spaces, Apps), and the language. Beside
// Spaces, the decisions that wait, as the queue counts them (`waiting.total` of GET /api/decisions, never a count of
// the page), a link to every decision (#decisions). Apps opens the Apps page
// (the apps for Alta OS, those to come, how to add one); while an app with several entries is open, its entries follow
// under Apps. At the foot, the Mac app's version and its updates (UpdateCard).
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import { appHash, decisionsHash, type Page } from "./pages";
import type { App } from "../apps/apps";
import { UpdateCard } from "./UpdateCard";

const PAGES_SHOWN: { page: Page; key: Key }[] = [
  { page: "setup", key: "nav.setup" }, { page: "system", key: "nav.system" }, { page: "charts", key: "nav.charts" }, { page: "flows", key: "nav.flows" }, { page: "spaces", key: "nav.spaces" }, { page: "apps", key: "nav.apps" },
];

function Glyph({ name }: { name: string }) {
  // Plain line glyphs in the alta look: 1.5 px strokes, square ends.
  const p: Record<string, string> = {
    "nav.setup": "M4 4h12v12H4z M7 10l2 2 4-4",
    "nav.system": "M3 4h14v9H3z M7 17h6 M10 13v4",
    // Four squares, the last one being added: what the agent can do next.
    "nav.charts": "M3 3h6v6H3z M11 3h6v6h-6z M3 11h6v6H3z M14 11v6 M11 14h6",
    // Two steps joined: a box, a line down and across, another box.
    "nav.flows": "M3 3h6v5H3z M11 12h6v5h-6z M6 8v6.5h5",
    // Two rooms side by side, apart: the spaces.
    "nav.spaces": "M3 4h6v12H3z M11 4h6v12h-6z M5.5 8h1 M13.5 8h1",
    // Three tiles and a plus: the apps, and room for one more.
    "nav.apps": "M3 3h6v6H3z M11 3h6v6h-6z M3 11h6v6H3z M14 11.5v5 M11.5 14h5",
  };
  return (
    <svg className="glyph" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={p[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

export function Sidebar({ lang, setLang, demo, page, apps, current, token, waiting }: {
  lang: Lang; setLang(l: Lang): void; demo: boolean; page: Page; apps: App[]; current?: { app: string; nav: string }; token?: string;
  /** The decisions that wait, all spaces (the queue's `waiting.total`); undefined without a queue. */
  waiting?: number;
}) {
  const open = current ? apps.find(a => a.id === current.app) : undefined;
  const isOn = (p: Page) => page === p || (p === "apps" && page === "app") || (p === "spaces" && page === "decisions");
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">{tr(lang, "app.name")}</span>
      </div>
      <nav aria-label={tr(lang, "nav.label")}>
        <ul className="nav">
          {PAGES_SHOWN.map(n => (
            <li key={n.page} className={n.page === "spaces" ? "nav-with-count" : undefined}>
              <a className="nav-item" aria-current={isOn(n.page) ? (page === "app" || page === "decisions" ? "true" : "page") : undefined} href={`#${n.page}`}>
                <Glyph name={n.key} />
                <span>{tr(lang, n.key)}</span>
              </a>
              {n.page === "spaces" && waiting !== undefined && waiting > 0 && (
                <a className="nav-count" href={decisionsHash()} aria-current={page === "decisions" ? "page" : undefined}
                  aria-label={waiting === 1 ? tr(lang, "nav.waitingOne") : tr(lang, "nav.waiting", { n: waiting })} title={waiting === 1 ? tr(lang, "nav.waitingOne") : tr(lang, "nav.waiting", { n: waiting })}>
                  {waiting}
                </a>
              )}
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
          ))}
        </ul>
      </nav>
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
