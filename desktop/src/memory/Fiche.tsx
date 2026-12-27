// One page of the memory: what it is, its other names, whose, what is known of it and who said so, where it is now, how it changed, its path moment by moment with the
// source of each, and what is linked to it. The same beside the graph, the timeline and the list.
import { useEffect, useState, type FormEvent } from "react";
import { AltaError, type MemoryIndex, type MemoryPageWhole, type MemorySource } from "@altasystem/ui-core";

/** What is decided of a line of a page. */
/**
 * The claim of a fact read in a source, without the words that say who speaks: what the owner corrects is the claim.
 * A fact of the memory says who speaks before its claim, up to a colon ("Understood by an AI from a source, said by
 * no one: …"), and a contested one says so before that.
 */
const LEAD = /^[^:]{3,80}\s?:\s+/;
export const claimOf = (f: MemoryFact): string => {
  // A line the owner added by hand is the claim itself; the flow takes the words of a line kept or corrected as they are.
  if (f.by === "owner" && !f.denied) return f.said;
  const once = f.said.replace(LEAD, "");
  return (f.contested ? once.replace(LEAD, "") : once) || f.said;
};

export type Decision = "keep" | "drop" | "correct";
type MemoryFact = NonNullable<MemoryPageWhole["facts"]>[number];
import type { Lang } from "../i18n/strings";
import { colorOf, linkedTo } from "./kinds";
import { Said } from "./Said";
import { count, dayWords, t, tn, unnamed, wordOr } from "./strings";

const FIRST = 12;

export function Fiche({ lang, source, space, index, id, hrefOf, note, settle }: {
  lang: Lang; source: MemorySource; space: string; index: Pick<MemoryIndex, "at" | "pages" | "links">; id: string;
  /** The address of another page, or of the view without one. */
  hrefOf(id?: string): string;
  /** Keeps a sentence added to a page; left out where nothing can be written. */
  note?(page: string, said: string): Promise<void>;
  /** Applies what is decided of a line of the page (keep, drop, or correct with a sentence); left out where nothing can be written. */
  settle?(page: string, row: number, decision: Decision, said?: string): Promise<void>;
}) {
  const [page, setPage] = useState<MemoryPageWhole>();
  const [error, setError] = useState<unknown>();
  const [all, setAll] = useState({ path: false, links: false });
  const [said, setSaid] = useState(""), [adding, setAdding] = useState<"going" | { failed: string }>(), [added, setAdded] = useState(0);
  useEffect(() => { setPage(undefined); setAll({ path: false, links: false }); setSaid(""); setAdding(undefined); }, [id]);
  useEffect(() => {
    let gone = false;
    source.page(space, id).then(p => { if (!gone) { setPage(p); setError(undefined); } }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space, id, index.at, added]);
  // The moment whose source is read, in the place of the page.
  const [reading, setReading] = useState<MemoryPageWhole["path"][number]>();
  useEffect(() => { setReading(undefined); }, [id]);
  // One line is settled at a time: the row that is going or that failed, and the one being corrected with its words.
  const [settling, setSettling] = useState<{ row: number; failed?: string }>(), [fixing, setFixing] = useState<{ row: number; said: string }>();
  useEffect(() => { setSettling(undefined); setFixing(undefined); }, [id]);
  const decide = (row: number, decision: Decision, words?: string) => {
    if (!settle || (settling && !settling.failed)) return;
    setSettling({ row });
    settle(id, row, decision, words).then(() => { setSettling(undefined); setFixing(undefined); setAdded(n => n + 1); }, err => setSettling({ row, failed: err instanceof AltaError ? err.code : err instanceof Error ? err.message : String(err) }));
  };
  const lineOf = (f: MemoryFact, i: number) => {
    const going = settling?.row === f.row && !settling?.failed, busy = !!settling && !settling.failed;
    return (
      <li key={f.row ?? `f${i}`} data-by={f.by} data-row={f.row}>
        <span>{f.said}</span>
        <small>{t(lang, f.ended ? "known.ended" : f.denied ? "known.denied" : f.contested ? "known.contested" : `known.${f.by}`)}{f.since && ` · ${dayWords(f.since, lang)}`}</small>
        {settle && f.row !== undefined && (fixing?.row === f.row ? (
          <form className="memory-add" data-part="fix" onSubmit={e => { e.preventDefault(); if (fixing.said.trim()) decide(f.row!, "correct", fixing.said.trim()); }}>
            <input type="text" value={fixing.said} maxLength={500} aria-label={t(lang, "fix.label")} disabled={busy} autoFocus onChange={e => setFixing({ row: f.row!, said: e.target.value })} />
            <button type="submit" className="memory-button" disabled={!fixing.said.trim() || busy}>{t(lang, going ? "add.going" : "fix.save")}</button>
            <button type="button" className="memory-link" disabled={busy} onClick={() => setFixing(undefined)}>{t(lang, "fix.cancel")}</button>
          </form>
        ) : (
          <p className="memory-settle" data-part="settle">
            {(f.open || f.ended) && <button type="button" className="memory-link" disabled={busy} onClick={() => decide(f.row!, "keep")}>{t(lang, "settle.keep")}</button>}
            {!f.denied && <button type="button" className="memory-link" disabled={busy} onClick={() => decide(f.row!, "drop")}>{t(lang, "settle.drop")}</button>}
            <button type="button" className="memory-link" disabled={busy} onClick={() => setFixing({ row: f.row!, said: claimOf(f) })}>{t(lang, "settle.correct")}</button>
            {going && <em>{t(lang, "add.going")}</em>}
          </p>
        ))}
        {settling?.row === f.row && settling?.failed && <p className="notice" role="alert">{t(lang, "settle.failed", { error: settling.failed })}</p>}
      </li>
    );
  };
  const add = (e: FormEvent) => {
    e.preventDefault();
    const words = said.trim();
    if (!note || !words || adding === "going") return;
    setAdding("going");
    note(id, words).then(() => { setSaid(""); setAdding(undefined); setAdded(n => n + 1); }, err => setAdding({ failed: err instanceof AltaError ? err.code : err instanceof Error ? err.message : String(err) }));
  };
  const open = page?.facts?.filter(f => f.open) ?? [], known = page?.facts?.filter(f => !f.open && !f.ended) ?? [], past = page?.facts?.filter(f => f.ended) ?? [];
  const row = index.pages.find(p => p.id === id), linked = linkedTo(id, index.pages, index.links);
  const w = row?.whose, who = page?.spoken;
  const voices = who && [...(who.owner ? [t(lang, "voices.owner", { n: count(who.owner, lang) })] : []), ...who.voices.filter(v => !unnamed(v)), ...(who.others && (!who.voices.length || who.voices.some(unnamed)) ? [t(lang, "voices.unknown")] : [])];
  return (
    <aside className="memory-fiche" data-page={id} aria-label={row?.title}>
      <a className="memory-fiche-close" href={hrefOf()} aria-label={t(lang, "close")}>×</a>
      {reading && <Said lang={lang} source={source} space={space} of={reading.source} date={reading.date} quote={reading.quote} back={() => setReading(undefined)} />}
      <div hidden={!!reading}>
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
      {!!open.length && (
        <section data-part="open">
          <h3>{t(lang, "open")}</h3>
          <ul className="memory-known">{open.map(lineOf)}</ul>
        </section>
      )}
      {page && (!!known.length || note) && (
        <section data-part="known">
          <h3>{t(lang, "known")}</h3>
          {!!known.length && <ul className="memory-known">{known.map(lineOf)}</ul>}
          {note && (
            <form className="memory-add" data-part="add" onSubmit={add}>
              <input type="text" value={said} maxLength={500} placeholder={t(lang, "add.hint")} aria-label={t(lang, "add.label")} disabled={adding === "going"} onChange={e => setSaid(e.target.value)} />
              <button type="submit" className="memory-button" disabled={!said.trim() || adding === "going"}>{t(lang, adding === "going" ? "add.going" : "add")}</button>
              {typeof adding === "object" && <p className="notice" role="alert">{t(lang, "add.failed", { error: adding.failed })}</p>}
            </form>
          )}
        </section>
      )}
      {!!past.length && (
        <section data-part="past">
          <h3>{t(lang, "past")}</h3>
          <ul className="memory-known">{past.map(lineOf)}</ul>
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
                <p className="memory-when">{dayWords(m.date, lang)} · {m.source.text ? <button type="button" className="memory-link" data-part="source" title={m.source.title} onClick={() => setReading(m)}>{wordOr(lang, "one", m.source.kind)}</button> : <span title={m.source.title}>{wordOr(lang, "one", m.source.kind)}</span>}</p>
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
      </div>
    </aside>
  );
}
