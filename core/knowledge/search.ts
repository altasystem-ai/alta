// Search by words in a space's documents (docs/standards/alta-knowledge-0.1.md §4): the texts and the query are folded
// (case, accents), split into words, and matched against the word index (`words.json`: each word, the documents that
// hold it and how often). No model is called, nothing leaves the machine. Pure: the index and the rows are given.

import type { IndexedRow } from "./index";

/** The longest query, in characters, and the most rows one page of a search returns. */
export const QUERY_MAX = 200;
export const SEARCH_N = { min: 1, max: 20, default: 10 } as const;
/** The first row of a page (`from`, counted from 0): at most the documents a space holds (SPACE_LIMITS). */
export const FROM_MAX = 5000;
/** A word of the index: 2 to 40 letters or digits once folded. */
const WORD_MIN = 2, WORD_MAX = 40;

/** A text folded and split into words: lower case, accents taken away, every other character a separator. */
export function words(text: string): string[] {
  return text.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= WORD_MIN && w.length <= WORD_MAX);
}

/** The word index of a space (`words.json`): each word, the documents that hold it and how many times. */
export type WordIndex = Record<string, Record<string, number>>;

/** The word index of some documents, from their title and text (a file of the owner: its title and note only). */
export function wordIndex(docs: readonly { id: string; title: string; body: string }[]): WordIndex {
  const out: WordIndex = {};
  for (const d of docs) for (const w of words(`${d.title}\n${d.body}`)) {
    const row = Object.hasOwn(out, w) ? out[w] : (out[w] = {});
    row[d.id] = (row[d.id] ?? 0) + 1;
  }
  return out;
}

export interface SearchQuery {
  q?: string;
  kind?: string;
  /** A block key: only documents about it. */
  about?: string;
  /** Only documents written at or after this time (ISO 8601). */
  since?: string;
  /** Only documents written by this chart, `owner` or `engine` (their `by`). */
  by?: string;
  /** Only the documents of this thread (a `thread.result`). */
  thread?: string;
  n?: number;
  /** The rank of the page's first row, from 0: the `next` of the page before. */
  from?: number;
}

/**
 * A hit of the search by meaning (§4, optional per space): a document whose paragraphs are near the query, and how near
 * (the cosine of the nearest, 1 the same meaning). Below `MEANING_MIN` a hit is left out: it is not near enough to show.
 */
export interface MeaningHit { id: string; score: number }
export const MEANING_MIN = 0.35;
/** The hits by meaning a search asks for at most, before its filters. */
export const MEANING_N = 50;
/** A row of a search: `found: "meaning"` when no word of the query is in it and its meaning is near. */
export type FoundRow = IndexedRow & { found?: "meaning" };

/** One page of a search: its rows, how many rows the whole search has, and where the next page starts (none: the last). */
export interface SearchPage<R = IndexedRow> { rows: R[]; total: number; next?: number }

/** Why a query is refused (the tool answers it), or undefined. */
export function queryProblem(q: SearchQuery): string | undefined {
  if (q.q !== undefined && (typeof q.q !== "string" || [...q.q].length > QUERY_MAX)) return `q: a text of ${QUERY_MAX} characters at most`;
  if (q.n !== undefined && (!Number.isInteger(q.n) || q.n < SEARCH_N.min || q.n > SEARCH_N.max)) return `n: a whole number from ${SEARCH_N.min} to ${SEARCH_N.max}`;
  if (q.from !== undefined && (!Number.isInteger(q.from) || q.from < 0 || q.from > FROM_MAX)) return `from: a whole number from 0 to ${FROM_MAX}`;
  if (q.since !== undefined && Number.isNaN(Date.parse(q.since))) return "since: a date (ISO 8601)";
  return undefined;
}

/** One page of the rows a list holds, from `from` (0), `n` of them (SEARCH_N.default). */
export function pageOf<R>(all: readonly R[], q: Pick<SearchQuery, "n" | "from">): SearchPage<R> {
  const from = q.from ?? 0, n = q.n ?? SEARCH_N.default;
  const rows = all.slice(from, from + n);
  return { rows, total: all.length, ...(from + rows.length < all.length ? { next: from + rows.length } : {}) };
}

/**
 * The rows a search finds (§4): confirmed first, then by the words of the query a row holds (how many of them, then
 * how often), then newest. A replaced document is left out (it is read by its id). Without words, every row that fits
 * the other filters, confirmed first, then newest. With `meaning` (the hits by meaning of the same query), the rows
 * that fit the filters and hold no word of the query follow, nearest first, each `found: "meaning"`.
 */
export function searchAll(index: WordIndex, rows: readonly IndexedRow[], q: SearchQuery, meaning: readonly MeaningHit[] = []): FoundRow[] {
  const terms = [...new Set(words(q.q ?? ""))];
  const since = q.since ? Date.parse(q.since) : undefined;
  const fit = rows
    .filter(r => r.status !== "replaced")
    .filter(r => (!q.kind || r.kind === q.kind) && (!q.about || (r.about ?? []).includes(q.about)) && (!q.by || r.by === q.by) && (!q.thread || r.thread === q.thread)
      && (since === undefined || Date.parse(r.at) >= since));
  const scored = fit
    .map(r => {
      const hits = terms.map(t => (Object.hasOwn(index, t) ? index[t][r.id] ?? 0 : 0));
      return { r, matched: hits.filter(h => h > 0).length, count: hits.reduce((a, b) => a + b, 0) };
    })
    .filter(x => !terms.length || x.matched > 0);
  scored.sort((a, b) => Number(b.r.confirmed) - Number(a.r.confirmed) || b.matched - a.matched || b.count - a.count || (a.r.at < b.r.at ? 1 : a.r.at > b.r.at ? -1 : 0));
  const byWords: FoundRow[] = scored.map(x => x.r);
  if (!terms.length || !meaning.length) return byWords;
  const shown = new Set(byWords.map(r => r.id));
  const fitting = new Map(fit.map(r => [r.id, r]));
  const near = [...meaning].filter(h => h.score >= MEANING_MIN && fitting.has(h.id) && !shown.has(h.id)).sort((a, b) => b.score - a.score);
  return [...byWords, ...[...new Map(near.map(h => [h.id, h])).values()].map(h => ({ ...fitting.get(h.id)!, found: "meaning" as const }))];
}

/** One page of a search (§4): `n` rows from `from`, the whole count, and where the next page starts. */
export const searchRows = (index: WordIndex, rows: readonly IndexedRow[], q: SearchQuery, meaning: readonly MeaningHit[] = []): SearchPage<FoundRow> => pageOf(searchAll(index, rows, q, meaning), q);

/**
 * The paragraphs of a document a search by meaning makes a vector of (§4): its title, then its text cut at blank lines,
 * short paragraphs joined up to `PARAGRAPH_CHARS`, a long one cut there; `PARAGRAPHS_MAX` at most. A file of the owner:
 * its title and note, as for words.
 */
export const PARAGRAPH_CHARS = 1200;
export const PARAGRAPHS_MAX = 64;
export function paragraphsOf(title: string, body: string): string[] {
  const parts = body.split(/\n\s*\n/).map(p => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  const out: string[] = [];
  let cur = title.trim();
  for (const p of parts) {
    for (let i = 0; i < p.length; i += PARAGRAPH_CHARS) {
      const piece = p.slice(i, i + PARAGRAPH_CHARS);
      if (cur && cur.length + 1 + piece.length > PARAGRAPH_CHARS) { out.push(cur); cur = piece; } else cur = cur ? `${cur}\n${piece}` : piece;
    }
  }
  if (cur) out.push(cur);
  return out.slice(0, PARAGRAPHS_MAX);
}
