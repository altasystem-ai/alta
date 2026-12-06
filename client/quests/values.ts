// The values of a step that asks before it acts (alta.game/0.3 `Step.inputs`), for an action run in one click
// (./click.ts): what it starts with, and the plain values sent with it. The form a player fills is the library's
// (<alta-values-form>, in the quest panel). A secret is never here: it lives only in its own field (AGENTS.md §2).

import { prefill, type Input } from "../../core/runs/inputs";

export type Value = string | number | boolean | undefined;
export type Values = Record<string, Value>;

/** What the values start with: an answer already given (`from`), else the default; a secret is left out, always. */
export function startValues(inputs: Input[], answers: Record<string, string>): Values {
  const out: Values = {};
  for (const i of inputs) {
    if (i.kind === "secret") continue;
    let v = prefill(i, answers);
    if (i.kind === "number" && typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) v = Number(v);
    if (i.kind === "boolean" && typeof v === "string") v = v === "true";
    if (i.kind === "boolean" && v === undefined) v = false;
    out[i.id] = v;
  }
  return out;
}

/** The plain values for the plan: never a secret, never an empty field. */
export function planValues(inputs: Input[], values: Values): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const i of inputs) {
    if (i.kind === "secret") continue;
    const v = values[i.id];
    if (v !== undefined && v !== "") out[i.id] = v;
  }
  return out;
}
