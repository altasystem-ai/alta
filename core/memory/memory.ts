// The memory of a space, as a page can show it (alta.memory/0.2, docs/standards/alta-memory-0.2.md, RFC 0084). The
// memory itself is in GBrain, the brain of this machine: one source of it a space, whose pages (a person, a project, an
// idea, an experience, a book, and the sources they come from) are Markdown files GBrain keeps. `brain.ts` reads them.
// What GBrain does not hold (how far the reading is, the sources followed, the questions that wait) is one small
// document the chart that writes the memory keeps, `memory/state.json` in the folder of its instance.
//
// This module is pure: the state's format and validator, the memory once read, and what the routes give of it (the
// index, one page, some months). It knows no chart.

import { readSaid, saidIn, type Said } from "../flows/said";

export const MEMORY_SCHEMA = "alta.memory/0.2";
/** The state, in the folder of a chart's instance. */
export const MEMORY_FILE = "memory/state.json";
/** The id of a source of GBrain. */
export const BRAIN_SOURCE = /^[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?$/;
/** The kinds of pages: a closed list, each with its colour and its word in the app. */
export const MEMORY_KINDS = ["idea", "project", "person", "experience", "book"] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number];
/** Whose a project or a book is. */
export const MEMORY_WHOSE = ["owner", "person", "other", "unknown"] as const;

export const MAX_MEMORY_BYTES = 4 * 1024 * 1024;
export const MAX_MEMORY_PAGES = 5000;
export const MAX_MEMORY_LINKS = 40_000;
export const MAX_MEMORY_MOMENTS = 2000;
export const MAX_MEMORY_SOURCES = 50_000;
export const MAX_MEMORY_QUESTIONS = 200;
export const MAX_MEMORY_FOLLOWED = 16;
export const MAX_MEMORY_KINDS = 40;
/** The longest title, and the longest text (a synthesis, a quote), in characters. */
export const MEMORY_TITLE_MAX = 200;
export const MEMORY_TEXT_MAX = 4000;

/** One moment of a page's path: the day, the source, what it says, and the words quoted when there are some. */
export interface MemoryMoment {
  /** YYYY-MM-DD. */
  date: string;
  /** The id of a source of the memory. */
  source: string;
  said: string;
  /** Words found in the source, as they were said. */
  quote?: string;
  /** Who says the quote: `owner`, or the label of the voice; left out: not known. */
  who?: string;
  /** What this moment changes, in the synthesis of the page. */
  change?: string;
}
/**
 * A fact GBrain keeps of a page, a line of its table of facts: what is said, and who stands behind it. `owner`: the
 * owner's own words, added or confirmed by hand; `sources`: read in a source, as it was said; `brain`: understood by a
 * reader, or a fact another agent kept. `row` is the number of the line, on a fact the memory read in a source and on
 * the owner's own: by it the owner settles the line. `open` marks one that waits for the owner (understood, or
 * contested between readings). `denied` marks the owner's word that something is false: it is corrected, not left out.
 * `ended` marks what a later sentence ended (a move, a stop, a change of mind): it is told as what was said before,
 * and the owner keeps it as current, leaves it out or corrects it.
 */
export interface MemoryFact { said: string; by: "owner" | "sources" | "brain"; /** YYYY-MM-DD: true since that day. */ since?: string; row?: number; open?: true; contested?: true; denied?: true; ended?: true }
export const MAX_MEMORY_FACTS = 200;
export const MAX_MEMORY_NAMES = 20;
/** Whose a project or a book is; `sure` is false when it was understood by a reader and not confirmed. */
export interface MemoryWhose { is: (typeof MEMORY_WHOSE)[number]; person?: string; sure: boolean }
export interface MemoryPage {
  id: string; kind: MemoryKind; title: string;
  about?: string;
  /** Where it is now, and how it changed: texts an AI wrote from the path. */
  today?: string; evolution?: string;
  whose?: MemoryWhose;
  /** The other names it goes by, and the facts GBrain keeps of it. */
  names?: string[]; facts?: MemoryFact[];
  /** Its moments, oldest first. */
  path: MemoryMoment[];
  /** The day it was written, for a page that has no moment. */
  written?: string;
}
/** `text`: its page in the brain holds what it says, which the routes give (`MemorySourceText`). */
export interface MemorySource { id: string; kind: string; title: string; text?: true }
/** What a source says, as its page in the brain holds it; `cut` when only its beginning is given. */
export interface MemorySourceText extends Omit<MemorySource, "text"> { says: string; cut?: true }
/** A source looked at on its own: whether it is on, the last look, the last arrival, what was taken and what waits. */
export interface MemoryFollowed { id: string; title: string; on: boolean; looked?: string; arrived?: string; taken: number; waiting: number; problem?: Said }
export interface MemoryQuestion { statement: string; why?: string }
/** The document the chart keeps beside the brain. */
export interface MemoryState {
  schema: typeof MEMORY_SCHEMA;
  /** When it was written (ISO 8601). */
  at: string;
  /** The source of GBrain that holds the memory of this space; left out until the first page is written. */
  source?: string;
  /** The sources kept, those already read, and those kept by kind. */
  counts: { sources: number; read: number; kinds: [string, number][] };
  /** Nothing is read until the owner chooses how much: the sources that arrive are kept and wait. */
  stopped?: true;
  followed?: MemoryFollowed[];
  questions?: MemoryQuestion[];
}
/** What the brain holds of the memory, once read (`brain.ts`). */
export interface MemoryPages {
  sources: MemorySource[];
  pages: MemoryPage[];
  /** `[page id, page id, weight]`: how many sources speak of both, and one more when a page names the other. */
  links: [string, string, number][];
}
export interface Memory extends Omit<MemoryState, "schema">, MemoryPages {}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const isDay = (x: unknown): boolean => typeof x === "string" && DAY.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) && new Date(`${x}T00:00:00Z`).toISOString().startsWith(x);
const isTime = (x: unknown): boolean => typeof x === "string" && ISO.test(x) && !Number.isNaN(Date.parse(x));
const isCount = (x: unknown): boolean => Number.isSafeInteger(x) && (x as number) >= 0;
const lineOf = (max: number) => (x: unknown): boolean => typeof x === "string" && !!x.trim() && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x);
const isId = lineOf(200), isTitle = lineOf(MEMORY_TITLE_MAX);
const isText = (x: unknown): boolean => typeof x === "string" && x.length <= MEMORY_TEXT_MAX;
const isSaid = (x: unknown): boolean => { const said = readSaid(x); return said !== undefined && isText(saidIn(said, "en")) && isText(saidIn(said, "fr")); };

type Field = [ok: (x: unknown) => boolean, what: string, optional?: true];
const FIELDS = {
  followed: {
    id: [isId, "an id, one line"], title: [isTitle, "one line"], on: [x => typeof x === "boolean", "true or false"], looked: [isTime, "an ISO date", true], arrived: [isTime, "an ISO date", true],
    taken: [isCount, "a count"], waiting: [isCount, "a count"], problem: [isSaid, "a text, or { en, fr }", true],
  },
  question: { statement: [isText, "a text"], why: [isText, "a text", true] },
  counts: {
    sources: [isCount, "a count"], read: [isCount, "a count"],
    kinds: [x => Array.isArray(x) && x.length <= MAX_MEMORY_KINDS && x.every(k => Array.isArray(k) && k.length === 2 && lineOf(40)(k[0]) && isCount(k[1])), `a list of ${MAX_MEMORY_KINDS} [kind, count] at most`],
  },
  document: {
    schema: [() => true, ""], at: [isTime, "an ISO date"], source: [x => typeof x === "string" && BRAIN_SOURCE.test(x), "the id of a source of GBrain", true],
    counts: [isObj, "{ sources, read, kinds }"], stopped: [x => x === true, "true, or left out", true],
    followed: [x => Array.isArray(x) && x.length <= MAX_MEMORY_FOLLOWED, `a list of ${MAX_MEMORY_FOLLOWED} followed sources at most`, true],
    questions: [x => Array.isArray(x) && x.length <= MAX_MEMORY_QUESTIONS, `a list of ${MAX_MEMORY_QUESTIONS} questions at most`, true],
  },
} satisfies Record<string, Record<string, Field>>;

/** The most problems said: a document written by a program breaks a rule everywhere at once. */
const MOST = 50;

/** The problems of the state of a memory (empty: it is one). Rules `memory.schema`, `memory.field`, `memory.ref`. */
export function checkMemory(input: unknown): string[] {
  if (!isObj(input)) return ["memory: the state of a memory is a JSON object (memory.schema)"];
  if (input.schema !== MEMORY_SCHEMA) return [`schema: schema must be ${MEMORY_SCHEMA} (memory.schema)`];
  const p: string[] = [];
  const say = (field: string, msg: string, rule = "field") => { if (p.length < MOST) p.push(`${field}: ${msg} (memory.${rule})`); };
  /** Checks an object against its fields; false when it is not an object. */
  const fields = (x: unknown, of: Record<string, Field>, at: string): x is Record<string, unknown> => {
    const in_ = (k: string) => (at ? `${at}.${k}` : k);
    if (!isObj(x)) { say(at, `an object: ${Object.keys(of).join(", ")}`); return false; }
    for (const k of Object.keys(x)) if (!Object.hasOwn(of, k)) say(in_(k), `unknown key ${k}; this object has ${Object.keys(of).join(", ")}`);
    for (const [k, [ok, what, optional]] of Object.entries(of)) if (x[k] === undefined ? !optional : !ok(x[k])) say(in_(k), what);
    return true;
  };
  const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  fields(input, FIELDS.document, "");
  if (isObj(input.counts)) fields(input.counts, FIELDS.counts, "counts");
  const seen = new Set<unknown>();
  list(input.followed).forEach((x, i) => {
    if (!fields(x, FIELDS.followed, `followed[${i}]`)) return;
    if (seen.has(x.id)) say(`followed[${i}].id`, `${String(x.id)} is used twice`, "ref");
    seen.add(x.id);
  });
  list(input.questions).forEach((x, i) => fields(x, FIELDS.question, `questions[${i}]`));
  return p;
}

// ---------------------------------------------------------------- what the routes give

/** A page in the index: everything but its path, which is counted by month. */
export interface MemoryIndexPage {
  id: string; kind: MemoryKind; title: string; about?: string; whose?: MemoryWhose;
  /** The days of its first and last moment, and how many it has. */
  first: string; last: string; moments: number;
  /** `[YYYY-MM, moments]`, oldest first: what the timeline and the replay draw. */
  months: [string, number][];
}
export interface MemoryIndex {
  at: string;
  counts: { sources: number; read: number; /** The sources kept by kind, the most frequent first. */ kinds: [string, number][] };
  /** Nothing is read until the owner chooses how much. */
  stopped?: true;
  pages: MemoryIndexPage[];
  links: [string, string, number][];
  followed: MemoryFollowed[];
  questions: MemoryQuestion[];
}
/** One page whole, each moment with its source, and who speaks in it: the quotes of the owner, of others, their labels. */
export interface MemoryPageWhole extends Omit<MemoryPage, "path"> {
  path: (Omit<MemoryMoment, "source"> & { source: MemorySource })[];
  spoken: { owner: number; others: number; voices: string[] };
}

/** The index of a memory: the pages with the most moments first. */
export function memoryIndex(m: Memory): MemoryIndex {
  const pages = m.pages.map(({ id, kind, title, about, today, whose, path, written }): MemoryIndexPage => {
    // A row says something of its page even when nobody wrote what it is: where it is now, else its latest moment.
    const says = (about ?? today ?? path.at(-1)?.said ?? "").slice(0, 400);
    const months = new Map<string, number>();
    for (const x of path) months.set(x.date.slice(0, 7), (months.get(x.date.slice(0, 7)) ?? 0) + 1);
    return { id, kind, title, ...(says ? { about: says } : {}), ...(whose ? { whose } : {}), first: path[0]?.date ?? written ?? m.at.slice(0, 10), last: path.at(-1)?.date ?? written ?? m.at.slice(0, 10), moments: path.length, months: [...months] };
  }).sort((a, b) => b.moments - a.moments || (a.id < b.id ? -1 : 1));
  return { at: m.at, counts: { ...m.counts, kinds: [...m.counts.kinds].sort((a, b) => b[1] - a[1]) }, ...(m.stopped ? { stopped: true as const } : {}), pages, links: m.links, followed: m.followed ?? [], questions: m.questions ?? [] };
}

/** One page of a memory, or undefined. */
export function memoryPage(m: Memory, id: string): MemoryPageWhole | undefined {
  const found = m.pages.find(x => x.id === id);
  if (!found) return undefined;
  const { written: _, ...page } = found;
  const sources = new Map(m.sources.map(s => [s.id, s]));
  const quoted = page.path.filter(x => x.quote), owner = quoted.filter(x => x.who === "owner").length;
  return {
    ...page, path: page.path.map(x => ({ ...x, source: sources.get(x.source)! })),
    spoken: { owner, others: quoted.length - owner, voices: [...new Set(quoted.flatMap(x => (x.who && x.who !== "owner" ? [x.who] : [])))].slice(0, 6) },
  };
}

/** What a source says, from texts kept by its id (the example's memory), or undefined. */
export function memorySaid(m: Memory, says: Record<string, string>, id: string): MemorySourceText | undefined {
  const s = m.sources.find(x => x.id === id);
  return s && Object.hasOwn(says, id) ? { id, kind: s.kind, title: s.title, says: says[id] } : undefined;
}

/** A moment with the page it is on: a line of the timeline. */
export interface MemoryLine extends Omit<MemoryMoment, "source" | "change"> { page: string; source: MemorySource }
/** The most lines the timeline is given at once. */
export const MAX_MEMORY_LINES = 300;
/** The moments of a memory from one month to another (YYYY-MM, both included), oldest first. */
export function memoryMoments(m: Memory, from: string, to: string): MemoryLine[] {
  const sources = new Map(m.sources.map(s => [s.id, s]));
  return m.pages.flatMap(p => p.path.filter(x => x.date.slice(0, 7) >= from && x.date.slice(0, 7) <= to).map(x => ({
    page: p.id, date: x.date, said: x.said, ...(x.quote ? { quote: x.quote } : {}), ...(x.who ? { who: x.who } : {}), source: sources.get(x.source)!,
  }))).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.page < b.page ? -1 : 1)).slice(0, MAX_MEMORY_LINES);
}
