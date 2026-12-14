// The tab Threads of a space: the threads between its agents (waiting, closed), and one thread open with its turns.
//
// Routes served: `#spaces/<space>/threads` and `#spaces/<space>/threads/<thread id>`
//   (SpacesRoute { view: "space", tab: "threads", thread? }).
// Props (props.ts SpaceProps, and): thread (the id of the thread open), undefined for the list.
//   source.threads(space.id, { state?, n? }) and source.thread(id) read them (GET /api/threads, /api/threads/<id>);
//   the thread's result document is the row of GET …/documents?thread=<id>; the owner's gestures are the routes'
//   (POST /api/threads/<id>/stop, POST /api/threads/pause), through threads-source.ts. A page opens, answers and moves
//   no thread (alta-thread-0.1 §7). Every word of a turn is shown as text.
// Words: strings-threads.ts.
import { useCallback, useEffect, useState } from "react";
import {
  AltaError, fullDate, resultDocument, sideOf, threadGestures, threadLine, threadsInOrder, whenWords,
  type DocumentRow, type InstanceRow, type Thread, type ThreadLine, type ThreadsList, type ThreadView,
} from "@altasystem/ui-core";
import { spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import type { SpaceProps } from "./props";
import { t } from "./strings-threads";
import { threadsSourceOf } from "./threads-source";
import "./threads.css";

/** What the server said when it refused or failed, as written (its `error`, then its problems). */
export function refusedWords(e: unknown, lang: Lang): string {
  const err = e instanceof AltaError ? e : undefined;
  return t(lang, "refused", { error: err ? [err.code, ...(err.problems ?? [])].join(" · ") : String(e) });
}

/** The most threads the list reads (the route's own maximum). */
const LIST_N = 200;

export function ThreadsTab(p: SpaceProps & { thread?: string }) {
  return p.thread !== undefined ? <OneThread key={p.thread} {...p} id={p.thread} /> : <ThreadsListView {...p} />;
}

const nameOf = (lang: Lang, instances: readonly InstanceRow[], side: { chart: string; agent: string }) => textIn(sideOf(instances, side).name, lang);
const kindWords = (lang: Lang, l: Pick<ThreadLine, "kind" | "task">) => (l.kind === "task" ? t(lang, "kind.task", { task: l.task ?? "" }) : t(lang, "kind.ask"));
const stateWords = (lang: Lang, instances: readonly InstanceRow[], l: ThreadLine) =>
  l.result ? t(lang, `result.${l.result}` as const) : l.waiting ? t(lang, "turnOf", { name: nameOf(lang, instances, l[l.waiting]) }) : t(lang, "group.waiting");

/** A gesture's state: busy, the server's refusal as written, what it did. */
function useGesture() {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const [done, setDone] = useState<string>();
  const run = async (f: () => Promise<unknown>, said: string) => {
    setBusy(true); setRefused(undefined); setDone(undefined);
    try { await f(); setDone(said); return true; } catch (e) { setRefused(e); return false; } finally { setBusy(false); }
  };
  return { busy, refused, done, run };
}

function Refused({ lang, e }: { lang: Lang; e: unknown }) {
  return e === undefined ? null : <p className="spaces-refused" role="alert" data-part="refused">{refusedWords(e, lang)}</p>;
}

// ---------------------------------------------------------------- the list

function ThreadsListView({ lang, source, space, example }: SpaceProps) {
  const [list, setList] = useState<ThreadsList>();
  const [error, setError] = useState<unknown>();
  const [n, setN] = useState(0);
  const g = useGesture();
  useEffect(() => {
    let gone = false;
    source.threads(space.id, { n: LIST_N }).then(l => { if (!gone) { setList(l); setError(undefined); } }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space.id, n]);
  if (error !== undefined && !list) return <p className="notice" role="alert">{t(lang, "failed", { error: refusedWords(error, lang) })}</p>;
  if (!list) return <p className="lead" aria-busy="true">{t(lang, "loading")}</p>;
  const can = threadGestures(list.counts);
  const ordered = threadsInOrder(list.threads).map(threadLine);
  const pause = (paused: boolean) => g.run(() => threadsSourceOf(source).pause(space.id, paused), t(lang, paused ? "pausedDone" : "resumedDone")).then(ok => { if (ok) setN(x => x + 1); });
  return (
    <section className="threads" aria-label={t(lang, "title")} data-part="threads">
      <div className="threads-head">
        <div>
          <p className="threads-lead">{t(lang, "lead")}</p>
          <p className="threads-counts" data-part="counts">{t(lang, "counts", { waiting: list.counts.waiting, today: list.counts.today, stopped: list.counts.stopped })}</p>
        </div>
        <button type="button" className="spaces-button" data-part={can.pause ? "pause" : "resume"} disabled={example || g.busy} onClick={() => pause(can.pause)}>
          {g.busy ? t(lang, "sending") : t(lang, can.pause ? "pause" : "resume")}
        </button>
      </div>
      {example && <p className="notice" role="note">{t(lang, "example")}</p>}
      {list.counts.paused && <p className="notice threads-paused" role="status" data-part="paused">{t(lang, "paused")}</p>}
      {g.done && <p className="notice spaces-done" role="status">{g.done}</p>}
      <Refused lang={lang} e={g.refused} />
      {ordered.length === 0 ? <p className="lead" data-part="empty">{t(lang, "empty")}</p> : (["waiting", "closed"] as const).map(state => {
        const rows = ordered.filter(l => l.state === state);
        if (!rows.length) return null;
        return (
          <div key={state} className="threads-group" data-group={state}>
            <h2 className="threads-group-title">{t(lang, `group.${state}` as const)} <span className="spaces-muted">{rows.length}</span></h2>
            <table className="threads-table">
              <thead>
                <tr><th scope="col">{t(lang, "col.subject")}</th><th scope="col">{t(lang, "col.between")}</th><th scope="col">{t(lang, "col.state")}</th><th scope="col">{t(lang, "col.turns")}</th><th scope="col">{t(lang, "col.when")}</th></tr>
              </thead>
              <tbody>
                {rows.map(l => (
                  <tr key={l.id} data-thread={l.id} data-state={l.state}>
                    <td>
                      <a className="threads-subject" href={spacesHash({ view: "space", space: space.id, tab: "threads", thread: l.id })}>{l.subject}</a>
                      <span className="threads-kind">{kindWords(lang, l)}</span>
                    </td>
                    <td data-part="between">{t(lang, "between", { from: nameOf(lang, space.instances, l.from), to: nameOf(lang, space.instances, l.to) })}</td>
                    <td><span className="threads-state" data-state={l.result ?? l.state} data-part="state">{stateWords(lang, space.instances, l)}</span></td>
                    <td data-part="turns">{t(lang, "turns", { n: l.turns, limit: l.limit })}</td>
                    <td title={fullDate(l.closed ?? l.opened, lang)}>{t(lang, l.closed ? "closed" : "opened", { when: whenWords(l.closed ?? l.opened, Date.now(), lang) })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </section>
  );
}

// ---------------------------------------------------------------- one thread

function OneThread({ lang, source, space, example, id }: SpaceProps & { id: string }) {
  const [view, setView] = useState<ThreadView | null>();
  const [doc, setDoc] = useState<DocumentRow | null>();
  const [error, setError] = useState<unknown>();
  const [n, setN] = useState(0);
  const g = useGesture();
  const read = useCallback(() => setN(x => x + 1), []);
  useEffect(() => {
    let gone = false;
    source.thread(id).then(v => {
      if (gone) return;
      setView(v.thread.space === space.id ? v : null); setError(undefined);
      if (v.thread.result?.state === "done") {
        source.documents(space.id, { thread: id, kind: "thread.result" }).then(rows => { if (!gone) setDoc(resultDocument(rows, id) ?? null); }, () => { if (!gone) setDoc(null); });
      } else setDoc(null);
    }, e => { if (!gone) { if ((e as { status?: number }).status === 404) setView(null); else setError(e); } });
    return () => { gone = true; };
  }, [source, space.id, id, n]);
  const back = <p className="threads-back"><a className="spaces-back" href={spacesHash({ view: "space", space: space.id, tab: "threads" })}>{t(lang, "back")}</a></p>;
  if (error !== undefined) return <>{back}<p className="notice" role="alert">{t(lang, "failed", { error: refusedWords(error, lang) })}</p></>;
  if (view === undefined) return <>{back}<p className="lead" aria-busy="true">{t(lang, "loading")}</p></>;
  if (view === null) return <>{back}<p className="notice" role="alert" data-part="missing">{t(lang, "missing", { id })}</p></>;
  const th: Thread = view.thread;
  const l = threadLine(th);
  const name = (side: "from" | "to") => nameOf(lang, space.instances, th[side]);
  const can = threadGestures({ paused: false }, th);
  const stop = () => g.run(() => threadsSourceOf(source).stop(th.id), t(lang, "stoppedDone")).then(ok => { if (ok) read(); });
  return (
    <article className="threads-one" data-thread={th.id} data-state={th.state}>
      {back}
      <h2 className="threads-one-title">{th.subject}</h2>
      <p className="threads-one-line">
        <span>{kindWords(lang, l)}</span>
        <span>{t(lang, "between", { from: name("from"), to: name("to") })}</span>
        <span className="threads-state" data-state={l.result ?? l.state} data-part="state">{stateWords(lang, space.instances, l)}</span>
      </p>
      {example && <p className="notice" role="note">{t(lang, "example")}</p>}
      <div className="threads-one-grid">
        <section className="threads-turns" aria-label={t(lang, "turnsTitle")}>
          <h3 className="threads-section">{t(lang, "turnsTitle")}</h3>
          <p className="threads-peer">{t(lang, "peerWords")}</p>
          {view.turns.length === 0 && <p className="spaces-muted">{t(lang, "noTurns")}</p>}
          <ol className="threads-turn-list">
            {view.turns.map(turn => {
              const files = th.turns.find(x => x.n === turn.n)?.files ?? [];
              return (
                <li key={turn.n} className="threads-turn" data-by={turn.by} data-n={turn.n}>
                  <span className="threads-turn-who" title={fullDate(turn.at, lang)}>{t(lang, "turn", { n: turn.n, name: name(turn.by) })} · {whenWords(turn.at, Date.now(), lang)}</span>
                  <p className="threads-turn-text">{turn.text}</p>
                  {files.length > 0 && <span className="threads-turn-files">{t(lang, "files", { files: files.join(", ") })}</span>}
                </li>
              );
            })}
          </ol>
          <section className="threads-result" aria-label={t(lang, "resultTitle")} data-part="result">
            <h3 className="threads-section">{t(lang, "resultTitle")}</h3>
            {!th.result ? <p className="spaces-muted">{t(lang, "resultNone")}</p> : (
              <>
                <p><strong>{t(lang, `result.${th.result.state}` as const)}</strong>{th.closed && <span className="spaces-muted"> · {t(lang, "closed", { when: whenWords(th.closed, Date.now(), lang) })}</span>}</p>
                {th.result.note && <p className="threads-result-note" data-part="note">{th.result.note}</p>}
                {th.result.files?.length ? <p className="spaces-muted">{t(lang, "resultFiles")} · {th.result.files.join(", ")}</p> : null}
                {th.result.state === "done" && (doc
                  ? <p><a className="link link-strong" data-part="document" href={spacesHash({ view: "space", space: space.id, tab: "knowledge", doc: doc.id })}>{t(lang, "resultDoc")}</a></p>
                  : doc === null ? <p className="spaces-muted" data-part="no-document">{t(lang, "resultNoDoc")}</p> : null)}
              </>
            )}
          </section>
        </section>
        <aside className="threads-side">
          <h3 className="threads-section">{t(lang, "facts")}</h3>
          <dl className="spaces-rows">
            <div><dt>{t(lang, "fact.kind")}</dt><dd>{kindWords(lang, l)}</dd></div>
            <div><dt>{t(lang, "fact.opener")}</dt><dd>{name("from")} <span className="spaces-muted">· {th.from.chart}</span></dd></div>
            <div><dt>{t(lang, "fact.receiver")}</dt><dd>{name("to")} <span className="spaces-muted">· {th.to.chart}</span></dd></div>
            <div><dt>{t(lang, "fact.state")}</dt><dd>{stateWords(lang, space.instances, l)}</dd></div>
            <div><dt>{t(lang, "fact.turns")}</dt><dd data-part="turns">{t(lang, "turnsLong", { n: l.turns, limit: l.limit })}</dd></div>
            <div><dt>{t(lang, "fact.wait")}</dt><dd>{th.limits.timeout}</dd></div>
            <div><dt>{t(lang, "fact.opened")}</dt><dd title={fullDate(th.opened, lang)}>{whenWords(th.opened, Date.now(), lang)}</dd></div>
            {th.parent && <div><dt>{t(lang, "fact.parent")}</dt><dd><a className="link" href={spacesHash({ view: "space", space: space.id, tab: "threads", thread: th.parent })}>{th.parent}</a></dd></div>}
          </dl>
          {can.stop && (
            <div className="threads-stop">
              <button type="button" className="spaces-button spaces-danger" data-part="stop" onClick={stop} disabled={example || g.busy}>{g.busy ? t(lang, "sending") : t(lang, "stop")}</button>
              <p className="spaces-hint">{t(lang, "stopNote")}</p>
            </div>
          )}
          {g.done && <p className="notice spaces-done" role="status">{g.done}</p>}
          <Refused lang={lang} e={g.refused} />
          <h3 className="threads-section">{t(lang, "rules")}</h3>
          <ul className="threads-rules">
            <li>{t(lang, "rule.who")}</li>
            <li>{t(lang, "rule.turns", { limit: l.limit, wait: th.limits.timeout })}</li>
            <li>{t(lang, "rule.never")}</li>
            <li>{t(lang, "rule.secret")}</li>
          </ul>
        </aside>
      </div>
    </article>
  );
}
