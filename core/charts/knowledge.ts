// What a chart says of the knowledge of its space (alta-chart-0.1 §9b, docs/standards/alta-knowledge-0.1.md §3): the
// blocks of the profile its agents may propose, the space blocks another chart declares that its agents read, and the
// kinds of documents its agents write. This module checks the field and the agents' knowledge tools (rules
// `chart.knowledge`, `chart.knowledge-kind`, `chart.knowledge-tool`, `chart.knowledge-unused`), and gives what the
// install reads: the blocks a chart may name, what a new version widens, the lines of the consent, and a disagreement
// between two charts of one space on a block. Pure.

import { BLOCK_ID, BLOCK_MAX, blockKey, type BlockNeed } from "../knowledge/profile";
import { BODY_MAX, KIND_NAME } from "../knowledge/document";

export const KNOWLEDGE_SCOPES = ["space", "chart"] as const;
export type KnowledgeScope = (typeof KNOWLEDGE_SCOPES)[number];
type T = { en: string; fr: string };

/** A block of the profile a chart declares: its agents may propose it. */
export interface BlockDecl { id: string; scope: KnowledgeScope; title: T; hint?: T; ask?: T; max?: number }
/** A kind of document a chart's agents write. On the machine it is `<chart id>.<kind>`. */
export interface KindDecl { kind: string; title: T; max?: number; fresh?: string }
export interface Knowledge { blocks?: BlockDecl[]; reads?: string[]; writes?: KindDecl[] }

export const MAX_BLOCKS = 12;
export const MAX_READS = 24;
export const MAX_WRITES = 12;
/** `fresh`: how long a document of the kind stays current, in days, 1d to 365d. */
export const FRESH = /^([1-9][0-9]{0,2})d$/;
export const FRESH_DAYS = { min: 1, max: 365 } as const;
export const BLOCK_KEYS = ["$comment", "id", "scope", "title", "hint", "ask", "max"] as const;
export const KIND_KEYS = ["$comment", "kind", "title", "max", "fresh"] as const;
export const KNOWLEDGE_KEYS = ["$comment", "blocks", "reads", "writes"] as const;

/** The Alta tools of the knowledge of a space (alta-runtime-0.1 §6). */
export const KNOWLEDGE_TOOLS = ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"] as const;
/** The MCP names of the same tools, which a chart never writes: the Alta tool instead. */
export const KNOWLEDGE_MCP = /^mcp\.alta\.knowledge_(read|search|write|propose)$/;
/** The Alta tool to write in place of an MCP name of a knowledge tool, or undefined. */
export const knowledgeToolFor = (t: unknown): string | undefined => { const m = typeof t === "string" ? KNOWLEDGE_MCP.exec(t) : null; return m ? `knowledge.${m[1]}` : undefined; };

/** Milliseconds of a `fresh` duration, or null. */
export const freshMs = (d: unknown): number | null => {
  const m = typeof d === "string" ? FRESH.exec(d) : null;
  return m && +m[1] <= FRESH_DAYS.max ? +m[1] * 86_400_000 : null;
};

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const bothLangs = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();
const intIn = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;

/** The field of a chart that declares its knowledge, or undefined. */
export const knowledgeOf = (c: unknown): Knowledge | undefined => (isObj(c) && isObj(c.knowledge) ? c.knowledge as Knowledge : undefined);

/**
 * Is the chart installed once per space (RFC 0020 §3)? Kinds `agent` and `team` are by default; a `module` or `content`
 * chart only when it says `space.scope: "space"`; `system`, `runtime`, `package` and `skill` never.
 */
export function perSpace(c: { kind?: unknown; space?: unknown }): boolean {
  const scope = isObj(c.space) ? c.space.scope : undefined;
  if (c.kind === "agent" || c.kind === "team") return scope !== "machine";
  if (c.kind === "module" || c.kind === "content") return scope === "space";
  return false;
}

type Say = (rule: string, field: string, msg: string) => void;
interface AgentLike { id?: unknown; permissions?: { tools?: { allow?: unknown } } }

/**
 * The problems of a chart's `knowledge` and of its agents' knowledge tools. `say` an error, `warn` a warning; each
 * with its rule and the field it is about.
 */
export function knowledgeProblems(c: { id?: unknown; kind?: unknown; space?: unknown; knowledge?: unknown; agents?: unknown }, say: Say, warn: Say): void {
  const k = c.knowledge;
  const agents = (Array.isArray(c.agents) ? c.agents : []) as AgentLike[];
  const allowed = (a: AgentLike) => (Array.isArray(a?.permissions?.tools?.allow) ? (a.permissions!.tools!.allow as unknown[]).filter((t): t is string => typeof t === "string") : []);
  const toolUsers = agents.flatMap((a, i) => allowed(a).filter(t => (KNOWLEDGE_TOOLS as readonly string[]).includes(t)).map(t => ({ i, t })));

  if (k === undefined) {
    // A knowledge tool needs the declaration: the consent shows what the agents read and write from it.
    for (const { i, t } of toolUsers) say("chart.knowledge-tool", `agents[${i}].permissions.tools.allow`, `${t} reads or writes the knowledge of the space: declare it in knowledge (blocks, reads, writes), or take the tool away`);
    return;
  }
  if (!isObj(k)) { say("chart.knowledge", "knowledge", "an object: { blocks?, reads?, writes? }"); return; }
  if (c.kind === "content" || c.kind === "runtime") say("chart.knowledge-kind", "knowledge", `a ${String(c.kind)} chart has no agents: it declares no knowledge`);
  else if (!perSpace(c)) say("chart.knowledge-kind", "knowledge", `a ${String(c.kind)} chart is installed once per machine, not per space: only a chart installed per space has the knowledge of a space`);
  for (const key of Object.keys(k)) if (!(KNOWLEDGE_KEYS as readonly string[]).includes(key)) say("chart.unknown-key", `knowledge.${key}`, `unknown key ${key}; this object accepts blocks, reads, writes`);
  if (k.blocks === undefined && k.reads === undefined && k.writes === undefined) say("chart.knowledge", "knowledge", "declare at least one of blocks, reads, writes");

  // Blocks.
  const declared = new Map<string, string>();
  if (k.blocks !== undefined && (!Array.isArray(k.blocks) || !k.blocks.length || k.blocks.length > MAX_BLOCKS)) say("chart.knowledge", "knowledge.blocks", `a list of 1 to ${MAX_BLOCKS} blocks`);
  (Array.isArray(k.blocks) ? k.blocks : []).forEach((b, i) => {
    const at = `knowledge.blocks[${i}]`;
    if (!isObj(b)) { say("chart.knowledge", at, "an object: { id, scope, title, hint?, ask?, max? }"); return; }
    for (const key of Object.keys(b)) if (!(BLOCK_KEYS as readonly string[]).includes(key)) say("chart.unknown-key", `${at}.${key}`, `unknown key ${key}; a block accepts ${BLOCK_KEYS.slice(1).join(", ")}`);
    if (typeof b.id !== "string" || !BLOCK_ID.test(b.id)) say("chart.knowledge", `${at}.id`, `a block id: a lower-case word with digits and dashes, 1 to 32 characters (${BLOCK_ID.source})`);
    else if (declared.has(b.id)) say("chart.knowledge", `${at}.id`, `${b.id} is declared twice`);
    else declared.set(b.id, String(b.scope));
    if (!(KNOWLEDGE_SCOPES as readonly unknown[]).includes(b.scope)) say("chart.knowledge", `${at}.scope`, "space (the space's, read by every chart of the space that lists it) or chart (this chart's only)");
    if (!bothLangs(b.title)) say("chart.knowledge", `${at}.title`, "a title in English and French");
    for (const t of ["hint", "ask"] as const) if (b[t] !== undefined && !bothLangs(b[t])) say("chart.knowledge", `${at}.${t}`, `${t === "ask" ? "the question the owner sees for an empty block" : "what the block holds"}, in English and French`);
    if (b.max !== undefined && !intIn(b.max, BLOCK_MAX.min, BLOCK_MAX.max)) say("chart.knowledge", `${at}.max`, `a whole number of characters from ${BLOCK_MAX.min} to ${BLOCK_MAX.max} (default ${BLOCK_MAX.default})`);
  });

  // Reads: space blocks another chart declares.
  if (k.reads !== undefined && (!Array.isArray(k.reads) || !k.reads.length || k.reads.length > MAX_READS)) say("chart.knowledge", "knowledge.reads", `a list of 1 to ${MAX_READS} block ids`);
  const reads = new Set<string>();
  (Array.isArray(k.reads) ? k.reads : []).forEach((r, i) => {
    const at = `knowledge.reads[${i}]`;
    if (typeof r !== "string" || !BLOCK_ID.test(r)) { say("chart.knowledge", at, `a block id (${BLOCK_ID.source})`); return; }
    if (reads.has(r)) say("chart.knowledge", at, `${r} is listed twice`);
    reads.add(r);
    if (declared.get(r) === "chart") say("chart.knowledge", at, `${r} is a chart block of this chart: its agents read it already, and no other chart can`);
    else if (declared.has(r)) say("chart.knowledge", at, `${r} is in blocks: a block the chart declares is read already, list it once`);
  });

  // Kinds of documents.
  if (k.writes !== undefined && (!Array.isArray(k.writes) || !k.writes.length || k.writes.length > MAX_WRITES)) say("chart.knowledge", "knowledge.writes", `a list of 1 to ${MAX_WRITES} kinds`);
  const kinds = new Set<string>();
  (Array.isArray(k.writes) ? k.writes : []).forEach((w, i) => {
    const at = `knowledge.writes[${i}]`;
    if (!isObj(w)) { say("chart.knowledge", at, "an object: { kind, title, max?, fresh? }"); return; }
    for (const key of Object.keys(w)) if (!(KIND_KEYS as readonly string[]).includes(key)) say("chart.unknown-key", `${at}.${key}`, `unknown key ${key}; a kind accepts ${KIND_KEYS.slice(1).join(", ")}`);
    if (typeof w.kind !== "string" || !KIND_NAME.test(w.kind)) say("chart.knowledge", `${at}.kind`, `a kind: a lower-case word with digits and dashes (${KIND_NAME.source}); on the machine it is <chart id>.<kind>`);
    else if (kinds.has(w.kind)) say("chart.knowledge", `${at}.kind`, `${w.kind} is declared twice`);
    else kinds.add(w.kind);
    if (!bothLangs(w.title)) say("chart.knowledge", `${at}.title`, "a title in English and French");
    if (w.max !== undefined && !intIn(w.max, BODY_MAX.min, BODY_MAX.max)) say("chart.knowledge", `${at}.max`, `a whole number of bytes from ${BODY_MAX.min} to ${BODY_MAX.max} (default ${BODY_MAX.default})`);
    if (w.fresh !== undefined && freshMs(w.fresh) === null) say("chart.knowledge", `${at}.fresh`, `a number of days from ${FRESH_DAYS.min}d to ${FRESH_DAYS.max}d, such as "30d"`);
  });

  // The agents' tools against what the chart declares.
  for (const { i, t } of toolUsers) {
    if (t === "knowledge.propose" && !declared.size) say("chart.knowledge-tool", `agents[${i}].permissions.tools.allow`, "knowledge.propose proposes a block the chart declares: declare it in knowledge.blocks, or take the tool away");
    if (t === "knowledge.write" && !kinds.size) say("chart.knowledge-tool", `agents[${i}].permissions.tools.allow`, "knowledge.write adds a document of a kind the chart declares: declare it in knowledge.writes, or take the tool away");
  }
  if (!toolUsers.length) warn("chart.knowledge-unused", "knowledge", "no agent allows a knowledge tool (knowledge.read, knowledge.search, knowledge.write, knowledge.propose): what is declared is never used");
}

// ---------------------------------------------------------------- what the install reads

/** The keys of the blocks a chart's agents may read: those it declares (a chart block as `<chart id>/<id>`) and its reads. */
export function readableBlocks(c: { id: string; knowledge?: Knowledge }): string[] {
  const { blocks, reads } = lists(c.knowledge);
  return [...blocks.map(b => blockKey(c.id, b)), ...reads];
}
/** The lists of a declaration, each a list even when the chart is malformed (what is not a block or an id is left out). */
function lists(k: unknown): { blocks: BlockDecl[]; reads: string[]; writes: KindDecl[] } {
  const o = isObj(k) ? k : {};
  return {
    blocks: (Array.isArray(o.blocks) ? o.blocks : []).filter((b): b is BlockDecl => isObj(b) && typeof b.id === "string"),
    reads: (Array.isArray(o.reads) ? o.reads : []).filter((r): r is string => typeof r === "string"),
    writes: (Array.isArray(o.writes) ? o.writes : []).filter((w): w is KindDecl => isObj(w) && typeof w.kind === "string"),
  };
}

/**
 * The names a flow of this chart may write in `requires.blocks` (alta-flow-0.1 §3.2): the ids of the blocks it
 * declares or reads, and a chart block also as `<chart id>/<id>`.
 */
export function requirableBlocks(c: { id: string; knowledge?: Knowledge }): string[] {
  const { blocks, reads } = lists(c.knowledge);
  return [...new Set([...blocks.map(b => b.id), ...blocks.filter(b => b.scope === "chart").map(b => `${c.id}/${b.id}`), ...reads])];
}

/** The key in the profile of a block a flow of this chart names: a chart block written by its id becomes `<chart id>/<id>`. */
export function profileKey(c: { id: string; knowledge?: Knowledge }, name: string): string {
  const b = lists(c.knowledge).blocks.find(x => x.id === name);
  return b ? blockKey(c.id, b) : name;
}

/** Re-exported for a caller that checks a requirement with the chart at hand. */
export type { BlockNeed };

/**
 * What a new version adds to the knowledge the owner agreed to (alta-chart-0.1 §8, "Widening"): a block, a read, a kind.
 * A knowledge tool newly allowed is a `tool` widening already. A wider `max` is not one.
 */
export function knowledgeWidenings(old: { id: string; knowledge?: Knowledge }, next: { id: string; knowledge?: Knowledge }): string[] {
  const out: string[] = [];
  const add = (what: string, a: string[], b: string[]) => { const s = new Set(a); for (const x of b) if (!s.has(x)) out.push(`${what} ${x}`); };
  const o = lists(old.knowledge), n = lists(next.knowledge);
  add("knowledge block", o.blocks.map(b => blockKey(old.id, b)), n.blocks.map(b => blockKey(next.id, b)));
  add("knowledge read", o.reads, n.reads);
  add("knowledge kind", o.writes.map(w => w.kind), n.writes.map(w => w.kind));
  return out;
}

/**
 * Two charts of one space that declare the same `space` block must agree on its `max` (§1): the first chart installed
 * that declares it with another `max`, or undefined. `installed`: the other charts of the space, in the order they
 * were installed.
 */
export function blockConflict(chart: { id: string; knowledge?: Knowledge }, installed: readonly { id: string; knowledge?: Knowledge }[]): { block: string; chart: string; max: number } | undefined {
  for (const b of chart.knowledge?.blocks ?? []) {
    if (b.scope !== "space") continue;
    for (const o of installed) {
      if (o.id === chart.id) continue;
      const ob = (o.knowledge?.blocks ?? []).find(x => x.scope === "space" && x.id === b.id);
      if (ob && (ob.max ?? BLOCK_MAX.default) !== (b.max ?? BLOCK_MAX.default)) return { block: b.id, chart: o.id, max: ob.max ?? BLOCK_MAX.default };
    }
  }
  return undefined;
}

/**
 * The lines of the consent (§"How it is shown"), one per declaration, in each language. `space`: the space it is
 * installed in; `filled`: the space blocks some chart of the space declares (a read of another block gets a line that
 * says no chart fills it yet).
 */
export function knowledgeLines(c: { id: string; knowledge?: Knowledge }, space?: string, filled?: ReadonlySet<string>): { en: string[]; fr: string[] } {
  const k = c.knowledge;
  const en: string[] = [], fr: string[] = [];
  if (!k) return { en, fr };
  const read = [...(k.blocks ?? []).map(b => b.id), ...(k.reads ?? [])];
  if (read.length) { en.push(`Reads the profile of the space: ${read.join(", ")}.`); fr.push(`Lit le profil de l'espace : ${read.join(", ")}.`); }
  if (k.blocks?.length) {
    en.push(`Can propose: ${k.blocks.map(b => b.title.en).join(", ")}. Only the owner confirms.`);
    fr.push(`Peut proposer : ${k.blocks.map(b => b.title.fr).join(", ")}. Seul le propriétaire confirme.`);
  }
  if (k.writes?.length) { en.push(`Writes documents: ${k.writes.map(w => w.title.en).join(", ")}.`); fr.push(`Écrit des documents : ${k.writes.map(w => w.title.fr).join(", ")}.`); }
  if (space) { en.push(`Reads what the space ${space} knows: its profile and its documents.`); fr.push(`Lit ce que sait l'espace ${space} : son profil et ses documents.`); }
  for (const r of k.reads ?? []) if (filled && !filled.has(r)) { en.push(`Reads the block ${r}, which no chart of this space fills yet.`); fr.push(`Lit le bloc ${r}, qu'aucun chart de cet espace ne remplit encore.`); }
  return { en, fr };
}
