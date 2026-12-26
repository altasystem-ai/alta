// What the memory asks its owner: the names and the attributions to settle. A question already put by a flow is
// answered here (the queue of decisions, ../spaces/decisions-view.tsx); the others wait in the memory, and the flow
// that asks them starts from here.
import { useMemo } from "react";
import { flowKeyOf, sectionDecisions, textIn, type Decisions, type FlowsIndex, type MemoryQuestion, type SpacesSource } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { DecisionsView, decisionsSourceFor } from "../spaces/decisions-view";
import { memoryHash } from "../chrome/pages";
import { t, tn } from "./strings";

/** After an import, the flow that asks its questions starts by itself within this time: it is not started twice. */
const COMING_MS = 120_000;

export function Questions({ lang, spaces, space, chart, ask, questions, queue, flows, at, open, start, changed }: {
  lang: Lang; spaces: SpacesSource; space: { id: string; title: string }; chart: string; ask: string[]; questions: MemoryQuestion[];
  queue: Decisions | null | undefined; flows?: FlowsIndex; /** When the memory was written. */ at?: string; open?: string; start(flow: string): void; changed(): void;
}) {
  const decisions = useMemo(() => decisionsSourceFor(spaces), [spaces]);
  if (open !== undefined) {
    return <DecisionsView lang={lang} spaces={spaces} decisions={decisions} space={space} titles={[space]} open={open} example={false} changed={changed}
      hrefOf={id => memoryHash({ tab: "questions", ...(id !== undefined ? { id } : {}) })} />;
  }
  const waiting = sectionDecisions(queue, space.id, chart, ask);
  const starts = ask.flatMap(id => { const f = flows?.flows.find(x => (x.key ?? x.id) === flowKeyOf(id, space.id)); return f && flows!.can.write ? [f] : []; });
  const coming = questions.length > 0 && at !== undefined && Date.now() - Date.parse(at) < COMING_MS;
  const going = (f: (typeof starts)[number]) => f.runs.running + f.runs.asking > 0 || (coming && f.id === starts[0].id);
  return (
    <div className="memory-questions" data-part="questions">
      {waiting.length > 0 && (
        <ul className="memory-asks">
          {waiting.map(d => <li key={d.id}><a href={memoryHash({ tab: "questions", id: d.id })}><span>{d.count ? tn(lang, "questions.n", d.count) : d.subject || textIn(d.title, lang)}</span><b>{t(lang, "questions.start")}</b></a></li>)}
        </ul>
      )}
      {questions.length > 0 && <ul className="memory-asks" data-part="held">{questions.map((q, i) => <li key={i}><div><span>{q.statement}</span>{q.why && <small>{q.why}</small>}</div></li>)}</ul>}
      {!waiting.length && !questions.length && <p className="memory-muted">{t(lang, "questions.none")}</p>}
      {starts.length > 0 && (
        <ul className="memory-starts">
          {starts.map(f => (
            <li key={f.id}><span>{textIn(f.title, lang)}</span>
              {going(f) ? <small>{t(lang, "questions.going")}</small> : <button type="button" className="memory-button" onClick={() => start(f.key ?? f.id)}>{t(lang, "questions.start")}</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
