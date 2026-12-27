// Every page of the memory as a list, sorted by how present, how recent, or by name.
import { useMemo, useState } from "react";
import type { MemoryIndexPage } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { colorOf } from "./kinds";
import { count, dayWords, t } from "./strings";

const SORTS = ["moments", "last", "title"] as const;
const STEP = 100;

export function PagesList({ lang, pages, hrefOf, selected, query }: { lang: Lang; pages: MemoryIndexPage[]; hrefOf(id?: string): string; selected?: string; /** What is searched for, when something is. */ query?: string }) {
  const [sort, setSort] = useState<(typeof SORTS)[number]>("moments");
  const [most, setMost] = useState(STEP);
  const rows = useMemo(() => (sort === "moments" ? pages : [...pages].sort((a, b) => (sort === "title" ? a.title.localeCompare(b.title, lang) : b.last.localeCompare(a.last)))), [pages, sort, lang]);
  if (!pages.length) return <p className="memory-muted">{query ? t(lang, "none.found", { query }) : t(lang, "none.kind")}</p>;
  return (
    <div className="memory-pages" data-part="pages">
      <div className="memory-sort" role="group" aria-label={t(lang, "sort")}>{SORTS.map(s => <button key={s} type="button" aria-pressed={s === sort} onClick={() => setSort(s)}>{t(lang, `sort.${s}`)}</button>)}</div>
      <ul className="memory-rows">
        {rows.slice(0, most).map(p => (
          <li key={p.id}><a href={hrefOf(p.id)} aria-current={p.id === selected || undefined}>
            <i style={{ background: colorOf(p.kind) }} title={t(lang, `one.${p.kind}`)} />
            <span className="memory-row-title">{p.title}</span>
            <span className="memory-row-about">{p.about}</span>
            <span className="memory-row-when">{dayWords(p.last, lang)}</span>
            <span className="memory-row-n">{count(p.moments, lang)}</span>
          </a></li>
        ))}
      </ul>
      {rows.length > most && <button type="button" className="memory-link" onClick={() => setMost(n => n + STEP)}>{t(lang, "more")}</button>}
    </div>
  );
}
