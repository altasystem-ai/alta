// Values of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §4): what the owner chooses at install, how a value is
// used elsewhere ("$<id>" as the whole string of a field) and the one-value conditions (`when`). Pure.
//
// A value is never a secret. There is no interpolation inside a string, no expression, no default operator, no loop.

import type { Text } from "../steps/text";
import type { Choice } from "../steps/step";
import { inputProblems, looksSecret, safePattern, type InputKind, type PlainInput } from "../runs/inputs";
import { paramKind, paramValues, type ParamSpec } from "../runs/executors";
import { needRefOf, provider, providerWord, type NeedOf } from "./needs";

export const VALUE_KINDS = ["text", "choice", "email", "path", "time", "number", "boolean"] as const;
export type ValueKind = (typeof VALUE_KINDS)[number];
export const VALUE_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** Keys of the engine's answers file a value may be prefilled from (`from: "answers.<key>"`). */
export const ANSWER_KEYS = ["slug", "language", "timezone", "display_name", "channel", "embeddings", "default_model"] as const;
/** Keys of the owner profile (`from: "owner.<key>"`): `mind` and `channel` are the owner's default provider of each need kind. */
export const OWNER_KEYS = ["slug", "display_name", "language", "timezone", "mind", "channel"] as const;
/** What a `suggest` may read of the computer (`computer.<key>`): the name of the account that is open on it. */
export const COMPUTER_KEYS = ["first_name", "full_name"] as const;

export interface Value {
  kind: ValueKind;
  label: Text;
  hint?: Text;
  required?: boolean;
  default?: string | number | boolean;
  /** Where the answer is read with no question, the first that has one: `answers.<key>`, `owner.<key>`, or
   * `values.<id>`, another value of the chart, made to fit this one (a short name from a full name, RFC 0018). */
  from?: string | string[];
  /** What the field starts with, the first that has an answer: `computer.<key>`, `answers.<key>` or `owner.<key>`. Still asked. */
  suggest?: string | string[];
  /** Names of this machine proposed under the field (RFC 0060): the folders of a tablet, named or the answer of a choice ("$target"); its agents. */
  ideas?: { folders: string } | { agents: true };
  min?: number; max?: number; pattern?: string;
  choices?: Choice[];
  /** Asked and kept only while another value has one of these answers (RFC 0058): the voice, once an audio is wanted.
   *  Else the chart runs as if it did not declare this value. */
  when?: { value: string; is: (string | boolean)[] };
}

/**
 * Values shown together (RFC 0055): one screen when the chart is added (`ask`), one block of the chart's page, changed
 * in one go; `advanced`: a block kept apart, closed.
 */
export interface ValueGroup { id: string; title: Text; lead?: Text; values: string[]; ask?: true; advanced?: true }
export const MAX_GROUPS = 12;
/** The tablets whose folders `ideas.folders` proposes. */
export const TABLETS = ["remarkable", "ipad"] as const;

/** Problems of a value's `ideas`, against the chart's values. */
export function ideasProblems(v: Value, values: Record<string, Value>): string[] {
  const x = v.ideas as { folders?: unknown } | undefined, tablets: readonly string[] = TABLETS;
  if (x && typeof x === "object" && (x as { agents?: unknown }).agents === true && Object.keys(x).length === 1) return v.kind === "text" ? [] : ["only a text value has ideas"];
  if (!x || typeof x !== "object" || typeof x.folders !== "string" || Object.keys(x).some(k => k !== "folders")) return [`ideas is { "agents": true } or { "folders": "${tablets.join('" or "')}" }, or the choice value that names one ("$<id>")`];
  if (v.kind !== "text") return ["only a text value has ideas"];
  const on = refOf(x.folders);
  if (on === undefined) return tablets.includes(x.folders) ? [] : [`no folders are read on ${x.folders}: ${tablets.join(", ")}`];
  return values[on]?.kind === "choice" && (values[on].choices ?? []).some(c => tablets.includes(c.id)) ? [] : [`$${on} is not a choice of this chart that names a tablet (${tablets.join(", ")})`];
}

/** Problems of a chart's `groups`, against its values. */
export function groupProblems(groups: unknown, values: Record<string, Value>): { field: string; msg: string }[] {
  const out: { field: string; msg: string }[] = [];
  if (!Array.isArray(groups) || !groups.length || groups.length > MAX_GROUPS) return [{ field: "groups", msg: `a list of 1 to ${MAX_GROUPS} groups` }];
  const ids = new Set<string>(), inOne = new Set<string>();
  groups.forEach((g: Partial<ValueGroup> | null, i) => {
    const at = `groups[${i}]`, say = (msg: string, f = "") => out.push({ field: `${at}${f}`, msg });
    if (!g || typeof g !== "object") { say("a group is { id, title, values }"); return; }
    if (typeof g.id !== "string" || !VALUE_ID.test(g.id) || ids.has(g.id) || Object.hasOwn(values, g.id)) say("an id of lower-case letters, digits and dashes, used by no other group nor by a value", ".id");
    ids.add(String(g.id));
    for (const k of ["title", "lead"] as const) if ((k === "title" || g.lead !== undefined) && !(g[k] && typeof g[k] === "object" && g[k]!.en && g[k]!.fr)) say("a text in English and French", `.${k}`);
    for (const k of ["ask", "advanced"] as const) if (g[k] !== undefined && g[k] !== true) say("true, or leave it out", `.${k}`);
    if (g.ask && g.advanced) say("a group kept apart is not asked: ask or advanced, not both", ".advanced");
    if (!Array.isArray(g.values) || !g.values.length) { say("at least one value of this chart", ".values"); return; }
    g.values.forEach((v, j) => {
      const x = `.values[${j}]`;
      if (typeof v !== "string" || !Object.hasOwn(values, v)) say(`${String(v)} is not a value of this chart`, x);
      else if (inOne.has(v)) say(`${v} is in a group already`, x);
      else {
        inOne.add(v);
        const on = values[v].when?.value;
        if (g.ask && on !== undefined && g.values!.includes(on) && g.values!.indexOf(on) > j) say(`${on}, which asks for it, comes first`, x);
      }
    });
  });
  return out;
}

/**
 * A condition on one value, or on the provider a need is bound to (without `is`: bound to any provider, an optional
 * need not left out): absent, always.
 */
export type When = { value: string; is: (string | boolean)[] } | { need: string; is?: string[] };
/** The key of a need's binding in the chosen values ("need:mind" → "claude"). */
export const needKey = (id: string) => `need:${id}`;

const REF = /^\$([a-z][a-z0-9-]{0,31})$/;
/** The value id of a reference ("$hour" → "hour"), or undefined when the string is not one. */
export const refOf = (v: unknown): string | undefined => (typeof v === "string" ? REF.exec(v)?.[1] : undefined);
export const isRef = (v: unknown) => refOf(v) !== undefined;

/** The sources a value is read from, in order. */
export const fromsOf = (v: Value | undefined): string[] => (v?.from === undefined ? [] : Array.isArray(v.from) ? v.from : [v.from]);
/** The value id a source names ("values.display-name" → "display-name"), or undefined. */
export const valueSource = (f: unknown): string | undefined => (typeof f === "string" ? /^values\.([a-z][a-z0-9-]{0,31})$/.exec(f)?.[1] : undefined);

/**
 * A text made to fit a value's rules, for a value read from another one: as it is, else its first word, else all of
 * it, in plain lowercase letters and digits, else the same with a 1 (a reserved word), else `owner`. Undefined when
 * none of them fits.
 */
export function fitted(id: string, v: Value, text: unknown): string | undefined {
  if (typeof text !== "string" || !text.trim()) return undefined;
  const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^[0-9]+/, "").slice(0, Math.min(v.max ?? 32, 32));
  const word = plain(text.trim().split(/\s+/)[0]), all = plain(text);
  return [text.trim(), ...(word.length > 1 ? [word] : []), all, `${(word || all).slice(0, 31)}1`, "owner"].find(x => x !== "" && x !== "1" && !inputProblems(valueInput(id, v) as never, x).length);
}

/** The value as the input of a step (so a default is checked by the same rules as an owner's answer). */
export function valueInput(id: string, v: Value): PlainInput {
  return { id, kind: v.kind, label: v.label, ...(v.hint ? { hint: v.hint } : {}), ...(v.required === false ? { required: false } : {}),
    ...(v.min !== undefined ? { min: v.min } : {}), ...(v.max !== undefined ? { max: v.max } : {}), ...(v.pattern ? { pattern: v.pattern } : {}),
    ...(v.choices ? { choices: v.choices } : {}) } as PlainInput;
}

const SOURCE = /^(answers|owner|computer)\.([a-z_]+)$/;
/** What a source reads here, when it passes the value's rules. */
function readSource(id: string, v: Value, source: string, src: ValueSources): unknown {
  const m = SOURCE.exec(String(source));
  const x = m ? src[m[1] as keyof ValueSources]?.[m[2]] : undefined;
  return x !== undefined && x !== null && x !== "" && typeof x !== "object" && !inputProblems(valueInput(id, v) as never, x).length ? x : undefined;
}

/** The sources a value's field is filled from, in order. */
export const suggestsOf = (v: Value | undefined): string[] => (v?.suggest === undefined ? [] : Array.isArray(v.suggest) ? v.suggest : [v.suggest]);
/** What the field of a value starts with on this machine: the first `suggest` that has an answer and passes the value's rules. */
export function suggested(id: string, v: Value, src: ValueSources = {}): unknown {
  for (const s of suggestsOf(v)) { const x = readSource(id, v, s, src); if (x !== undefined) return x; }
  return undefined;
}

/** Problems of one value declaration, each "values.<id>…: message (rule)". */
export function valueProblems(id: string, v: Value): { rule: string; field: string; msg: string }[] {
  const at = `values.${id}`;
  const out: { rule: string; field: string; msg: string }[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  if (!VALUE_ID.test(id)) say("chart.value-kind", at, "a value id is 1 to 32 lower-case letters, digits and dashes, starting with a letter");
  if (!v || typeof v !== "object") { say("chart.value-kind", at, "a value is an object"); return out; }
  if ((v.kind as string) === "secret") { say("chart.value-kind", `${at}.kind`, "a value is never a secret: a secret is typed in the step that needs it"); return out; }
  if (!(VALUE_KINDS as readonly string[]).includes(v.kind)) { say("chart.value-kind", `${at}.kind`, `unknown kind ${String(v.kind)} (${VALUE_KINDS.join(", ")})`); return out; }
  if (!v.label || typeof v.label !== "object" || !v.label.en || !v.label.fr) say("chart.texts", `${at}.label`, "a label in English and French");
  const froms = fromsOf(v);
  if (Array.isArray(v.from) && !v.from.length) say("chart.value-from", `${at}.from`, "a source, or a list of them");
  for (const f of froms) {
    if (valueSource(f) !== undefined) continue;
    const m = /^(answers|owner)\.([a-z_]+)$/.exec(String(f));
    const keys: readonly string[] = m?.[1] === "answers" ? ANSWER_KEYS : OWNER_KEYS;
    if (!m || !keys.includes(m[2])) say("chart.value-from", `${at}.from`, `from names answers.<${ANSWER_KEYS.join("|")}>, owner.<${OWNER_KEYS.join("|")}> or values.<id>`);
  }
  if (froms.some(f => valueSource(f) !== undefined) && v.kind !== "text") say("chart.value-from", `${at}.from`, "only a text value is made from another value");
  if (Array.isArray(v.suggest) && !v.suggest.length) say("chart.value-suggest", `${at}.suggest`, "a source, or a list of them");
  for (const s of suggestsOf(v)) {
    const m = SOURCE.exec(String(s));
    const keys: readonly string[] = m?.[1] === "answers" ? ANSWER_KEYS : m?.[1] === "owner" ? OWNER_KEYS : COMPUTER_KEYS;
    if (!m || !keys.includes(m[2])) say("chart.value-suggest", `${at}.suggest`, `suggest names computer.<${COMPUTER_KEYS.join("|")}>, answers.<${ANSWER_KEYS.join("|")}> or owner.<${OWNER_KEYS.join("|")}>`);
  }
  if (v.suggest !== undefined && v.kind !== "text") say("chart.value-suggest", `${at}.suggest`, "only a text value has a suggestion");
  if (v.suggest !== undefined && v.default !== undefined) say("chart.value-suggest", `${at}.suggest`, "a value with a default is never asked: keep the default or the suggestion");
  if (v.pattern !== undefined && (typeof v.pattern !== "string" || v.pattern.length > 200 || !v.pattern.startsWith("^") || !v.pattern.endsWith("$") || !safePattern(v.pattern))) say("chart.value-kind", `${at}.pattern`, "an anchored pattern (^…$), 200 characters at most");
  if (v.kind === "choice" && (!Array.isArray(v.choices) || !v.choices.length)) say("chart.value-kind", `${at}.choices`, "a choice value lists its choices");
  if (v.kind !== "choice" && v.choices !== undefined) say("chart.value-kind", `${at}.choices`, "only a choice value has choices");
  if (v.default !== undefined) {
    if (looksSecret(v.default)) say("chart.value-secret", `${at}.default`, "the default looks like a secret: a value is never a secret");
    else {
      // An empty text default of an optional value means "nothing chosen".
      const empty = v.default === "" && v.required === false;
      if (!empty) for (const x of inputProblems(valueInput(id, v), v.default)) say("chart.value-default", `${at}.default`, x);
    }
  }
  return out;
}

/** Does a value of this declaration fit an executor's parameter? A closed list takes a choice inside it. */
export function valueFits(v: Value, spec: ParamSpec): boolean {
  const pk: InputKind = paramKind(spec), vs = paramValues(spec);
  if (pk === "secret") return false;
  if (vs) return v.kind === "choice" && !!v.choices?.length && v.choices.every(c => vs.includes(c.id));
  return pk === v.kind || (pk === "text" && (v.kind === "choice" || v.kind === "email" || v.kind === "path" || v.kind === "time"));
}

/** Problems of a `when` against the chart's values. */
export function whenProblems(at: string, w: unknown, values: Record<string, Value>, needs: Record<string, NeedOf> = {}): string[] {
  const n = w as { need?: unknown; is?: unknown };
  if (n && typeof n === "object" && "need" in n) {
    if (typeof n.need !== "string" || (n.is !== undefined && (!Array.isArray(n.is) || !n.is.length)) || Object.keys(n).some(k => k !== "need" && k !== "is")) return [`${at}: when is { "need": "<id>" } (bound), or { "need": "<id>", "is": [ "<provider>", … ] }`];
    const need = needs[n.need];
    if (!need) return [`${at}: when names an unknown need ${n.need}`];
    if (n.is === undefined) return [];
    return (n.is as unknown[]).filter(x => provider(x)?.kind !== need.kind).map(x => `${at}: when: ${String(x)} is not a provider of a ${need.kind}`);
  }
  const o = w as { value: string; is: (string | boolean)[] };
  if (!o || typeof o !== "object" || typeof o.value !== "string" || !Array.isArray(o.is) || !o.is.length) return [`${at}: when is { "value": "<id>", "is": [ … ] }, or { "need": "<id>", "is": [ … ] }`];
  if (Object.keys(o).some(k => k !== "value" && k !== "is")) return [`${at}: when has only value and is (no and, or, not)`];
  const v = values[o.value];
  if (!v) return [`${at}: when names an unknown value ${o.value}`];
  if (v.kind === "choice") {
    const ids = new Set((v.choices ?? []).map(c => c.id));
    return o.is.filter(x => !ids.has(String(x))).map(x => `${at}: when: ${o.value} has no choice ${String(x)}`);
  }
  if (v.kind === "boolean") return o.is.some(x => typeof x !== "boolean") ? [`${at}: when on a boolean value lists true or false`] : [];
  return [`${at}: when names ${o.value}, a ${v.kind} value: only a choice or a boolean value can be tested`];
}

/** Does a condition hold for the chosen values? Absent: always. */
export function holds(w: When | undefined, chosen: Record<string, unknown>): boolean {
  // A malformed one is the lint's to say (whenProblems): it hides nothing.
  if (!w || typeof w !== "object") return true;
  const v = "need" in w ? chosen[needKey(w.need)] : chosen[w.value];
  if (!w.is) return provider(v) !== undefined;
  return w.is.some(x => x === v || String(x) === String(v));
}

/** Is this value one the chart uses with these answers (its `when`)? `chosen`: the answers, defaults filled. */
export const valueUsed = (v: Value | undefined, chosen: Record<string, unknown>): boolean => !v?.when || holds(v.when, chosen);
/** The answers without those of the values another answer leaves out (`when`). `filled`: the same with the defaults. */
function used(values: Record<string, Value> | undefined, answers: Record<string, unknown>, filled: Record<string, unknown> = withDefaults(values, answers)): Record<string, unknown> {
  return Object.fromEntries(Object.entries(answers).filter(([id]) => valueUsed(values?.[id], filled)));
}

/** The chosen values with each value's default where nothing was chosen; a value another answer leaves out (`when`) has none. */
export function withDefaults(values: Record<string, Value> | undefined, chosen: Record<string, unknown> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  // The providers the needs are bound to ("need:<id>") go along.
  for (const [k, v] of Object.entries(chosen)) if (k.startsWith("need:")) out[k] = v;
  for (const [id, v] of Object.entries(values ?? {})) {
    if (Object.hasOwn(chosen, id)) out[id] = chosen[id];
    else if (v.default !== undefined) out[id] = v.default;
    else if (v.kind === "choice") out[id] = (v.choices ?? []).find(c => c.recommended)?.id;
  }
  // The value a `when` names has none itself (chart.when), so one pass is enough.
  for (const [id, v] of Object.entries(values ?? {})) if (v.when && !holds(v.when, out)) delete out[id];
  return out;
}

/**
 * The values of a new revision of a chart already added: `withDefaults`, and an optional value never answered is kept
 * empty, as when its step is left out. Changing one setting, or an update, asks nothing the add went without.
 */
export function revisedValues(values: Record<string, Value> | undefined, chosen: Record<string, unknown> = {}): Record<string, unknown> {
  const out = withDefaults(values, chosen);
  for (const [id, v] of Object.entries(values ?? {})) if (v.required === false && out[id] === undefined && valueUsed(v, out)) out[id] = "";
  return out;
}

/**
 * An argument table with every "$<id>" replaced by the chosen value, and every "need:<id>" by the engine's word of the
 * provider that need is bound to (claude, codex, local, telegram, none); undefined when nothing was chosen.
 */
export function resolveRefs<T extends Record<string, unknown>>(args: T | undefined, chosen: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(args ?? {})) {
    const r = refOf(v), n = needRefOf(v);
    out[k] = n !== undefined ? providerWord(chosen[needKey(n)]) : r === undefined ? v : chosen[r];
  }
  return out;
}

/** What `from` reads: the engine's answers file (`answers.<key>`) and the owner profile (`owner.<key>`); `suggest` reads the
 *  computer too (`computer.<key>`). */
export interface ValueSources { answers?: Record<string, unknown>; owner?: Record<string, unknown>; computer?: Record<string, unknown> }

/**
 * The values answered without a question on this machine: each value whose `from` names an answer that is there and
 * passes the value's rules, else its `default` (RFC 0003 §2, alta-chart §4: written at the consent, shown with
 * "change"). Never a secret (a value never is one).
 */
export function prefilled(values: Record<string, Value> | undefined, src: ValueSources = {}, given: Record<string, unknown> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const later: [string, Value, string][] = [];
  for (const [id, v] of Object.entries(values ?? {})) {
    let found = false;
    for (const f of fromsOf(v)) {
      const x = String(f).startsWith("computer.") ? undefined : readSource(id, v, f, src);
      if (x !== undefined) { out[id] = x; found = true; break; }
    }
    if (found) continue;
    const other = fromsOf(v).map(valueSource).find(x => x !== undefined);
    if (other) later.push([id, v, other]);
    // Else its `default`: the chart's own answer, taken at the consent and shown with "change" (an optional value's
    // empty default included). Only a value with no default and nothing to read is asked.
    if (v?.default === undefined) continue;
    if (v.default === "" ? v.required === false : !inputProblems(valueInput(id, v) as never, v.default).length) out[id] = v.default;
  }
  // Made from another value, once that one is answered (here or by the owner).
  for (const [id, v, other] of later) { const x = fitted(id, v, given[other] ?? out[other]); if (x !== undefined) out[id] = x; }
  return used(values, out, withDefaults(values, { ...out, ...given }));
}

/**
 * The chart's values after one answer: the values made from it (`from: "values.<id>"`) are made with it, or again when
 * they still are what the answer before had made. One the owner answered on its own stays; one this answer leaves out
 * (`when`) goes.
 */
export function afterAnswer(values: Record<string, Value> | undefined, before: Record<string, unknown>, id: string, answer: unknown): Record<string, unknown> {
  const out = { ...before, [id]: answer };
  for (const [k, v] of Object.entries(values ?? {})) {
    if (k === id || !fromsOf(v).some(f => valueSource(f) === id)) continue;
    const now = before[k];
    if (now !== undefined && now !== "" && now !== fitted(k, v, before[id])) continue;
    const x = fitted(k, v, answer);
    if (x !== undefined) out[k] = x;
  }
  return used(values, out);
}

/** Problems of one answer to one value of a chart (a value step, the check `chart { id, value }`); never echoes it. */
export function answerProblems(values: Record<string, Value> | undefined, id: string, x: unknown): string[] {
  const v = values?.[id];
  if (!v || !Object.hasOwn(values!, id)) return [`${id}: not a value of this chart`];
  // A boolean value answered by its choice step arrives as "true" or "false".
  const answer = v.kind === "boolean" && (x === "true" || x === "false") ? x === "true" : x;
  if (answer === undefined || answer === null || answer === "") return v.required === false || v.kind === "boolean" ? [] : [`${id}: a value is needed`];
  return inputProblems(valueInput(id, v) as never, answer).map(m => `${id}: ${m}`);
}

/**
 * Problems of the owner's values given at install (the release's `values`): every id known, every value as its input
 * would take it, every required value there (after defaults). Never echoes a value back.
 */
export function chosenProblems(values: Record<string, Value> | undefined, chosen: Record<string, unknown>): string[] {
  const defs = values ?? {}, p: string[] = [];
  for (const k of Object.keys(chosen ?? {})) if (!Object.hasOwn(defs, k) && !k.startsWith("need:")) p.push(`${k}: not a value of this chart`);
  const all = withDefaults(defs, chosen);
  for (const [id, v] of Object.entries(defs)) {
    if (!valueUsed(v, all)) continue;
    if (all[id] === undefined || all[id] === "") { if (v.required !== false && v.kind !== "boolean") p.push(`${id}: a value is needed`); continue; }
    for (const x of inputProblems(valueInput(id, v) as never, all[id])) p.push(`${id}: ${x}`);
  }
  return p;
}
