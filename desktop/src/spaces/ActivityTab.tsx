// The tab Activity of a space: what each agent did on one day of the owner, its messages against its cap, the runs and
// decisions of each chart, the latest events (alta-activity-0.1).
//
// Routes served: `#spaces/<space>/activity` (today) and `#spaces/<space>/activity/<YYYY-MM-DD>`
//   (SpacesRoute { view: "space", tab: "activity", day? }).
// Props (props.ts SpaceProps, and): day, the owner's day shown, undefined for today.
//   activity-source.ts reads the document (GET /api/activity?space=&day=); the page counts nothing: every number is the
//   document's, the line that says the day is its `words`, an event's title is the catalog's. The cap is changed in
//   Settings › This Mac (MachinePage.tsx), never here.
// Words: strings-activity.ts.
import { useEffect, useState } from "react";
import {
  AltaError, agentTitle, capShare, dayShift, eventTitle, fullDate,
  type Activity, type AgentActivity, type RecentEvent, type Text,
} from "@altasystem/ui-core";
import { decisionsHash, spacesHash, systemHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { SpaceProps } from "./props";
import { activitySourceOf } from "./activity-source";
import { t } from "./strings-activity";
import { t as td } from "./strings-decisions";
import "./activity.css";

const refusedWords = (e: unknown, lang: Lang) => {
  const err = e instanceof AltaError ? e : undefined;
  return t(lang, "refused", { error: err ? [err.code, ...(err.problems ?? [])].join(" · ") : String(e) });
};
const clock = (iso: string, lang: Lang, tz: string) => {
  try { return new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date(iso)); } catch { return iso.slice(11, 16); }
};
/** The owner's day now: nothing is shown after it. */
const today = (tz: string) => new Date().toLocaleDateString("en-CA", { timeZone: tz });
const dayWords = (day: string, lang: Lang) => new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));

export function ActivityTab({ lang, source, space, example, day }: SpaceProps & { day?: string }) {
  const [doc, setDoc] = useState<Activity>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let gone = false;
    setDoc(undefined); setError(undefined);
    activitySourceOf(source).activity(space.id, day).then(d => { if (!gone) setDoc(d); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space.id, day]);
  // The decisions the events name, by id: their title in the queue (what waits, what closed in the last 7 days) and
  // whether one still waits, so that a line says which decision it was and opens it.
  const [named, setNamed] = useState<Map<string, { title: Text; open: boolean }>>(new Map());
  useEffect(() => {
    let gone = false;
    source.decisions(space.id).then(q => {
      if (gone || !q) return;
      const m = new Map<string, { title: Text; open: boolean }>();
      for (const c of q.closed ?? []) m.set(c.id, { title: c.title, open: false });
      for (const d of q.open ?? []) m.set(d.id, { title: d.title, open: true });
      setNamed(m);
    }, () => {});
    return () => { gone = true; };
  }, [source, space.id]);
  // The threads the events name, by id: a line says what each is about.
  const [subjects, setSubjects] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let gone = false;
    source.threads(space.id, { n: 200 }).then(r => { if (!gone) setSubjects(new Map(r.threads.map(x => [x.id, x.subject]))); }, () => {});
    return () => { gone = true; };
  }, [source, space.id]);
  if (error !== undefined) return <p className="notice" role="alert">{t(lang, "failed", { error: refusedWords(error, lang) })}</p>;
  if (!doc) return <p className="lead" aria-busy="true">{t(lang, "loading")}</p>;
  const hash = (d?: string) => spacesHash({ view: "space", space: space.id, tab: "activity", ...(d ? { day: d } : {}) });
  const name = (key: string) => { const a = agentTitle(space.instances, key); return textIn(a.name, lang); };
  return (
    <section className="activity" aria-label={t(lang, "title")} data-part="activity" data-day={doc.day}>
      <div className="activity-head">
        <p className="activity-lead">{t(lang, "lead")}</p>
        <nav className="activity-days" aria-label={t(lang, "day.label")}>
          <a className="spaces-button" href={hash(dayShift(doc.day, -1))} data-part="previous" aria-label={t(lang, "day.previous")}>←</a>
          <span className="activity-day" data-part="day">{dayWords(doc.day, lang)}</span>
          {day !== undefined && doc.day < today(doc.tz) && <a className="spaces-button" href={hash(dayShift(doc.day, 1))} data-part="next" aria-label={t(lang, "day.next")}>→</a>}
          {day !== undefined && <a className="link" href={hash()} data-part="today">{t(lang, "day.today")}</a>}
        </nav>
      </div>
      {example && <p className="notice" role="note">{t(lang, "example")}</p>}
      <p className="activity-words" data-part="words">{doc.words[lang]}</p>
      <dl className="activity-sum">
        <div data-part="used">
          <dt>{t(lang, "sum.messages")}</dt>
          <dd><strong>{doc.cap.used}</strong> <span className="spaces-muted">{t(lang, "sum.messagesOf", { used: doc.cap.used, cap: doc.cap.perSpace })}</span></dd>
          <Bar share={doc.cap.perSpace <= 0 ? 1 : Math.min(1, doc.cap.used / doc.cap.perSpace)} full={doc.cap.reached} />
        </div>
        <div data-part="per-agent">
          <dt>{t(lang, "sum.perAgent")}</dt>
          <dd><strong>{doc.cap.perAgent}</strong> <span className="spaces-muted">{t(lang, "sum.perAgentValue", { cap: doc.cap.perAgent })}</span></dd>
          <dd><a className="link" href={systemHash({ view: "machine" })} data-part="cap-link">{t(lang, "sum.capLink")}</a></dd>
        </div>
        <div data-part="events">
          <dt>{t(lang, "sum.events")}</dt>
          <dd><strong>{doc.events}</strong></dd>
        </div>
      </dl>
      {doc.cap.reached && <p className="notice activity-reached" role="status" data-part="reached">{t(lang, "sum.reached")}</p>}

      <h2 className="spaces-section activity-h">{t(lang, "agents")}</h2>
      {doc.agents.length === 0 ? <p className="lead" data-part="no-agents">{t(lang, "agents.none")}</p> : (
        <table className="spaces-table activity-table" data-part="agents">
          <thead>
            <tr><th scope="col">{t(lang, "col.agent")}</th><th scope="col">{t(lang, "col.messages")}</th><th scope="col">{t(lang, "col.work")}</th><th scope="col">{t(lang, "col.threads")}</th><th scope="col">{t(lang, "col.last")}</th></tr>
          </thead>
          <tbody>
            {doc.agents.map(a => <AgentRow key={a.agent} lang={lang} a={a} name={name(a.agent)} perAgent={doc.cap.perAgent} tz={doc.tz} />)}
          </tbody>
        </table>
      )}

      <h2 className="spaces-section activity-h">{t(lang, "charts")}</h2>
      {doc.charts.length === 0 ? <p className="spaces-muted" data-part="no-charts">{t(lang, "charts.none")}</p> : (
        <table className="spaces-table activity-table" data-part="charts">
          <thead><tr><th scope="col">{t(lang, "col.chart")}</th><th scope="col">{t(lang, "col.runs")}</th><th scope="col">{t(lang, "col.decisions")}</th></tr></thead>
          <tbody>
            {doc.charts.map(c => (
              <tr key={c.chart} data-chart={c.chart}>
                <td>{space.instances.some(i => i.chart === c.chart)
                  ? <a className="spaces-subject" href={spacesHash({ view: "instance", space: space.id, chart: c.chart })}>{c.chart}</a>
                  // A chart of a project of the space (RFC 0029) has no page of the workspace: named, not linked.
                  : <span className="spaces-subject">{c.chart}</span>}</td>
                <td>{[t(lang, "runs", { started: c.runs.started, done: c.runs.done }), c.runs.failed ? t(lang, "runs.failed", { n: c.runs.failed }) : "", c.runs.cancelled ? t(lang, "runs.cancelled", { n: c.runs.cancelled }) : ""].filter(Boolean).join(" · ")}</td>
                <td>{t(lang, "decisions", { opened: c.decisions.opened, closed: c.decisions.closed })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 className="spaces-section activity-h">{t(lang, "recent")}</h2>
      {doc.recent.length === 0 ? <p className="spaces-muted" data-part="no-events">{t(lang, "recent.none")}</p> : (
        <>
          <ol className="activity-recent" data-part="recent">
            {doc.recent.map((e, i) => (
              <li key={i} data-event={e.name}>
                <time dateTime={e.at} title={fullDate(e.at, lang)}>{clock(e.at, lang, doc.tz)}</time>
                <span className="activity-event">{eventTitle(e.name, lang)}</span>
                {e.decision && <DecisionNamed lang={lang} e={e} known={named.get(e.decision)} />}
                {e.agent && <span className="spaces-muted">{name(e.agent)}</span>}
                {e.thread
                  ? subjects.has(e.thread) && <span>{subjects.get(e.thread)}</span>
                  : e.flow ? <span className="spaces-muted">{e.flow}</span> : null}
              </li>
            ))}
          </ol>
          {doc.events > doc.recent.length && <p className="spaces-muted">{t(lang, "recent.more", { shown: doc.recent.length, all: doc.events })}</p>}
        </>
      )}
    </section>
  );
}

/** The decision of an event: its title (the id when the queue no longer holds it), its chart, how it closed; a link to it. */
function DecisionNamed({ lang, e, known }: { lang: Lang; e: RecentEvent; known?: { title: Text; open: boolean } }) {
  const title = known ? textIn(known.title, lang) : e.decision!;
  const href = known?.open ? decisionsHash({ decision: e.decision }) : decisionsHash();
  const how = e.outcome && OUTCOMES.has(e.outcome)
    ? [td(lang, `outcome.${e.outcome}` as never), e.by && BYS.has(e.by) && e.by !== "agreement" ? td(lang, `by.${e.by}` as never) : ""].filter(Boolean).join(", ")
    : "";
  return (
    <span className="activity-decision" data-part="decision">
      <a className="link" href={href}>{title}</a>
      {e.chart && <span className="spaces-muted"> · {e.chart}</span>}
      {how && <span className="spaces-muted"> · {how}</span>}
    </span>
  );
}
const OUTCOMES = new Set(["yes", "no", "picked", "given", "confirmed", "declined", "done", "gone"]);
const BYS = new Set(["owner", "cli", "engine"]);

function Bar({ share, full }: { share: number; full: boolean }) {
  return <dd className="activity-bar" data-full={full ? "" : undefined} aria-hidden="true"><span style={{ width: `${Math.round(share * 100)}%` }} /></dd>;
}

function AgentRow({ lang, a, name, perAgent, tz }: { lang: Lang; a: AgentActivity; name: string; perAgent: number; tz: string }) {
  const idle = a.messages === 0 && a.asked === 0 && a.threads.turns === 0;
  return (
    <tr data-agent={a.agent} data-capped={a.capped ? "" : undefined}>
      <td>
        <span className="spaces-subject">{name}</span>
        {a.chart && <span className="spaces-kind">{a.chart}</span>}
      </td>
      <td className="activity-messages">
        <span data-part="messages">{t(lang, "messages", { n: a.messages, cap: perAgent })}</span>
        <span className="activity-bar" data-full={a.capped ? "" : undefined} aria-hidden="true"><span style={{ width: `${Math.round(capShare(a, perAgent) * 100)}%` }} /></span>
        {a.capped && <span className="spaces-state activity-capped" data-part="capped">{t(lang, "capped")}</span>}
      </td>
      <td>{idle ? <span className="spaces-muted">{t(lang, "idle")}</span> : a.asked === 0 ? <span className="spaces-muted">·</span> : [
        t(lang, "work", { asked: a.asked, answered: a.answered }),
        a.failed ? t(lang, "work.failed", { n: a.failed }) : "", a.refused ? t(lang, "work.refused", { n: a.refused }) : "",
      ].filter(Boolean).join(" · ")}</td>
      <td>{a.threads.opened || a.threads.turns ? t(lang, "threads", { opened: a.threads.opened, turns: a.threads.turns }) : <span className="spaces-muted">·</span>}</td>
      <td title={a.last ? fullDate(a.last, lang) : undefined}>{a.last ? clock(a.last, lang, tz) : <span className="spaces-muted">·</span>}</td>
    </tr>
  );
}
