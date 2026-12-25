// Words, not ids (RFC 0004 §7): the title of a proof and the words of a state of alta.system/1, in English and French.
// The texts are in content/copy/<lang>/system.json; the words of the condition reasons stay in
// content/copy/<lang>/conditions.json (`condition.reason.<Reason>`). Pure: the copy tables are given by the caller.
//
//   proofTitle      a proof's own `title` (an alive proof, alta-chart §12), else the standard sentence of its check type
//                   with the check's fields filled in ("The automation morning-brief ran in the last 80 h")
//   statusWords     the words of a sync or health status
//   reasonWords     the words of a reason (a new reason of §2, or a condition reason of alta-chart §14)
//   alertWords      the words of where the guard tells the owner outside the apps (the document's `alert`)

import { CONDITION_REASONS } from "../charts/conditions";
import type { Text } from "../steps/text";
import { provider as providerOf } from "../charts/needs";
import { appCheckType, type Check } from "../steps/checks";
import { SYNC_REASONS, type Alert, type AlertStatus, type HealthStatus, type Reason, type SyncStatus } from "./document";

/** Copy tables by language (content/copy/<lang>/system.json, with conditions.json for the condition reasons). */
export type Copy = Partial<Record<"en" | "fr", Record<string, string>>>;

/**
 * The sentences of each check type of the protocol: "" is the plain sentence; a variant says what an optional field
 * adds. Every check type of the protocol is here (tests/system-titles.test.ts), and every variant has a sentence in each
 * language. An app's check type brings its own variants when it is registered (AppCheckType.sentences).
 */
export const CHECK_SENTENCES: Readonly<Record<string, readonly string[]>> = {
  answer: [""],
  host: ["", "local", "hosted"], identity: [""], module: [""],
  automation: ["", "on", "off", "ran", "on.ran", "off.ran"], config: ["", "equals"], file: [""], skill: [""],
  service: ["", "id"], task: [""], signin: [""], model: [""], bin: [""], permission: [""], channel: ["", "paired"],
  account: ["", "scope"], backup: ["", "age", "restored", "age.restored"], part: [""], fresh: [""], probe: [""],
  script: [""], agent: [""], flow: [""], mcp: [""], chart: ["", "version"], need: [""], runtime: ["", "alive", "linked"], transcription: [""], browser: [""], alert: ["", "provider"], all: [""],
  "flow-secret": [""],
  embeddings: [""],
  rerank: [""],
  memory: ["", "upkeep"],
  database: ["", "feature"],
  disk: [""],
  automations: ["", "allowed"],
  "alta-mcp": [""],
  project: [""], "project-kit": [""],
  instructions: [""],
};

type CheckLike = { type?: unknown; [field: string]: unknown };

/** The sentence variants of a check type: the protocol's, or those a registered app gave; undefined when unknown here. */
export function sentencesOf(type: string): readonly string[] | undefined {
  if (Object.hasOwn(CHECK_SENTENCES, type)) return CHECK_SENTENCES[type];
  const app = appCheckType(type);
  return app ? app.sentences ?? [""] : undefined;
}

/** The variant of a check's sentence, from the optional fields it has (one of CHECK_SENTENCES[type]). */
export function checkVariant(c: CheckLike): string {
  const has = (k: string) => c[k] !== undefined && c[k] !== null;
  const join = (...parts: (string | false)[]) => parts.filter(Boolean).join(".");
  const app = typeof c.type === "string" ? appCheckType(c.type) : undefined;
  if (app) return app.variant?.(c as Check) ?? "";
  switch (c.type) {
    case "host": return c.mode === "local" || c.mode === "hosted" ? c.mode : "";
    case "automation": return join(c.enabled === true && "on", c.enabled === false && "off", has("ranWithinHours") && "ran");
    case "config": return has("equals") ? "equals" : "";
    case "service": return has("id") ? "id" : "";
    case "channel": return c.state === "paired" ? "paired" : "";
    case "account": return has("scope") ? "scope" : "";
    case "backup": return join(has("maxAgeHours") && "age", c.restoreTested === true && "restored");
    case "chart": return has("version") ? "version" : "";
    case "automations": return c.state === "allowed" ? "allowed" : "";
    case "runtime": return c.state === "alive" ? "alive" : "";
    case "alert": return has("provider") ? "provider" : "";
    case "memory": return has("upkeep") ? "upkeep" : "";
    case "database": return has("feature") ? "feature" : "";
    default: return "";
  }
}

export const checkSentenceKey = (type: string, variant = "") => `system.check.${type}${variant ? `.${variant}` : ""}`;

const isText = (t: unknown): t is Text => {
  const x = t as { en?: unknown; fr?: unknown } | null;
  return !!x && typeof x === "object" && typeof x.en === "string" && !!x.en.trim() && typeof x.fr === "string" && !!x.fr.trim();
};

/** A field as words: a string or a number as is, a list of them joined; anything else is not said. */
function said(v: unknown): string | undefined {
  if (typeof v === "string" && v.trim()) return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (Array.isArray(v) && v.length && v.every(x => typeof x === "string" || typeof x === "number")) return v.join(", ");
  return undefined;
}

/** `{field}` filled from the check, or undefined when a field is missing (no half sentence). */
function fill(s: string, c: CheckLike): string | undefined {
  let ok = true;
  const out = s.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = said(c[k]) ?? (typeof c.type === "string" ? appCheckType(c.type)?.defaults?.[k] : undefined);
    if (v === undefined) ok = false;
    return v ?? "";
  });
  return ok ? out : undefined;
}

/** The standard sentence of a check, its fields filled in; undefined for an unknown type or a field that is missing. */
export function checkSentence(c: CheckLike | null | undefined, copy: Copy): Text | undefined {
  if (!c || typeof c.type !== "string" || !sentencesOf(c.type)) return undefined;
  const key = checkSentenceKey(c.type, checkVariant(c));
  const en = copy.en?.[key];
  if (!en) return undefined;
  const fen = fill(en, c), ffr = fill(copy.fr?.[key] ?? en, c);
  return fen !== undefined && ffr !== undefined ? { en: fen, fr: ffr } : undefined;
}

/** A proof's title: its own `title` (English and French), else the standard sentence of its check, else undefined. */
export function proofTitle(proof: { title?: unknown; check?: CheckLike | null } | null | undefined, copy: Copy): Text | undefined {
  const own = proof?.title;
  if (isText(own)) return own;
  return checkSentence(proof?.check, copy);
}

const words = (key: string, copy: Copy): Text => {
  const en = copy.en?.[key] ?? key;
  return { en, fr: copy.fr?.[key] ?? en };
};

export const statusKey = (type: "sync" | "health", status: SyncStatus | HealthStatus) => `system.${type}.${status}`;
/** The words of a status of one axis. */
export const statusWords = (type: "sync" | "health", status: SyncStatus | HealthStatus, copy: Copy): Text => words(statusKey(type, status), copy);

const CONDITION = new Set<string>(CONDITION_REASONS);
const SYNC = new Set<string>(SYNC_REASONS);
/** The copy key of a reason: `system.reason.<Reason>` for a reason of §2, `condition.reason.<Reason>` (conditions.json) else. */
export const reasonKey = (reason: Reason) => (SYNC.has(reason) || !CONDITION.has(reason) ? `system.reason.${reason}` : `condition.reason.${reason}`);
/** The words of a reason; `copy` holds system.json and conditions.json. */
export const reasonWords = (reason: Reason, copy: Copy): Text => words(reasonKey(reason), copy);

export const alertKey = (status: AlertStatus) => `system.alert.${status}`;
/**
 * The words of the document's `alert`: "Alerts go to Telegram, …" for `ready` (the provider's name from the provider
 * table, else its id as is), "No alert channel: …" for `none`.
 */
export function alertWords(alert: Alert, copy: Copy): Text {
  const w = words(alertKey(alert.status), copy) as { en: string; fr: string };
  const label = alert.provider ? providerOf(alert.provider)?.label : undefined;
  const put = (s: string, lang: "en" | "fr") => s.replace(/\{provider\}/g, label?.[lang] ?? alert.provider ?? "");
  return { en: put(w.en, "en"), fr: put(w.fr, "fr") };
}
