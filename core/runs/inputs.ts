// What a step asks the owner before its executor runs (steps format 0.3, `Step.inputs`), and how the answers become the
// executor's arguments. Pure functions shared by the client, the server and the SDK; they never run anything.
//
// Secrets (AGENTS.md §2): a `secret` input has no default, no prefill, is never saved and never becomes an argument.
// `resolveArgs` leaves it out of `args` and only says which parameter it feeds (`secretParams`): the page sends the
// value once, in the body of the agreement, and the server hands it to the program by standard input. Nothing here
// reads a secret's value beyond its length, and no problem message ever repeats a value.

import type { Text } from "../steps/text";
import type { Choice, Step } from "../steps/step";
import { isPerOSTable, pick, type OS } from "../platform/platform";
import { EXECUTORS, paramKind, paramRequired, paramValues, type ParamSpec } from "./executors";

export const INPUT_KINDS = ["text", "choice", "email", "path", "time", "number", "boolean", "secret"] as const;
export type InputKind = (typeof INPUT_KINDS)[number];

interface InputBase {
  /** `^[a-z][a-z0-9-]{0,31}$`, unique in the step. */
  id: string;
  label: Text;
  hint?: Text;
  /** Default true. */
  required?: boolean;
  /**
   * Where the value comes from when it is made on another site or app (a bot token from BotFather, a key from a
   * provider's console): the page to open, shown as a button, and how to get the value there, shown above the field.
   * The screen alone says where to go and what to bring back.
   */
  get?: InputSource;
}
/** A page outside the app where a value is made: `https://`, no user, no port, 300 characters at most. */
export interface InputSource { url: string; how: Text }
export const SOURCE_URL_MAX = 300;
/** Why `get` is not a valid source, or null. */
export function sourceProblem(g: unknown): string | null {
  if (!g || typeof g !== "object") return "get is { url, how }";
  const { url, how } = g as { url?: unknown; how?: { en?: unknown } };
  let u: URL | null = null;
  try { u = typeof url === "string" && url.length <= SOURCE_URL_MAX ? new URL(url) : null; } catch { u = null; }
  if (!u || u.protocol !== "https:" || u.username || u.password || u.port || !u.hostname.includes(".")) return `get.url is an https:// address with no user or port, ${SOURCE_URL_MAX} characters at most`;
  if (!how || typeof how !== "object" || typeof how.en !== "string" || !how.en) return "get.how needs en";
  return null;
}
/** A field the owner fills in; its value may be prefilled (`from`) and kept (`saves`). */
export interface PlainInput extends InputBase {
  kind: Exclude<InputKind, "secret">;
  default?: string | number | boolean;
  /** Prefill from an answer already given: "answers.<key of Save.answers>". */
  from?: string;
  /** Keep the value in Save.answers under this key ("answers.<key>"). */
  saves?: string;
  /** kind choice: the same shape as Step.choices. */
  choices?: Choice[];
  /** text: longest length (default 200, at most 2000); number: highest value. */
  max?: number;
  /** text: shortest length; number: lowest value. */
  min?: number;
  /** text: an anchored pattern (`^…$`), 200 characters at most. */
  pattern?: string;
  /** path: what must be there. */
  must?: "exist" | "dir" | "file";
  /** text: values refused although they fit (names kept for something else), and why, said under the field. */
  not?: NotList;
}
/** Values a text input refuses, compared without case, and the sentence the field says when one is typed. */
export interface NotList { values: string[]; why: Text }
/** A password, token, key or one-time code: a password field, never prefilled, never kept, never echoed. */
export interface SecretInput extends InputBase {
  kind: "secret";
  default?: never; from?: never; saves?: never; pattern?: never; choices?: never; must?: never; max?: never; min?: never; not?: never;
}
export type Input = PlainInput | SecretInput;

/** A value of `run.args`: a literal, the value of one of the step's inputs, or an answer already given. */
export type ArgValue = string | number | boolean | { input: string } | { answer: string };

export const INPUT_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** A key of Save.answers, as an input's `from`/`saves` and an `{answer}` reference write it. */
export const ANSWER_REF = /^answers\.[a-z0-9][a-z0-9.\-_/@]{0,119}$/;
export const TEXT_MAX = 200, TEXT_CAP = 2000, SECRET_MAX = 4096, EMAIL_MAX = 254;
/** At most this many refused values (`not.values`), each at most TEXT_CAP characters. */
export const NOT_MAX = 64;
/** The core's words for a refused value (the page says the input's `not.why` instead). */
export const NOT_PROBLEM = "is kept for something else";
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/;
/** A time of the day, two digits for the hour (kind `time`): "07:00". */
export const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@.]{2,}$/;

/** A value that looks like a credential: the install script's detector (core/install/alta-os.ts), plus common token prefixes. */
export const SECRETISH = /(\bsk-[a-z0-9]|api[_-]?key|password|token=|secret=|\bghp_|\bxox[bp]-|-----BEGIN)/i;
export const looksSecret = (v: unknown) => typeof v === "string" && SECRETISH.test(v);
/**
 * A value shaped like a credential itself (a key, a token, a private key), not a word about one: the test of a text a
 * person wrote (`prose`), which may well say "password" or "API key" ("add a password reset page").
 */
export const CREDENTIAL = /(\bsk-[A-Za-z0-9_-]{16,}|\bgh[pousr]_[A-Za-z0-9]{20,}|\bxox[abpr]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY|\bAKIA[0-9A-Z]{16}\b|\b(?:token|secret|password|api[_-]?key)\s*[=:]\s*\S{8,})/i;
export const looksCredential = (v: unknown) => typeof v === "string" && CREDENTIAL.test(v);
/** The longest text of a `prose` argument. */
export const PROSE_CAP = 4000;

export const isInputRef = (v: unknown): v is { input: string } => !!v && typeof v === "object" && typeof (v as { input?: unknown }).input === "string" && Object.keys(v).length === 1;
export const isAnswerRef = (v: unknown): v is { answer: string } => !!v && typeof v === "object" && typeof (v as { answer?: unknown }).answer === "string" && Object.keys(v).length === 1;

/** An anchored pattern of 200 characters at most that compiles (else undefined). */
export function safePattern(p: string | undefined): RegExp | undefined {
  if (typeof p !== "string" || p.length > 200 || !p.startsWith("^") || !p.endsWith("$")) return undefined;
  try { return new RegExp(p, "u"); } catch { return undefined; }
}

function textProblems(v: unknown, o: { max?: number; min?: number; pattern?: string; values?: readonly string[]; not?: NotList }, what = "value", cap = TEXT_CAP): string[] {
  if (typeof v !== "string") return [`${what} must be text`];
  const len = [...v].length, max = Math.min(o.max ?? TEXT_MAX, cap), min = o.min ?? 1;
  if (len < min) return [min <= 1 ? `${what} is empty` : `${what} is shorter than ${min} characters`];
  if (len > max) return [`${what} is longer than ${max} characters`];
  if (CONTROL.test(v)) return [`${what} holds a control character`];
  if (o.values && !o.values.includes(v)) return [`${what} must be one of ${o.values.join(", ")}`];
  if (o.pattern !== undefined) {
    const re = safePattern(o.pattern);
    if (!re || !re.test(v)) return [`${what} does not have the expected form`];
  }
  if (o.not && Array.isArray(o.not.values) && o.not.values.some(x => typeof x === "string" && x.toLowerCase() === v.toLowerCase())) return [`${what} ${NOT_PROBLEM}`];
  return [];
}

/** Problems of a path as typed: under `~/` or `/Volumes/`, no `..`. The server resolves it and checks `must`. */
export function pathProblems(v: unknown, what = "value"): string[] {
  if (typeof v !== "string" || !v) return [`${what} is empty`];
  if (v.length > 1024 || CONTROL.test(v)) return [`${what} is not a path`];
  if (!/^(~\/|\/Volumes\/)/.test(v)) return [`${what} must start with ~/ or /Volumes/`];
  if (v.split("/").includes("..")) return [`${what} cannot go up with ..`];
  return [];
}

/** Problems of the value given to one input (empty = acceptable). Never repeats the value. */
export function inputProblems(input: Input, value: unknown): string[] {
  const absent = value === undefined || value === null || value === "";
  if (absent) return input.required === false ? [] : [`${input.id} is required`];
  const what = input.id;
  switch (input.kind) {
    case "secret": {
      // Only its length is looked at: the core never reads a secret.
      if (typeof value !== "string") return [`${what} must be text`];
      return value.length > SECRET_MAX ? [`${what} is longer than ${SECRET_MAX} characters`] : [];
    }
    case "text": return textProblems(value, input, what);
    case "choice": {
      const ids = (input.choices ?? []).filter(c => !c.soon).map(c => c.id);
      return typeof value === "string" && ids.includes(value) ? [] : [`${what} must be one of ${ids.join(", ")}`];
    }
    case "email":
      return typeof value === "string" && value.length <= EMAIL_MAX && EMAIL.test(value) && !CONTROL.test(value) ? [] : [`${what} is not an e-mail address`];
    case "path": return pathProblems(value, what);
    case "time": return typeof value === "string" && TIME.test(value) ? [] : [`${what} is not a time (HH:MM)`];
    case "number": {
      if (typeof value !== "number" || !Number.isFinite(value)) return [`${what} must be a number`];
      if (input.min !== undefined && value < input.min) return [`${what} must be at least ${input.min}`];
      if (input.max !== undefined && value > input.max) return [`${what} must be at most ${input.max}`];
      return [];
    }
    case "boolean": return typeof value === "boolean" ? [] : [`${what} must be true or false`];
  }
  return [`${what}: unknown kind`];
}

/** Problems of one value given to one parameter of an executor (after references are resolved). */
function paramValueProblems(k: string, s: ParamSpec, v: unknown): string[] {
  const kind = paramKind(s), values = paramValues(s);
  // A secret never travels in args: it reaches the program on its own path.
  if (kind === "secret") return [`${k} is a secret: it is never given in args`];
  if (values) return typeof v === "string" && values.includes(v) ? [] : [`${k} must be one of ${values.join(", ")}`];
  const o = s as Exclude<ParamSpec, readonly string[]>;
  // A text a person wrote for a program (`prose`, the request of project.run) may be as long as its row says, up to
  // PROSE_CAP; any other text argument stays within TEXT_CAP.
  if (kind === "text") return textProblems(v, o, k, o.prose ? PROSE_CAP : TEXT_CAP);
  if (kind === "email") return typeof v === "string" && v.length <= EMAIL_MAX && EMAIL.test(v) ? [] : [`${k} is not an e-mail address`];
  if (kind === "path") return pathProblems(v, k);
  if (kind === "time") return typeof v === "string" && TIME.test(v) ? [] : [`${k} is not a time (HH:MM)`];
  if (kind === "number") {
    if (typeof v !== "number" || !Number.isFinite(v)) return [`${k} must be a number`];
    if (o.min !== undefined && v < o.min) return [`${k} must be at least ${o.min}`];
    if (o.max !== undefined && v > o.max) return [`${k} must be at most ${o.max}`];
    return [];
  }
  if (kind === "boolean") return typeof v === "boolean" ? [] : [`${k} must be true or false`];
  return [`${k}: unknown kind`];
}

/**
 * Problems of the arguments given to an executor (its declared `args`; none when it declares no list). References
 * (`{input}`, `{answer}`) are accepted here as placeholders: `checkGame` checks them against the step's inputs, and
 * the server gets plain values from `resolveArgs`. A string that looks like a credential is refused everywhere.
 */
export function paramProblems(id: string, args: Record<string, unknown> | undefined): string[] {
  const p: string[] = [];
  const spec = EXECUTORS.find(e => e.id === id)?.args;
  const prose = (k: string) => { const s = spec?.[k]; return !!s && !Array.isArray(s) && (s as { prose?: boolean }).prose === true; };
  for (const [k, v] of Object.entries(args ?? {})) if (prose(k) ? looksCredential(v) : looksSecret(v)) p.push(`${k} looks like a secret: secrets never travel in args`);
  if (!spec) return p;
  for (const [k, v] of Object.entries(args ?? {})) {
    if (!Object.hasOwn(spec, k)) { p.push(`unknown argument ${k}`); continue; }
    if (isInputRef(v) || isAnswerRef(v)) continue;
    p.push(...paramValueProblems(k, spec[k], v));
  }
  for (const [k, s] of Object.entries(spec)) {
    if (paramRequired(s) && paramKind(s) !== "secret" && !Object.hasOwn(args ?? {}, k)) p.push(`${k} is required`);
  }
  return p;
}

/**
 * The answer a reference ("answers.<key>") names. Save.answers keeps an answer under its whole key, as a choice step's
 * `saves` writes it ("answers.brief.time"); a key written without the prefix ("brief.time") is read too.
 */
export function answerOf(answers: Record<string, string>, ref: string): string | undefined {
  if (!ANSWER_REF.test(ref)) return undefined;
  const short = ref.slice("answers.".length);
  return Object.hasOwn(answers, ref) ? answers[ref] : Object.hasOwn(answers, short) ? answers[short] : undefined;
}

/** The value an input starts with: its `from` answer if given, else its default. Never for a secret. */
export function prefill(input: Input, answers: Record<string, string> = {}): string | number | boolean | undefined {
  if (input.kind === "secret") return undefined;
  if (input.from) {
    const a = answerOf(answers, input.from);
    if (a !== undefined) return a;
  }
  return input.default;
}

export interface Resolved {
  /** Plain values for `POST /api/runs/plan`: never a secret. */
  args: Record<string, string | number | boolean>;
  /** The secret inputs the agreement must carry (`POST /api/runs/run`, body `secrets`). */
  secretIds: string[];
  /** Which parameter each secret input feeds (parameter → input id). */
  secretParams: Record<string, string>;
  /** Values to keep in Save.answers (inputs with `saves`): key without "answers." → value. Never a secret. */
  saves: Record<string, string>;
  problems: string[];
}

/**
 * Replaces the references of a step's `run.args` (for this system) by the values typed in its form (`values`, by
 * input id) and the answers already given. A secret input is never read and never put in `args`.
 */
export function resolveArgs(step: Pick<Step, "run" | "inputs">, os: OS, values: Record<string, unknown>, answers: Record<string, string> = {}): Resolved {
  const out: Resolved = { args: {}, secretIds: [], secretParams: {}, saves: {}, problems: [] };
  const spec = pick(step.run ?? null, os);
  if (!spec) { out.problems.push(isPerOSTable(step.run) ? `nothing to run on ${os}` : "nothing to run"); return out; }
  const inputs = new Map((step.inputs ?? []).map(i => [i.id, i]));
  for (const i of inputs.values()) {
    if (i.kind === "secret") continue;
    const v = values[i.id] ?? prefill(i, answers);
    out.problems.push(...inputProblems(i, v));
    if (i.saves && ANSWER_REF.test(i.saves) && v !== undefined && v !== "") out.saves[i.saves.slice("answers.".length)] = String(v);
  }
  for (const [k, v] of Object.entries(spec.args ?? {})) {
    if (isInputRef(v)) {
      const i = inputs.get(v.input);
      if (!i) { out.problems.push(`${k}: unknown input ${v.input}`); continue; }
      if (i.kind === "secret") { out.secretIds.push(i.id); out.secretParams[k] = i.id; continue; }
      const val = values[i.id] ?? prefill(i, answers);
      if (val !== undefined && val !== "") out.args[k] = val as string | number | boolean;
    } else if (isAnswerRef(v)) {
      const a = answerOf(answers, v.answer);
      if (a === undefined) out.problems.push(`${k}: no answer yet`);
      else out.args[k] = a;
    } else out.args[k] = v as string | number | boolean;
  }
  out.problems.push(...paramProblems(spec.do, out.args));
  return out;
}
