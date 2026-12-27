// The pages of the memory as GBrain keeps them (docs/standards/alta-memory-0.2.md §2): one Markdown file a page, in the
// folder of the memory's source. GBrain writes the files and indexes them; this module reads one, and puts the pages of
// a source together (the sources they come from, what links them). Pure: the server lends the files.
import { MAX_MEMORY_FACTS, MAX_MEMORY_LINKS, MAX_MEMORY_MOMENTS, MAX_MEMORY_NAMES, MAX_MEMORY_PAGES, MEMORY_KINDS, MEMORY_TEXT_MAX, MEMORY_TITLE_MAX, MEMORY_WHOSE, type MemoryFact, type MemoryKind, type MemoryMoment, type MemoryPage, type MemoryPages, type MemorySource, type MemoryWhose } from "./memory";

/** The sections of a page that are read, by their title. */
export const BRAIN_SUMMARY = "Executive Summary";
export const BRAIN_EVOLUTION = "How it changed";
/** What begins the line of a moment that says what it changes. */
export const BRAIN_CHANGE = "Change:";
/** The kind of a page written without `alta_kind`, by its `type` of GBrain. */
const BY_TYPE: Record<string, MemoryKind> = { person: "person", project: "project", concept: "idea", idea: "idea", book: "book" };

/** A page of GBrain as this module reads it: a page of the memory with the pages it names, or a source. */
export type BrainPage = { page: MemoryPage; names: string[] } | { source: MemorySource };

const cut = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`);
const oneLine = (s: string, max: number) => cut(s.replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim(), max);
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
const LINK = /\[\[([^\]|#\n]+)(?:#[^\]|\n]*)?(?:\|([^\]\n]*))?\]\]/g;
/** A paragraph all in italics is a note of who wrote the page (who wrote it, whose it is), not what it says. */
const NOTE = /^\*(?![*\s])[^*]*\*$/;
/** A text without the marks of a link (`[[people/ada|Ada]]` is read "Ada", `[[people/ada]]` "ada") nor the `\\` before a mark that is only a character. */
const plain = (s: string) => s.replace(LINK, (_, slug: string, name?: string) => name?.trim() || slug.split("/").at(-1)!.replace(/-/g, " ")).replace(/\\([\\`~<>[\]|#*_])/g, "$1");
const names = (s: string) => [...s.matchAll(LINK)].map(m => m[1].trim());

const scalar = (s: string): string => {
  const v = s.trim();
  if (v.length > 1 && v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  if (v.length > 1 && v.startsWith("\"") && v.endsWith("\"")) { try { return String(JSON.parse(v)); } catch { return v.slice(1, -1); } }
  return v;
};
/** The words of a frontmatter GBrain writes: `key: value` at the first level, a value folded under its key put back on one line. Lists and objects are left out. */
export function frontmatter(text: string): { fields: Record<string, string>; body: string } {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return { fields: {}, body: text };
  const fields: Record<string, string> = Object.create(null), lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z_][\w-]*):(?:[ \t]+(.*))?$/.exec(lines[i]);
    if (!kv) continue;
    const under: string[] = [];
    while (i + 1 < lines.length && /^(\s|$)/.test(lines[i + 1])) under.push(lines[++i].trim());
    const own = (kv[2] ?? "").trim();
    if (!own && (!under.length || under[0].startsWith("- ") || /^[\w-]+:/.test(under[0]))) continue;
    if (/^[[{]/.test(own)) continue;
    fields[kv[1]] = /^[>|][+-]?\d?$/.test(own) ? under.join(" ").trim() : scalar([own, ...under].filter(Boolean).join(" "));
  }
  return { fields, body: text.slice(m[0].length) };
}

/** A list of words of a frontmatter, on its line (`aliases: ["a", "b"]`) or under its key (`  - a`), as GBrain writes one. */
export function listOf(text: string, key: string): string[] {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return [];
  const lines = m[1].split(/\r?\n/), at = lines.findIndex(l => l.startsWith(`${key}:`));
  if (at < 0) return [];
  const own = lines[at].slice(key.length + 1).trim(), out: string[] = [];
  if (own.startsWith("[")) { try { const v: unknown = JSON.parse(own); if (Array.isArray(v)) out.push(...v.filter((x): x is string => typeof x === "string")); } catch { out.push(...own.replace(/^\[|\]$/g, "").split(",").map(scalar)); } }
  else if (!own) for (let i = at + 1; i < lines.length && /^\s*- /.test(lines[i]); i++) out.push(scalar(lines[i].replace(/^\s*- /, "")));
  return [...new Set(out.map(x => oneLine(x, 80)).filter(Boolean))];
}

/** The marks GBrain puts around the table of facts of a page, and what it writes as the source of words the owner said. */
const FACTS = /<!--+\s*gbrain:facts:begin\s*--+>([\s\S]*?)<!--+\s*gbrain:facts:end\s*--+>/;
export const BRAIN_OWNER_SAID = "user_said";
/** Where the owner's word that a fact is false comes from. */
export const BRAIN_OWNER_SAID_FALSE = `${BRAIN_OWNER_SAID} · false`;
/** Where a fact the owner confirmed comes from, once a later sentence ended it. */
export const BRAIN_OWNER_SAID_ENDED = `${BRAIN_OWNER_SAID} · ended`;
/** The cells of a line of a table: `\|` is a bar of the text. */
const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, "|"));
/**
 * The facts of a page: the lines of GBrain's table that still hold. A line struck out (`~~…~~`) or with an end
 * (`valid_until`) is one that was replaced or forgotten: it is left out.
 */
function facts(body: string): MemoryFact[] {
  const table = FACTS.exec(body)?.[1].split(/\r?\n/).filter(l => l.trim().startsWith("|")) ?? [];
  if (table.length < 3) return [];
  const head = cells(table[0]), col = (n: string) => head.indexOf(n), out: MemoryFact[] = [];
  if (col("claim") < 0) return [];
  for (const l of table.slice(2)) {
    const c = cells(l), said = cut(plain(c[col("claim")] ?? "").trim(), MEMORY_TEXT_MAX);
    if (!said || /^~~.*~~$/.test(said) || (c[col("valid_until")] ?? "")) continue;
    const since = (c[col("valid_from")] ?? "").slice(0, 10), from = (c[col("source")] ?? "").trim(), row = Number(c[col("#")]);
    // What a chart read in a source says so in three parts: the page of the source, who says it, and how it was read.
    const read = BRAIN_READ.exec(from), own = from === BRAIN_OWNER_SAID || from === BRAIN_OWNER_SAID_FALSE || from === BRAIN_OWNER_SAID_ENDED;
    const ended = read?.[3] === "ended" || from === BRAIN_OWNER_SAID_ENDED;
    out.push({
      said, by: from.split(/[\s,;]/)[0] === BRAIN_OWNER_SAID ? "owner" : read?.[3] === "said" || read?.[3] === "ended" ? "sources" : "brain", ...(isDay(since) ? { since } : {}),
      // The lines the owner settles: what the memory read in a source, and the owner's own.
      ...((read || own) && Number.isInteger(row) && row > 0 ? { row, ...(read && read[3] !== "said" && read[3] !== "ended" ? { open: true as const } : {}), ...(read?.[3] === "contested" ? { contested: true as const } : {}), ...(from === BRAIN_OWNER_SAID_FALSE ? { denied: true as const } : {}), ...(ended ? { ended: true as const } : {}) } : {}),
    });
  }
  return out;
}
/** Where a fact read in a source comes from: `<page of the source> · <owner | people/<slug> | none> · <said | understood | contested>`. */
export const BRAIN_READ = /^(sources\/\S+) · (owner|none|people\/[a-z0-9-]+) · (said|understood|contested|ended)$/;
/** The facts of a page in the order they are shown: the owner's first, then what the sources say, then what waits. */
const RANK = { owner: 0, sources: 1, brain: 2 } as const;
/** What a later sentence ended comes last: it is what was said before. */
const knownOf = (body: string): MemoryFact[] => facts(body).sort((a, b) => Number(!!a.ended) - Number(!!b.ended) || RANK[a.by] - RANK[b.by]).slice(0, MAX_MEMORY_FACTS);

/** The text of a section, up to the next title of its level. */
function section(body: string, title: string): string {
  const lines = body.split(/\r?\n/), from = lines.findIndex(l => l.trim().toLowerCase() === `## ${title}`.toLowerCase());
  if (from < 0) return "";
  const rest = lines.slice(from + 1), to = rest.findIndex(l => /^##?\s/.test(l) || /^<!--/.test(l));
  return (to < 0 ? rest : rest.slice(0, to)).join("\n").split(/\n\s*\n/).map(p => p.trim()).filter(p => p && !NOTE.test(p)).join("\n\n");
}

const MOMENT = /^- \*\*(\d{4}-\d{2}-\d{2})\*\*\s*\|\s*(.*)$/;
/** The moments of a page: the lines of its Timeline. `own`: the page, the source of a line that names none. */
function moments(body: string, own: string): { path: MemoryMoment[]; loose: MemorySource[] } {
  const at = body.search(/^##\s+Timeline\s*$/im), path: MemoryMoment[] = [], loose: MemorySource[] = [];
  if (at < 0) return { path, loose };
  let now: MemoryMoment | undefined;
  for (const l of body.slice(at).split(/\r?\n/).slice(1)) {
    if (/^##?\s/.test(l)) break;
    const m = MOMENT.exec(l);
    if (m) {
      now = undefined;
      if (!isDay(m[1])) continue;
      // `source — what it says`, the source a link to its page; a line without one says it all.
      const parts = /^(.*?)\s+[—–]\s+(.*)$/.exec(m[2]), from = parts?.[1] ?? "", link = names(from)[0] ?? (/^sources\/\S+$/.test(from) ? from : undefined);
      const source = link ?? (from ? `${own}#${from}` : own);
      if (!link) loose.push({ id: source, kind: "brain", title: (from === "manual" ? "" : oneLine(plain(from), MEMORY_TITLE_MAX)) || "GBrain" });
      path.push(now = { date: m[1], source, said: cut(plain(parts?.[2] ?? m[2]).trim(), MEMORY_TEXT_MAX) });
      continue;
    }
    const t = l.trim();
    if (!now || !t) continue;
    const quote = /^«\s*([\s\S]*?)\s*»(?:\s*\(([^()]+)\))?$/.exec(t);
    if (quote) { now.quote = cut(plain(quote[1]), MEMORY_TEXT_MAX); if (quote[2] && quote[2].trim() !== "?") now.who = oneLine(plain(quote[2]), 80); }
    else if (t.startsWith(BRAIN_CHANGE)) now.change = cut(plain(t.slice(BRAIN_CHANGE.length)).trim(), MEMORY_TEXT_MAX);
    else now.said = cut(`${now.said} ${plain(t)}`.trim(), MEMORY_TEXT_MAX);
  }
  // Written with the latest first: two moments of one day are put back in their order.
  if (path.length && path[0].date > path.at(-1)!.date) path.reverse();
  return { path: path.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(-MAX_MEMORY_MOMENTS), loose };
}

/** The first paragraph of a text that is words: no title, table, list or comment, and no note. */
const first = (s: string) => s.split(/\n\s*\n/).map(p => p.trim()).find(p => p && !/^([#|<>]|[-*+] )/.test(p) && !NOTE.test(p));

/** What the page of a source says: its text, without its frontmatter nor the table of facts GBrain keeps under it. */
export const brainSourceSays = (text: string): string => frontmatter(text).body.replace(new RegExp(`(?:^|\\n)(?:## [^\\n]*\\n\\s*)?${FACTS.source}`), "\n").trim();

/** One page of GBrain, by its slug and its Markdown; undefined when it is neither a page of the memory nor a source. */
export function brainPage(slug: string, text: string): (BrainPage & { loose?: MemorySource[] }) | undefined {
  const { fields: f, body } = frontmatter(text);
  const title = oneLine(f.title ?? "", MEMORY_TITLE_MAX) || slug.split("/").at(-1)!;
  if (f.alta_kind === "source" || (!f.alta_kind && f.type === "source")) return { source: { id: slug, kind: oneLine(f.kind ?? "", 40) || "note", title, text: true } };
  const kind = (MEMORY_KINDS as readonly string[]).includes(f.alta_kind) ? f.alta_kind as MemoryKind : f.type === "media" && f.subtype === "book" ? "book" : f.alta_kind ? undefined : BY_TYPE[f.type];
  if (!kind) return undefined;
  const top = body.split(/^<!--\s*timeline\s*-->/im)[0], said = section(top, BRAIN_SUMMARY), evolution = section(top, BRAIN_EVOLUTION);
  // What it is: the paragraph above the first section; on a page written otherwise, the first one there is.
  const about = first(top.split(/^##\s/m)[0]) ?? (said ? undefined : first(top));
  const { path, loose } = moments(body, slug);
  const whose: MemoryWhose | undefined = (MEMORY_WHOSE as readonly string[]).includes(f.whose)
    ? { is: f.whose as MemoryWhose["is"], ...(f.whose_person ? { person: oneLine(f.whose_person, MEMORY_TITLE_MAX) } : {}), sure: f.whose_by === "owner" || f.whose_by === "words" } : undefined;
  const written = (f.created ?? f.date ?? f.ingested_at ?? "").slice(0, 10);
  const also = listOf(text, "aliases").filter(n => n.toLowerCase() !== title.toLowerCase()).slice(0, MAX_MEMORY_NAMES), known = knownOf(body);
  return {
    page: {
      id: slug, kind, title, ...(about ? { about: cut(plain(about), MEMORY_TEXT_MAX) } : {}), ...(said ? { today: cut(plain(said), MEMORY_TEXT_MAX) } : {}),
      ...(evolution ? { evolution: cut(plain(evolution), MEMORY_TEXT_MAX) } : {}), ...(whose ? { whose } : {}), ...(also.length ? { names: also } : {}), ...(known.length ? { facts: known } : {}), path, ...(isDay(written) ? { written } : {}),
    },
    names: names(body), loose,
  };
}

/** The pages of a source of GBrain put together: a source a line names and that has no page is known by its slug. */
export function brainMemory(read: Iterable<ReturnType<typeof brainPage>>): MemoryPages {
  const sources = new Map<string, MemorySource>(), pages: { page: MemoryPage; names: string[] }[] = [];
  for (const r of read) {
    if (!r) continue;
    if ("source" in r) sources.set(r.source.id, r.source);
    else { pages.push(r); for (const s of r.loose ?? []) sources.set(s.id, s); }
  }
  pages.sort((a, b) => b.page.path.length - a.page.path.length || (a.page.id < b.page.id ? -1 : 1)).splice(MAX_MEMORY_PAGES);
  const there = new Set(pages.map(p => p.page.id)), of = new Map<string, Set<string>>(), weight = new Map<string, number>();
  const tie = (a: string, b: string) => { const k = JSON.stringify(a < b ? [a, b] : [b, a]); weight.set(k, (weight.get(k) ?? 0) + 1); };
  const named = new Set<string>();
  for (const { page, names: to } of pages) {
    for (const m of page.path) {
      if (!sources.has(m.source)) sources.set(m.source, { id: m.source, kind: "note", title: m.source.split("/").at(-1)! });
      if (!of.has(m.source)) of.set(m.source, new Set());
      of.get(m.source)!.add(page.id);
    }
    for (const id of to) if (id !== page.id && there.has(id)) named.add(JSON.stringify(page.id < id ? [page.id, id] : [id, page.id]));
  }
  for (const s of of.values()) { const all = [...s].sort(); all.forEach((a, i) => { for (const b of all.slice(i + 1)) tie(a, b); }); }
  for (const k of named) { const [a, b] = JSON.parse(k) as [string, string]; tie(a, b); }
  return {
    sources: [...sources.values()], pages: pages.map(p => p.page),
    links: [...weight].map(([k, n]): [string, string, number] => [...JSON.parse(k) as [string, string], n]).sort((a, b) => b[2] - a[2]).slice(0, MAX_MEMORY_LINKS),
  };
}
