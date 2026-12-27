// What the memory is made from: how far the reading is, the sources by kind, those looked at on their own, the import.
import type { FlowSummary, MemoryFollowed } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { flowsHash } from "../chrome/pages";
import { plainError } from "../spaces/decisions-view";
import { agoWords, count, t, tn, wordOr } from "./strings";

/** Where the last run of a flow of the memory is, when it is worth a line: going, waiting for an answer, or stopped. */
export function ImportLine({ lang, flow, hide }: { lang: Lang; flow?: FlowSummary; /** Puts aside a run that stopped. */ hide?(run: string): void }) {
  const run = flow?.last;
  if (!flow || !run) return null;
  const says = run.asking > 0 ? t(lang, "run.asking") : flow.runs.running > 0 ? t(lang, run.again ? "run.again" : "run.going", { done: run.progress.done, total: run.progress.total, why: run.again ?? "" }) : run.state === "failed" && run.error ? t(lang, "run.failed", { why: plainError(run.error) }) : undefined;
  return says ? <p className="memory-run" role="status" data-part="run"><span>{says}</span><a href={flowsHash({ flow: flow.key ?? flow.id, run: run.id })}>{t(lang, "run.open")}</a>{hide && run.state === "failed" && <button type="button" className="memory-link" onClick={() => hide(run.id)}>{t(lang, "run.hide")}</button>}</p> : null;
}

export function Reading({ lang, read, sources }: { lang: Lang; read: number; sources: number }) {
  return (
    <div className="memory-reading" data-part="reading">
      <p>{t(lang, "sources.read", { read: count(read, lang), n: count(sources, lang) })}</p>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={sources} aria-valuenow={read} aria-label={t(lang, "sources.read", { read, n: sources })}><i style={{ width: `${sources ? 100 * read / sources : 0}%` }} /></div>
    </div>
  );
}

export function Sources({ lang, counts, stopped, followed, importing, startImport, startFollow }: {
  lang: Lang; counts?: { sources: number; read: number; kinds: [string, number][] }; stopped?: boolean; followed: MemoryFollowed[];
  importing?: FlowSummary; startImport?(): void; startFollow?(): void;
}) {
  const now = Date.now();
  return (
    <div className="memory-sources" data-part="sources">
      <ImportLine lang={lang} flow={importing} />
      {counts && <Reading lang={lang} read={counts.read} sources={counts.sources} />}
      {stopped && <p className="memory-run" data-part="stopped"><span>{t(lang, "sources.stopped")}</span>{startImport && <button type="button" className="memory-link" onClick={startImport}>{t(lang, "sources.resume")}</button>}</p>}
      {!!counts?.kinds.length && (
        <section><h2>{t(lang, "sources.kinds")}</h2>
          <ul className="memory-counts">{counts.kinds.map(([k, n]) => <li key={k}><b>{count(n, lang)}</b><span>{wordOr(lang, "source", k)}</span></li>)}</ul>
        </section>
      )}
      <section>
        <h2>{t(lang, "sources.followed")}{startFollow && <button type="button" className="memory-link" onClick={startFollow}>{t(lang, "sources.choose")}</button>}</h2>
        {!followed.length && <p className="memory-muted">{t(lang, "sources.none")}</p>}
        <ul className="memory-followed">
          {followed.map(f => (
            <li key={f.id} data-on={f.on}>
              <p><b>{f.title}</b><span>{t(lang, f.on ? "sources.on" : "sources.off")}</span></p>
              {f.on && <p className="memory-muted">{[f.looked && t(lang, "sources.looked", { when: agoWords(f.looked, now, lang) }), f.arrived && t(lang, "sources.arrived", { when: agoWords(f.arrived, now, lang) })].filter(Boolean).join(" · ")}</p>}
              <p className="memory-muted">{[...(f.taken ? [tn(lang, "sources.taken", f.taken)] : []), ...(f.waiting ? [t(lang, "sources.waiting", { n: count(f.waiting, lang) })] : [])].join(" · ")}</p>
              {f.on && f.problem && <p className="memory-problem">{f.problem}</p>}
            </li>
          ))}
        </ul>
      </section>
      {startImport && <button type="button" className="memory-button" onClick={startImport}>{t(lang, "sources.import")}</button>}
    </div>
  );
}
