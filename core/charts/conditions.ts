/**
 * Conditions of Agent Charts (docs/standards/alta-chart-0.1.md §14): one vocabulary for a part, a sign-in, a proof and
 * a release, whatever reported it (the engine's `alta.step/1` status, a run, a job, a check). The page reads this one
 * shape. Each reason has English and French words in content/copy/<lang>/conditions.json (`condition.reason.<Reason>`).
 * Pure functions, no I/O.
 */

export const CONDITION_STATES = ["Unknown", "Unsupported", "Blocked", "NeedsInput", "Planned", "Running", "Ready", "Drifted", "Repairing", "Failed"] as const;
export type ConditionState = (typeof CONDITION_STATES)[number];

/** Closed list of reasons (rule `condition.reason`). */
export const CONDITION_REASONS = [
  "OsNotListed", "ArchNotListed", "HostedNo", "NeedsMissing", "ResourcesShort", "RequiresMissing", "PartFirst", "SigninFirst",
  "CapabilityOff", "ServiceOwned", "ValueMissing", "SigninMissing", "AnswerMissing", "Busy", "JobLost", "ProofFails",
  "RepairGaveUp", "RepairFlapping", "RepairsPaused", "ApplyFailed", "JobFailed", "EngineSilent", "Draft", "Soon", "NotAlone", "NotOffered", "NeedUnmet",
  "RuntimeMissing", "RuntimeLacks", "RuntimeDegraded", "Unreadable",
  // A space (RFC 0020): a role another instance must hold, a role already held, a shared server no instance declares.
  "RoleMissing", "RoleTaken", "ConnectionMissing",
] as const;
export type ConditionReason = (typeof CONDITION_REASONS)[number];

export interface Condition {
  state: ConditionState;
  reason?: ConditionReason;
  /** ISO date of the last change of state. */
  since: string;
  /** One short line (a FAIL line of the engine, what is missing): never a secret, never a path of the owner's files. */
  detail?: string;
}

/** The order of `worst`: the first that appears wins. */
export const WORST_FIRST: readonly ConditionState[] = ["Failed", "Drifted", "Repairing", "Blocked", "NeedsInput", "Planned", "Running", "Unknown", "Ready"];

const cond = (state: ConditionState, reason: ConditionReason | undefined, since: string, detail?: string): Condition =>
  ({ state, ...(reason ? { reason } : {}), since, ...(detail ? { detail: detail.slice(0, 200) } : {}) });

/** An `alta.step/1` status (engine/STEPS.md). `verb`: the engine verb that answered (`ok` of an apply waits for its proof). */
export function fromStep(status: string, verb: "plan" | "apply" | "check", since: string, detail?: string): Condition {
  switch (status) {
    case "ok": return verb === "apply" ? cond("Unknown", undefined, since, detail) : cond("Ready", undefined, since, detail);
    case "diff": return cond("Planned", undefined, since, detail);
    case "drift": return cond("Drifted", "ProofFails", since, detail);
    case "need": return cond("NeedsInput", "AnswerMissing", since, detail);
    case "blocked": return cond("Blocked", "PartFirst", since, detail);
    case "unsupported": return cond("Unsupported", undefined, since, detail);
    case "fail": return cond("Failed", "ApplyFailed", since, detail);
    case "busy": return cond("Blocked", "Busy", since, detail);
    default: return cond("Failed", "EngineSilent", since, detail); // engine, usage, anything else
  }
}

/** A run of the run engine (server/runs/engine.mjs). */
export function fromRun(state: string, since: string, detail?: string): Condition {
  if (state === "planned") return cond("Planned", undefined, since);
  if (state === "running") return cond("Running", undefined, since);
  if (state === "ok" || state === "done") return cond("Unknown", undefined, since); // done: its proof says Ready
  return cond("Failed", "ApplyFailed", since, detail);
}

/** A job (server/lib/jobs.mjs): `unknown` is a job the server lost at a restart. */
export function fromJob(state: "running" | "done" | "failed" | "unknown", since: string, detail?: string): Condition {
  if (state === "running") return cond("Running", undefined, since);
  if (state === "done") return cond("Unknown", undefined, since);
  if (state === "failed") return cond("Failed", "JobFailed", since, detail);
  return cond("Unknown", "JobLost", since);
}

/** A check result. A failing proof of something that was Ready is a drift; before that it keeps its state. */
export function fromCheck(status: "pass" | "fail" | "unverifiable", previous: Condition | undefined, since: string): Condition {
  if (status === "pass") return cond("Ready", undefined, since);
  if (status === "unverifiable") return cond("Unknown", undefined, since);
  if (!previous || previous.state === "Ready" || previous.state === "Drifted") return cond("Drifted", "ProofFails", previous?.state === "Drifted" ? previous.since : since);
  return previous;
}

/** The worst of several conditions (a release's condition); Unknown when there are none. */
export function worst(list: readonly (Condition | undefined)[], since = new Date(0).toISOString()): Condition {
  const xs = list.filter((x): x is Condition => !!x);
  for (const s of WORST_FIRST) { const hit = xs.find(x => x.state === s); if (hit) return hit; }
  return cond("Unknown", undefined, since);
}

/** Problems of a condition read from a file (a release record): state and reason in the closed lists. */
export function conditionProblems(at: string, c: unknown): string[] {
  const p: string[] = [];
  if (!c || typeof c !== "object") return [`${at}: a condition is an object`];
  const x = c as Record<string, unknown>;
  if (!(CONDITION_STATES as readonly unknown[]).includes(x.state)) p.push(`${at}.state: one of ${CONDITION_STATES.join(", ")}`);
  if (x.reason !== undefined && !(CONDITION_REASONS as readonly unknown[]).includes(x.reason)) p.push(`${at}.reason: ${String(x.reason)} is not a known reason`);
  if (typeof x.since !== "string" || Number.isNaN(Date.parse(x.since))) p.push(`${at}.since: an ISO date`);
  return p;
}

/** The copy key of a state or a reason, for the page (content/copy/<lang>/conditions.json). */
export const conditionKey = (c: Pick<Condition, "state" | "reason">) => (c.reason ? `condition.reason.${c.reason}` : `condition.state.${c.state}`);

// ---------------------------------------------------------------- a release record's `conditions` (§14)

/**
 * The keys of a release record's `conditions`: one per part, `part-<part id>`, the id of the part's step in the chart's
 * install plan (`installPlan`: `part-bind-need-<need>` and `part-main` included). Written by the run engine only.
 * Never a key for a need, a value or a sign-in step: those come from the release (its values and bindings) and the
 * checks; nor for the release itself, whose condition is computed (the worst of its parts, and what is still asked).
 */
export const PART_CONDITION_KEY = /^part-[a-z][a-z0-9-]{0,63}$/;
export const partConditionKey = (part: string) => `part-${part}`;

/**
 * A part's condition after a change: `since` stays while the state and the reason are the same. `detail`: why its run
 * failed, as the run said it (scrubbed); kept with a failed run only.
 */
export function nextCondition(previous: Partial<Condition> | undefined, state: ConditionState, reason: ConditionReason | undefined, now: string, detail?: string): Condition {
  const same = previous?.state === state && previous?.reason === reason && typeof previous?.since === "string" && !Number.isNaN(Date.parse(previous.since));
  return cond(state, reason, same ? (previous!.since as string) : now, state === "Failed" ? detail : undefined);
}
