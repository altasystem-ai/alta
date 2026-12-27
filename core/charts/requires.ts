// The charts a chart requires (alta-chart-extensions-0.2 §7, `requires.charts`), for the values chosen: an entry with a `when`
// counts only while that value has one of these answers (the briefs sent to a reMarkable require its connector, those
// sent to an iPad the iPad's). Pure.

import { withAsked } from "./asked";
import { holds, withDefaults, type Value } from "./values";

/** An entry of `requires.charts`. `when`: a value of the chart, and the answers that ask for it. */
export interface RequiredChart { id: string; version: string; optional?: boolean; when?: { value: string; is: (string | boolean)[] } }

type Requiring = { requires?: { charts?: unknown }; values?: unknown } | null | undefined;

/** The entries of `requires.charts` that hold for these values (each value's default where nothing was chosen). */
export function requiredCharts(c: Requiring, chosen: Record<string, unknown> = {}): RequiredChart[] {
  c = withAsked(c);
  const list = Array.isArray(c?.requires?.charts) ? (c!.requires!.charts as RequiredChart[]).filter(r => !!r && typeof r.id === "string") : [];
  if (!list.some(r => r.when)) return list;
  const values = withDefaults(c!.values as Record<string, Value> | undefined, chosen);
  // One chart asked by two answers is required once.
  return list.filter(r => holds(r.when, values)).filter((r, i, all) => all.findIndex(x => x.id === r.id) === i);
}
