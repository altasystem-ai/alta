// alta.document/0.1: a document of a space (docs/standards/alta-knowledge-0.1.md §2). One Markdown file: a header
// between two `---` lines, one `key: value` per line, each value one JSON value (no YAML, no nesting), then its text.
// This module reads a header (`parseDocument`), writes one (`writeDocument`), says what a header may hold
// (`checkDocumentHeader`) and what status a document has in the index (`documentStatus`). Pure: no disk, no clock.

import { CHART_ID } from "../charts/catalog";
import { RUN_ID } from "../flows/run";
import { looksSecret } from "../runs/inputs";
import { BLOCK_KEY } from "./profile";
import { SEAL } from "./seal";
import { THREAD_ID } from "../threads/thread";

export const DOCUMENT_SCHEMA = "alta.document/0.1";
/** A document's id, made by the server: `d-`, the day, `-`, six letters or digits. */
export const DOCUMENT_ID = /^d-[0-9]{8}-[a-z0-9]{6}$/;
/** The kind a chart declares (`writes`): a plain word; on the machine it is `<chart id>.<kind>`. */
export const KIND_NAME = /^[a-z][a-z0-9-]{0,31}$/;
/** The kind of a chart's document on the machine. */
export const CHART_KIND = /^([a-z][a-z0-9-]{1,40})\.([a-z][a-z0-9-]{0,31})$/;
/** The engine's kinds (closed, in code): the owner's note and file, what the owner said to an agent, a thread's result. */
export const ENGINE_KINDS = ["owner.note", "owner.file", "owner.said", "thread.result"] as const;
export type EngineKind = (typeof ENGINE_KINDS)[number];
/** The titles of the engine's kinds, as a page shows them; a chart gives those of its own (`knowledge.writes[].title`). */
export const ENGINE_KIND_TITLES: Record<EngineKind, { en: string; fr: string }> = {
  "owner.note": { en: "Note", fr: "Note" },
  "owner.file": { en: "File", fr: "Fichier" },
  "owner.said": { en: "Words of the owner", fr: "Paroles du propriétaire" },
  "thread.result": { en: "Result", fr: "Résultat" },
};
export const DOCUMENT_SOURCES = ["agent", "owner", "thread"] as const;
export type DocumentSource = (typeof DOCUMENT_SOURCES)[number];
/** The files the owner may add (`files/<id>.<ext>`). */
export const FILE_EXTENSIONS = ["pdf", "png", "jpg", "webp", "txt", "md", "csv"] as const;
export const TITLE_MAX = 120;
export const ABOUT_MAX = 8;
/** A document's text, in bytes: its kind's `max` (1024 to 262144), 65536 when it says none. */
export const BODY_MAX = { min: 1024, max: 256 * 1024, default: 64 * 1024 } as const;
/** The limits of a space (§5). */
export const SPACE_LIMITS = { documents: 5000, bytes: 500 * 1024 * 1024, file: 25 * 1024 * 1024, perChartPerDay: 200 } as const;

export interface DocumentHeader {
  schema: typeof DOCUMENT_SCHEMA;
  id: string;
  title: string;
  kind: string;
  source: DocumentSource;
  by: string;
  agent?: string;
  at: string;
  confirmed: boolean;
  seal?: string;
  about?: string[];
  supersedes?: string;
  disputes?: string;
  run?: string;
  thread?: string;
  file?: string;
}
/** The keys of a header, in the order the server writes them. */
export const HEADER_KEYS = ["schema", "id", "title", "kind", "source", "by", "agent", "at", "confirmed", "seal", "about", "supersedes", "disputes", "run", "thread", "file"] as const;

export interface ParsedDocument { header: Record<string, unknown> | undefined; body: string; problems: string[] }

/**
 * Reads a document: the lines between the first two `---` lines are its header, each `key: value` with one JSON value;
 * what follows is its text. The problems say why a header cannot be read (`(document.header)`); the header's content
 * is checked by `checkDocumentHeader`.
 */
export function parseDocument(text: string): ParsedDocument {
  const say = (msg: string) => `${msg} (document.header)`;
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  if (lines[0] !== "---") return { header: undefined, body: text, problems: [say("header: a document starts with a line ---, then its header, then a line ---")] };
  const end = lines.indexOf("---", 1);
  if (end < 0) return { header: undefined, body: "", problems: [say("header: no closing line ---")] };
  const header: Record<string, unknown> = {};
  const problems: string[] = [];
  for (const [i, line] of lines.slice(1, end).entries()) {
    const m = /^([A-Za-z][A-Za-z0-9]*): (.*)$/.exec(line);
    if (!m) { problems.push(say(`header: line ${i + 2} is not key: value`)); continue; }
    if (Object.hasOwn(header, m[1])) { problems.push(say(`${m[1]}: written twice`)); continue; }
    try { header[m[1]] = JSON.parse(m[2]); } catch { problems.push(say(`${m[1]}: the value is not one JSON value (a text is written in double quotes)`)); }
  }
  return { header, body: lines.slice(end + 1).join("\n"), problems };
}

/** Writes a document: its header (known keys only, in their order, one JSON value each), then its text. */
export function writeDocument(h: DocumentHeader, body: string): string {
  const rows = HEADER_KEYS.filter(k => h[k] !== undefined).map(k => `${k}: ${JSON.stringify(h[k])}`);
  return `---\n${rows.join("\n")}\n---\n${body}`;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isDate = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}T/.test(s) && !Number.isNaN(Date.parse(s));

/** The chart whose kind it is (`marketing.campaign-plan` → `marketing`), or undefined for an engine kind. */
export const chartOfKind = (kind: string): string | undefined => ((ENGINE_KINDS as readonly string[]).includes(kind) ? undefined : CHART_KIND.exec(kind)?.[1]);

/** Problems of a document's header (empty = valid). Each message ends with its rule, `(document.header)`. */
export function checkDocumentHeader(h: unknown): string[] {
  const p: string[] = [];
  const say = (field: string, msg: string) => p.push(`${field}: ${msg} (document.header)`);
  if (!isObj(h)) return ["header: key: value lines between two --- lines (document.header)"];
  for (const k of Object.keys(h)) if (!(HEADER_KEYS as readonly string[]).includes(k)) say(k, `unknown key; a header has ${HEADER_KEYS.join(", ")}`);
  if (h.schema !== DOCUMENT_SCHEMA) say("schema", `must be ${DOCUMENT_SCHEMA}`);
  if (typeof h.id !== "string" || !DOCUMENT_ID.test(h.id)) say("id", "d-<yyyymmdd>-<6 lower-case letters or digits>, made by the server");
  if (typeof h.title !== "string" || !h.title.trim() || /[\r\n]/.test(h.title) || [...h.title].length > TITLE_MAX) say("title", `one line, 1 to ${TITLE_MAX} characters`);
  const engineKind = typeof h.kind === "string" && (ENGINE_KINDS as readonly string[]).includes(h.kind);
  if (typeof h.kind !== "string" || (!engineKind && !CHART_KIND.test(h.kind))) say("kind", `<chart id>.<kind>, or one of ${ENGINE_KINDS.join(", ")}`);
  if (!(DOCUMENT_SOURCES as readonly unknown[]).includes(h.source)) say("source", DOCUMENT_SOURCES.join(", "));
  if (typeof h.by !== "string" || (h.by !== "owner" && h.by !== "engine" && !CHART_ID.test(h.by))) say("by", "a chart id, owner or engine");
  if (!isDate(h.at)) say("at", "a date and time (ISO 8601)");
  if (typeof h.confirmed !== "boolean") say("confirmed", "true or false");
  // Who wrote it, and which kinds each may write.
  const kind = typeof h.kind === "string" ? h.kind : "";
  if (h.source === "agent") {
    if (kind === "owner.note" || kind === "owner.file" || kind === "thread.result") say("kind", `${kind} is the engine's: an agent never writes it`);
    if (typeof h.by === "string" && (h.by === "owner" || h.by === "engine")) say("by", "a document an agent wrote names its chart");
    else if (chartOfKind(kind) && chartOfKind(kind) !== h.by) say("kind", `${kind} is the chart ${chartOfKind(kind)}'s: a chart writes its own kinds only`);
  }
  if (h.source === "owner") {
    if (h.by !== "owner") say("by", "owner, for a document the owner added");
    if (kind !== "owner.note" && kind !== "owner.file") say("kind", "owner.note or owner.file, for a document the owner added");
  }
  if (h.source === "thread") {
    if (h.by !== "engine") say("by", "engine, for the result of a thread");
    if (kind !== "thread.result") say("kind", "thread.result, for the result of a thread");
    if (h.thread === undefined) say("thread", "the result of a thread names it");
  }
  if (kind === "owner.said" && h.source !== "agent") say("source", "owner.said is written by an agent (what the owner told it, as said)");
  if (h.agent !== undefined && (typeof h.agent !== "string" || !/^[a-z][a-z0-9-]{0,31}$/.test(h.agent) || h.source !== "agent")) say("agent", "the agent of the chart that wrote it, on a document an agent wrote");
  // Confirmed only by the owner's gesture, sealed by the server; never what an agent was told or a thread's result.
  if (h.confirmed === true && (typeof h.seal !== "string" || !SEAL.test(h.seal))) say("seal", "a confirmed document is sealed by the owner's server (hs256:<64 hex digits>)");
  if (h.seal !== undefined && h.confirmed !== true) say("seal", "only a confirmed document has a seal");
  if (h.confirmed === true && (kind === "owner.said" || kind === "thread.result")) say("confirmed", `${kind} is never confirmed`);
  if (h.about !== undefined && (!Array.isArray(h.about) || !h.about.length || h.about.length > ABOUT_MAX || h.about.some(k => typeof k !== "string" || !BLOCK_KEY.test(k)) || new Set(h.about).size !== h.about.length))
    say("about", `1 to ${ABOUT_MAX} block keys, each once (offer, marketing/channels)`);
  if (h.supersedes !== undefined && (typeof h.supersedes !== "string" || !DOCUMENT_ID.test(h.supersedes) || h.supersedes === h.id)) say("supersedes", "the id of an earlier document of the same kind");
  if (h.disputes !== undefined && (typeof h.disputes !== "string" || !(DOCUMENT_ID.test(h.disputes) || BLOCK_KEY.test(h.disputes)) || h.disputes === h.id)) say("disputes", "a block key or the id of another document");
  if (h.run !== undefined && (typeof h.run !== "string" || !RUN_ID.test(h.run))) say("run", "the id of a run");
  if (h.thread !== undefined && (typeof h.thread !== "string" || !THREAD_ID.test(h.thread))) say("thread", "the id of a thread (th-<12 letters or digits>)");
  if (h.file !== undefined || kind === "owner.file") {
    const want = new RegExp(`^files/${typeof h.id === "string" ? h.id : "x"}\\.(${FILE_EXTENSIONS.join("|")})$`);
    if (kind !== "owner.file") say("file", "only a file the owner added (owner.file) names a file");
    else if (typeof h.file !== "string" || !want.test(h.file)) say("file", `files/<the document's id>.<${FILE_EXTENSIONS.join(", ")}>`);
  }
  return p;
}

/** Problems of a document's text: at most `max` bytes, nothing that looks like a key or a token. */
export function bodyProblems(body: string, max: number = BODY_MAX.default): string[] {
  const p: string[] = [];
  const bytes = new TextEncoder().encode(body).length;
  if (bytes > max) p.push(`body: ${bytes} bytes, more than its kind's max ${max} (document.header)`);
  if (looksSecret(body)) p.push("body: it looks like a key or a token: a secret goes in a connection, never in a document (document.header)");
  return p;
}

/** Problems of a whole document file (its header, then its text). */
export function checkDocument(text: string, opts: { max?: number } = {}): string[] {
  const d = parseDocument(text);
  if (!d.header) return d.problems;
  return [...d.problems, ...checkDocumentHeader(d.header), ...bodyProblems(d.body, opts.max)];
}

// ---------------------------------------------------------------- status (§5)

export const DOCUMENT_STATUSES = ["current", "replaced", "stale", "disputed"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

/** What a document's status is computed from: the rest of the index, and the owner's gestures. */
export interface StatusContext {
  /** Now, ISO 8601. */
  now: string;
  /** The ids that a later document `supersedes`. */
  superseded: ReadonlySet<string>;
  /** Its kind's `fresh`, in milliseconds (absent: it never gets old by itself). */
  freshMs?: number;
  /** The ids the owner marked stale. */
  markedStale?: ReadonlySet<string>;
  /** What is confirmed now: block keys whose state is confirmed, ids of confirmed documents. */
  confirmed: ReadonlySet<string>;
  /** When the owner last made a gesture on a block or a document (decline, write, confirm, stale), by key or id. */
  gestures?: Readonly<Record<string, string>>;
}

/**
 * The status of a document in the index (§5), computed by the server, never written by an agent. In this order:
 * `replaced` (a later document supersedes it), `disputed` (it disputes something confirmed and the owner has made no
 * gesture on that since it was written), `stale` (older than its kind's `fresh`, or marked by the owner), `current`.
 */
export function documentStatus(h: Pick<DocumentHeader, "id" | "at" | "disputes">, ctx: StatusContext): DocumentStatus {
  if (ctx.superseded.has(h.id)) return "replaced";
  if (h.disputes && ctx.confirmed.has(h.disputes)) {
    const g = ctx.gestures?.[h.disputes];
    if (!g || Date.parse(g) < Date.parse(h.at)) return "disputed";
  }
  if (ctx.markedStale?.has(h.id)) return "stale";
  if (ctx.freshMs !== undefined && Date.parse(ctx.now) - Date.parse(h.at) > ctx.freshMs) return "stale";
  return "current";
}
