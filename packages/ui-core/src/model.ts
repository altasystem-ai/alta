// The shapes the machines read. The chart conditions are the core's own (core/charts/conditions.ts, pure, bundled in
// at build): one closed list of states and of reasons for the core, the server and the library. The other chart shapes
// are declared here as structural types written from alta.chart/0.2 (§4 values, §13 repairs).
import { CONDITION_REASONS, CONDITION_STATES, WORST_FIRST, type ConditionReason, type ConditionState } from "../../../core/charts/conditions";

export const CHART_SCHEMA = "alta.chart/0.2";

/** alta-chart-extensions-0.2 §14, in the standard's spelling. */
export { CONDITION_STATES, WORST_FIRST };
export type { ConditionState };
/** The same, as `data-state` writes them (lower case, a hyphen between words). */
export type ConditionWord = "unknown" | "unsupported" | "blocked" | "needs-input" | "planned" | "running" | "ready" | "drifted" | "repairing" | "failed";
export const conditionWord = (s: string): ConditionWord => s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase() as ConditionWord;
export const CONDITION_WORDS: readonly ConditionWord[] = CONDITION_STATES.map(conditionWord);

/** alta-chart-extensions-0.2 §14: the closed list of reasons. */
export const REASONS = CONDITION_REASONS;
export type Reason = ConditionReason;

/** A condition as the page shows it. */
export interface ConditionView { state: ConditionState; reason?: Reason; since?: string; detail?: string }

/** The release's condition: the worst of its parts, in the order of WORST_FIRST (alta-chart-extensions-0.2 §14). */
export function worst(list: readonly ConditionView[]): ConditionView | undefined {
  return [...list].sort((a, b) => WORST_FIRST.indexOf(a.state) - WORST_FIRST.indexOf(b.state))[0];
}

/** A text of the standards: one string, or `{ en, fr }`. */
export type Text = string | { en?: string; fr?: string; [lang: string]: string | undefined } | null | undefined;
export function textOf(x: Text, lang: string): string {
  if (x == null) return "";
  if (typeof x === "string") return x;
  const l = (lang || "en").split(/[-_]/)[0];
  return x[l] ?? x.en ?? "";
}

/** alta-chart-extensions-0.2 §4: a value the owner chooses at install. */
export type ValueKind = "text" | "choice" | "email" | "path" | "time" | "number" | "boolean";
export interface ValueSpec {
  kind: ValueKind;
  label: Text;
  hint?: Text;
  required?: boolean;
  default?: string | number | boolean;
  from?: string;
  min?: number;
  max?: number;
  pattern?: string;
  choices?: import("../../../core/quests/standard").Choice[];
  when?: { value: string; is: (string | boolean)[] };
}

/** alta-chart-extensions-0.2 §13: one repair as the grants panel shows it. */
export interface RepairView { id: string; kind: string; title: Text; suggest?: boolean; grantable: boolean }
export interface GrantView { chart: string; repair: string; on: boolean; at?: string; void?: boolean }

/** What finishing a quest or a chart gives (UnlockTags). */
export interface UnlockItem { kind: "skill" | "agent" | "automation" | "chart" | "quest"; id: string; label: Text; unlocked?: boolean }
