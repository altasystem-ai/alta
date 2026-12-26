// What the tab Decisions of a space (DecisionsTab.tsx) and the page of every decision (DecisionsPage.tsx) show, one
// implementation for both (docs/standards/alta-decisions-0.1.md): the queue as the server wrote it (what waits, oldest
// first; what was put aside and until when; what closed lately and how), one decision open and answered through the
// routes its kind keeps (a review and a pick through the flows API, a block in the space's knowledge, a to-do in Setup),
// "Later" through POST /api/decisions/later, the standing agreements (given from an agreeable review with the limits of
// §3, listed with their use, ended one by one, paused all together) and the budget of messages outside the apps
// (POST /api/decisions/notify). Nothing here counts or decides: what waits is the queue's `waiting`; a refusal is the
// server's, shown as written. What a step gives to read is shown as text, never as HTML.
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AGREEMENT_WINDOWS, LATER_DAYS, MAX_AGREEMENT_DAYS, MAX_AGREEMENT_USES, agreementDays, agreementsOf, bySpace, decisionsSource, flowKeyOf,
  laterUntil, limitProblems, pickAnswerProblem, pickedInOrder, queueView, readFilesOf, stateWord, targetOf, untilOfDay,
  type AgreementOffer, type AgreementRow, type AgreementsView, type AgreementWindow, type Decision, type DecisionClosed, type Decisions,
  type DecisionsSource, type FileView, type Notify, type PickView, type RunDetail, type RunSummary, type SpaceProfile, type SpacesSource,
} from "@altasystem/ui-core";
import { decisionsDemo } from "@altasystem/ui-core/testing";
import { flowsHash, setupHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { takeToken } from "../journey/session";
import { refusalOf } from "./SpacesPage";
import { t } from "./strings-decisions";
import { BlockRow } from "./KnowledgeTab";
import { knowledgeSourceOf } from "./knowledge-source";
import "./decisions.css";

/** The routes of a decision beside the pages' source: the demo's when the pages show the example. */
export const decisionsSourceFor = (spaces: SpacesSource): DecisionsSource =>
  spaces.mode() === "demo" ? decisionsDemo() : decisionsSource({ token: takeToken });

/** The run an answer moved is followed this often until it ends or waits for the next answer; an answer its engine has
 *  not taken after `HELD_MS` is said so. */
const FOLLOW_MS = 2000, HELD_MS = 6000;
/** After an answer the server builds the queue again (within a second): it is read now and once more a moment later. */
const AGAIN_MS = 1500;

export interface DecisionsViewProps {
  lang: Lang;
  spaces: SpacesSource;
  decisions: DecisionsSource;
  /** One space (its tab), or every space (the page): then the spaces' titles in the document's order. */
  space?: { id: string; title: string };
  titles: { id: string; title: string }[];
  /** The decision open (its id, decoded), undefined for the queue. */
  open?: string;
  /** The address of the queue (no id) or of one decision. */
  hrefOf(id?: string): string;
  example: boolean;
  /** Tells the shell the queue moved (its counts). */
  changed?(): void;
}

const when = (iso: string | undefined, lang: Lang) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
};

/** A form's state while it sends: the server's refusal, as written, stays until the next try. */
function useSend() {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const send = async <T,>(f: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true); setRefused(undefined);
    try { return await f(); } catch (e) { setRefused(e); return undefined; } finally { setBusy(false); }
  };
  return { busy, refused, send };
}
function Refused({ lang, e }: { lang: Lang; e: unknown }) {
  return e === undefined ? null : <p className="spaces-refused" role="alert" data-part="refused">{refusalOf(e, lang)}</p>;
}

/** The queue (of one space or all), and the agreements, read again on demand. */
function useQueue(p: DecisionsViewProps) {
  const [queue, setQueue] = useState<Decisions | null>();
  const [error, setError] = useState<unknown>();
  const [agreements, setAgreements] = useState<AgreementsView>();
  const [n, setN] = useState(0);
  useEffect(() => {
    let gone = false;
    p.spaces.decisions(p.space?.id).then(q => { if (!gone) { setQueue(q); setError(undefined); } }, e => { if (!gone) setError(e); });
    p.decisions.agreements().then(a => { if (!gone) setAgreements(a); }, () => { if (!gone) setAgreements(undefined); });
    return () => { gone = true; };
  }, [p.spaces, p.decisions, p.space?.id, n]);
  const { changed } = p;
  const reload = useCallback(() => {
    setN(x => x + 1);
    changed?.();
    setTimeout(() => { setN(x => x + 1); changed?.(); }, AGAIN_MS);
  }, [changed]);
  return { queue, error, agreements, reload };
}

export function DecisionsView(p: DecisionsViewProps) {
  const { lang } = p;
  const { queue, error, agreements, reload } = useQueue(p);
  if (error !== undefined && queue === undefined) return <p className="notice" role="alert">{t(lang, "failed", { error: refusalOf(error, lang) })}</p>;
  if (queue === undefined) return <p className="lead" aria-busy="true">{t(lang, "loading")}</p>;
  if (queue === null) return <p className="notice" role="status" data-part="no-queue">{t(lang, "noQueue")}</p>;
  return (
    <div className="decisions" data-scope={p.space ? "space" : "all"}>
      {p.example && <p className="notice" role="note">{t(lang, "example")}</p>}
      {p.open !== undefined
        ? <DecisionOpen key={p.open} {...p} queue={queue} agreements={agreements} reload={reload} id={p.open} />
        : <Queue {...p} queue={queue} agreements={agreements} reload={reload} />}
    </div>
  );
}

// ---------------------------------------------------------------- the queue

interface Loaded extends DecisionsViewProps { queue: Decisions; agreements?: AgreementsView; reload(): void }

/** The block a decision is about, read from the space's profile, with its text and the gestures of the knowledge. */
function BlockHere(p: Loaded & { inSpace: string; block: string }) {
  const [profile, setProfile] = useState<SpaceProfile | null>();
  const [n, setN] = useState(0);
  useEffect(() => {
    let gone = false;
    p.spaces.profile(p.inSpace).then(r => { if (!gone) setProfile(r); }, () => { if (!gone) setProfile(null); });
    return () => { gone = true; };
  }, [p.spaces, p.inSpace, n]);
  const b = profile?.blocks[p.block];
  if (profile === undefined) return <p className="spaces-muted" aria-busy="true">{t(p.lang, "block.reading")}</p>;
  if (!b) return <p>{t(p.lang, "block")}</p>;
  return (
    <BlockRow lang={p.lang} space={p.inSpace} block={b} writes={knowledgeSourceOf(p.spaces)} example={p.spaces.mode() === "demo"}
      names={profile!.titles} titles={{}} disputed={[]} held={[]} changed={() => { setN(x => x + 1); p.reload(); }} />
  );
}

const titleOf = (p: Pick<DecisionsViewProps, "titles" | "lang">, space?: string) =>
  space ? p.titles.find(s => s.id === space)?.title ?? space : t(p.lang, "machine");

/** "2h" as it is read: "2 h", "30 min". */
const gapWords = (gap: string) => gap.replace(/^(\d+)m$/, "$1 min").replace(/^(\d+)h$/, "$1 h");

function askWord(lang: Lang, d: Pick<Decision, "ask" | "count">) {
  return d.ask === "pick" && d.count && d.count > 1 ? t(lang, "ask.pickAmong", { n: d.count }) : t(lang, `ask.${d.ask}` as const);
}

function Queue(p: Loaded) {
  const { lang, queue } = p;
  const v = queueView(queue);
  const n = p.space ? queue.waiting.spaces[p.space.id] ?? 0 : queue.waiting.total;
  const order = p.titles.map(s => s.id);
  const groups = (items: Decision[]) => (p.space ? [{ space: p.space.id, items }] : bySpace(items, order));
  return (
    <>
      <p className="decisions-count" data-part="count">{n === 0 ? t(lang, "count.none") : n === 1 ? t(lang, "count.one") : t(lang, "count.many", { n })}</p>
      <section className="decisions-section" aria-labelledby="decisions-waiting" data-part="waiting">
        <h2 id="decisions-waiting" className="decisions-h">{t(lang, "waiting")}</h2>
        {v.waiting.length === 0 ? <p className="spaces-muted">{t(lang, "waiting.empty")}</p> : groups(v.waiting).map(g => (
          <div key={g.space ?? ""} className="decisions-group" data-space={g.space ?? "machine"}>
            {!p.space && <h3 className="decisions-group-title">{titleOf(p, g.space)}</h3>}
            <ul className="decisions-list">{g.items.map(d => <Row key={d.id} {...p} d={d} grouped />)}</ul>
          </div>
        ))}
      </section>
      {v.aside.length > 0 && (
        <section className="decisions-section" aria-labelledby="decisions-aside" data-part="aside">
          <h2 id="decisions-aside" className="decisions-h">{t(lang, "aside")}</h2>
          <ul className="decisions-list">{v.aside.map(d => <Row key={d.id} {...p} d={d} />)}</ul>
        </section>
      )}
      <section className="decisions-section" aria-labelledby="decisions-closed" data-part="closed">
        <h2 id="decisions-closed" className="decisions-h">{t(lang, "closed")}</h2>
        {v.closed.length === 0 ? <p className="spaces-muted">{t(lang, "closed.empty")}</p> : (
          <ul className="decisions-list decisions-closed">
            {v.closed.map(c => (
              <li key={`${c.id}@${c.at}`} data-decision={c.id} data-outcome={c.outcome} data-by={c.by}>
                <span className="decisions-row-title">{textIn(c.title, lang)}</span>
                {c.subject && <span className="decisions-row-subject"> · {c.subject}</span>}
                <span className="decisions-row-meta">
                  <span data-part="outcome">{closedLine(lang, c)}</span>
                  {!p.space && <span>{titleOf(p, c.space)}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Agreements {...p} />
      <Budget {...p} notify={queue.notify} />
    </>
  );
}

const closedLine = (lang: Lang, c: DecisionClosed) => t(lang, "closedAs", {
  outcome: t(lang, `outcome.${c.outcome}` as const),
  by: t(lang, `by.${c.by}` as const, { id: c.agreement ?? "" }),
  when: when(c.at, lang),
});

function Row(p: Loaded & { d: Decision; grouped?: boolean }) {
  const { lang, d } = p;
  return (
    <li data-decision={d.id} data-kind={d.kind} data-ask={d.ask}>
      <a className="decisions-row" href={p.hrefOf(d.id)}>
        <span className="decisions-row-ask">{askWord(lang, d)}</span>
        <span className="decisions-row-title">{textIn(d.title, lang)}</span>
        {d.subject && <span className="decisions-row-subject">{d.subject}</span>}
        <span className="decisions-row-meta">
          {!p.space && !p.grouped && <span data-part="space">{titleOf(p, d.space)}</span>}
          {d.chart && <span data-part="chart">{d.chart}</span>}
          {d.later ? <span data-part="later">{t(lang, "aside.until", { when: when(d.later, lang) })}</span>
            : <span data-part="since">{t(lang, "since", { when: when(d.since, lang) })}</span>}
          {d.reminded > 0 && <span data-part="reminded">{t(lang, `reminded.${d.reminded as 1 | 2}`)}</span>}
          {d.needs && <span data-part="needs">{t(lang, `needs.${d.needs}`)}</span>}
          {d.agreeable && <span data-part="agreeable">{t(lang, "agreeable")}</span>}
        </span>
      </a>
    </li>
  );
}

// ---------------------------------------------------------------- one decision

function DecisionOpen(p: Loaded & { id: string }) {
  const { lang, queue, id } = p;
  const d = queue.open.find(x => x.id === id);
  const c = d ? undefined : queue.closed.find(x => x.id === id);
  const [answered, setAnswered] = useState<RunSummary>();
  const back = <p className="decisions-back"><a className="spaces-back" href={p.hrefOf()}>{t(lang, "back")}</a></p>;
  if (!d && !answered) {
    return (
      <>
        {back}
        {c ? (
          <article className="decisions-open" data-decision={id} data-closed>
            <h2 className="decisions-open-title">{textIn(c.title, lang)}</h2>
            {c.subject && <p className="decisions-open-subject">{c.subject}</p>}
            <p role="status" data-part="closed-as">{closedLine(lang, c)}</p>
          </article>
        ) : <p className="notice" role="alert" data-part="missing">{t(lang, "missing", { id })}</p>}
      </>
    );
  }
  const target = d ? targetOf(d) : null;
  return (
    <>
      {back}
      {d && (
        <article className="decisions-open" data-decision={d.id} data-kind={d.kind} data-ask={d.ask}>
          <header className="decisions-open-head">
            <p className="decisions-row-ask">{askWord(lang, d)}</p>
            <h2 className="decisions-open-title">{textIn(d.title, lang)}</h2>
            {d.subject && <p className="decisions-open-subject">{d.subject}</p>}
            <p className="decisions-row-meta">
              <span data-part="space">{titleOf(p, d.space)}</span>
              {d.chart && <span data-part="chart">{d.chart}</span>}
              <span data-part="since">{t(lang, "since", { when: when(d.since, lang) })}</span>
              {d.later && <span data-part="later">{t(lang, "aside.until", { when: when(d.later, lang) })}</span>}
              {d.reminded > 0 && <span data-part="reminded">{t(lang, `reminded.${d.reminded as 1 | 2}`)}</span>}
            </p>
          </header>
          <div className="decisions-open-body">
            <div className="decisions-open-main">
              {target?.kind === "step" && <StepAnswerView {...p} d={d} run={target.run} flow={target.flow} stepKey={target.key} answered={answered} onAnswered={s => { setAnswered(s); p.reload(); }} />}
              {target?.kind === "block" && (
                <div className="decisions-elsewhere" data-part="block">
                  <BlockHere {...p} inSpace={target.space} block={target.block} />
                  <a className="link" data-part="block-open" href={spacesHash({ view: "space", space: target.space, tab: "knowledge" })}>{t(lang, "block.open")}</a>
                </div>
              )}
              {target?.kind === "todo" && (
                <div className="decisions-elsewhere" data-part="todo">
                  <p>{t(lang, "todo")}</p>
                  <a className="link link-strong" href={setupHash(target.chart, target.step, d.space)}>{t(lang, "todo.open")}</a>
                </div>
              )}
            </div>
            {!answered && <aside className="decisions-open-side"><Later {...p} d={d} /></aside>}
          </div>
        </article>
      )}
      {!d && answered && <Sent {...p} from={answered} />}
    </>
  );
}

/** The error of a run without the instance it names first ("brain: …"), for a person to read. */
export const plainError = (error: string) => error.replace(/^[a-z0-9-]+(@\S+)?: /, "");

/** After an answer: where the run is now, read again until it ends or waits for someone, and why it does not go on. */
function Sent(p: DecisionsViewProps & { from: RunSummary }) {
  const { lang, from } = p;
  const [s, setS] = useState(from);
  const [again, setAgain] = useState<string>();
  const [late, setLate] = useState(false);
  const [lost, setLost] = useState(false);
  const held = (s.held ?? 0) > 0;
  const over = s.state !== "running" && !held;
  useEffect(() => {
    if (over) return;
    let gone = false;
    const since = Date.now();
    const tm = setInterval(() => {
      p.decisions.run(from.id).then(r => {
        if (gone) return;
        setS(r.summary); setLost(false); setLate(Date.now() - since > HELD_MS);
        // A step that failed and is tried again: the run goes on, and why it waits is said.
        setAgain(Object.values(r.run.steps).find(x => x.state === "waiting" && x.tries > 0 && x.error)?.error);
      }, () => { if (!gone) setLost(true); });
    }, FOLLOW_MS);
    return () => { gone = true; clearInterval(tm); };
  }, [p.decisions, from.id, over]);
  const failed = s.state === "failed";
  const says = failed ? t(lang, "sent.failed", { why: plainError(s.error ?? "") }) : lost ? t(lang, "sent.lost") : held ? t(lang, late ? "sent.held" : "sent.kept")
    : again ? t(lang, "sent.again", { why: again }) : t(lang, "sent", { state: stateWord(s.state, lang, "run"), done: s.progress.done, total: s.progress.total });
  return (
    <div className="decisions-sent">
      <p className="notice" role={failed ? "alert" : "status"} data-part="sent" data-state={failed ? "failed" : held ? "held" : s.state}>{says}</p>
      <a className="link" href={flowsHash({ flow: flowKeyOf(s.flow.id, p.space?.id ?? s.space), run: s.id })} data-part="run-link">{t(lang, "run.open")}</a>
    </div>
  );
}

function Later(p: Loaded & { d: Decision }) {
  const { lang, d } = p;
  const { busy, refused, send } = useSend();
  const [kept, setKept] = useState<string>();
  const put = async (days: number) => {
    const r = await send(() => p.decisions.later(d.id, laterUntil(days)));
    if (r) { setKept(r.later); p.reload(); }
  };
  return (
    <section className="decisions-later" aria-labelledby="decisions-later" data-part="later-box">
      <h3 id="decisions-later" className="decisions-side-title">{t(lang, "later")}</h3>
      <p className="spaces-hint">{t(lang, "later.lead")}</p>
      <div className="decisions-later-acts">
        {LATER_DAYS.map(n => (
          <button key={n} type="button" className="spaces-button" data-days={n} disabled={busy} onClick={() => put(n)}>{t(lang, `later.days.${n}` as const)}</button>
        ))}
      </div>
      {kept && <p role="status" data-part="later-done">{t(lang, "later.done", { when: when(kept, lang) })}</p>}
      <Refused lang={lang} e={refused} />
    </section>
  );
}

// ---------------------------------------------------------------- a step of a run

function StepAnswerView(p: Loaded & { d: Decision; run: string; flow: string; stepKey: string; answered?: RunSummary; onAnswered(s: RunSummary): void }) {
  const { lang, d, run, stepKey } = p;
  const [detail, setDetail] = useState<RunDetail>();
  const [failed, setFailed] = useState<unknown>();
  useEffect(() => {
    let gone = false;
    p.decisions.run(run).then(r => { if (!gone) setDetail(r); }, e => { if (!gone) setFailed(e); });
    return () => { gone = true; };
  }, [p.decisions, run]);
  const runLink = <a className="link" href={flowsHash({ flow: flowKeyOf(p.flow, d.space), run, key: stepKey })} data-part="run-link">{t(lang, "run.open")}</a>;
  if (p.answered) return <Sent {...p} from={p.answered} />;
  if (failed !== undefined) return <p className="spaces-refused" role="alert" data-part="detail-failed">{t(lang, "detail.failed", { error: refusalOf(failed, lang) })}</p>;
  if (!detail) return <p aria-busy="true">{t(lang, "detail.loading")}</p>;
  const instance = detail.run.steps[stepKey];
  if (!instance || instance.state !== "asking" || ["done", "failed", "cancelled"].includes(detail.run.state)) {
    return <div><p role="status" data-part="not-asking">{t(lang, "detail.notAsking", { state: stateWord(instance?.state ?? detail.run.state, lang) })}</p>{runLink}</div>;
  }
  const step = detail.flow.steps.find(s => s.id === instance.step);
  if (d.ask === "review") {
    return (
      <>
        <ReviewFiles {...p} detail={detail} />
        <ReviewForm {...p} />
        {d.agreeable && step && <AgreeOffer {...p} step={step.id} stepTitle={textIn(step.title, lang)} />}
        <p className="decisions-run-link">{runLink}</p>
      </>
    );
  }
  if (d.ask === "pick") return <><PickForm {...p} /><p className="decisions-run-link">{runLink}</p></>;
  return <div className="decisions-elsewhere" data-part="elsewhere"><p>{t(lang, d.ask === "files" ? "elsewhere.files" : "elsewhere.text")}</p>{runLink}</div>;
}

/** One file of the run, read on demand and shown as text. */
function RunFile({ lang, decisions, run, path, label }: { lang: Lang; decisions: DecisionsSource; run: string; path: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<FileView>();
  const [failed, setFailed] = useState<unknown>();
  const toggle = () => {
    setOpen(o => !o);
    if (!view && failed === undefined) decisions.runFile(run, path).then(setView, setFailed);
  };
  return (
    <div className="decisions-file" data-path={path}>
      <button type="button" className="spaces-link" aria-expanded={open} onClick={toggle}>{label}</button>
      {open && (failed !== undefined ? <Refused lang={lang} e={failed} />
        : !view ? <p aria-busy="true" className="spaces-hint">…</p>
        : view.binary ? <p className="spaces-hint">{t(lang, "review.binary", { size: view.size })}</p>
        : <><pre className="decisions-pre" data-part="file-text">{view.text}</pre>{view.truncated && <p className="spaces-hint">{t(lang, "review.truncated")}</p>}</>)}
    </div>
  );
}

function ReviewFiles(p: Loaded & { run: string; stepKey: string; detail: RunDetail }) {
  const { lang } = p;
  const files = readFilesOf(p.detail, p.stepKey);
  return (
    <section className="decisions-files" aria-labelledby="decisions-files" data-part="files">
      <h3 id="decisions-files" className="decisions-side-title">{t(lang, "review.files")}</h3>
      {files.length === 0 ? <p className="spaces-muted">{t(lang, "review.noFiles")}</p>
        : files.map(f => <RunFile key={f} lang={lang} decisions={p.decisions} run={p.run} path={f} label={f.replace(/^work\//, "")} />)}
    </section>
  );
}

function ReviewForm(p: Loaded & { run: string; stepKey: string; onAnswered(s: RunSummary): void }) {
  const { lang } = p;
  const [decision, setDecision] = useState<"yes" | "no">();
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const { busy, refused, send } = useSend();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!decision || (decision === "no" && !comment.trim())) return;
    const s = await send(() => p.decisions.answer(p.run, { key: p.stepKey, decision, ...(decision === "no" ? { comment: comment.trim() } : {}) }));
    if (s) p.onAnswered(s);
  };
  return (
    <form className="spaces-form decisions-answer" onSubmit={submit} data-part="review-form" noValidate>
      <fieldset className="spaces-field spaces-choice">
        <legend className="spaces-label">{t(lang, "review.question")}</legend>
        {(["yes", "no"] as const).map(v => (
          <label key={v}><input type="radio" name="decision" value={v} checked={decision === v} onChange={() => setDecision(v)} /> {t(lang, `review.${v}`)}</label>
        ))}
      </fieldset>
      {tried && !decision && <p className="spaces-refused" role="alert">{t(lang, "review.choose")}</p>}
      {decision === "no" && (
        <label className="spaces-field">
          <span className="spaces-label">{t(lang, "review.comment")}</span>
          <textarea name="comment" rows={3} maxLength={4000} value={comment} onChange={e => setComment(e.target.value)} aria-invalid={tried && !comment.trim() ? true : undefined} />
          {tried && !comment.trim() && <span className="spaces-refused" role="alert">{t(lang, "review.commentNeeded")}</span>}
        </label>
      )}
      <Refused lang={lang} e={refused} />
      <div className="spaces-form-acts">
        <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "sending") : t(lang, "send")}</button>
      </div>
    </form>
  );
}

function PickForm(p: Loaded & { run: string; stepKey: string; onAnswered(s: RunSummary): void }) {
  const { lang } = p;
  const [view, setView] = useState<PickView>();
  const [failed, setFailed] = useState<unknown>();
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const { busy, refused, send } = useSend();
  useEffect(() => {
    let gone = false;
    p.decisions.pick(p.run, p.stepKey).then(v => { if (!gone) setView(v); }, e => { if (!gone) setFailed(e); });
    return () => { gone = true; };
  }, [p.decisions, p.run, p.stepKey]);
  if (failed !== undefined) return <p className="spaces-refused" role="alert" data-part="pick-failed">{t(lang, "pick.failed", { error: refusalOf(failed, lang) })}</p>;
  if (!view) return <p aria-busy="true">{t(lang, "pick.loading")}</p>;
  const picked = pickedInOrder(view, kept);
  const problem = pickAnswerProblem(view, picked, comment);
  const toggle = (id: string) => setKept(k => { const n = new Set(k); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (problem) return;
    const s = await send(() => p.decisions.answer(p.run, { key: p.stepKey, picked, ...(comment.trim() ? { comment: comment.trim() } : {}) }));
    if (s) p.onAnswered(s);
  };
  const full = picked.length >= view.max;
  return (
    <form className="spaces-form decisions-answer" onSubmit={submit} data-part="pick-form" noValidate>
      <p className="spaces-panel-lead">{view.min === 0 && view.verdict ? t(lang, "pick.leadNone", { max: view.max }) : view.min === 0 ? t(lang, "pick.leadMost", { max: view.max }) : t(lang, "pick.lead", { min: view.min, max: view.max })}</p>
      <ul className="decisions-items">
        {view.items.map(it => (
          <li key={it.id} data-item={it.id} data-kept={kept.has(it.id) || undefined}>
            <label className="decisions-item">
              <input type="checkbox" name="picked" value={it.id} checked={kept.has(it.id)} disabled={!kept.has(it.id) && full} onChange={() => toggle(it.id)} />
              <span className="decisions-item-title">{it.title}</span>
            </label>
            {it.file && <RunFile lang={lang} decisions={p.decisions} run={p.run} path={`${view.folder}/${it.file}`} label={t(lang, "pick.file")} />}
          </li>
        ))}
      </ul>
      <p className="decisions-kept" data-part="kept" aria-live="polite">{t(lang, "pick.kept", { n: picked.length, total: view.items.length })}</p>
      <label className="spaces-field">
        <span className="spaces-label">{view.verdict ? t(lang, "pick.commentNone") : t(lang, "pick.comment")}</span>
        <textarea name="comment" rows={2} maxLength={4000} value={comment} onChange={e => setComment(e.target.value)} />
      </label>
      {tried && problem && <p className="spaces-refused" role="alert" data-part="pick-problem">{problem}</p>}
      <Refused lang={lang} e={refused} />
      <div className="spaces-form-acts">
        <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "sending") : t(lang, "send")}</button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- standing agreements

function AgreeOffer(p: Loaded & { d: Decision; flow: string; step: string; stepTitle: string }) {
  const { lang, d } = p;
  const [open, setOpen] = useState(false);
  const [offer, setOffer] = useState<AgreementOffer>();
  const [offerFailed, setOfferFailed] = useState<unknown>();
  const [uses, setUses] = useState("");
  const [per, setPer] = useState<AgreementWindow>();
  const [day, setDay] = useState("");
  const [tried, setTried] = useState(false);
  const [note, setNote] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const q = { ...(d.space ? { space: d.space } : {}), chart: d.chart ?? "", flow: p.flow, step: p.step };
  const read = () => { setOffer(undefined); setOfferFailed(undefined); p.decisions.offer(q).then(setOffer, setOfferFailed); };
  const days = agreementDays();
  const problems = limitProblems({ uses: uses === "" ? undefined : Number(uses), per, day });
  const give = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true); setNote(undefined);
    if (problems.length || !offer?.digest) return;
    setBusy(true); setRefused(undefined);
    try {
      const r = await p.decisions.give({ ...q, limits: { uses: Number(uses), per: per! }, until: untilOfDay(day), digest: offer.digest });
      setNote(t(lang, "agree.given", { id: r.agreement.id }));
      setOpen(false);
      p.reload();
    } catch (err) {
      // The flow's approval changed since it was shown: what an agreement covers is read again, nothing is given.
      if ((err as { status?: number; code?: string }).status === 409 && (err as { code?: string }).code === "changed") { setNote(t(lang, "agree.changed")); read(); }
      else setRefused(err);
    } finally { setBusy(false); }
  };
  return (
    <section className="decisions-agree" aria-labelledby="decisions-agree" data-part="agree">
      <h3 id="decisions-agree" className="decisions-side-title">{t(lang, "agree.title")}</h3>
      <p className="spaces-hint decisions-agree-lead">{t(lang, "agree.lead")}</p>
      {note && <p role="status" data-part="agree-note">{note}</p>}
      {!open ? (
        <button type="button" className="spaces-button" onClick={() => { setOpen(true); read(); }} data-part="agree-open">{t(lang, "agree.offer")}</button>
      ) : offerFailed !== undefined ? (
        <><Refused lang={lang} e={offerFailed} /><button type="button" className="spaces-button" onClick={() => setOpen(false)}>{t(lang, "agree.cancel")}</button></>
      ) : !offer ? <p aria-busy="true">{t(lang, "agree.reading")}</p> : !offer.digest || offer.problems.length ? (
        <div data-part="agree-refused">
          <p>{t(lang, "agree.refused")}</p>
          <ul className="decisions-problems">{offer.problems.map(x => <li key={x}>{x}</li>)}</ul>
          <button type="button" className="spaces-button" onClick={() => setOpen(false)}>{t(lang, "agree.cancel")}</button>
        </div>
      ) : (
        <form className="spaces-form" onSubmit={give} noValidate data-part="agree-form">
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "agree.uses")}</span>
            <input name="uses" type="number" inputMode="numeric" min={1} max={MAX_AGREEMENT_USES} value={uses} onChange={e => setUses(e.target.value)} />
            <span className="spaces-hint">{t(lang, "agree.usesHint", { max: MAX_AGREEMENT_USES })}</span>
          </label>
          <fieldset className="spaces-field spaces-choice">
            <legend className="spaces-label">{t(lang, "agree.per")}</legend>
            {AGREEMENT_WINDOWS.map(w => (
              <label key={w}><input type="radio" name="per" value={w} checked={per === w} onChange={() => setPer(w)} /> {t(lang, `agree.per.${w}`)}</label>
            ))}
          </fieldset>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "agree.until")}</span>
            <input name="until" type="date" min={days.first} max={days.last} value={day} onChange={e => setDay(e.target.value)} />
            <span className="spaces-hint">{t(lang, "agree.untilHint", { days: MAX_AGREEMENT_DAYS })}</span>
          </label>
          {tried && problems.map(x => <p key={x} className="spaces-refused" role="alert">{t(lang, `agree.problem.${x}`, { max: MAX_AGREEMENT_USES, days: MAX_AGREEMENT_DAYS })}</p>)}
          {!problems.length && <p className="decisions-agree-sentence" data-part="agree-sentence">{t(lang, "agree.sentence", { step: p.stepTitle, uses, per: t(lang, `agree.per.${per!}`), until: day })}</p>}
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{t(lang, "agree.give")}</button>
            <button type="button" className="spaces-button" onClick={() => setOpen(false)}>{t(lang, "agree.cancel")}</button>
          </div>
        </form>
      )}
    </section>
  );
}

function Agreements(p: Loaded) {
  const { lang, agreements } = p;
  const { busy, refused, send } = useSend();
  const [note, setNote] = useState<string>();
  const list: AgreementRow[] = agreementsOf(agreements, p.space ? p.space.id : null);
  const end = async (id: string) => { if (await send(() => p.decisions.revoke(id))) { setNote(t(lang, "agreements.ended", { id })); p.reload(); } };
  const pause = async (paused: boolean) => { if (await send(() => p.decisions.pause(paused))) { setNote(undefined); p.reload(); } };
  return (
    <section className="decisions-section" aria-labelledby="decisions-agreements" data-part="agreements">
      <div className="decisions-section-head">
        <h2 id="decisions-agreements" className="decisions-h">{t(lang, "agreements")}</h2>
        {agreements && (
          <button type="button" className="spaces-button" disabled={busy || p.example} data-part={agreements.paused ? "resume" : "pause"} onClick={() => pause(!agreements.paused)}>
            {agreements.paused ? t(lang, "agreements.resume") : t(lang, "agreements.pause")}
          </button>
        )}
      </div>
      <p className="spaces-hint">{t(lang, "agreements.lead")}</p>
      {agreements?.paused && <p className="notice" role="status" data-part="paused">{t(lang, "agreements.paused")}</p>}
      {agreements?.problems?.length ? <div className="spaces-refused" role="alert"><p>{t(lang, "agreements.broken")}</p><ul className="decisions-problems">{agreements.problems.map(x => <li key={x}>{x}</li>)}</ul></div> : null}
      {note && <p role="status" data-part="agreements-note">{note}</p>}
      {list.length === 0 ? <p className="spaces-muted">{t(lang, "agreements.empty")}</p> : (
        <ul className="decisions-list decisions-agreements">
          {list.map(a => (
            <li key={a.id} data-agreement={a.id}>
              <span className="decisions-row-title">{a.flow} · {a.step}</span>
              <span className="decisions-row-meta">
                {!p.space && <span>{titleOf(p, a.space)}</span>}
                <span>{a.chart}</span>
                <span data-part="used">{t(lang, "agreements.used", { used: a.used, uses: a.limits.uses, per: t(lang, `agree.per.${a.limits.per}`) })}</span>
                <span>{t(lang, "agreements.until", { when: when(a.until, lang) })}</span>
                {a.void && <span data-part="void">{t(lang, "agreements.void")}</span>}
                {a.ended && <span data-part="ended">{t(lang, "agreements.over")}</span>}
                <span className="spaces-muted">{a.id}</span>
              </span>
              <button type="button" className="spaces-link" disabled={busy} onClick={() => end(a.id)}>{t(lang, "agreements.end")}</button>
            </li>
          ))}
        </ul>
      )}
      <Refused lang={lang} e={refused} />
    </section>
  );
}

// ---------------------------------------------------------------- the budget of messages

function Budget(p: Loaded & { notify: Notify }) {
  const { lang, notify: n } = p;
  const [open, setOpen] = useState(false);
  const [perDay, setPerDay] = useState(String(n.perDay));
  const [quiet, setQuiet] = useState(n.quiet);
  const [gap, setGap] = useState(n.gap);
  const [saved, setSaved] = useState(false);
  const { busy, refused, send } = useSend();
  const [from, to] = n.quiet.split("-");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await send(() => p.decisions.notify({ perDay: Number(perDay), quiet, gap }));
    if (r) { setSaved(true); setOpen(false); p.reload(); }
  };
  let line: ReactNode = n.perDay === 0 ? t(lang, "notify.none") : t(lang, "notify.line", { perDay: n.perDay, from, to, gap: gapWords(n.gap), used: n.used });
  if (n.next) line = <>{line} {t(lang, "notify.next", { when: when(n.next, lang) })}</>;
  return (
    <section className="decisions-section" aria-labelledby="decisions-notify" data-part="notify">
      <div className="decisions-section-head">
        <h2 id="decisions-notify" className="decisions-h">{t(lang, "notify")}</h2>
        {!open && <button type="button" className="spaces-button" onClick={() => { setOpen(true); setSaved(false); }} disabled={p.example}>{t(lang, "notify.change")}</button>}
      </div>
      <p data-part="notify-line">{line}</p>
      {saved && <p role="status" data-part="notify-saved">{t(lang, "notify.saved")}</p>}
      {open && (
        <form className="spaces-form decisions-notify-form" onSubmit={submit} noValidate>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "notify.perDay")}</span>
            <input name="perDay" type="number" min={0} max={12} value={perDay} onChange={e => setPerDay(e.target.value)} />
            <span className="spaces-hint">{t(lang, "notify.perDayHint")}</span>
          </label>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "notify.quiet")}</span>
            <input name="quiet" type="text" value={quiet} autoComplete="off" spellCheck={false} onChange={e => setQuiet(e.target.value)} />
            <span className="spaces-hint">{t(lang, "notify.quietHint")}</span>
          </label>
          <label className="spaces-field">
            <span className="spaces-label">{t(lang, "notify.gap")}</span>
            <input name="gap" type="text" value={gap} autoComplete="off" spellCheck={false} onChange={e => setGap(e.target.value)} />
            <span className="spaces-hint">{t(lang, "notify.gapHint")}</span>
          </label>
          <Refused lang={lang} e={refused} />
          <div className="spaces-form-acts">
            <button type="submit" className="spaces-button spaces-primary" disabled={busy}>{busy ? t(lang, "sending") : t(lang, "notify.save")}</button>
            <button type="button" className="spaces-button" onClick={() => setOpen(false)}>{t(lang, "cancel")}</button>
          </div>
        </form>
      )}
    </section>
  );
}
