// The index of a space's documents (docs/standards/alta-knowledge-0.1.md §2, §5): one row per document, rebuilt from
// the headers (`alta knowledge reindex`), with the status the server computes. And what a new document may say about
// the documents already there (`linkProblems`). Pure: the headers and the texts are given.

import { documentStatus, type DocumentHeader, type DocumentStatus, type StatusContext } from "./document";

/** How many characters of a document's text a row shows. */
export const EXCERPT_CHARS = 300;

/** One row of the index: what a list or a search shows of a document, never its whole text. */
export interface IndexRow {
  id: string; title: string; kind: string; by: string; agent?: string; at: string;
  confirmed: boolean; about?: string[]; supersedes?: string; disputes?: string;
  /** The thread whose result it is (a `thread.result`, from its header): a page links a thread to it. */
  thread?: string;
  /** The size of its text (a file of the owner: of the file). */
  bytes: number;
  /** Its path in the knowledge folder: `documents/<yyyy>/<id>.md`. */
  path: string;
  excerpt: string;
}
export interface IndexedRow extends IndexRow { status: DocumentStatus }

/** Where a document is kept in the knowledge folder: `documents/<yyyy>/<id>.md`, the year of its id. */
export const documentPath = (id: string) => `documents/${id.slice(2, 6)}/${id}.md`;

/** The first characters of a text, on one line. */
export const excerptOf = (body: string) => { const s = body.replace(/^#{1,6}[ \t]+/gm, "").replace(/\s+/g, " ").trim(); return [...s].length > EXCERPT_CHARS ? `${[...s].slice(0, EXCERPT_CHARS - 1).join("")}…` : s; };

/** The row of one document. `bytes`: given for a file of the owner (the file's size), else the text's. */
export function indexRow(h: DocumentHeader, body: string, bytes?: number): IndexRow {
  return {
    id: h.id, title: h.title, kind: h.kind, by: h.by, ...(h.agent ? { agent: h.agent } : {}), at: h.at, confirmed: h.confirmed === true,
    ...(h.about ? { about: h.about } : {}), ...(h.supersedes ? { supersedes: h.supersedes } : {}), ...(h.disputes ? { disputes: h.disputes } : {}),
    ...(h.thread ? { thread: h.thread } : {}),
    bytes: bytes ?? new TextEncoder().encode(body).length, path: documentPath(h.id), excerpt: excerptOf(body),
  };
}

/**
 * The rows with their status, newest first. `ctx` without `superseded` (computed here from the rows) and with a
 * `freshMs` per kind.
 */
export function indexRows(rows: readonly IndexRow[], ctx: Omit<StatusContext, "superseded" | "freshMs"> & { freshMs?: Readonly<Record<string, number>> }): IndexedRow[] {
  const superseded = new Set(rows.map(r => r.supersedes).filter((x): x is string => !!x));
  return rows.map(r => ({ ...r, status: documentStatus(r, { ...ctx, superseded, freshMs: ctx.freshMs?.[r.kind] }) }))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1));
}

/** What the documents of a space count, for the machine's document (`knowledge.documents`). */
export const documentCounts = (rows: readonly IndexedRow[]) => ({
  total: rows.length, stale: rows.filter(r => r.status === "stale").length, disputed: rows.filter(r => r.status === "disputed").length,
  bytes: rows.reduce((n, r) => n + r.bytes, 0),
});

/**
 * What a new document says of the others (§2, §5): `supersedes` names a document of the same kind by the same chart
 * that no other document already supersedes; `disputes` names a document that exists, or a block (`blocks`: the keys
 * of the space's profile). Empty: it fits.
 */
export function linkProblems(h: Pick<DocumentHeader, "id" | "kind" | "by" | "supersedes" | "disputes">, rows: readonly IndexRow[], blocks: readonly string[] = []): string[] {
  const p: string[] = [];
  if (h.supersedes) {
    const old = rows.find(r => r.id === h.supersedes);
    if (!old) p.push(`supersedes: ${h.supersedes} is not a document of this space`);
    else if (old.kind !== h.kind || old.by !== h.by) p.push(`supersedes: ${h.supersedes} is a ${old.kind} by ${old.by}; a new version is of the same kind, by the same chart`);
    else if (rows.some(r => r.supersedes === h.supersedes && r.id !== h.id)) p.push(`supersedes: ${h.supersedes} is already replaced`);
  }
  if (h.disputes && !rows.some(r => r.id === h.disputes) && !blocks.includes(h.disputes)) p.push(`disputes: ${h.disputes} is neither a document nor a block of this space`);
  return p;
}
