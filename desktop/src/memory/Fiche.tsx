// One page of the memory: what it is, its other names, whose, what is known of it and who said so, where it is now, how it changed, its path moment by moment with the
// source of each, and what is linked to it. The same beside the graph, the timeline and the list.
import { useEffect, useState } from "react";
import { AltaError, type MemoryIndex, type MemoryPageWhole, type MemorySource } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { colorOf, linkedTo } from "./kinds";
import { count, dayWords, t, tn, unnamed, wordOr } from "./strings";

const FIRST = 12;

export function Fiche({ lang, source, space, index, id, hrefOf }: {
  lang: Lang; source: MemorySource; space: string; index: Pick<MemoryIndex, "at" | "pages" | "links">; id: string;
  /** The address of another page, or of the view without one. */
  hrefOf(id?: string): string;
}) {
  const [page, setPage] = useState<MemoryPageWhole>();
  const [error, setError] = useState<unknown>();
  const [all, setAll] = useState({ path: false, links: false });
  useEffect(() => { setPage(undefined); setAll({ path: false, links: false }); }, [id]);
  useEffect(() => {
    let gone = false;
    source.page(space, id).then(p => { if (!gone) { setPage(p); setError(undefined); } }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space, id, index.at]);
  const row = index.pages.find(p => p.id === id), linked = linkedTo(id, index.pages, index.links);
  const w = row?.whose, who = page?.spoken;
  const voices = who && [...(who.owner ? [t(lang, "voices.owner", { n: count(who.owner, lang) })] : []), ...who.voices.filter(v => !unnamed(v)), ...(who.others && (!who.voices.length || who.voices.some(unnamed)) ? [t(lang, "voices.unknown")] : [])];
  return (
    <aside className="memory-fiche" data-page={id} aria-label={row?.title}>
      <a className="memory-fiche-close" href={hrefOf()} aria-label={t(lang, "close")}>×</a>
      {row && (
        <>
          <p className="memory-kind"><i style={{ background: colorOf(row.kind), color: colorOf(row.kind) }} aria-hidden="true" />{t(lang, `one.${row.kind}`)}</p>
          <h2>{row.title}</h2>
          {page?.about && <p className="memory-about">{page.about}</p>}
          {!!page?.names?.length && <p className="memory-names" data-part="names">{t(lang, "names")} <span>{page.names.join(", ")}</span></p>}
          <dl className="memory-facts">
            <div><dt>{t(lang, "about.first")}</dt><dd>{dayWords(row.first, lang)}</dd></div>
            <div><dt>{t(lang, "about.last")}</dt><dd>{dayWords(row.last, lang)}</dd></div>
            <div><dt>{t(lang, "about.moments")}</dt><dd>{count(row.moments, lang)}</dd></div>
            {w && <div data-part="whose" data-sure={w.sure}><dt>{t(lang, "about.whose")}</dt><dd>{t(lang, w.is === "person" && !w.person ? "whose.other" : `whose.${w.is}`, { person: w.person ?? "" })}{!w.sure && w.is !== "unknown" && <em> · {t(lang, "whose.unsure")}</em>}</dd></div>}
            {!!voices?.length && <div data-part="voices"><dt>{t(lang, "about.voices")}</dt><dd>{voices.join(", ")}</dd></div>}
          </dl>
        </>
      )}
      {error !== undefined && !page && <p className="notice" role="alert">{t(lang, "failed", { error: error instanceof AltaError ? error.code : String(error) })}</p>}
      {!page && error === undefined && <p className="memory-muted" aria-busy="true">{t(lang, "reading")}</p>}
      {!!page?.facts?.length && (
        <section data-part="known">
          <h3>{t(lang, "known")}</h3>
          <ul className="memory-known">
            {page.facts.map((f, i) => <li key={i} data-by={f.by}><span>{f.said}</span><small>{t(lang, `known.${f.by}`)}{f.since && ` · ${dayWords(f.since, lang)}`}</small></li>)}
          </ul>
        </section>
      )}
      {page?.today && <section><h3>{t(lang, "now")}</h3><p>{page.today}</p></section>}
      {page?.evolution && <section><h3>{t(lang, "evolution")}</h3><p>{page.evolution}</p></section>}
      {page && (
        <section>
          <h3>{t(lang, "path")}</h3>
          <ol className="memory-path">
            {(all.path ? page.path : page.path.slice(0, FIRST)).map((m, i) => (
              <li key={i}>
                <p className="memory-when">{dayWords(m.date, lang)} · <span title={m.source.title}>{wordOr(lang, "one", m.source.kind)}</span></p>
                <p>{m.said}</p>
                {m.quote && <blockquote>« {m.quote} »{m.who && m.who !== "owner" && !unnamed(m.who) && <cite>{m.who}</cite>}</blockquote>}
                {m.change && <p className="memory-change"><b>{t(lang, "changes")}</b> {m.change}</p>}
              </li>
            ))}
          </ol>
          {!all.path && page.path.length > FIRST && <button type="button" className="memory-link" onClick={() => setAll(a => ({ ...a, path: true }))}>{tn(lang, "path.more", page.path.length - FIRST)}</button>}
        </section>
      )}
      {linked.length > 0 && (
        <section>
          <h3>{t(lang, "links")}</h3>
          <ul className="memory-links">
            {(all.links ? linked : linked.slice(0, 8)).map(({ page: p }) => (
              <li key={p.id}><a href={hrefOf(p.id)}><i style={{ background: colorOf(p.kind), color: colorOf(p.kind) }} aria-hidden="true" />{p.title}</a></li>
            ))}
          </ul>
          {!all.links && linked.length > 8 && <button type="button" className="memory-link" onClick={() => setAll(a => ({ ...a, links: true }))}>{tn(lang, "links.more", linked.length - 8)}</button>}
        </section>
      )}
    </aside>
  );
}
