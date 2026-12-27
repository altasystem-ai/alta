// What the memory asks its owner: the names and the attributions to settle. A question already put by a flow is
// answered here (the queue of decisions, ../spaces/decisions-view.tsx); the others wait in the memory, and the flow
// that asks them starts from here.
import { useMemo } from "react";
import { flowKeyOf, sectionDecisions, textIn, type Decisions, type FlowSummary, type FlowsIndex, type MemoryQuestion, type SpacesSource } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { DecisionsView, decisionsSourceFor, plainError } from "../spaces/decisions-view";
import { flowsHash, memoryHash } from "../chrome/pages";
import { momentWords, t, tn } from "./strings";

/** Where events start flows, the one that asks an import's questions starts by itself within this time: it is not started twice. */
const COMING_MS = 120_000;

export function Questions({ lang, spaces, space, chart, ask, questions, queue, flows, importing, open, start, changed }: {
  lang: Lang; spaces: SpacesSource; space: { id: string; title: string }; chart: string; ask: string[]; questions: MemoryQuestion[];
  queue: Decisions | null | undefined; flows?: FlowsIndex; /** The flow that imports. */ importing?: FlowSummary; open?: string; start(flow: string): void; changed(): void;
}) {
  const decisions = useMemo(() => decisionsSourceFor(spaces), [spaces]);
  if (open !== undefined) {
    return <DecisionsView lang={lang} spaces={spaces} decisions={decisions} space={space} titles={[space]} open={open} example={false} changed={changed}
      hrefOf={id => memoryHash({ tab: "questions", ...(id !== undefined ? { id } : {}) })} />;
  }
  const waiting = sectionDecisions(queue, space.id, chart, ask);
  const starts = ask.flatMap(id => { const f = flows?.flows.find(x => (x.key ?? x.id) === flowKeyOf(id, space.id)); return f && flows!.can.write ? [f] : []; });
  const going = (f: FlowSummary) => f.runs.running + f.runs.asking > 0;
  // Only the engine that hears events starts it, once, after an import: a run of it begun since is that one.
  const last = importing?.last;
  const coming = (f: FlowSummary) => questions.length > 0 && f.id === starts[0].id && last?.engine === "inngest" && last.state === "done"
    && Date.now() - Date.parse(last.endedAt ?? "") < COMING_MS && !(f.last && f.last.startedAt > last.startedAt);
  return (
    <div className="memory-questions" data-part="questions">
      {waiting.length > 0 && (
        <ul className="memory-asks">
          {waiting.map(d => <li key={d.id}><a href={memoryHash({ tab: "questions", id: d.id })}><span>{d.count ? tn(lang, "questions.n", d.count) : d.subject || textIn(d.title, lang)}<small>{[d.count || d.subject ? textIn(d.title, lang) : "", momentWords(d.since, lang)].filter(Boolean).join(" · ")}</small></span><b>{t(lang, "questions.start")}</b></a></li>)}
        </ul>
      )}
      {questions.length > 0 && <ul className="memory-asks" data-part="held">{questions.map((q, i) => <li key={i}><div><span>{q.statement}</span>{q.why && <small>{q.why}</small>}</div></li>)}</ul>}
      {!waiting.length && !questions.length && <p className="memory-muted">{t(lang, "questions.none")}</p>}
      {starts.length > 0 && (
        <ul className="memory-starts">
          {starts.map(f => (
            <li key={f.id}><span>{textIn(f.title, lang)}</span>
              {going(f) || coming(f) ? <small>{t(lang, !going(f) ? "questions.coming" : f.last?.held ? "questions.held" : "questions.going")}</small> : <button type="button" className="memory-button" onClick={() => start(f.key ?? f.id)}>{t(lang, "questions.start")}</button>}
              {!going(f) && f.last?.state === "failed" && f.last.error && (
                <p className="memory-problem" role="status" data-part="ask-failed">{t(lang, "questions.failed", { why: plainError(f.last.error) })} <a href={flowsHash({ flow: f.key ?? f.id, run: f.last.id })}>{t(lang, "run.open")}</a></p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
