// The memory a chart keeps for its owner, as a page can show it (alta.memory/0.1, docs/standards/alta-memory-0.1.md,
// RFC 0083). A chart whose flows read the owner's sources (conversations, recordings, notes) writes one document,
// `memory/memory.json` in the folder of its instance: the pages of the memory (an idea, a project, a person, an
// experience, a book) with their path moment by moment, what links them, the sources they come from, the sources
// followed and the questions that wait. The server reads it for the page Memory of the app and gives it in two parts:
// the index (every page without its path, what the graph and the timeline draw) and one page whole.
//
// This module is the format, pure: the names, the limits, the validator, the index and one page. It knows no chart.

export const MEMORY_SCHEMA = "alta.memory/0.1";
/** The document, in the folder of a chart's instance. */
export const MEMORY_FILE = "memory/memory.json";
/** The kinds of pages: a closed list, each with its colour and its word in the app. */
export const MEMORY_KINDS = ["idea", "project", "person", "experience", "book"] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number];
/** Whose a project or a book is. */
export const MEMORY_WHOSE = ["owner", "person", "other", "unknown"] as const;

export const MAX_MEMORY_BYTES = 64 * 1024 * 1024;
export const MAX_MEMORY_PAGES = 5000;
export const MAX_MEMORY_LINKS = 40_000;
export const MAX_MEMORY_MOMENTS = 2000;
export const MAX_MEMORY_SOURCES = 50_000;
export const MAX_MEMORY_QUESTIONS = 200;
export const MAX_MEMORY_FOLLOWED = 16;
/** The longest title, and the longest text (a synthesis, a quote), in characters. */
export const MEMORY_TITLE_MAX = 200;
export const MEMORY_TEXT_MAX = 4000;

/** One moment of a page's path: the day, the source, what it says, and the words quoted when there are some. */
export interface MemoryMoment {
  /** YYYY-MM-DD. */
  date: string;
  /** The id of a source of the document. */
  source: string;
  said: string;
  /** Words found in the source, as they were said. */
  quote?: string;
  /** Who says the quote: `owner`, or the label of the voice; left out: not known. */
  who?: string;
  /** What this moment changes, in the synthesis of the page. */
  change?: string;
}
/** Whose a project or a book is; `sure` is false when it was understood by a reader and not confirmed. */
export interface MemoryWhose { is: (typeof MEMORY_WHOSE)[number]; person?: string; sure: boolean }
export interface MemoryPage {
  id: string; kind: MemoryKind; title: string;
  about?: string;
  /** Where it is now, and how it changed: texts an AI wrote from the path. */
  today?: string; evolution?: string;
  whose?: MemoryWhose;
  /** Its moments, oldest first, at least one. */
  path: MemoryMoment[];
}
export interface MemorySource { id: string; kind: string; title: string }
/** A source looked at on its own: whether it is on, the last look, the last arrival, what was taken and what waits. */
export interface MemoryFollowed { id: string; title: string; on: boolean; looked?: string; arrived?: string; taken: number; waiting: number; problem?: string }
export interface MemoryQuestion { statement: string; why?: string }
export interface MemoryDocument {
  schema: typeof MEMORY_SCHEMA;
  /** When it was written (ISO 8601). */
  at: string;
  /** The sources kept, and those already read. */
  counts: { sources: number; read: number };
  /** Nothing is read until the owner chooses how much: the sources that arrive are kept and wait. */
  stopped?: true;
  sources: MemorySource[];
  pages: MemoryPage[];
  /** `[page id, page id, weight]`: how many sources speak of both. */
  links: [string, string, number][];
  followed?: MemoryFollowed[];
  questions?: MemoryQuestion[];
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const isDay = (x: unknown): boolean => typeof x === "string" && DAY.test(x) && !Number.isNaN(Date.parse(`${x}T00:00:00Z`)) && new Date(`${x}T00:00:00Z`).toISOString().startsWith(x);
const isTime = (x: unknown): boolean => typeof x === "string" && ISO.test(x) && !Number.isNaN(Date.parse(x));
const isCount = (x: unknown): boolean => Number.isSafeInteger(x) && (x as number) >= 0;
const lineOf = (max: number) => (x: unknown): boolean => typeof x === "string" && !!x.trim() && x.length <= max && !/[\u0000-\u001f\u007f]/.test(x);
const isId = lineOf(200), isTitle = lineOf(MEMORY_TITLE_MAX);
const isText = (x: unknown): boolean => typeof x === "string" && x.length <= MEMORY_TEXT_MAX;

type Field = [ok: (x: unknown) => boolean, what: string, optional?: true];
const FIELDS = {
  source: { id: [isId, "an id, one line"], kind: [lineOf(40), "one word"], title: [isTitle, `one line of 1 to ${MEMORY_TITLE_MAX} characters`] },
  moment: { date: [isDay, "a day, YYYY-MM-DD"], source: [isId, "the id of a source"], said: [isText, "a text"], quote: [isText, "a text", true], who: [lineOf(80), "owner, or the label of a voice", true], change: [isText, "a text", true] },
  whose: { is: [x => (MEMORY_WHOSE as readonly unknown[]).includes(x), MEMORY_WHOSE.join(", ")], person: [isTitle, "a name", true], sure: [x => typeof x === "boolean", "true or false"] },
  page: {
    id: [isId, "an id, one line"], kind: [x => (MEMORY_KINDS as readonly unknown[]).includes(x), MEMORY_KINDS.join(", ")], title: [isTitle, `one line of 1 to ${MEMORY_TITLE_MAX} characters`],
    about: [isText, "a text", true], today: [isText, "a text", true], evolution: [isText, "a text", true], whose: [isObj, "{ is, person?, sure }", true],
    path: [x => Array.isArray(x) && x.length > 0 && x.length <= MAX_MEMORY_MOMENTS, `a list of 1 to ${MAX_MEMORY_MOMENTS} moments`],
  },
  followed: {
    id: [isId, "an id, one line"], title: [isTitle, "one line"], on: [x => typeof x === "boolean", "true or false"], looked: [isTime, "an ISO date", true], arrived: [isTime, "an ISO date", true],
    taken: [isCount, "a count"], waiting: [isCount, "a count"], problem: [isText, "a text", true],
  },
  question: { statement: [isText, "a text"], why: [isText, "a text", true] },
  counts: { sources: [isCount, "a count"], read: [isCount, "a count"] },
  document: {
    schema: [() => true, ""], at: [isTime, "an ISO date"], counts: [isObj, "{ sources, read }"], stopped: [x => x === true, "true, or left out", true],
    sources: [x => Array.isArray(x) && x.length <= MAX_MEMORY_SOURCES, `a list of ${MAX_MEMORY_SOURCES} sources at most`],
    pages: [x => Array.isArray(x) && x.length <= MAX_MEMORY_PAGES, `a list of ${MAX_MEMORY_PAGES} pages at most`],
    links: [x => Array.isArray(x) && x.length <= MAX_MEMORY_LINKS, `a list of ${MAX_MEMORY_LINKS} links at most`],
    followed: [x => Array.isArray(x) && x.length <= MAX_MEMORY_FOLLOWED, `a list of ${MAX_MEMORY_FOLLOWED} followed sources at most`, true],
    questions: [x => Array.isArray(x) && x.length <= MAX_MEMORY_QUESTIONS, `a list of ${MAX_MEMORY_QUESTIONS} questions at most`, true],
  },
} satisfies Record<string, Record<string, Field>>;

/** The most problems said: a document written by a program breaks a rule everywhere at once. */
const MOST = 50;

/** The problems of a memory document (empty: it is one). Rules `memory.schema`, `memory.field`, `memory.ref`. */
export function checkMemory(input: unknown): string[] {
  if (!isObj(input)) return ["memory: a memory is a JSON object (memory.schema)"];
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
  const ids = (rows: unknown[], of: Record<string, Field>, name: string) => {
    const seen = new Set<unknown>();
    rows.forEach((x, i) => {
      if (!fields(x, of, `${name}[${i}]`)) return;
      if (seen.has(x.id)) say(`${name}[${i}].id`, `${String(x.id)} is used twice`, "ref");
      seen.add(x.id);
    });
    return seen;
  };
  const sources = ids(list(input.sources), FIELDS.source, "sources");
  const pages = ids(list(input.pages), FIELDS.page, "pages");
  ids(list(input.followed), FIELDS.followed, "followed");
  list(input.questions).forEach((x, i) => fields(x, FIELDS.question, `questions[${i}]`));
  list(input.pages).forEach((x, i) => {
    if (!isObj(x)) return;
    if (isObj(x.whose)) fields(x.whose, FIELDS.whose, `pages[${i}].whose`);
    let before = "";
    list(x.path).forEach((m, j) => {
      const at = `pages[${i}].path[${j}]`;
      if (!fields(m, FIELDS.moment, at)) return;
      if (typeof m.source === "string" && !sources.has(m.source)) say(`${at}.source`, `${m.source} is not one of the sources`, "ref");
      if (typeof m.date === "string") { if (m.date < before) say(`${at}.date`, "a path goes from the oldest moment to the newest"); before = m.date; }
    });
  });
  list(input.links).forEach((l, i) => {
    if (!Array.isArray(l) || l.length !== 3 || !Number.isFinite(l[2]) || l[2] <= 0) return say(`links[${i}]`, "[page id, page id, weight], the weight above 0");
    for (const id of [l[0], l[1]]) if (!pages.has(id)) say(`links[${i}]`, `${String(id)} is not one of the pages`, "ref");
  });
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
  counts: { sources: number; read: number; /** The sources by kind, the most frequent first. */ kinds: [string, number][] };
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

/** The index of a memory that passes `checkMemory`: the pages with the most moments first. */
export function memoryIndex(m: MemoryDocument): MemoryIndex {
  const kinds = new Map<string, number>();
  for (const s of m.sources) kinds.set(s.kind, (kinds.get(s.kind) ?? 0) + 1);
  const pages = m.pages.map(({ id, kind, title, about, today, whose, path }): MemoryIndexPage => {
    // A row says something of its page even when nobody wrote what it is: where it is now, else its latest moment.
    const says = (about ?? today ?? path.at(-1)!.said).slice(0, 400);
    const months = new Map<string, number>();
    for (const x of path) months.set(x.date.slice(0, 7), (months.get(x.date.slice(0, 7)) ?? 0) + 1);
    return { id, kind, title, ...(says ? { about: says } : {}), ...(whose ? { whose } : {}), first: path[0].date, last: path.at(-1)!.date, moments: path.length, months: [...months] };
  }).sort((a, b) => b.moments - a.moments || (a.id < b.id ? -1 : 1));
  return { at: m.at, counts: { ...m.counts, kinds: [...kinds].sort((a, b) => b[1] - a[1]) }, ...(m.stopped ? { stopped: true as const } : {}), pages, links: m.links, followed: m.followed ?? [], questions: m.questions ?? [] };
}

/** One page of a memory that passes `checkMemory`, or undefined. */
export function memoryPage(m: MemoryDocument, id: string): MemoryPageWhole | undefined {
  const page = m.pages.find(x => x.id === id);
  if (!page) return undefined;
  const sources = new Map(m.sources.map(s => [s.id, s]));
  const quoted = page.path.filter(x => x.quote), owner = quoted.filter(x => x.who === "owner").length;
  return {
    ...page, path: page.path.map(x => ({ ...x, source: sources.get(x.source)! })),
    spoken: { owner, others: quoted.length - owner, voices: [...new Set(quoted.flatMap(x => (x.who && x.who !== "owner" ? [x.who] : [])))].slice(0, 6) },
  };
}

/** A moment with the page it is on: a line of the timeline. */
export interface MemoryLine extends Omit<MemoryMoment, "source" | "change"> { page: string; source: MemorySource }
/** The most lines the timeline is given at once. */
export const MAX_MEMORY_LINES = 300;
/** The moments of a memory from one month to another (YYYY-MM, both included), oldest first. */
export function memoryMoments(m: MemoryDocument, from: string, to: string): MemoryLine[] {
  const sources = new Map(m.sources.map(s => [s.id, s]));
  return m.pages.flatMap(p => p.path.filter(x => x.date.slice(0, 7) >= from && x.date.slice(0, 7) <= to).map(x => ({
    page: p.id, date: x.date, said: x.said, ...(x.quote ? { quote: x.quote } : {}), ...(x.who ? { who: x.who } : {}), source: sources.get(x.source)!,
  }))).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.page < b.page ? -1 : 1)).slice(0, MAX_MEMORY_LINES);
}
