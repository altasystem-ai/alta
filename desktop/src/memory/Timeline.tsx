// The memory over time: a row a page, a column a quarter, a square as large as the page was present. A quarter opens
// its moments under the rows.
import { useEffect, useMemo, useRef, useState } from "react";
import type { MemoryIndexPage, MemoryLine, MemorySource } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { byQuarter, colorOf, monthText, quartersOf } from "./kinds";
import { dayWords, monthWords, t, tn, wordOr } from "./strings";

const ROWS = 24;

export function Timeline({ lang, source, space, pages, at, hrefOf, selected, query }: {
  lang: Lang; source: MemorySource; space: string; pages: MemoryIndexPage[]; /** When the memory was written. */ at: string; hrefOf(id?: string): string; selected?: string; /** What is searched for, when something is. */ query?: string;
}) {
  const [rows, setRows] = useState(ROWS);
  const [open, setOpen] = useState<number>();
  const [moments, setMoments] = useState<MemoryLine[]>();
  const quarters = useMemo(() => quartersOf(pages), [pages]);
  const shown = useMemo(() => pages.slice(0, rows).map(p => ({ p, by: byQuarter(p) })), [pages, rows]);
  const most = Math.max(1, ...shown.flatMap(r => [...r.by.values()]));
  useEffect(() => {
    if (open === undefined) return;
    let gone = false;
    setMoments(undefined);
    source.moments(space, monthText(open), monthText(open + 2)).then(m => { if (!gone) setMoments(m); }, () => { if (!gone) setMoments([]); });
    return () => { gone = true; };
  }, [source, space, open, at]);
  // The moments open under the rows, often below the window: they are brought into it.
  const quarter = useRef<HTMLElement>(null);
  useEffect(() => { if (moments) quarter.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [moments]);
  const words = (q: number) => t(lang, "timeline.of", { from: monthWords(q, lang, "short"), to: monthWords(q + 2, lang, "short") });
  const titles = new Map(pages.map(p => [p.id, p]));
  const lines = moments?.filter(m => titles.has(m.page));
  if (!pages.length) return <p className="memory-muted">{query ? t(lang, "none.found", { query }) : t(lang, "none.kind")}</p>;
  return (
    <div className="memory-timeline" data-part="timeline">
      <div className="memory-time-scroll">
        <table className="memory-time" style={{ ["--quarters" as string]: quarters.length }}>
          <thead><tr><td />{quarters.map((q, i) => <th key={q.first} scope="col" data-year={q.quarter === 0 || i === 0 || undefined}><abbr title={words(q.first)}>{(q.quarter === 0 || i === 0) && <b>{q.year}</b>}{t(lang, "timeline.quarter", { n: q.quarter + 1 })}</abbr></th>)}</tr></thead>
          <tbody>
            {shown.map(({ p, by }) => (
              <tr key={p.id} aria-current={p.id === selected || undefined}>
                <th scope="row"><a href={hrefOf(p.id)} title={p.title}><i style={{ background: colorOf(p.kind) }} aria-hidden="true" /><span>{p.title}</span></a></th>
                {quarters.map(q => {
                  const n = by.get(q.first) ?? 0;
                  return (
                    <td key={q.first} data-open={open === q.first || undefined}>
                      {n > 0 ? <button type="button" aria-label={t(lang, "timeline.cell", { title: p.title, quarter: words(q.first), n })} title={`${words(q.first)} · ${n}`} onClick={() => setOpen(o => (o === q.first ? undefined : q.first))}>
                        <i style={{ width: 7 + 13 * Math.sqrt(n / most), height: 7 + 13 * Math.sqrt(n / most), background: colorOf(p.kind) }} /></button> : <span className="memory-dot" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages.length > rows && <button type="button" className="memory-link" onClick={() => setRows(n => n + ROWS * 2)}>{t(lang, "more")}</button>}
      {open !== undefined && (
        <section ref={quarter} className="memory-quarter" data-part="quarter" aria-live="polite">
          <h2>{words(open)}{lines && <small>{tn(lang, "timeline.moments", lines.length)}</small>}</h2>
          {!lines && <p className="memory-muted" aria-busy="true">{t(lang, "reading")}</p>}
          <ul>
            {lines?.map((m, i) => (
              <li key={i}>
                <time dateTime={m.date}>{dayWords(m.date, lang)}</time><span className="memory-tag">{wordOr(lang, "one", m.source.kind)}</span><p>{m.said}</p>
                <a href={hrefOf(m.page)}><i style={{ background: colorOf(titles.get(m.page)!.kind) }} aria-hidden="true" />{titles.get(m.page)!.title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
