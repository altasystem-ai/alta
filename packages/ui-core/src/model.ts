// The shapes the machines read. Until the chart work's `core/charts/` is on main, the chart shapes are declared here
// as structural types written from alta.chart/0.1 (§4 values, §13 repairs, §14 conditions). At that merge they
// become re-exports of the core's types, and tests/ui-contract.test.ts compares these lists with the core's.

export const CHART_SCHEMA = "alta.chart/0.1";

/** alta.chart/0.1 §14, in the standard's spelling. */
export const CONDITION_STATES = ["Unknown", "Unsupported", "Blocked", "NeedsInput", "Planned", "Running", "Ready", "Drifted", "Repairing", "Failed"] as const;
export type ConditionState = (typeof CONDITION_STATES)[number];
/** The same, as `data-state` writes them (lower case, a hyphen between words). */
export type ConditionWord = "unknown" | "unsupported" | "blocked" | "needs-input" | "planned" | "running" | "ready" | "drifted" | "repairing" | "failed";
export const conditionWord = (s: string): ConditionWord => s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase() as ConditionWord;
export const CONDITION_WORDS: readonly ConditionWord[] = CONDITION_STATES.map(conditionWord);

/** alta.chart/0.1 §14: the closed list of reasons. */
export const REASONS = [
  "OsNotListed", "ArchNotListed", "HostedNo", "NeedsMissing", "ResourcesShort", "RequiresMissing", "PartFirst",
  "SigninFirst", "CapabilityOff", "ServiceOwned", "ValueMissing", "SigninMissing", "AnswerMissing", "Busy", "JobLost",
  "ProofFails", "RepairGaveUp", "RepairFlapping", "RepairsPaused", "ApplyFailed", "JobFailed", "EngineSilent", "Draft",
] as const;
export type Reason = (typeof REASONS)[number];

/** A condition as the page shows it. */
export interface ConditionView { state: ConditionState; reason?: Reason; since?: string; detail?: string }

/** The release's condition: the worst of its parts, in this order (alta.chart/0.1 §14). */
export const WORST_FIRST: readonly ConditionState[] = ["Failed", "Drifted", "Repairing", "Blocked", "NeedsInput", "Planned", "Running", "Unknown", "Ready"];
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

/** alta.chart/0.1 §4: a value the owner chooses at install. */
export type ValueKind = "text" | "choice" | "email" | "path" | "number" | "boolean";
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

/** alta.chart/0.1 §13: one repair as the grants panel shows it. */
export interface RepairView { id: string; kind: string; title: Text; suggest?: boolean; grantable: boolean }
export interface GrantView { chart: string; repair: string; on: boolean; at?: string; void?: boolean }

/** What finishing a quest or a chart gives (UnlockTags). */
export interface UnlockItem { kind: "skill" | "agent" | "automation" | "chart" | "quest"; id: string; label: Text; unlocked?: boolean }
