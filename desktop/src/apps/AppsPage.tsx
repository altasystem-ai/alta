// The Apps page (#apps): the apps for Alta OS this server serves (rfcs/0017), each opened in its frame; the apps to
// come (Alta World, Alta Company), with their documentation; and how to add one: the folder, `alta lint`, and Alta OS
// opened with it from a copy of the repository (desktop/shell/main.cjs `--app=<folder>`), with the guide and the format
// on docs.altasystem.ai. The page's words address nobody.
import { appHash } from "../chrome/pages";
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import type { App } from "./apps";

const DOCS = "https://docs.altasystem.ai";

/** The apps announced and not yet in Alta OS: shown as coming, whatever the server serves. */
export const COMING: { id: string; name: string; summary: Key; glyph: string; docs: Record<Lang, string> }[] = [
  {
    id: "alta.world", name: "Alta World", summary: "apps.world.summary",
    // A globe: its outline, the equator and one meridian.
    glyph: "M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M3 10h14 M10 3c2 2 3 4.5 3 7s-1 5-3 7c-2-2-3-4.5-3-7s1-5 3-7z",
    docs: { en: `${DOCS}/world/`, fr: `${DOCS}/world/fr/` },
  },
  {
    id: "alta.company", name: "Alta Company", summary: "apps.company.summary",
    // Two buildings side by side, with windows.
    glyph: "M3 17V5h8v12 M11 9h6v8 M2 17h16 M6 8h2 M6 11h2 M6 14h2 M14 12h0.5 M14 14.5h0.5",
    docs: { en: `${DOCS}/company/`, fr: `${DOCS}/company/fr/` },
  },
];

export const guideUrl = (lang: Lang) => `${DOCS}${lang === "fr" ? "/fr" : ""}/start/alta-os#apps`;
export const SPEC_URL = `${DOCS}/reference/advanced/specs/alta-app-0.1`;

function Glyph({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg className="glyph" viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

/** An app's mark: its own icon (an SVG the server serves, drawn in the text's colour), else its first letter. */
export function AppMark({ app, lang }: { app: App; lang: Lang }) {
  if (app.icon) return <span className="glyph app-icon" aria-hidden="true" style={{ maskImage: `url("${app.icon}")`, WebkitMaskImage: `url("${app.icon}")` }} />;
  return <span className="glyph app-letter" aria-hidden="true">{textIn(app.name, lang).replace(/^Alta\s+/, "").slice(0, 1)}</span>;
}

function Command({ text }: { text: string }) {
  return <pre className="apps-cmd"><span className="apps-cmd-prompt" aria-hidden="true">$</span><code>{text}</code></pre>;
}

export function AppsPage({ lang, apps }: { lang: Lang; apps: App[] }) {
  const here = apps.filter(a => !COMING.some(c => c.id === a.id));
  return (
    <main className="main apps" id="apps">
      <div className="page page-wide">
        <p className="eyebrow">{tr(lang, "nav.apps")}</p>
        <h1>{tr(lang, "apps.title")}</h1>
        <p className="lead">{tr(lang, "apps.lead")}</p>

        {here.length > 0 && (
          <section className="apps-section" aria-labelledby="apps-here">
            <h2 id="apps-here" className="apps-h2">{tr(lang, "apps.here")}</h2>
            <ul className="apps-grid">
              {here.map(a => (
                <li key={a.id}>
                  <a className="apps-card apps-card-live" href={appHash({ app: a.id })} data-app={a.id}>
                    <div className="apps-card-art"><AppMark app={a} lang={lang} /></div>
                    <div className="apps-card-body">
                      <div className="apps-card-head"><span className="apps-card-name">{textIn(a.name, lang)}</span><span className="apps-card-version">{a.version}</span></div>
                      <p className="apps-card-summary">{textIn(a.summary, lang)}</p>
                      <div className="apps-card-foot"><span className="apps-card-open">{tr(lang, "apps.open")} →</span></div>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="apps-section" aria-labelledby="apps-soon">
          <h2 id="apps-soon" className="apps-h2">{tr(lang, "apps.soon")}</h2>
          <ul className="apps-grid">
            {COMING.map(c => (
              <li key={c.id}>
                <article className="apps-card apps-card-soon" data-app={c.id} aria-labelledby={`app-${c.id}`}>
                  <div className="apps-card-art"><Glyph d={c.glyph} size={44} /></div>
                  <div className="apps-card-body">
                    <div className="apps-card-head">
                      <h3 className="apps-card-name" id={`app-${c.id}`}>{c.name}</h3>
                      <span className="apps-badge">{tr(lang, "apps.soonBadge")}</span>
                    </div>
                    <p className="apps-card-summary">{tr(lang, c.summary)}</p>
                    <div className="apps-card-foot">
                      <a className="apps-link" href={c.docs[lang]} target="_blank" rel="noreferrer">{tr(lang, "apps.docs")} ↗</a>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>

        <section className="apps-section apps-add" aria-labelledby="apps-add">
          <h2 id="apps-add" className="apps-h2">{tr(lang, "apps.add")}</h2>
          <p className="apps-add-lead">{tr(lang, "apps.add.lead")}</p>
          <ol className="apps-steps">
            <li>
              <span className="apps-step-n" aria-hidden="true">1</span>
              <div>
                <p>{tr(lang, "apps.add.folder")}</p>
                <pre className="apps-tree" aria-hidden="true">{`${tr(lang, "apps.add.folderName")}/\n  alta-app.json\n  icon.svg\n  view/index.html`}</pre>
              </div>
            </li>
            <li>
              <span className="apps-step-n" aria-hidden="true">2</span>
              <div>
                <p>{tr(lang, "apps.add.lint")}</p>
                <Command text={tr(lang, "apps.add.lintCommand")} />
              </div>
            </li>
            <li>
              <span className="apps-step-n" aria-hidden="true">3</span>
              <div>
                <p>{tr(lang, "apps.add.run")}</p>
                <Command text={tr(lang, "apps.add.runCommand")} />
              </div>
            </li>
          </ol>
          <p className="apps-links">
            <a className="apps-link apps-link-strong" href={guideUrl(lang)} target="_blank" rel="noreferrer">{tr(lang, "apps.add.guide")} ↗</a>
            <a className="apps-link" href={SPEC_URL} target="_blank" rel="noreferrer">{tr(lang, "apps.add.spec")} ↗</a>
          </p>
        </section>
      </div>
    </main>
  );
}
