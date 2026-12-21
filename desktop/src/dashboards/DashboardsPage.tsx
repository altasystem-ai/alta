// The dashboards the agents of the workspace shown made (`#dashboards`; `#dashboards/<id>` one open): a gallery of
// cards (the title, the agent, when it was last written, its page small), and one dashboard at full size. A
// dashboard's page is an agent's own file: it is only ever shown in a frame that gives it nothing (`sandbox`:
// scripts in an origin of its own, no form, no navigation of this window), from an address the server answers under
// a policy that lets no request leave the page (alta-dashboard-0.1). This page never reads the file itself.
import { useEffect, useMemo, useState } from "react";
import { AltaError, DASHBOARD_SANDBOX, dashboardFrameSrc, dashboardPlaces, dashboardsIn, fullDate, type DashboardRow, type SystemSpace } from "@altasystem/ui-core";
import { dashboardsHash, spacesHash, type DashboardsRoute } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { Avatar } from "../sessions/parts";
import { DASHBOARDS_POLL_MS, dashboardsSourceOf } from "./source";
import { t, updatedWords } from "./strings";
import "../sessions/sessions.css";
import "./dashboards.css";

/** The line under a dashboard: who made it and when it was last written. */
function By({ row, lang, now }: { row: DashboardRow; lang: Lang; now: number }) {
  const when = updatedWords(row.updatedAt, now, lang);
  const name = row.agent ? textIn(row.agent.title, lang) : undefined;
  return (
    <span className="dashboard-by" title={fullDate(row.updatedAt, lang)}>
      {name && <Avatar name={name} size={18} />}
      <span>{name ? t(lang, "by", { agent: name, when }) : when}</span>
    </span>
  );
}

export function DashboardsPage({ session, lang, route, space }: { session: Session; lang: Lang; route: DashboardsRoute; space?: SystemSpace }) {
  const source = useMemo(() => dashboardsSourceOf(session), [session]);
  const [rows, setRows] = useState<DashboardRow[]>();
  const [error, setError] = useState<unknown>();
  const [place, setPlace] = useState("");
  const id = space?.id;
  useEffect(() => {
    if (!id) return;
    let gone = false;
    const read = () => source.list(id).then(r => { if (!gone) { setRows(r); setError(undefined); } }, e => { if (!gone) setError(e); });
    setRows(undefined);
    read();
    const tm = setInterval(read, DASHBOARDS_POLL_MS);
    return () => { gone = true; clearInterval(tm); };
  }, [source, id]);
  const now = Date.now();
  if (!space) return <main className="main" id="dashboards" aria-busy="true" />;
  const failed = error !== undefined && <p className="notice" role="alert">{t(lang, "failed", { error: error instanceof AltaError ? error.code : String(error) })}</p>;
  if (route.id) {
    const row = rows?.find(r => r.id === route.id);
    return (
      <main className="main dashboard-one" id="dashboards" data-view="one">
        <header className="dashboard-one-head">
          <p className="eyebrow"><a className="spaces-back" href={dashboardsHash()}>{t(lang, "back")}</a></p>
          {row && (
            <div className="dashboard-one-line">
              <h1>{textIn(row.title, lang)}</h1>
              {row.project && <a className="link" href={spacesHash({ view: "project", space: space.id, project: row.project.id })}>{row.project.title}</a>}
              <By row={row} lang={lang} now={now} />
            </div>
          )}
        </header>
        {failed}
        {!rows && error === undefined && <p className="lead" aria-busy="true">{t(lang, "reading")}</p>}
        {rows && !row && <p className="notice" role="alert" data-part="missing">{t(lang, "missing")}</p>}
        {row && <iframe className="dashboard-frame" data-dashboard={row.id} title={t(lang, "frame", { title: textIn(row.title, lang) })} sandbox={DASHBOARD_SANDBOX} referrerPolicy="no-referrer" src={dashboardFrameSrc(row, lang)} />}
      </main>
    );
  }
  const places = dashboardPlaces(rows ?? []);
  const chips = [{ id: "", label: t(lang, "all") }, ...(places.space ? [{ id: "space", label: t(lang, "space") }] : []), ...places.projects.map(p => ({ id: p.id, label: p.title }))];
  const at = chips.some(c => c.id === place) ? place : "";
  const shown = dashboardsIn(rows ?? [], at);
  return (
    <main className="main" id="dashboards" data-view="gallery">
      <div className="dashboards-page">
        <header>
          <p className="eyebrow">{space.title}</p>
          <h1>{t(lang, "title")}</h1>
          <p className="lead">{t(lang, "lead")}</p>
        </header>
        {failed}
        {!rows && error === undefined && <p className="lead" aria-busy="true">{t(lang, "reading")}</p>}
        {rows && rows.length === 0 && <p className="dashboards-empty" data-part="empty">{t(lang, "empty")}</p>}
        {chips.length > 2 && (
          <div className="sessions-agents" role="group" aria-label={t(lang, "filter")} data-part="places">
            {chips.map(c => <button key={c.id} type="button" data-place={c.id || "all"} aria-pressed={at === c.id} onClick={() => setPlace(c.id)}>{c.label}</button>)}
          </div>
        )}
        {shown.length > 0 && (
          <ul className="dashboards-grid">
            {shown.map(r => (
              <li key={r.id} data-dashboard={r.id}>
                <a className="dashboard-card" href={dashboardsHash({ id: r.id })} aria-label={t(lang, "open", { title: textIn(r.title, lang) })}>
                  <span className="dashboard-card-head">
                    <span className="dashboard-card-title">{textIn(r.title, lang)}</span>
                    <span className="dashboard-card-place">{r.project ? r.project.title : t(lang, "space")}</span>
                  </span>
                  {/* The page itself, small and inert: it takes no click, no key and no focus. */}
                  <span className="dashboard-preview" aria-hidden="true">
                    <iframe tabIndex={-1} loading="lazy" sandbox={DASHBOARD_SANDBOX} referrerPolicy="no-referrer" src={dashboardFrameSrc(r, lang)} />
                  </span>
                  <By row={r} lang={lang} now={now} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
