// The left bar of Alta OS: its name, its own pages (Setup, System, Flows), then one group per app for Alta OS that the
// server serves (GET /api/apps, rfcs/0017): the app's name and its entries. And the language.
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import { appHash, type Page } from "./pages";
import type { App } from "../apps/apps";

const PAGES_SHOWN: { page: Page; key: Key }[] = [{ page: "setup", key: "nav.setup" }, { page: "system", key: "nav.system" }, { page: "flows", key: "nav.flows" }];

function Glyph({ name }: { name: string }) {
  // Plain line glyphs in the alta look: 1.5 px strokes, square ends.
  const p: Record<string, string> = {
    "nav.setup": "M4 4h12v12H4z M7 10l2 2 4-4",
    "nav.system": "M3 4h14v9H3z M7 17h6 M10 13v4",
    // Two steps joined: a box, a line down and across, another box.
    "nav.flows": "M3 3h6v5H3z M11 12h6v5h-6z M6 8v6.5h5",
  };
  return (
    <svg className="glyph" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={p[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

/** An app's icon (its own SVG, served by the server, drawn in the text's colour as a mask), else its first letter. */
function AppMark({ app, lang }: { app: App; lang: Lang }) {
  if (app.icon) return <span className="glyph app-icon" aria-hidden="true" style={{ maskImage: `url("${app.icon}")`, WebkitMaskImage: `url("${app.icon}")` }} />;
  return <span className="glyph app-letter" aria-hidden="true">{textIn(app.name, lang).replace(/^Alta\s+/, "").slice(0, 1)}</span>;
}

export function Sidebar({ lang, setLang, demo, page, apps, current }: {
  lang: Lang; setLang(l: Lang): void; demo: boolean; page: Page; apps: App[]; current?: { app: string; nav: string };
}) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="brand-name">{tr(lang, "app.name")}</span>
      </div>
      <nav aria-label={tr(lang, "nav.label")}>
        <ul className="nav">
          {PAGES_SHOWN.map(n => (
            <li key={n.page}>
              <a className="nav-item" aria-current={page === n.page ? "page" : undefined} href={`#${n.page}`}>
                <Glyph name={n.key} />
                <span>{tr(lang, n.key)}</span>
              </a>
            </li>
          ))}
        </ul>
        {apps.length > 0 && <p className="nav-group">{tr(lang, "nav.apps")}</p>}
        {apps.map(a => (
          <div key={a.id} className="nav-app">
            {a.nav.length === 1 ? (
              <ul className="nav">
                <li>
                  <a className="nav-item" aria-current={current?.app === a.id ? "page" : undefined} href={appHash({ app: a.id })} title={textIn(a.summary, lang)}>
                    <AppMark app={a} lang={lang} />
                    <span>{textIn(a.name, lang)}</span>
                  </a>
                </li>
              </ul>
            ) : (
              <>
                <p className="nav-app-name"><AppMark app={a} lang={lang} /><span>{textIn(a.name, lang)}</span></p>
                <ul className="nav">
                  {a.nav.map(n => (
                    <li key={n.id}>
                      <a className="nav-item nav-sub" aria-current={current?.app === a.id && current.nav === n.id ? "page" : undefined} href={appHash({ app: a.id, nav: n.id })}>
                        <span>{textIn(n.label, lang)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ))}
      </nav>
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
