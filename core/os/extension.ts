// Alta OS's extension of a chart (docs/standards/alta-os-extension-0.1.md): the tabs the page of an instance of the
// chart shows beside its common tab, and the memory it keeps for its owner, under `extensions["alta.os"]`. The protocol checks only the envelope
// (core/charts/extensions.ts); this file says what is inside and checks it against the chart: each tab (a view) is an
// id, a title, an optional lead and sections of a closed list of kinds, each naming only ids the chart declares (the
// kinds of documents it writes, its flows, its values). No free text beyond the titles, no address, no script, no
// query: the page draws each section from what the routes already serve. Data only: nothing here is run, and nothing
// here changes what the chart does on the machine.
//
// Importing this file registers the validator (the composition points import it: the server through
// server/lib/releases.mjs, the SDK and the CLI through @altasystem/sdk).

import { CHART_FLOW } from "../charts/chart";
import { extensionField, registerExtension, type ExtensionProblem, type ExtensionValidator } from "../charts/extensions";

export const OS_EXTENSION_ID = "alta.os";

/** A text in both languages of the interface. */
export interface OsText { en: string; fr: string }

/** The kinds of section a view may hold: a closed list, each drawn by the page from a route. */
export const OS_SECTION_KINDS = ["documents", "flows", "decisions", "values"] as const;
export type OsSectionKind = (typeof OS_SECTION_KINDS)[number];

/** The documents of the space this instance wrote, of the kinds listed (its `knowledge.writes`), newest first. */
export interface OsDocumentsSection { kind: "documents"; title: OsText; kinds: string[] }
/** The flows listed (its `flows`), each with its state and its last run. */
export interface OsFlowsSection { kind: "flows"; title: OsText; flows: string[] }
/** What waits for the owner from the flows listed (the queue of decisions). */
export interface OsDecisionsSection { kind: "decisions"; title: OsText; flows: string[] }
/** The values listed (its `values`), as the release holds them, each with the way to change it. */
export interface OsValuesSection { kind: "values"; title: OsText; values: string[] }
export type OsSection = OsDocumentsSection | OsFlowsSection | OsDecisionsSection | OsValuesSection;

/** One tab of the page of an instance. */
export interface OsView { id: string; title: OsText; lead?: OsText; sections: OsSection[] }
/**
 * The chart keeps the owner's memory (alta-memory-0.2): it writes the pages the page Memory of the app shows, and
 * these are the flows (its `flows`) the page starts: `import` reads a folder of sources, `follow` looks at the sources
 * on its own, `ask` puts what waits to the owner, `note` keeps a sentence the owner adds to a page (its inputs:
 * `page`, the id of the page, and `said`, the sentence), `settle` applies what the owner decides of a line of a page
 * (its inputs: `page`, `row`, `decision`: keep, drop or correct, and `said` for a correction).
 */
export interface OsMemory { import: string; follow?: string; ask?: string[]; note?: string; settle?: string }
/** `extensions["alta.os"]` of a chart: tabs of its page, or the memory it keeps, or both. */
export interface OsExtension { views?: OsView[]; memory?: OsMemory }

/** The fields of the extension, of a view, and of each kind of section: closed. */
export const OS_EXTENSION_KEYS = ["$comment", "views", "memory"] as const
export const OS_MEMORY_KEYS = ["import", "follow", "ask", "note", "settle"] as const;
export const OS_VIEW_KEYS = ["id", "title", "lead", "sections"] as const;
/** The list each kind of section names, and what its ids must be in the chart. */
export const OS_SECTION_LIST: Record<OsSectionKind, "kinds" | "flows" | "values"> = { documents: "kinds", flows: "flows", decisions: "flows", values: "values" };

/** A view's id: a lower-case word, the last segment of the page's address. */
export const OS_VIEW_ID = /^[a-z][a-z0-9-]{0,31}$/;
export const MAX_VIEWS = 6;
export const MAX_SECTIONS = 6;
/** The ids one section lists, at most. */
export const MAX_SECTION_IDS = 12;
/** The length of a view's title, of a section's title, of a lead (characters). */
export const MAX_VIEW_TITLE = 32;
export const MAX_SECTION_TITLE = 60;
export const MAX_LEAD = 240;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/** The flow ids a chart ships (`flows`: `flows/<id>`). */
const flowIds = (c: Record<string, unknown>): string[] =>
  (Array.isArray(c.flows) ? c.flows : []).flatMap(f => (typeof f === "string" ? [CHART_FLOW.exec(f)?.[1]] : [])).filter((x): x is string => !!x);
/** The kinds of documents a chart writes (`knowledge.writes[].kind`). */
const writtenKinds = (c: Record<string, unknown>): string[] =>
  (isObj(c.knowledge) && Array.isArray(c.knowledge.writes) ? c.knowledge.writes : []).flatMap(w => (isObj(w) && typeof w.kind === "string" ? [w.kind] : []));

/** The problems of `memory`: each flow named is one the chart ships. */
function memoryProblems(m: unknown, flows: string[], say: (rule: string, field: string, msg: string) => void): void {
  if (!isObj(m)) return say("os.memory", "memory", "the flows of the memory: { \"import\", \"follow\"?, \"ask\"?, \"note\"?, \"settle\"? }");
  for (const k of Object.keys(m)) if (!(OS_MEMORY_KEYS as readonly string[]).includes(k)) say("os.memory", `memory.${k}`, `unknown key ${k}; memory accepts ${OS_MEMORY_KEYS.join(", ")}`);
  if (typeof m.import !== "string") say("os.memory", "memory.import", "the flow that reads a folder of sources");
  if (m.follow !== undefined && typeof m.follow !== "string") say("os.memory", "memory.follow", "the flow that looks at the sources on its own");
  if (m.note !== undefined && typeof m.note !== "string") say("os.memory", "memory.note", "the flow that keeps a sentence the owner adds to a page");
  if (m.settle !== undefined && typeof m.settle !== "string") say("os.memory", "memory.settle", "the flow that applies what the owner decides of a line of a page");
  const ask = m.ask;
  if (ask !== undefined && (!Array.isArray(ask) || !ask.length || ask.length > MAX_SECTION_IDS || ask.some(x => typeof x !== "string") || new Set(ask).size !== ask.length)) say("os.memory", "memory.ask", `a list of 1 to ${MAX_SECTION_IDS} flows, each once`);
  for (const [k, ids] of [["import", [m.import]], ["follow", [m.follow]], ["ask", Array.isArray(ask) ? ask : []], ["note", [m.note]], ["settle", [m.settle]]] as const)
    for (const id of ids) if (typeof id === "string" && !flows.includes(id)) say("os.flow", `memory.${k}`, `${id} is not one of its flows (flows)${flows.length ? `: ${flows.join(", ")}` : ": it declares none"}`);
}

/** The problems of `extensions["alta.os"]` (rules `os.*`), each with its field under the extension. */
export function osProblems(x: Record<string, unknown>, chart: Record<string, unknown>): ExtensionProblem[] {
  const F = extensionField(OS_EXTENSION_ID);
  const out: ExtensionProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field: field ? `${F}.${field}` : F, msg });
  for (const k of Object.keys(x)) if (!(OS_EXTENSION_KEYS as readonly string[]).includes(k)) say("os.extension", k, `unknown key ${k}; this object accepts views, memory`);
  if (x.memory !== undefined) memoryProblems(x.memory, flowIds(chart), say);
  if (x.views === undefined && x.memory !== undefined) return out;
  const views = x.views;
  if (!Array.isArray(views) || !views.length || views.length > MAX_VIEWS) { say("os.extension", "views", `a list of 1 to ${MAX_VIEWS} views: [{ "id", "title", "sections" }]`); if (!Array.isArray(views)) return out; }

  const text = (v: unknown, at: string, max: number) => {
    if (!isObj(v) || typeof v.en !== "string" || typeof v.fr !== "string" || !v.en.trim() || !v.fr.trim()) { say("os.text", at, "a text in English and in French: { \"en\": \"…\", \"fr\": \"…\" }"); return; }
    for (const l of ["en", "fr"] as const) if ((v[l] as string).length > max) say("os.text", `${at}.${l}`, `${(v[l] as string).length} characters: ${max} at most`);
    const extra = Object.keys(v).filter(k => k !== "en" && k !== "fr");
    if (extra.length) say("os.text", at, `a text holds en and fr only, not ${extra.join(", ")}`);
  };
  const known = { kinds: writtenKinds(chart), flows: flowIds(chart), values: Object.keys(isObj(chart.values) ? chart.values : {}) };
  const where = { kinds: "the kinds of documents it writes (knowledge.writes)", flows: "its flows (flows)", values: "its values (values)" };
  const rule = { kinds: "os.kind", flows: "os.flow", values: "os.value" };

  const seen = new Set<string>();
  views.forEach((v, i) => {
    const at = `views[${i}]`;
    if (!isObj(v)) { say("os.view", at, "a view: { \"id\", \"title\", \"lead\"?, \"sections\" }"); return; }
    for (const k of Object.keys(v)) if (!(OS_VIEW_KEYS as readonly string[]).includes(k)) say("os.view", `${at}.${k}`, `unknown key ${k}; a view accepts ${OS_VIEW_KEYS.join(", ")}`);
    if (typeof v.id !== "string" || !OS_VIEW_ID.test(v.id)) say("os.view", `${at}.id`, `an id of lower-case letters, digits and dashes (${OS_VIEW_ID})`);
    else if (seen.has(v.id)) say("os.view", `${at}.id`, `${v.id} is used twice`);
    else seen.add(v.id);
    text(v.title, `${at}.title`, MAX_VIEW_TITLE);
    if (v.lead !== undefined) text(v.lead, `${at}.lead`, MAX_LEAD);
    const sections = v.sections;
    if (!Array.isArray(sections) || !sections.length || sections.length > MAX_SECTIONS) { say("os.view", `${at}.sections`, `a list of 1 to ${MAX_SECTIONS} sections`); if (!Array.isArray(sections)) return; }
    sections.forEach((s, j) => {
      const sat = `${at}.sections[${j}]`;
      if (!isObj(s)) { say("os.section", sat, "a section: { \"kind\", \"title\", and the ids it lists }"); return; }
      if (!(OS_SECTION_KINDS as readonly unknown[]).includes(s.kind)) { say("os.section", `${sat}.kind`, `${String(s.kind)} is not a kind of section: ${OS_SECTION_KINDS.join(", ")}`); return; }
      const list = OS_SECTION_LIST[s.kind as OsSectionKind];
      for (const k of Object.keys(s)) if (k !== "kind" && k !== "title" && k !== list) say("os.section", `${sat}.${k}`, `unknown key ${k}; a section of kind ${String(s.kind)} accepts kind, title, ${list}`);
      text(s.title, `${sat}.title`, MAX_SECTION_TITLE);
      const ids = s[list];
      if (!Array.isArray(ids) || !ids.length || ids.length > MAX_SECTION_IDS || ids.some(y => typeof y !== "string")) { say("os.section", `${sat}.${list}`, `a list of 1 to ${MAX_SECTION_IDS} ids of the chart: ${where[list]}`); return; }
      const once = new Set<string>();
      for (const id of ids as string[]) {
        if (once.has(id)) say("os.section", `${sat}.${list}`, `${id} is listed twice`);
        once.add(id);
        if (!known[list].includes(id)) say(rule[list], `${sat}.${list}`, `${id} is not one of ${where[list]}${known[list].length ? `: ${known[list].join(", ")}` : ": it declares none"}`);
      }
    });
  });
  return out;
}

export const OS_EXTENSION: ExtensionValidator = {
  id: OS_EXTENSION_ID,
  standard: "docs/standards/alta-os-extension-0.1.md",
  problems: (value, ctx) => osProblems(value, ctx.chart),
};
registerExtension(OS_EXTENSION);

/** The extension of a chart, once checked: undefined when it has none, or when it breaks a rule (what `alta lint` refuses is never drawn). */
function checkedOf(c: unknown): OsExtension | undefined {
  if (!isObj(c) || !isObj(c.extensions)) return undefined;
  const x = c.extensions[OS_EXTENSION_ID];
  if (!isObj(x) || osProblems(x, c).some(p => p.level !== "warning")) return undefined;
  return structuredClone(x) as OsExtension;
}
/** The views a chart declares for the page of its instances (GET /api/charts, `views`), or undefined. */
export const osViewsOf = (c: unknown): OsView[] | undefined => checkedOf(c)?.views;
/** The memory a chart keeps (GET /api/memory), or undefined. */
export const osMemoryOf = (c: unknown): OsMemory | undefined => checkedOf(c)?.memory;
