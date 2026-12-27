// The tab Automations of a project (`#spaces/<space>/projects/<project>/automations`): the automations that work in
// the project's folder with its context, the days of this week, and their last runs.
import { useEffect, useMemo, useState } from "react";
import { weekOf, type AutomationsList } from "@altasystem/ui-core";
import { automationsHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { Last, Rows, WeekGrid } from "./parts";
import { AUTOMATIONS_CHANGED, AUTOMATIONS_POLL_MS, automationsSourceOf, refusedWords } from "./source";
import { t } from "./strings";
import "./automations.css";

/** The automations of a project, read with the times of this week; undefined while not read. */
export function useProjectAutomations(session: Session, space: string, project: string) {
  const source = useMemo(() => automationsSourceOf(session), [session]);
  const [page, setPage] = useState<AutomationsList>();
  const [error, setError] = useState<unknown>();
  const [now, setNow] = useState(() => Date.now());
  const zone = page?.zone;
  const week = useMemo(() => weekOf(now, zone ?? "UTC"), [zone, Math.floor(now / 3_600_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let gone = false;
    const read = () => {
      setNow(Date.now());
      source.list(space, { project, ...(zone ? { from: week.from, to: week.to } : {}) }).then(r => { if (!gone) { setPage(r); setError(undefined); } }, e => { if (!gone) setError(e); });
    };
    read();
    const tm = setInterval(read, AUTOMATIONS_POLL_MS);
    addEventListener(AUTOMATIONS_CHANGED, read);
    return () => { gone = true; clearInterval(tm); removeEventListener(AUTOMATIONS_CHANGED, read); };
  }, [source, space, project, zone, week.from, week.to]);
  return { source, page, error, now, week };
}

export function ProjectAutomations({ lang, project, state }: { lang: Lang; project: { id: string; title: string }; state: ReturnType<typeof useProjectAutomations> }) {
  const { source, page, error, now, week } = state;
  const [refused, setRefused] = useState<unknown>();
  const rows = page?.automations ?? [];
  const ran = rows.filter(r => r.lastRun).sort((a, b) => b.lastRun!.at.localeCompare(a.lastRun!.at)).slice(0, 5);
  return (
    <div className="project-automations" data-part="automations">
      <div className="project-automations-head">
        {page?.support !== "none" && <a className="spaces-button spaces-primary" data-part="new" href={automationsHash({ view: "new", project: project.id })}>{t(lang, "new")}</a>}
        <a className="spaces-link" href={automationsHash()}>{t(lang, "project.all")}</a>
      </div>
      {error !== undefined && <p className="notice" role="alert">{t(lang, "failed", { error: refusedWords(error, lang) })}</p>}
      {refused !== undefined && <p className="notice" role="alert" data-part="refused">{refusedWords(refused, lang)}</p>}
      {!page && error === undefined && <p className="lead" aria-busy="true">{t(lang, "reading")}</p>}
      {page?.support === "none" && <p className="automations-empty" data-part="no-support">{t(lang, "none.support")}</p>}
      {page && page.support !== "none" && rows.length === 0 && <p className="automations-empty" data-part="empty">{t(lang, "empty.project")}</p>}
      {page && rows.length > 0 && (
        <>
          <Rows rows={rows} lang={lang} now={now} zone={page.zone} source={source} onRefused={setRefused} project={false} />
          <section className="sessions-group">
            <h2 className="sessions-group-title">{t(lang, "project.week")}</h2>
            <WeekGrid rows={rows} times={page.times} week={week} zone={page.zone} lang={lang} now={now} compact />
          </section>
          {ran.length > 0 && (
            <section className="sessions-group" data-part="last-runs">
              <h2 className="sessions-group-title">{t(lang, "project.last")}</h2>
              <ul className="project-automations-runs">
                {ran.map(r => <li key={r.id}><a href={automationsHash({ view: "one", id: r.id })}>{r.title}</a><Last row={r} lang={lang} now={now} zone={page.zone} /></li>)}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
