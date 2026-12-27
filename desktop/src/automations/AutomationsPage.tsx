// The automations of the workspace shown (`#automations`): what its agents do on their own and when. A list in three
// groups (those whose last run failed, the others that are on, those paused), or the days of a week
// (`#automations/week`) with every time each one runs; one automation with its instruction and its runs
// (`#automations/id/<id>`, AutomationOne.tsx); the form of a new one or of a change (AutomationForm.tsx). Everything
// comes from the server's routes /api/automations: the page computes no time of its own but the words it says them in.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  automationAgents, automationGroups, spaceAgents, spacesView, weekOf,
  type AutomationsList, type SystemSpace,
} from "@altasystem/ui-core";
import { automationsHash, type AutomationsRoute } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import type { SystemDoc } from "../system/source";
import { AutomationForm, type AutomationPlaces } from "./AutomationForm";
import { AutomationOne } from "./AutomationOne";
import { Rows, WeekGrid } from "./parts";
import { AUTOMATIONS_CHANGED, AUTOMATIONS_POLL_MS, automationsSourceOf, refusedWords } from "./source";
import { dayWords, t } from "./strings";
import "../sessions/sessions.css";
import "./automations.css";

export function AutomationsPage({ session, lang, route, system, space }: {
  session: Session; lang: Lang; route: AutomationsRoute;
  /** The machine's document, as the window read it. */
  system: SystemDoc;
  /** The workspace shown; undefined while the document is not read. */
  space?: SystemSpace;
}) {
  const source = useMemo(() => automationsSourceOf(session), [session]);
  const doc = system.state === "ready" ? system.doc : undefined;
  // Who may do an automation, and in which project, workspace by workspace: one changed from the page of another
  // workspace than the one shown keeps its own agents.
  const placesOf = useCallback((id: string): AutomationPlaces => {
    const row = doc && spacesView(doc).spaces.find(s => s.id === id);
    return { agents: spaceAgents(row), projects: (row?.projects ?? []).map(p => ({ id: p.id, title: p.title })) };
  }, [doc]);
  if (!space) return <main className="main" id="automations" aria-busy="true" />;
  if (route.view === "one" && !route.change) return <AutomationOne key={route.id} lang={lang} source={source} id={route.id} />;
  if (route.view === "one") return <AutomationForm key={route.id} lang={lang} source={source} space={space} placesOf={placesOf} id={route.id} />;
  if (route.view === "new") return <AutomationForm key={`new/${route.project ?? ""}`} lang={lang} source={source} space={space} placesOf={placesOf} project={route.project} />;
  return <Lists key={space.id} lang={lang} source={source} space={space} week={route.view === "week"} />;
}

function Lists({ lang, source, space, week }: { lang: Lang; source: ReturnType<typeof automationsSourceOf>; space: SystemSpace; week: boolean }) {
  const [page, setPage] = useState<AutomationsList>();
  const [error, setError] = useState<unknown>();
  const [refused, setRefused] = useState<unknown>();
  const [agent, setAgent] = useState("");
  const [place, setPlace] = useState("");
  const [shift, setShift] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const zone = page?.zone;
  // The week shown, in the machine's zone once the server said it.
  const days = useMemo(() => weekOf(now, zone ?? "UTC", shift), [zone, shift, Math.floor(now / 3_600_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let gone = false;
    const read = () => {
      setNow(Date.now());
      // The first read says the zone; a week is asked in it.
      const q = week && zone ? { from: days.from, to: days.to } : {};
      source.list(space.id, q).then(r => { if (!gone) { setPage(r); setError(undefined); } }, e => { if (!gone) setError(e); });
    };
    read();
    const tm = setInterval(read, AUTOMATIONS_POLL_MS);
    addEventListener(AUTOMATIONS_CHANGED, read);
    return () => { gone = true; clearInterval(tm); removeEventListener(AUTOMATIONS_CHANGED, read); };
  }, [source, space.id, week, zone, days.from, days.to]);
  const all = page?.automations ?? [];
  const who = automationAgents(all);
  const places = [...new Map(all.filter(r => r.project).map(r => [r.project!.id, r.project!])).values()];
  const agentAt = who.some(a => `${a.chart}/${a.agent}` === agent) ? agent : "";
  const placeAt = place === "none" || places.some(p => p.id === place) ? place : "";
  const shown = all.filter(r => (!agentAt || `${r.agent.chart}/${r.agent.agent}` === agentAt) && (!placeAt || (placeAt === "none" ? !r.project : r.project?.id === placeAt)));
  const groups = automationGroups(shown);
  const failed = error !== undefined && <p className="notice" role="alert">{t(lang, "failed", { error: refusedWords(error, lang) })}</p>;
  return (
    <main className="main" id="automations" data-view={week ? "week" : "list"}>
      <div className="automations-page" data-wide={week ? "yes" : undefined}>
        <header className="sessions-head">
          <div>
            <p className="eyebrow">{space.title}</p>
            <h1>{t(lang, "title")}</h1>
            <p className="lead">{t(lang, "lead")}</p>
          </div>
          <div className="automations-acts">
            <nav className="automations-views" aria-label={t(lang, "view.label")}>
              <a href={automationsHash({ view: "list" })} data-view="list" aria-current={week ? undefined : "page"}>{t(lang, "view.list")}</a>
              <a href={automationsHash({ view: "week" })} data-view="week" aria-current={week ? "page" : undefined}>{t(lang, "view.week")}</a>
            </nav>
            {page?.support !== "none" && <a className="spaces-button spaces-primary automations-new" data-part="new" href={automationsHash({ view: "new" })}>{t(lang, "new")}</a>}
          </div>
        </header>
        {failed}
        {refused !== undefined && <p className="notice" role="alert" data-part="refused">{refusedWords(refused, lang)}</p>}
        {!page && error === undefined && <p className="lead" aria-busy="true">{t(lang, "reading")}</p>}
        {page?.support === "none" && <p className="dashboards-empty automations-empty" data-part="no-support">{t(lang, "none.support")}</p>}
        {page && page.support !== "none" && all.length === 0 && <p className="automations-empty" data-part="empty">{t(lang, "empty")}</p>}
        {all.length > 0 && (who.length > 1 || places.length > 0) && (
          <div className="sessions-filters">
            {who.length > 1 && (
              <div className="sessions-agents" role="group" aria-label={t(lang, "filter.agent")} data-part="agents">
                <button type="button" data-agent="all" aria-pressed={agentAt === ""} onClick={() => setAgent("")}>{t(lang, "all")}</button>
                {who.map(a => <button key={`${a.chart}/${a.agent}`} type="button" data-agent={`${a.chart}/${a.agent}`} aria-pressed={agentAt === `${a.chart}/${a.agent}`} onClick={() => setAgent(`${a.chart}/${a.agent}`)}>{textIn(a.title, lang)}</button>)}
              </div>
            )}
            {places.length > 0 && (
              <label className="automations-place">
                <span className="sessions-filter-label">{t(lang, "col.project")}</span>
                <select value={placeAt} onChange={e => setPlace(e.target.value)} aria-label={t(lang, "filter.project")} data-part="projects">
                  <option value="">{t(lang, "all.projects")}</option>
                  <option value="none">{t(lang, "no.project")}</option>
                  {places.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
            )}
          </div>
        )}
        {!week && page && ([["look", groups.look], ["on", groups.on], ["off", groups.off]] as const).filter(([, rows]) => rows.length > 0).map(([name, rows]) => (
          <section key={name} className="sessions-group" data-group={name}>
            <h2 className="sessions-group-title">{t(lang, `group.${name}` as const)}<span>{rows.length}</span></h2>
            {rows.some(r => r.paused) && <p className="spaces-muted" data-part="paused">{t(lang, "paused.slow-ai.all")}</p>}
            <Rows rows={rows} lang={lang} now={now} zone={page.zone} source={source} onRefused={setRefused} />
          </section>
        ))}
        {week && page && all.length > 0 && (
          <section className="automations-week">
            <div className="week-bar">
              <h2 className="week-bar-title">{t(lang, "week.title", { from: dayWords(days.days[0]!, lang, { day: "numeric", month: "long" }), to: dayWords(days.days[6]!, lang, { day: "numeric", month: "long" }) })}</h2>
              <span className="week-bar-acts">
                <button type="button" className="spaces-button" data-part="week-prev" onClick={() => setShift(s => s - 1)} aria-label={t(lang, "week.prev")} title={t(lang, "week.prev")}>‹</button>
                <button type="button" className="spaces-button" data-part="week-this" onClick={() => setShift(0)} disabled={shift === 0}>{t(lang, "week.this")}</button>
                <button type="button" className="spaces-button" data-part="week-next" onClick={() => setShift(s => s + 1)} aria-label={t(lang, "week.next")} title={t(lang, "week.next")}>›</button>
              </span>
            </div>
            <WeekGrid rows={shown} times={page.times} week={days} zone={page.zone} lang={lang} now={now} />
            <p className="automations-zone spaces-muted">{t(lang, "week.zone", { zone: page.zone })}</p>
          </section>
        )}
      </div>
    </main>
  );
}
