// What the tab Knowledge arranges of what the server gives, without computing a state: how a block is shown (from its
// `state`, `change` and `reason`, alta-knowledge-0.1 §1 and §6), who wrote a document (from its kind and `by`, §2),
// the choices of the documents' filters (from the rows read), and a Markdown text cut into blocks of plain text so that
// a page renders it as text nodes only (never HTML).
import type { DocumentRow, HeldRow, ProfileBlock } from "@altasystem/ui-core";

/** How a block is shown: its state as the server computed it, with a change beside a confirmed text, and a seal that
 *  does not hold (a confirmed text read as proposed, reason SealInvalid). */
export type BlockLook = "empty" | "proposed" | "confirmed" | "change" | "unsealed";
export function blockLook(b: Pick<ProfileBlock, "state" | "change" | "reason">): BlockLook {
  if (b.reason === "SealInvalid") return "unsealed";
  if (b.state === "confirmed") return b.change ? "change" : "confirmed";
  return b.state;
}

/** The gestures a block offers, from what the route takes: confirm and decline a proposal (decline also answers a
 *  dispute, §5), write a text (edit). */
export function blockGestures(b: Pick<ProfileBlock, "proposed">, disputed: boolean): { confirm: boolean; decline: boolean; write: true } {
  return { confirm: !!b.proposed, decline: !!b.proposed || disputed, write: true };
}

/** Who wrote a document, as a key of the words and its names. */
export type Who = { key: "who.said"; by: string } | { key: "who.note" } | { key: "who.file" } | { key: "who.thread" } | { key: "who.agent"; by: string; agent?: string };
export function whoWrote(r: Pick<DocumentRow, "kind" | "by" | "agent">): Who {
  if (r.kind === "owner.said") return { key: "who.said", by: r.by };
  if (r.kind === "owner.note") return { key: "who.note" };
  if (r.kind === "owner.file") return { key: "who.file" };
  if (r.kind === "thread.result") return { key: "who.thread" };
  return { key: "who.agent", by: r.by, ...(r.agent ? { agent: r.agent } : {}) };
}

/** The kinds and the authors (`by`) of the rows read, sorted, for the filters. */
export function filterChoices(rows: readonly Pick<DocumentRow, "kind" | "by">[]): { kinds: string[]; by: string[] } {
  return { kinds: [...new Set(rows.map(r => r.kind))].sort(), by: [...new Set(rows.map(r => r.by))].sort() };
}

/** The rows written by `by` (the route filters by words, kind and status; not by author). */
export const byAuthor = <R extends Pick<DocumentRow, "by">>(rows: readonly R[], by: string | undefined): R[] => (by ? rows.filter(r => r.by === by) : [...rows]);

/** The documents that dispute a block, as the server marked them (`status: "disputed"`, `disputes: <key>`). */
export const disputing = (rows: readonly DocumentRow[], key: string): DocumentRow[] => rows.filter(r => r.status === "disputed" && r.disputes === key);

/** The runs' steps held for a block, as GET /api/flows gave them. */
export const heldFor = (rows: readonly HeldRow[], key: string): HeldRow[] => rows.filter(r => r.block === key);

/** A block of a Markdown text, as plain text: a heading, a paragraph, a list, a quote or a block of code. */
export type MdBlock =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "para"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "code"; text: string };

/**
 * A Markdown text cut into blocks of plain text: headings (`#` to `######`, levels past 3 shown as 3), paragraphs
 * (lines joined by a space), lists (`-`, `*`, `+`, `1.`), quotes (`>`), fenced code (kept as written). Inline marks
 * stay as typed. Every string is shown as a text node: nothing of the text becomes markup.
 */
export function markdownBlocks(text: string): MdBlock[] {
  const out: MdBlock[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | undefined;
  let quote: string[] = [];
  const flush = () => {
    if (para.length) out.push({ kind: "para", text: para.join(" ") });
    if (list) out.push({ kind: "list", ...list });
    if (quote.length) out.push({ kind: "quote", text: quote.join(" ") });
    para = []; list = undefined; quote = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = /^\s*(```|~~~)/.exec(line);
    if (fence) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].trimStart().startsWith(fence[1]); i++) code.push(lines[i]);
      out.push({ kind: "code", text: code.join("\n") });
      continue;
    }
    if (!line.trim()) { flush(); continue; }
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) { flush(); out.push({ kind: "heading", level: Math.min(h[1].length, 3) as 1 | 2 | 3, text: h[2] }); continue; }
    const li = /^\s*(?:([-*+])|(\d{1,9})[.)])\s+(.*)$/.exec(line);
    if (li) {
      const ordered = !li[1];
      if (para.length || quote.length || (list && list.ordered !== ordered)) flush();
      list ??= { ordered, items: [] };
      list.items.push(li[3]);
      continue;
    }
    const q = /^\s*>\s?(.*)$/.exec(line);
    if (q) { if (para.length || list) flush(); quote.push(q[1]); continue; }
    if (list) { list.items[list.items.length - 1] += ` ${line.trim()}`; continue; }
    if (quote.length) flush();
    para.push(line.trim());
  }
  flush();
  return out;
}
