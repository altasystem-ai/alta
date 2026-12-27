// Home (`#home`): the page the window opens on once the machine is set up. It gathers what waits in the workspace
// shown: the field of a new session (the same as `#sessions/new`, compact), the sessions that wait for an answer and
// those that run (the rows of GET /api/sessions, as the server marks them; what one asks or does is its own
// GET /api/sessions/<id>), the decisions that wait (the queue of GET /api/decisions, its own count), and the latest
// events of the day (GET /api/activity). Each part opens its whole page. Nothing here computes a state: every row,
// every count and every word of a row is read.
import { useEffect, useMemo, useState } from "react";
import {
  agentTitle, eventTitle, fullDate, homeSessions, queueView, spaceAgents, spacesView, waitingCount,
  type Activity, type Decisions, type SessionRow, type SessionsSource, type SpacesSource, type SystemSpace,
} from "@altasystem/ui-core";
import { HomeBrief } from "../alerts/HomeBrief";
import type { AlertsSource } from "../alerts/source";
import { decisionsHash, sessionsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { MarkdownLine } from "../sessions/Markdown";
import { SessionStart } from "../sessions/NewSession";
import { StateMark } from "../sessions/parts";
import { activityWords, t, timeWords } from "../sessions/strings";
import { activitySourceOf } from "../spaces/activity-source";
import type { SystemDoc } from "../system/source";
import "../sessions/sessions.css";
import "./home.css";

/** The events of the day the home lists. */
export const HOME_EVENTS = 5;

/** What each open session asks (its ask's title) or does (the entry of its plan that runs), read from the session itself. */
function useDoing(source: SessionsSource, rows: readonly SessionRow[]): Record<string, string> {
  const [doing, setDoing] = useState<Record<string, string>>({});
  const key = rows.map(r => `${r.id}:${r.state}:${r.at}`).join("|");
  useEffect(() => {
    let gone = false;
    for (const r of rows) {
      source.read(r.id).then(v => {
        const words = v.ask?.title ?? v.plan?.find(p => p.status === "running")?.title;
        if (!gone) setDoing(d => ({ ...d, [r.id]: words ?? "" }));
      }, () => {});
    }
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, key]);
  return doing;
}

export function HomePage({ lang, sessions, spaces, system, space, rows, queue, alerts }: {
  lang: Lang; sessions: SessionsSource; spaces: SpacesSource;
  /** The machine's document, as the window read it. */
  system: SystemDoc;
  /** The workspace shown; undefined while the document is not read. */
  space?: SystemSpace;
  /** The sessions of the workspace shown, as the window read them; undefined while they are not read. */
  rows?: readonly SessionRow[];
  /** The queue of decisions, as the window read it. */
  queue?: Decisions | null;
  /** The owner's alert modes: what waits for the next brief. */
  alerts: AlertsSource;
}) {
  const doc = system.state === "ready" ? system.doc : undefined;
  const row = useMemo(() => (doc && space ? spacesView(doc).spaces.find(s => s.id === space.id) : undefined), [doc, space]);
  const agents = useMemo(() => spaceAgents(row), [row]);
  const projects = useMemo(() => (row?.projects ?? []).map(p => ({ id: p.id, title: p.title })), [row]);
  const groups = useMemo(() => homeSessions(rows ?? []), [rows]);
  const doing = useDoing(sessions, useMemo(() => [...groups.waiting, ...groups.running], [groups]));
  const [activity, setActivity] = useState<Activity>();
  const spaceId = space?.id;
  useEffect(() => {
    if (!spaceId) return;
    let gone = false;
    setActivity(undefined);
    activitySourceOf(spaces).activity(spaceId).then(a => { if (!gone) setActivity(a); }, () => {});
    return () => { gone = true; };
  }, [spaces, spaceId]);
  if (system.state === "loading" || !space) return <main className="main" id="home" aria-busy="true" />;
  const now = Date.now();
  // The machine's own decisions belong to no workspace: they show in each one, or nothing would lead to them.
  const decisions = queueView(queue).waiting.filter(d => d.space === space.id || d.space === undefined);
  const machineN = queue ? queue.waiting.total - Object.values(queue.waiting.spaces).reduce((a, n) => a + n, 0) : 0;
  const decisionsN = (waitingCount(queue, space.id) ?? 0) + machineN;
  const sessionRow = (r: SessionRow) => {
    const facts = [textIn(r.agent.title, lang), r.project?.title].filter(Boolean).join(" · ");
    return (
      <li key={r.id}>
        <a className="home-row" href={sessionsHash({ view: "session", id: r.id, space: r.space })} data-session={r.id} data-state={r.state}>
          <StateMark state={r.state} />
          <span className="home-row-words"><span className="home-row-title">{r.title || t(lang, "untitled")}</span><span className="home-row-facts">{facts}{doing[r.id] ? <> · <MarkdownLine text={doing[r.id]} /></> : null}</span></span>
          <span className="home-row-when" title={fullDate(r.at, lang)}>{r.state === "running" ? t(lang, "when.now") : activityWords(r.at, now, lang)}</span>
        </a>
      </li>
    );
  };
  const head = (id: string, words: string, n?: number, all?: string) => (
    <div className="home-group-head">
      <h2 className="sessions-group-title" id={id}>{words}{n !== undefined && <span> {n}</span>}</h2>
      {all && <a className="home-all" href={all}>{t(lang, "home.seeAll")} <span aria-hidden="true">→</span></a>}
    </div>
  );
  const date = new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }).format(now);
  const name = (key: string) => textIn(agentTitle(row?.instances ?? [], key).name, lang);
  return (
    <main className="main" id="home">
      <div className="home-page">
        <header>
          <p className="eyebrow">{space.title} · {date}</p>
          <h1>{t(lang, "home.title")}</h1>
        </header>
        <div className="home-start" data-part="start">
          <SessionStart key={space.id} compact lang={lang} source={sessions} space={space} agents={agents} projects={projects} />
        </div>
        <div className="home-columns">
          <div className="home-column">
            <section className="home-group" data-part="waiting" aria-labelledby="home-waiting">
              {head("home-waiting", t(lang, "home.waiting"), rows ? groups.waiting.length : undefined)}
              {groups.waiting.length ? <ul className="home-rows">{groups.waiting.map(sessionRow)}</ul> : rows && <p className="home-none">{t(lang, "home.waiting.none")}</p>}
            </section>
            {decisions.length > 0 && (
              <section className="home-group" data-part="decisions" aria-labelledby="home-decisions">
                {head("home-decisions", t(lang, "home.decisions"), decisionsN, machineN ? decisionsHash() : spacesHash({ view: "space", space: space.id, tab: "decisions" }))}
                <ul className="home-rows">
                  {decisions.map(d => (
                    <li key={d.id}>
                      <a className="home-row" href={d.space === undefined ? decisionsHash({ decision: d.id }) : spacesHash({ view: "space", space: d.space, tab: "decisions", decision: d.id })} data-decision={d.id}>
                        <StateMark state="waiting" />
                        <span className="home-row-words"><span className="home-row-title">{textIn(d.title, lang)}</span>{d.subject && <span className="home-row-facts">{d.subject}</span>}</span>
                        <span className="home-row-when" title={fullDate(d.since, lang)}>{activityWords(d.since, now, lang)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <div className="home-column">
            <HomeBrief lang={lang} source={alerts} seeAll={t(lang, "home.seeAll")} />
            <section className="home-group" data-part="running" aria-labelledby="home-running">
              {head("home-running", t(lang, "home.running"), rows ? groups.running.length : undefined)}
              {groups.running.length ? <ul className="home-rows">{groups.running.map(sessionRow)}</ul> : rows && <p className="home-none">{t(lang, "home.running.none")}</p>}
            </section>
            {activity && activity.recent.length > 0 && (
              <section className="home-group" data-part="activity" aria-labelledby="home-activity">
                {head("home-activity", t(lang, "home.activity"), undefined, spacesHash({ view: "space", space: space.id, tab: "activity" }))}
                <ol className="home-events">
                  {activity.recent.slice(0, HOME_EVENTS).map((e, i) => (
                    <li key={i} data-event={e.name}>
                      <time dateTime={e.at} title={fullDate(e.at, lang)}>{timeWords(new Date(e.at), lang)}</time>
                      <span>{eventTitle(e.name, lang)}</span>
                      {e.agent && <span className="home-row-facts">{name(e.agent)}</span>}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
