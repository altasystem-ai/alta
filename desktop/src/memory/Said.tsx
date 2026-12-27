// What a source says, read from a moment of a page: its words, with those the moment quotes marked and brought into view.
import { useEffect, useRef, useState } from "react";
import { AltaError, type MemorySource, type MemorySourceOf, type MemorySourceText } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { dayWords, t, wordOr } from "./strings";

/** The text before, within and after the words quoted, whatever its spaces and line ends; the whole text when they are not in it. */
export function around(says: string, quote?: string): [string, string, string] {
  const words = (quote ?? "").replace(/…$/, "").split(/\s+/).filter(Boolean).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const m = words.length ? new RegExp(words.join("\\s+"), "i").exec(says) : null;
  return m ? [says.slice(0, m.index), m[0], says.slice(m.index + m[0].length)] : [says, "", ""];
}
/** A text without the marks of its titles and of its bold words. */
const bare = (s: string) => s.replace(/^#{1,6} /gm, "").replace(/\*\*([^*\n]+)\*\*/g, "$1");

export function Said({ lang, source, space, of, date, quote, back }: {
  lang: Lang; source: MemorySource; space: string; of: MemorySourceOf; /** The day of the moment. */ date: string; quote?: string; back(): void;
}) {
  const [read, setRead] = useState<MemorySourceText>(), [error, setError] = useState<unknown>();
  const top = useRef<HTMLButtonElement>(null), mark = useRef<HTMLElement>(null);
  useEffect(() => {
    let gone = false;
    source.source(space, of.id).then(r => { if (!gone) setRead(r); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space, of.id]);
  useEffect(() => { top.current?.focus(); }, []);
  useEffect(() => { if (read) mark.current?.scrollIntoView({ block: "center" }); }, [read]);
  const [before, said, after] = around(read ? bare(read.says) : "", quote);
  return (
    <section className="memory-said" data-part="said">
      <button type="button" className="memory-link" ref={top} onClick={back}>← {t(lang, "said.back")}</button>
      <p className="memory-when">{dayWords(date, lang)} · {wordOr(lang, "one", of.kind)}</p>
      <h2>{of.title}</h2>
      {error !== undefined && <p className="notice" role="alert">{t(lang, "failed", { error: error instanceof AltaError ? error.code : String(error) })}</p>}
      {!read && error === undefined && <p className="memory-muted" aria-busy="true">{t(lang, "reading")}</p>}
      {read && <p className="memory-said-text">{before}{said && <mark ref={mark}>{said}</mark>}{after}</p>}
      {read?.cut && <p className="memory-muted">{t(lang, "said.cut")}</p>}
    </section>
  );
}
