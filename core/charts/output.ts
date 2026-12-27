// What a chart makes (`output`, docs/standards/alta-chart-extensions-0.2.md §9b, RFC 0057): named sections, each of a block type of
// Alta's, the limits of the page, and the editions made of them. The owner's choices within it are in the chart's
// preferences (§9a). A model fills the blocks with data; the engine's command `alta-output` (engine/lib/alta_output.py)
// checks, lays out, counts the pages and cuts. Pure: the declaration's types and rules.

type T2 = { en: string; fr: string };

/** The block types (closed): what each holds, and one renderer per rendering, are the engine's (engine/lib/alta_output.py). */
export const BLOCK_TYPES = ["text", "callout", "list", "checklist", "timeline", "facts", "lines"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];
/** The types that hold one text; the others hold items. */
const ONE_TEXT: readonly string[] = ["text", "callout"];
export const RENDERINGS = ["page", "message", "speech"] as const;
export type Rendering = (typeof RENDERINGS)[number];
export const PAGE_SIZES = ["A4", "A5", "Letter"] as const;
export const DENSITIES = ["comfortable", "dense"] as const;
export const OUTPUT_LIMITS = { sections: 24, editions: 8, items: 30, chars: 6000, pages: 10, custom: 8, ask: 400, theme: 32 * 1024 } as const;
export const OUTPUT_ID = /^[a-z][a-z0-9-]{0,31}$/;

export interface OutputSection {
  type: BlockType;
  title: T2;
  /** What to write there, for the model, in English. */
  ask?: string;
  /** The most items (8), for a type that holds items. */
  max?: number;
  /** The most characters (1200), for a type that holds one text. */
  maxChars?: number;
  /** Where the section is shown. Absent: every rendering of the edition. */
  renderings?: Rendering[];
}
export interface OutputEdition {
  title: T2;
  /** Its sections by default, in order. `page`: a new page starts with that section, with a title or not. */
  sections: (string | { id: string; page: true | T2 })[];
  /** Those the owner cannot leave out. */
  required?: string[];
  /** Absent: every rendering of the output. */
  renderings?: Rendering[];
}
export interface Output {
  /** What it can be made as. */
  renderings: Rendering[];
  /** The printed page, when `page` is a rendering. `theme`: a .css file of the chart. */
  page?: { size: (typeof PAGE_SIZES)[number]; maxPages: number; theme?: string; density?: (typeof DENSITIES)[number][] };
  sections: Record<string, OutputSection>;
  editions: Record<string, OutputEdition>;
  /** The sections that lose items when the page is too long, the first one first. */
  cut?: string[];
  /** The owner's own sections: how many (3), of which types (all), how long (8 items). `max` 0: none. */
  custom?: { max?: number; types?: BlockType[]; maxItems?: number };
  /** The old id of a section, and its id now: the choices the owner made follow. */
  renamed?: Record<string, string>;
}

export const OUTPUT_KEYS = {
  output: ["$comment", "renderings", "page", "sections", "editions", "cut", "custom", "renamed"],
  outputPage: ["size", "maxPages", "theme", "density"],
  outputSection: ["$comment", "type", "title", "ask", "max", "maxChars", "renderings"],
  outputEdition: ["$comment", "title", "sections", "required", "renderings"],
  outputCustom: ["max", "types", "maxItems"],
} as const;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isText = (x: unknown) => isObj(x) && ["en", "fr"].every(k => typeof x[k] === "string" && (x[k] as string).trim() && (x[k] as string).length <= 60);
const whole = (x: unknown, low: number, high: number) => Number.isInteger(x) && (x as number) >= low && (x as number) <= high;
const listOf = (x: unknown, of: readonly string[]) => Array.isArray(x) && x.length > 0 && new Set(x).size === x.length && x.every(y => of.includes(y as string));

/** Does this style load something, or leave its element: any address but a `data:` one, its escapes read as the browser does. */
function loads(css: string): boolean {
  const read = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\\([0-9a-f]{1,6})\s?|\\([^\n])/gi, (_, hex, ch) => (hex ? (parseInt(hex, 16) <= 0x10ffff ? String.fromCodePoint(parseInt(hex, 16)) : " ") : ch));
  return css.includes("</") || [css, read].some(x => /@import/i.test(x) || /url\((?!\s*["']?data:)/i.test(x) || /image-set\((?!\s*url\()/i.test(x));
}

/** The declaration of a chart, or null when it makes nothing of this kind. */
export const outputOf = (c: { output?: unknown } | null | undefined): Output | null => (isObj(c?.output) ? c.output as unknown as Output : null);

/** The ids of the sections of an edition, or null when the list does not hold. */
function idsOf(x: unknown): string[] | null {
  if (!Array.isArray(x)) return null;
  const out = x.map(s => (typeof s === "string" ? s : isObj(s) && typeof s.id === "string" && Object.keys(s).every(k => k === "id" || k === "page") && (s.page === true || isText(s.page) && Object.values(s.page as T2).every(t => t.length <= 40)) ? s.id : null));
  return out.includes(null) ? null : out as string[];
}

/** What is wrong with `output` and with each automation's `edition` (rule `chart.output`). `files`: the chart's own. */
export function outputProblems(c: { kind?: unknown; output?: unknown; automations?: unknown; agents?: unknown }, files?: Record<string, { text?: string }>, project = false): { field: string; msg: string }[] {
  const out: { field: string; msg: string }[] = [];
  const say = (field: string, msg: string) => { out.push({ field, msg }); };
  const autos = Array.isArray(c.automations) ? c.automations : [];
  const o = c.output;
  if (o === undefined || !isObj(o)) {
    if (o !== undefined) say("output", "{ renderings, page?, sections, editions, cut?, custom?, renamed? }");
    autos.forEach((a, i) => { if (isObj(a) && a.edition !== undefined) say(`automations[${i}].edition`, "an edition of `output`, which this chart does not declare"); });
    return out;
  }
  const known = (x: unknown, keys: readonly string[], at: string) => { for (const k of Object.keys(isObj(x) ? x : {})) if (!keys.includes(k)) say(`${at}.${k}`, `unknown key; it holds ${keys.filter(y => y !== "$comment").join(", ")}`); };
  known(o, OUTPUT_KEYS.output, "output");
  if (c.kind === "bundle" || project) say("output", `a ${project ? "chart installed in a project" : "bundle"} makes nothing of its own`);
  const renderings: readonly string[] = listOf(o.renderings, RENDERINGS) ? o.renderings as string[] : [];
  if (!renderings.length) say("output.renderings", `one or more of ${RENDERINGS.join(", ")}`);

  const page = o.page;
  if (renderings.includes("page") !== (page !== undefined)) say("output.page", "given when `page` is one of the renderings, and only then");
  if (page !== undefined) {
    if (!isObj(page)) say("output.page", "{ size, maxPages, theme?, density? }");
    else {
      known(page, OUTPUT_KEYS.outputPage, "output.page");
      if (!(PAGE_SIZES as readonly unknown[]).includes(page.size)) say("output.page.size", `one of ${PAGE_SIZES.join(", ")}`);
      if (!whole(page.maxPages, 1, OUTPUT_LIMITS.pages)) say("output.page.maxPages", `the most pages it takes, 1 to ${OUTPUT_LIMITS.pages}`);
      if (page.density !== undefined && !listOf(page.density, DENSITIES)) say("output.page.density", `one or more of ${DENSITIES.join(", ")}, the default first`);
      if (page.theme !== undefined) {
        const css = typeof page.theme === "string" ? files?.[page.theme]?.text : undefined;
        if (typeof page.theme !== "string" || !/\.css$/.test(page.theme)) say("output.page.theme", "a .css file of the chart folder");
        else if (css !== undefined && css.length > OUTPUT_LIMITS.theme) say("output.page.theme", `${page.theme} is larger than ${OUTPUT_LIMITS.theme / 1024} KB`);
        else if (css !== undefined && (loads(css))) say("output.page.theme", `${page.theme} loads something: a page is made offline, a picture or a font is in the file (data:)`);
      }
    }
  }

  const sections = isObj(o.sections) ? o.sections : {}, ids = Object.keys(sections);
  if (!ids.length || ids.length > OUTPUT_LIMITS.sections) say("output.sections", `1 to ${OUTPUT_LIMITS.sections} sections, by id`);
  for (const [id, s] of Object.entries(sections)) {
    const at = `output.sections.${id}`;
    if (!OUTPUT_ID.test(id)) say(at, "an id is small letters, digits and dashes, 32 at most");
    if (!isObj(s)) { say(at, "{ type, title, ask?, max?, maxChars?, renderings? }"); continue; }
    known(s, OUTPUT_KEYS.outputSection, at);
    if (!(BLOCK_TYPES as readonly unknown[]).includes(s.type)) { say(`${at}.type`, `one of ${BLOCK_TYPES.join(", ")}`); continue; }
    if (!isText(s.title)) say(`${at}.title`, "{ en, fr }, 60 characters at most");
    if (s.ask !== undefined && !(typeof s.ask === "string" && s.ask.trim() && s.ask.length <= OUTPUT_LIMITS.ask)) say(`${at}.ask`, `what to write there, 1 to ${OUTPUT_LIMITS.ask} characters`);
    const one = ONE_TEXT.includes(s.type as string);
    if (s.max !== undefined && (one || !whole(s.max, 1, OUTPUT_LIMITS.items))) say(`${at}.max`, one ? `a section of type ${s.type} has no items: give \`maxChars\`` : `1 to ${OUTPUT_LIMITS.items} items`);
    if (s.maxChars !== undefined && (!one || !whole(s.maxChars, 20, OUTPUT_LIMITS.chars))) say(`${at}.maxChars`, one ? `20 to ${OUTPUT_LIMITS.chars} characters` : `a section of type ${s.type} holds items: give \`max\``);
    if (s.renderings !== undefined && !listOf(s.renderings, renderings)) say(`${at}.renderings`, "a list among `output.renderings`");
  }

  const editions = isObj(o.editions) ? o.editions : {}, names = Object.keys(editions);
  if (!names.length || names.length > OUTPUT_LIMITS.editions) say("output.editions", `1 to ${OUTPUT_LIMITS.editions} editions, by id`);
  for (const [id, e] of Object.entries(editions)) {
    const at = `output.editions.${id}`;
    if (!OUTPUT_ID.test(id)) say(at, "an id is small letters, digits and dashes, 32 at most");
    if (!isObj(e)) { say(at, "{ title, sections, required?, renderings? }"); continue; }
    known(e, OUTPUT_KEYS.outputEdition, at);
    if (!isText(e.title)) say(`${at}.title`, "{ en, fr }, 60 characters at most");
    const listed = idsOf(e.sections);
    if (!listed || !listOf(listed, ids)) say(`${at}.sections`, "a list of ids of `output.sections`, each once; `{ id, page }` where a new page starts, `page` being true or its title { en, fr } of 40 characters at most");
    else if (e.required !== undefined && !listOf(e.required, listed)) say(`${at}.required`, "a list of sections of this edition");
    if (e.renderings !== undefined && !listOf(e.renderings, renderings)) say(`${at}.renderings`, "a list among `output.renderings`");
  }

  if (o.cut !== undefined && !(listOf(o.cut, ids) && (o.cut as string[]).every(id => isObj(sections[id]) && !ONE_TEXT.includes(sections[id].type as string)))) say("output.cut", "a list of ids of sections that hold items, the first to lose one first");
  if (o.custom !== undefined) {
    const u = o.custom;
    if (!isObj(u)) say("output.custom", "{ max?, types?, maxItems? }");
    else {
      known(u, OUTPUT_KEYS.outputCustom, "output.custom");
      if (u.max !== undefined && !whole(u.max, 0, OUTPUT_LIMITS.custom)) say("output.custom.max", `0 to ${OUTPUT_LIMITS.custom} sections of the owner's own`);
      if (u.types !== undefined && !listOf(u.types, BLOCK_TYPES)) say("output.custom.types", `a list among ${BLOCK_TYPES.join(", ")}`);
      if (u.maxItems !== undefined && !whole(u.maxItems, 1, OUTPUT_LIMITS.items)) say("output.custom.maxItems", `1 to ${OUTPUT_LIMITS.items}`);
    }
  }
  if (o.renamed !== undefined && !(isObj(o.renamed) && Object.entries(o.renamed).every(([was, now]) => OUTPUT_ID.test(was) && !ids.includes(was) && ids.includes(now as string)))) say("output.renamed", "{ <old id>: <id now> }: the old one is no section any more, the new one is");
  autos.forEach((a, i) => {
    if (!isObj(a) || a.edition === undefined) return;
    if (!names.includes(a.edition as string)) say(`automations[${i}].edition`, `an edition of \`output\`: ${names.join(", ") || "none"}`);
    const no = cannotRun(c.agents, a.agent);
    if (no) say(`automations[${i}].agent`, no);
  });
  return out;
}

/**
 * What keeps an agent of the chart from writing a file, and from running `alta-output` when it has to (`command`), or null:
 * the main agent, or tools that allow it.
 */
export function cannotRun(agents: unknown, id: unknown, command = true): string | null {
  const a = (Array.isArray(agents) ? agents : []).find(x => isObj(x) && x.id === id);
  const p = isObj(a) && isObj(a.permissions) ? a.permissions : {};
  if (command && isObj(p.exec)) return `${id} runs \`alta-output\`: it has no \`permissions.exec\``;
  const allow = isObj(p.tools) && Array.isArray(p.tools.allow) ? p.tools.allow as unknown[] : null;
  const missing = allow ? ["fs.read", "fs.write", ...(command ? ["shell.run"] : [])].filter(t => !allow.includes(t)) : [];
  return missing.length ? `${id} writes a file${command ? " and runs `alta-output`" : ""}: its tools allow ${missing.join(", ")}` : null;
}

/** The command of the engine that makes an edition of an installed chart. `space`: absent for the machine and `default`. */
export const outputCommand = (verb: "show" | "save" | "start" | "make", chart: string, a: { edition?: string; space?: string } = {}): string =>
  ["alta-output", verb, chart, a.edition, a.space && `--space ${a.space}`].filter(Boolean).join(" ");

/**
 * The sentences put before the message of an automation that makes an edition. How to run a command is said: a runtime may
 * keep the tool that does it out of the list the model reads.
 */
export const editionLine = (chart: string, edition: string, space?: string): string =>
  `Two commands of this machine do the layout. They are programs, not tools: run them with your tool that runs shell commands (\`exec\`, \`shell\` or \`terminal\`; when it is not in your list, call it by that name or search your tools for it). Before anything else, run \`${outputCommand("start", chart, { edition, space })}\` and follow what it prints: it says what the owner asked for, what to write and in which file. Once it is written, run \`${outputCommand("make", chart, { edition, space })}\`: it makes the result and prints where it is. Never lay it out by hand.`;
