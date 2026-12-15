// The generated steps of a chart's install plan a quest may give words to (RFC 0003 §4): read by a quest's `from`
// (core/quests/from.ts), a guide's `only` (core/onboarding/) and the game's words of a chart (core/world/extension.ts).

import type { Chart } from "../charts/chart";
import { needsOf, PROVIDERS, candidates } from "../charts/needs";
import { installPlan } from "../charts/plan";
import { refOf, type Value } from "../charts/values";
import type { QuestFrom } from "./standard";

const list = (f: QuestFrom, k: "parts" | "signins" | "needs" | "values"): string[] => (Array.isArray(f[k]) ? f[k]!.filter(x => typeof x === "string") : []);

/** The generated step ids a `from` may give words to, on some machine (RFC 0003 §4), and the choice and input ids each takes. */
export function renderable(chart: Chart, f: QuestFrom, consent: boolean): Map<string, { choices?: Set<string>; inputs?: Set<string> } | null> {
  const out = new Map<string, { choices?: Set<string>; inputs?: Set<string> } | null>();
  const needs = needsOf(chart);
  const values = (chart.values ?? {}) as Record<string, Value>;
  const main = chart.kind === "system" ? chart.main : undefined;
  const mainRef = refOf(main?.name);
  // The steps of this machine-free rendering give the choices and inputs of the other generated steps.
  const plain = installPlan(chart, {}).install;
  const fromPlain = (id: string) => {
    const s = plain.steps.find(x => x.id === id);
    return s ? { choices: new Set((s.choices ?? []).map(c => c.id)), inputs: new Set((s.inputs ?? []).map(i => i.id)) } : null;
  };
  if (consent) {
    out.set("consent", { choices: new Set(["agree"]), inputs: new Set() });
    for (const r of chart.requires?.charts ?? []) out.set(`requires-${r.id}`, fromPlain(`requires-${r.id}`));
    // The chart a provider of a need is put on the machine by (`chart` of its row), required once that provider is bound.
    for (const need of Object.values(needs)) for (const p of candidates(need, PROVIDERS.filter(x => x.optIn).map(x => x.id))) if (p.chart && p.chart !== chart.id) out.set(`requires-${p.chart}`, null);
  }
  for (const p of list(f, "parts")) out.set(`part-${p}`, fromPlain(`part-${p}`));
  for (const n of list(f, "needs")) {
    const need = needs[n];
    if (!need) continue;
    const providers = candidates(need, PROVIDERS.filter(x => x.optIn).map(x => x.id));
    out.set(`need-${n}`, { choices: new Set(providers.map(x => x.id)), inputs: new Set() });
    out.set(`part-bind-need-${n}`, null);
    for (const pr of providers) for (const s of pr.signins ?? []) out.set(`signin-${s.id}`, null);
    (need.sites ?? []).forEach((_, i) => out.set(`signin-need-${n}-site-${i + 1}`, null));
  }
  for (const v of list(f, "values")) {
    const val = values[v];
    if (!val) continue;
    const choices = val.kind === "choice" ? (val.choices ?? []).map(c => c.id) : val.kind === "boolean" ? ["true", "false"] : [];
    out.set(`value-${v}`, { choices: new Set(choices), inputs: new Set(val.kind === "choice" || val.kind === "boolean" ? [] : [v]) });
    if (mainRef === v) out.set("part-main", null);
  }
  if (consent && main?.name !== undefined && mainRef === undefined) out.set("part-main", null);
  for (const s of list(f, "signins")) out.set(`signin-${s}`, fromPlain(`signin-${s}`));
  if (f.ready === true) for (let i = 1; i <= Math.max(1, chart.proofs?.ready?.length ?? 0); i++) out.set(`ready-${i}`, null);
  return out;
}
