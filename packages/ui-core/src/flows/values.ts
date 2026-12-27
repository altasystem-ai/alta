// The values flow: what the owner chooses before a step acts (a quest step's `inputs`, a chart's `values`). Ported
// from the game's first quest card (`startValues`, `planValues`, the problem sentences). The rules are the core's own
// (core/runs/inputs.ts, the same the server and `alta lint` apply); here a problem becomes a string key with its
// numbers, never with the value. A secret input is not a value: it is drawn by <alta-secret-field> and never enters
// this flow.
import { NOT_PROBLEM, inputProblems, looksSecret, prefill, type Input } from "../../../../core/runs/inputs";
import type { Text, ValueSpec } from "../model";
import type { StringKey } from "../strings/en";

export type Value = string | number | boolean | undefined;
export type Values = Record<string, Value>;
/** A field of the form, as the flow sees it: a quest input, or a chart value with its id. */
export type FieldSpec = Input | (ValueSpec & { id: string });

export const VALUES_STATES = ["pristine", "editing", "invalid", "valid", "submitting", "submitted"] as const;
export type ValuesState = (typeof VALUES_STATES)[number];
export const FIELD_STATES = ["empty", "filled", "invalid", "prefilled"] as const;
export type FieldState = (typeof FIELD_STATES)[number];

/** A chart's `values` map as the fields of a form, in file order. */
export function fieldsOf(schema: FieldSpec[] | Record<string, ValueSpec>): FieldSpec[] {
  return Array.isArray(schema) ? schema : Object.entries(schema).map(([id, v]) => ({ id, ...v }));
}
const asInput = (f: FieldSpec): Input => f as Input;

/** Whether a field is shown: a chart value's `when` holds (`{ value, is }`), else always. */
export function shownField(f: FieldSpec, values: Values): boolean {
  const w = (f as ValueSpec).when;
  if (!w) return true;
  return w.is.some(x => x === values[w.value]);
}

/** What the form starts with: an answer already given (`from`), else the default; a secret starts empty, always. */
export function startValues(fields: FieldSpec[], answers: Record<string, string> = {}): { values: Values; prefilled: Set<string> } {
  const values: Values = {}, prefilled = new Set<string>();
  for (const f of fields) {
    if (f.kind === "secret") continue;
    let v = prefill(asInput(f), answers);
    if (f.kind === "number" && typeof v === "string" && v.trim() && Number.isFinite(Number(v))) v = Number(v);
    if (f.kind === "boolean" && typeof v === "string") v = v === "true";
    if (v !== undefined) { values[f.id] = v; if ((f as { from?: string }).from && answers && v !== f.default) prefilled.add(f.id); }
  }
  return { values, prefilled };
}

/** The values a plan is asked with: only the shown, non-secret fields that hold something. */
export function planValues(fields: FieldSpec[], values: Values): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const f of fields) {
    if (f.kind === "secret" || !shownField(f, values)) continue;
    // A switch never touched is a no (as the field says it), and the server is told so.
    const v = f.kind === "boolean" && values[f.id] === undefined ? false : values[f.id];
    // A value that looks like a credential is refused in its field and never leaves it.
    if (v !== undefined && v !== "" && !looksSecret(v)) out[f.id] = v;
  }
  return out;
}

/** `text`: the step's own sentence (a text field's `not.why`), said instead of the key when given. */
export interface Problem { key: StringKey; vars?: Record<string, string | number>; text?: Text }

/** The one problem of a value, as a sentence key with its numbers (never the value), or null. */
export function fieldProblem(f: FieldSpec, value: Value): Problem | null {
  if (f.kind === "secret") return null;
  // A switch never touched is a no.
  if (f.kind === "boolean" && value === undefined) value = false;
  // A credential in a plain field is refused first: it would be kept and shown.
  if (looksSecret(value)) return { key: "values.problem.secretLike" };
  const input = { ...asInput(f), required: f.required !== false } as Input;
  const raw = inputProblems(input, value)[0];
  if (!raw) return null;
  return sayProblem(raw, f);
}

/** The core's problem sentence (English, for logs) as a key of the library. */
export function sayProblem(raw: string, f?: FieldSpec): Problem {
  const n = (re: RegExp) => Number(re.exec(raw)?.[1]);
  if (/is required|is empty$/.test(raw)) return { key: "values.problem.required" };
  if (/is longer than (\d+)/.test(raw)) return { key: "values.problem.tooLong", vars: { max: n(/longer than (\d+)/) } };
  if (/is shorter than (\d+)/.test(raw)) return { key: "values.problem.tooShort", vars: { min: n(/shorter than (\d+)/) } };
  if (/expected form/.test(raw)) return { key: "values.problem.pattern" };
  if (/e-mail/.test(raw)) return { key: "values.problem.email" };
  if (/is not a time/.test(raw)) return { key: "values.problem.time" };
  if (/must be a number/.test(raw)) return { key: "values.problem.number" };
  if (/at least (-?[\d.]+)/.test(raw)) return { key: "values.problem.min", vars: { min: n(/at least (-?[\d.]+)/) } };
  if (/at most (-?[\d.]+)/.test(raw)) return { key: "values.problem.max", vars: { max: n(/at most (-?[\d.]+)/) } };
  if (/cannot go up/.test(raw)) return { key: "values.problem.pathUp" };
  if (/must start with ~\//.test(raw) || /not a path/.test(raw)) return { key: "values.problem.path" };
  if (/must be one of/.test(raw)) return { key: "values.problem.choice" };
  const not = (f as (FieldSpec & { not?: { why?: Text } }) | undefined)?.not;
  if (raw.endsWith(NOT_PROBLEM) && not?.why) return { key: "values.problem.other", text: not.why };
  return { key: "values.problem.other" };
}

/** Every shown field's problem, by id. */
export function formProblems(fields: FieldSpec[], values: Values): Record<string, Problem> {
  const out: Record<string, Problem> = {};
  for (const f of fields) {
    if (!shownField(f, values)) continue;
    const p = fieldProblem(f, values[f.id]);
    if (p) out[f.id] = p;
  }
  return out;
}

/** The state word of one field. */
export function fieldState(f: FieldSpec, value: Value, o: { shownError: boolean; prefilled: boolean }): FieldState {
  if (o.shownError && fieldProblem(f, value)) return "invalid";
  if (value === undefined || value === "") return "empty";
  return o.prefilled ? "prefilled" : "filled";
}

/** The state word of the form. */
export function formState(fields: FieldSpec[], values: Values, o: { touched: boolean; tried: boolean; submitting?: boolean; submitted?: boolean }): ValuesState {
  if (o.submitted) return "submitted";
  if (o.submitting) return "submitting";
  const bad = Object.keys(formProblems(fields, values)).length > 0;
  if (!o.touched && !o.tried) return bad ? "pristine" : "valid";
  if (bad) return o.tried ? "invalid" : "editing";
  return "valid";
}
