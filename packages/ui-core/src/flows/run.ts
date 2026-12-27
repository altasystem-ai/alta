// The run flow: plan → the owner's agreement → the run followed live → its proof. Ported from the behaviour of
// the game's first quest card (its step runs and their phases), written as a pure machine. Plan card, agreement, run progress
// and proof badge draw one store of this machine, so the four always agree (docs/ui/COMPONENTS.md, "How the pieces
// sit in the rail").
//
// Transition table (state + event → state [effects]). Events that do not apply leave the state as it is.
//
//   idle | declined | plan-error | unavailable | off  + plan   → planning [plan]
//   planning      + planned (card)       → blocked | missing | already | planned   (by the card)
//                                          | running [poll] when the card follows a run of the executor still going
//   planning      + plan-failed          → off (403 `turned off`: the owner did not turn its capability on)
//                                          | unavailable (404, not in this version) | plan-error (problems, other)
//   blocked, the card's todo not done  → [look]: planned again every 3 s, the card drawn meanwhile
//   blocked       + looked (card)        → blocked [look] | planned | already | missing   (by the card)
//   planned | already | blocked + values → stale (an executor's own target takes them as arguments)
//   stale         + plan                 → planning [plan]
//   missing       + install-first        → planning (the missing program's own card) [plan]
//   planned | already | missing + decline → declined
//   planned | already + agree            → agreeing [agree]
//   agreeing      + agreed (view)        → see "view"
//   agreeing      + agree-failed         → planned + secretsComing (400 "secrets are not in this version")
//                                          | planning + note expired [plan] (410, 409 missing / plan already used)
//                                          | refused (403 `turned off`, other)
//   agreeing | queued + busy             → queued: another action holds the place; the client asks again by itself
//   queued        + agreed | agree-failed → as from agreeing
//   queued        + stop                 → planned [leave-queue]
//   refused       + plan                 → planning [plan]
//   running | waiting + view (running)   → running | waiting (a Terminal window, a system dialog) [poll]
//   running | waiting | stopping + view (ok)        → proving [prove] (install-first: planning the step again [plan])
//                                                    | running + job [poll 3 s] while the job goes
//   running | waiting | stopping + view (failed)    → failed        (cancelled → cancelled)
//   running | waiting + job-lost         → lost [prove]   (the server forgot the run at a restart)
//   running | waiting + dialog on|off    → waiting | running
//   running | waiting + stop             → stopping [cancel]
//   proving | lost + proof pass          → done
//   proving | lost + proof fail          → same [prove later]; after 40 tries the proof is "late"
//   proving | lost + proof unverifiable  → same [prove later] (the check cannot be read yet: a program the run just
//                                          restarted does not answer); after 3 tries the proof is "unverifiable", the
//                                          person is asked (Check again)
//   proving + view (a Terminal window)   → same, wait "window" while its program runs [poll]; once it stopped, two
//                                          proofs that fail make the proof "late" (the window is never said open)
//   proving | lost + recheck             → same [prove]
//   done | proving + undo (when the run can be undone) → undoing [undo]
//   undoing       + view ok → undone, failed → done + note
//   failed | cancelled | lost | refused + retry → planning [plan], then agreeing [agree] by itself when the card says
//                                          the same and no secret was typed (planned otherwise)
//   undone        + retry                → planning [plan]
//
// A run is never green by itself: `done` comes only from a proof (or from the owner's word when `proof: "word"`).
// No state, event or effect of this machine holds a secret: the agreement's secret fields travel as handles in the
// `agree` effect and are read only by the client (packages/ui-core/src/secret.ts).
import type { PlanCard } from "../../../../core/runs/card";
import { cardText, failReasons, knownActivity, phaseNow, reportLine } from "../../../../core/runs/card";
import type { AltaClient, Holder, Plan, RunView, Settle, Target } from "../client";
import { AltaError, SECRETS_COMING, TURNED_OFF } from "../client";
import { patch, run as start, type Machine, type Perform, type Store } from "../machine";
import type { StringKey } from "../strings/en";

export const RUN_STATES = [
  "idle", "planning", "planned", "stale", "blocked", "already", "missing", "unavailable", "off", "plan-error",
  "agreeing", "queued", "refused", "declined",
  "running", "waiting", "stopping", "proving", "done", "failed", "cancelled", "lost", "undoing", "undone",
] as const;
export type RunPhase = (typeof RUN_STATES)[number];
export type ProofResult = "pass" | "fail" | "unverifiable";
export type ProofState = "unread" | "checking" | "pass" | "fail" | "unverifiable" | "word" | "late";
export type Wait = "window" | "dialog";
export type Refusal = "capability" | "other";

export interface RunS {
  state: RunPhase;
  /** The step's own target; `values` change with the form. */
  target: Target;
  /** Which plan is in front: the step's own, or the missing program's ("Install it first"). */
  active: "main" | "install";
  plan?: Plan;
  /** The step's own plan, kept while the missing program's card is in front. */
  mainPlan?: Plan;
  run?: RunView;
  undoRun?: RunView;
  wait?: Wait;
  job?: boolean;
  refusal?: Refusal;
  /** `queued`: the action going that this one waits for. */
  holder?: Holder;
  /**
   * "Try again" was pressed: the action agreed to starts again by itself once its card is planned, when that card says
   * the same (its command and what it writes) and no secret has to be typed again.
   */
  resume?: { card: string; way?: string };
  /** The target agreed to last: another one (a sign-in of another kind) is a new agreement. */
  agreedTo?: string;
  /** The way agreed to last (`terminal`): trying again takes the same one. */
  way?: string;
  /** The agreement carried secrets typed in the page: they are gone from the fields, so trying again asks for them. */
  typed?: boolean;
  /** The server's error word of a plan that failed, and the problems it listed (never a value). */
  error?: string;
  problems?: string[];
  /** A line to say under the card: what just happened. */
  note?: StringKey;
  /** This server does not take secrets typed in the page: the tool's own login is offered. */
  secretsComing?: boolean;
  proof: ProofState;
  proofTries: number;
  /** The highest percentage seen while this run goes (a progress bar never goes back). */
  percent?: number;
  /** "word": the step is proven by the owner's word (no check): done when the run ends well. */
  proofMode: "machine" | "word";
}

export type RunE =
  | { type: "plan" }
  | { type: "values"; values: Record<string, unknown> }
  /** `target`: what it was asked for. */
  | { type: "planned"; plan: Plan; target?: Target }
  | { type: "plan-failed"; status: number; code: string; problems?: string[] }
  | { type: "looked"; target: Target; plan?: Plan }
  | { type: "install-first" }
  | { type: "decline" }
  | { type: "agree"; way?: string; secretsFrom?: Record<string, object> }
  | { type: "agreed"; run: RunView }
  | { type: "agree-failed"; status: number; code: string }
  | { type: "busy"; holder: Holder }
  | { type: "view"; run: RunView }
  | { type: "job-lost" }
  | { type: "dialog"; on: boolean }
  | { type: "stop" }
  | { type: "proof"; result: ProofResult }
  | { type: "recheck" }
  | { type: "undo" }
  | { type: "retry" };

export type RunX =
  | { type: "plan"; target: Target }
  | { type: "look"; target: Target; afterMs: number }
  | { type: "agree"; planId: string; executor: string; way?: string; secretsFrom?: Record<string, object> }
  | { type: "poll"; id: string; afterMs: number; dialogs: boolean }
  | { type: "leave-queue" }
  | { type: "cancel"; id: string }
  | { type: "undo"; id: string }
  | { type: "prove"; target: Target; afterMs: number };

export interface RunInput { target: Target; proof?: "machine" | "word"; /** Plan at once (the current step). */ auto?: boolean }

/** How often a run, a job and a proof are read again. */
export const POLL = { look: 3000, run: 1000, job: 3000, proof: 3000, proofTries: 40, unverifiableTries: 3 } as const;

/** What a person still has to do in the service itself, as the card in front says it. */
export const todoLeft = (card: PlanCard | undefined) => (card?.todo ?? []).filter(t => !t.done);
/** A card that waits for a person outside this page is read again by itself, so that what they did shows. */
const lookAgain = (s: RunS): RunX[] => (s.state === "blocked" && todoLeft(s.plan?.card).length ? [{ type: "look", target: planTarget(s), afterMs: POLL.look }] : []);

const AGREEABLE: readonly RunPhase[] = ["planned", "already"];
const GOING: readonly RunPhase[] = ["running", "waiting", "stopping"];

/** The state a plan card puts the flow in. */
function byCard(card: PlanCard | undefined): RunPhase {
  // A program to install first is said in `blocked` too (for older pages): "Install it first" comes before it.
  const m = card?.missing;
  if (m && !Array.isArray(m) && m.executor) return "missing";
  if (card?.blocked) return "blocked";
  if (card?.already) return "already";
  return "planned";
}

const fresh = (s: RunS): RunS => ({ ...s, resume: undefined, run: undefined, undoRun: undefined, wait: undefined, job: undefined, refusal: undefined, holder: undefined, error: undefined, problems: undefined, percent: undefined, proof: s.proofMode === "word" ? "word" : "unread", proofTries: 0 });

/** What a card says it does: the same words mean the same agreement. */
const saysOf = (card: PlanCard | undefined) => JSON.stringify([card?.command ?? "", card?.writes ?? []]);
/** Planned again to start again by itself, or, when a secret was typed, to be agreed to again. */
const resumed = (s: RunS): RunS => ({ ...fresh(s), ...(s.typed || s.agreedTo !== JSON.stringify(s.target) ? {} : { resume: { card: saysOf(s.plan?.card), ...(s.way ? { way: s.way } : {}) } }) });

/** The run's target for a plan: the step's own, or the missing program's. */
function planTarget(s: RunS): Target {
  const m = s.mainPlan?.card.missing;
  return s.active === "install" && m && !Array.isArray(m) && m.executor ? { executor: m.executor, args: m.args ?? {} } : s.target;
}

/** A run view arrived: its state decides. */
function onView(s: RunS, r: RunView): { s: RunS; fx?: RunX[] } {
  const percent = typeof r.progress?.percent === "number" ? Math.max(s.percent ?? 0, Math.min(100, r.progress.percent)) : s.percent;
  if (r.state === "running") {
    const wait: Wait | undefined = r.result?.window && r.result.windowOpen !== false ? "window" : s.wait === "dialog" ? "dialog" : undefined;
    const state: RunPhase = s.state === "stopping" ? "stopping" : wait ? "waiting" : "running";
    return { s: patch(s, { state, run: r, percent, wait }), fx: [{ type: "poll", id: r.id, afterMs: POLL.run, dialogs: true }] };
  }
  if (r.state === "cancelled") return { s: patch(s, { state: "cancelled", run: r, wait: undefined }) };
  if (r.state === "failed" || r.result?.ok === false) return { s: patch(s, { state: "failed", run: r, wait: undefined, job: false }) };
  // ok: the missing program is there now; the step's own card is planned again.
  if (s.active === "install") {
    const back = patch(fresh(s), { state: "planning", active: "main", plan: s.mainPlan, mainPlan: undefined, note: "plan.missingDone" });
    return { s: back, fx: [{ type: "plan", target: s.target }] };
  }
  // Work left going (an install of up to an hour): followed every 3 s; the proof is read when it ends.
  if (r.result?.job && r.result.running) return { s: patch(s, { state: "running", run: r, percent, job: true, wait: undefined }), fx: [{ type: "poll", id: r.id, afterMs: POLL.job, dialogs: true }] };
  if (s.proofMode === "word") return { s: patch(s, { state: "done", run: r, percent: 100, job: false, wait: undefined, proof: "word" }) };
  // A Terminal window the run opened: its program goes on there; the proof is read while the window is watched.
  const open = windowOpen(r);
  const fx: RunX[] = [{ type: "prove", target: s.target, afterMs: 0 }];
  if (open) fx.push({ type: "poll", id: r.id, afterMs: POLL.job, dialogs: false });
  return { s: patch(s, { state: "proving", run: r, percent: percent === undefined ? undefined : 100, job: false, wait: open ? "window" : undefined, proof: "checking", proofTries: 0 }), fx };
}
/** Whether the run opened a Terminal window whose program still runs. */
const windowOpen = (r: RunView | undefined) => !!r?.result?.window && r.result.windowOpen !== false;
/** Whether the run opened a Terminal window whose program stopped. */
export const windowGone = (s: Pick<RunS, "run">) => !!s.run?.result?.window && s.run.result.windowOpen === false;

export const runMachine: Machine<RunS, RunE, RunX, RunInput> = {
  states: RUN_STATES,
  initial: i => ({ state: "idle", target: i.target, active: "main", proof: i.proof === "word" ? "word" : "unread", proofTries: 0, proofMode: i.proof ?? "machine" }),
  reduce(s, e) {
    switch (e.type) {
      case "plan":
        // "missing": planned again once what it waits on may be there (another kind of sign-in, the program installed).
        if (!["idle", "declined", "plan-error", "unavailable", "off", "stale", "refused", "planned", "already", "blocked", "missing"].includes(s.state)) return { s };
        return { s: patch(fresh(s), { state: "planning", note: undefined }), fx: [{ type: "plan", target: planTarget(s) }] };
      case "values": {
        // A step's values; for an executor named directly, its arguments (a sign-in that changes its kind).
        // A value given as undefined takes the argument away (a sign-in's hosts, for a kind with no link).
        const target: Target = "quest" in s.target ? { ...s.target, values: e.values }
          : { ...s.target, args: Object.fromEntries(Object.entries({ ...(s.target.args ?? {}), ...e.values }).filter(([, v]) => v !== undefined)) };
        const state: RunPhase = AGREEABLE.includes(s.state) || s.state === "blocked" || s.state === "missing" ? "stale" : s.state;
        return { s: patch(s, { target, state }) };
      }
      case "planned":
        if (s.state !== "planning") return { s };
        // A field changed while it was read: this plan is of the older values, and is never agreed to.
        if (e.target && JSON.stringify(e.target) !== JSON.stringify(planTarget(s))) return { s: patch(s, { state: "stale", plan: e.plan, error: undefined, problems: undefined }) };
        // A run of this executor is still going: followed, as if this page had started it.
        if (typeof e.plan.card.following === "string" && e.plan.card.following) {
          return { s: patch(s, { state: "running", plan: e.plan, error: undefined, problems: undefined }), fx: [{ type: "poll", id: e.plan.card.following, afterMs: 0, dialogs: true }] };
        }
        {
          const next = patch(s, { state: byCard(e.plan.card), plan: e.plan, error: undefined, problems: undefined, resume: undefined });
          return s.resume && AGREEABLE.includes(next.state) && s.resume.card === saysOf(e.plan.card) ? runMachine.reduce(next, { type: "agree", ...(s.resume.way ? { way: s.resume.way } : {}) }) : { s: next, fx: lookAgain(next) };
        }
      case "looked": {
        // The card that asked is no longer in front (other values, another plan going): this answer is not for it.
        if (s.state !== "blocked" || JSON.stringify(e.target) !== JSON.stringify(planTarget(s))) return { s };
        // Not read this time: the card stays, and is read again.
        const next = e.plan ? patch(s, { state: byCard(e.plan.card), plan: e.plan }) : s;
        return { s: next, fx: lookAgain(next) };
      }
      case "plan-failed": {
        if (s.state !== "planning") return { s };
        // Turned off by the owner of this server is not "this version cannot": each has its own state and words.
        if (e.status === 403 && e.code === TURNED_OFF) return { s: patch(s, { state: "off", error: e.code }) };
        if (e.status === 404 || /not in this version/i.test(e.code)) return { s: patch(s, { state: "unavailable", error: e.code }) };
        return { s: patch(s, { state: "plan-error", error: e.code, problems: e.problems }) };
      }
      case "install-first":
        if (s.state !== "missing") return { s };
        return { s: patch(fresh(s), { state: "planning", active: "install", mainPlan: s.plan, plan: undefined }), fx: [{ type: "plan", target: planTarget({ ...s, active: "install", mainPlan: s.plan }) }] };
      case "decline":
        if (![...AGREEABLE, "missing", "stale", "blocked", "refused"].includes(s.state)) return { s };
        // Declining the missing program's card goes back to the step's own.
        if (s.active === "install") return { s: patch(s, { state: "missing", active: "main", plan: s.mainPlan, mainPlan: undefined }) };
        return { s: patch(s, { state: "declined" }) };
      case "agree": {
        if (!AGREEABLE.includes(s.state) || !s.plan) return { s };
        const secretsFrom = s.secretsComing || e.way ? undefined : e.secretsFrom;
        return { s: patch(s, { state: "agreeing", note: undefined, refusal: undefined, holder: undefined, agreedTo: JSON.stringify(s.target), way: e.way, typed: !!secretsFrom && Object.keys(secretsFrom).length > 0 }), fx: [{ type: "agree", planId: s.plan.planId, executor: s.plan.executor, way: e.way, ...(secretsFrom ? { secretsFrom } : {}) }] };
      }
      case "busy":
        if (s.state !== "agreeing" && s.state !== "queued") return { s };
        return { s: patch(s, { state: "queued", holder: e.holder }) };
      case "agreed":
        if (s.state !== "agreeing" && s.state !== "queued") return { s };
        return onView(patch(s, { state: "running", percent: undefined, holder: undefined }), e.run);
      case "agree-failed": {
        if (s.state !== "agreeing" && s.state !== "queued") return { s };
        if (e.status === 400 && e.code === SECRETS_COMING) return { s: patch(s, { state: "planned", secretsComing: true }) };
        // A plan that expired, was forgotten (swept after its time) or used: a fresh plan, never a dead end.
        if (e.status === 410 || e.status === 404 || (e.status === 409 && /^(missing|plan already used)$/.test(e.code))) {
          return { s: patch(fresh(s), { state: "planning", note: "agree.refused.expired" }), fx: [{ type: "plan", target: planTarget(s) }] };
        }
        const refusal: Refusal = e.status === 403 && e.code === TURNED_OFF ? "capability" : "other";
        return { s: patch(s, { state: "refused", refusal, error: e.code, holder: undefined }) };
      }
      case "view":
        // The window of a run being proven: watched until its program stops.
        if (s.state === "proving" && e.run.id === s.run?.id && s.run?.result?.window) {
          const open = windowOpen(e.run);
          return { s: patch(s, { run: e.run, wait: open ? "window" : undefined }), fx: open ? [{ type: "poll", id: e.run.id, afterMs: POLL.job, dialogs: false }] : [] };
        }
        if (!GOING.includes(s.state) && s.state !== "undoing") return { s };
        if (s.state === "undoing") {
          if (e.run.state === "running") return { s: patch(s, { undoRun: e.run }), fx: [{ type: "poll", id: e.run.id, afterMs: POLL.run, dialogs: false }] };
          const ok = e.run.state === "ok" && e.run.result?.ok !== false;
          return { s: patch(s, { state: ok ? "undone" : "done", undoRun: e.run, note: ok ? undefined : "run.undoFailed" }) };
        }
        if (e.run.id !== s.run?.id && s.run) return { s };
        return onView(s, e.run);
      case "job-lost":
        // The server no longer knows the undo (it restarted meanwhile): what was done may still be there.
        if (s.state === "undoing") return { s: patch(s, { state: "done", note: "run.undoFailed" }) };
        if (!GOING.includes(s.state)) return { s };
        return { s: patch(s, { state: "lost", job: false, wait: undefined, proof: "checking", proofTries: 0 }), fx: [{ type: "prove", target: s.target, afterMs: 0 }] };
      case "dialog":
        if (s.state === "running" && e.on) return { s: patch(s, { state: "waiting", wait: "dialog" }) };
        if (s.state === "waiting" && s.wait === "dialog" && !e.on) return { s: patch(s, { state: "running", wait: undefined }) };
        return { s };
      case "stop":
        // Not started yet: the wait ends and the card is there again.
        if (s.state === "queued") return { s: patch(s, { state: byCard(s.plan?.card), holder: undefined }), fx: [{ type: "leave-queue" }] };
        if (!["running", "waiting"].includes(s.state) || !s.run) return { s };
        return { s: patch(s, { state: "stopping" }), fx: [{ type: "cancel", id: s.run.id }] };
      case "proof": {
        if (s.state !== "proving" && s.state !== "lost") return { s };
        if (e.result === "pass") return { s: patch(s, { state: "done", proof: "pass" }) };
        const tries = s.proofTries + 1;
        // Cannot be read here: maybe not yet (the run restarted the program the check asks). Read again a few times,
        // then said as it is, with Check again: a run that ended never stays "checking" without an end.
        if (e.result === "unverifiable") {
          if (tries >= POLL.unverifiableTries) return { s: patch(s, { proof: "unverifiable", proofTries: tries }) };
          return { s: patch(s, { proof: "checking", proofTries: tries }), fx: [{ type: "prove", target: s.target, afterMs: POLL.proof }] };
        }
        if (tries >= POLL.proofTries || (windowGone(s) && tries >= 2)) return { s: patch(s, { proof: "late", proofTries: tries }) };
        return { s: patch(s, { proof: "checking", proofTries: tries }), fx: [{ type: "prove", target: s.target, afterMs: POLL.proof }] };
      }
      case "recheck":
        if (s.state !== "proving" && s.state !== "lost") return { s };
        return { s: patch(s, { proof: "checking", proofTries: 0 }), fx: [{ type: "prove", target: s.target, afterMs: 0 }] };
      case "undo":
        if ((s.state !== "done" && s.state !== "proving") || !s.run || !canUndo(s)) return { s };
        return { s: patch(s, { state: "undoing", note: undefined }), fx: [{ type: "undo", id: s.run.id }] };
      case "retry":
        // Refused before it started: planned, then started again.
        if (s.state === "refused") return { s: patch(resumed(s), { state: "planning", note: undefined }), fx: [{ type: "plan", target: planTarget(s) }] };
        // Also a window that stopped with nothing proven: opened again, from a new plan and agreement.
        if (!["failed", "cancelled", "undone", "lost"].includes(s.state) && !(s.state === "proving" && s.proof === "late" && windowGone(s))) return { s };
        // Something undone waits for a new yes; so does the step whose missing program's install failed.
        return { s: patch(s.state === "undone" || s.active === "install" ? fresh(s) : resumed(s), { state: "planning", active: "main", plan: s.mainPlan ?? s.plan, mainPlan: undefined, note: undefined }), fx: [{ type: "plan", target: s.target }] };
    }
    return { s };
  },
};

/** Whether the finished run can be undone in one click. */
export const canUndo = (s: RunS) => !!s.run?.undo?.available && (s.run.undo.how === "auto" || s.plan?.card.undo?.how === "auto");

// ------------------------------------------------------------------------------------------ views of one store
// Each component of the step reads its own word of the closed list from the same state.

export const PLAN_CARD_STATES = ["idle", "planning", "planned", "stale", "blocked", "already", "missing", "unavailable", "off", "error"] as const;
export type PlanCardState = (typeof PLAN_CARD_STATES)[number];
export function planCardState(s: RunS): PlanCardState {
  switch (s.state) {
    case "idle": case "declined": return s.plan ? "planned" : "idle";
    case "planning": return "planning";
    case "stale": case "blocked": case "already": case "missing": case "unavailable": case "off": return s.state;
    case "plan-error": return "error";
    default: return s.plan ? "planned" : "idle";
  }
}

/**
 * What a plan that could not be prepared (`plan-error`) says of its cause, readable: the first line of each problem the
 * server listed (never a stack), trimmed, cut past 200 characters, without repeats, at most five. Empty otherwise.
 */
export function planProblems(s: RunS): string[] {
  if (s.state !== "plan-error" || !Array.isArray(s.problems)) return [];
  const out: string[] = [];
  for (const p of s.problems) {
    if (typeof p !== "string") continue;
    let line = p.trim().split(/\r?\n/)[0].trim();
    if (line.length > 200) line = `${line.slice(0, 199).trimEnd()}…`;
    if (line && !out.includes(line)) out.push(line);
    if (out.length === 5) break;
  }
  return out;
}

export const AGREEMENT_STATES = ["idle", "ready", "invalid", "agreeing", "queued", "agreed", "declined", "refused", "disabled"] as const;
export type AgreementState = (typeof AGREEMENT_STATES)[number];
/**
 * `invalid`: the page says a field is missing (the flow does not know the form). A step's form not right yet makes
 * the one button say what to fill, before any plan and while the plan follows the fields.
 */
export function agreementState(s: RunS, invalid = false): AgreementState {
  switch (s.state) {
    case "planned": case "already": return invalid ? "invalid" : "ready";
    // Blocked for a field the plan asks for (`fill`): the button says it.
    case "blocked": return invalid && s.plan?.card.fill?.length ? "invalid" : "disabled";
    case "stale": case "planning": return invalid ? "invalid" : "disabled";
    case "agreeing": case "queued": return s.state;
    case "declined": return "declined";
    case "refused": return "refused";
    case "running": case "waiting": case "stopping": case "proving": case "done": case "failed": case "cancelled": case "lost": case "undoing": case "undone": return "agreed";
    case "idle": return invalid ? "invalid" : "idle";
    default: return "disabled";
  }
}

export const PROGRESS_STATES = ["idle", "starting", "running", "waiting", "stopping", "proving", "done", "failed", "cancelled", "lost", "undoing", "undone"] as const;
export type ProgressState = (typeof PROGRESS_STATES)[number];
export function progressState(s: RunS): ProgressState {
  switch (s.state) {
    case "agreeing": return "starting";
    case "running": case "waiting": case "stopping": case "proving": case "done": case "failed": case "cancelled": case "lost": case "undoing": case "undone": return s.state;
    default: return "idle";
  }
}

export const PROOF_STATES = ["unread", "checking", "pass", "fail", "unverifiable", "word", "late"] as const;
export const proofState = (s: RunS): ProofState => s.proof;

/**
 * Where a run is, the one state the quest and the panel read: the title of the phase going (its card's `phases`, the
 * run's `progress.phase`) in the reader's language, and the percentage of the whole run (never going back). Before
 * the run names a phase, no title: the page falls back to `activityPhrase` and `activity`.
 */
export function runNow(s: RunS | undefined, lang = "en"): { phase?: string; title?: string; percent?: number } {
  const p = phaseNow(s?.plan?.card, s?.run?.progress, lang);
  return { ...(p ? { phase: p.id, title: p.title } : {}), ...(typeof s?.percent === "number" ? { percent: s.percent } : {}) };
}

/**
 * The fallback of a run that has named no phase yet: what it is doing, when its last line is a known one (a model
 * downloading, a download), as the key of a phrase in the reader's language and the program's own percentage. Null
 * once a phase is named, and for any other line (said by `activity`).
 */
export function activityPhrase(r: RunView | undefined): { key: StringKey; vars?: { n: number } } | null {
  if (r?.progress?.phase) return null;
  const a = knownActivity(r?.log?.at(-1)?.msg || "");
  if (!a) return null;
  return a.pct !== undefined ? { key: `run.doing.${a.key}.pct` as StringKey, vars: { n: a.pct } } : { key: `run.doing.${a.key}` as StringKey };
}

/**
 * The last line of a run's log in words (codes stripped): the fallback sentence of a run going without a phase. Those
 * lines are in English, as programs print them: a reader of another language gets none (the state says its own words),
 * and finds them in the run's details.
 */
export function activity(r: RunView | undefined, lang = "en"): string {
  const last = lang === "en" ? r?.log?.at(-1)?.msg : undefined;
  return last ? reportLine(last).text : "";
}
/** The FAIL lines of a run that stopped, in the program's own words (English). */
export const failLines = (r: RunView | undefined) => failReasons(r as never).reasons;
/**
 * Why a run stopped, in one sentence: its first FAIL line, else what it still needs (the page's words, else the
 * engine's question). `person`: only a person can settle it, so trying again by itself is no use. `signin`: the tool whose
 * other account would settle it. `settle`: what the person can choose instead.
 */
export function stopReason(r: RunView | undefined, lang: string): { why?: string; person: boolean; signin?: string; settle?: Settle[] } {
  const needs = r?.result?.needs ?? [], n = needs.find(x => x.human) ?? needs[0];
  const why = failLines(r)[0] ?? (n?.text ? cardText(n.text as never, lang as never) : n?.question ?? (typeof r?.result?.error === "string" ? reportLine(r.result.error).text || undefined : undefined));
  return { ...(why ? { why } : {}), person: !failLines(r).length && !!n?.human, ...(n?.signin ? { signin: n.signin } : {}), ...(n?.settle?.length ? { settle: n.settle } : {}) };
}
/**
 * What a run printed, as a step's details show it: the command of its plan, its last 12 lines, then why it failed
 * (each once). Kept by a page once the run is stopped, so a step that failed never shows an empty log.
 */
export function runPrinted(s: RunS | undefined, lang: string): string[] {
  if (!s) return [];
  const lines = (s.run?.log ?? []).slice(-12).map(l => reportLine(l.msg).text).filter(Boolean);
  // Why it failed: the reasons the engine marked, else the error the run ended on, as it says it.
  const error = String((s.run?.result as { error?: unknown } | undefined)?.error ?? "").split("\n").map(l => reportLine(l).text).filter(Boolean);
  const why = failLines(s.run);
  const failed = (why.length ? why : error).filter(l => !lines.includes(l));
  const command = s.plan?.card.command ? `$ ${cardText(s.plan.card.command as never, lang as never)}` : "";
  return [command, ...lines, ...failed].filter(Boolean);
}

// ------------------------------------------------------------------------------------------ the store

export interface RunStoreOptions extends RunInput {
  client: AltaClient;
  /** Whether the step's proof passes now; else `client.prove`, else the run stays at "proving". */
  prove?: (t: Target) => Promise<ProofResult>;
  /** Timers (a test gives its own clock). */
  setTimeout?: (fn: () => void, ms: number) => unknown;
  clearTimeout?: (h: unknown) => void;
}

/** The effect runner of the run flow over a client: the only code that talks to the server for it. */
export function runEffects(o: RunStoreOptions): Perform<RunE, RunX> {
  const set = o.setTimeout ?? ((fn, ms) => globalThis.setTimeout(fn, ms));
  const clear = o.clearTimeout ?? (h => globalThis.clearTimeout(h as ReturnType<typeof setTimeout>));
  const prove = o.prove ?? o.client.prove?.bind(o.client);
  let ticks = 0;
  /** The agreement going: stopped when the person leaves the queue or the page closes, so it never starts behind them. */
  let turn: AbortController | undefined;
  const later = (ms: number, fn: () => void, ctx: { onStop(f: () => void): void; stopped: boolean }) => {
    if (ms <= 0) { fn(); return; }
    const h = set(() => { if (!ctx.stopped) fn(); }, ms);
    ctx.onStop(() => clear(h));
  };
  const err = (e: unknown) => (e instanceof AltaError ? e : new AltaError(0, "network"));
  return (fx, ctx) => {
    switch (fx.type) {
      case "plan":
        o.client.plan(fx.target).then(plan => ctx.send({ type: "planned", plan, target: fx.target }), e => { const x = err(e); ctx.send({ type: "plan-failed", status: x.status, code: x.code, problems: x.problems }); });
        return;
      case "look":
        later(fx.afterMs, () => { o.client.plan(fx.target).then(plan => ctx.send({ type: "looked", target: fx.target, plan }), () => ctx.send({ type: "looked", target: fx.target })); }, ctx);
        return;
      case "agree": {
        const mine = turn = new AbortController();
        let queued = false;
        // The page closed while it waited for its turn: the wait ends. An agreement already sent is not taken back.
        ctx.onStop(() => { if (queued) mine.abort(); });
        o.client.agree(fx.planId, { executor: fx.executor, way: fx.way, secretsFrom: fx.secretsFrom, signal: mine.signal, onBusy: holder => { queued = true; if (!mine.signal.aborted) ctx.send({ type: "busy", holder }); } })
          .then(run => { queued = false; ctx.send({ type: "agreed", run }); }, e => { const x = err(e); if (!mine.signal.aborted) ctx.send({ type: "agree-failed", status: x.status, code: x.code }); });
        return;
      }
      case "leave-queue":
        turn?.abort();
        return;
      case "poll":
        later(fx.afterMs, () => {
          o.client.run(fx.id).then(run => ctx.send({ type: "view", run }), e => {
            const x = err(e);
            // The server forgot the run (a restart): the proof decides. Anything else: asked again at the next tick.
            if (x.status === 404) ctx.send({ type: "job-lost" });
            else later(fx.afterMs || POLL.run, () => o.client.run(fx.id).then(run => ctx.send({ type: "view", run }), () => ctx.send({ type: "job-lost" })), ctx);
          });
          // A system dialog the run waits on (GET /api/runs/waiting), read every third tick.
          if (fx.dialogs && ++ticks % 3 === 0) o.client.waiting().then(w => ctx.send({ type: "dialog", on: !!w?.waiting }), () => {});
        }, ctx);
        return;
      case "cancel":
        o.client.cancel(fx.id).then(() => o.client.run(fx.id)).then(run => ctx.send({ type: "view", run }), () => {});
        return;
      case "undo":
        o.client.undo(fx.id).then(run => ctx.send({ type: "view", run }), () => ctx.send({ type: "view", run: { id: fx.id, executor: "", state: "failed" } }));
        return;
      case "prove":
        if (!prove) return;
        later(fx.afterMs, () => { prove(fx.target).then(result => ctx.send({ type: "proof", result }), () => ctx.send({ type: "proof", result: "fail" })); }, ctx);
        return;
    }
  };
}

/** A run flow over a client: plans at once when `auto`. */
export function createRunStore(o: RunStoreOptions): Store<RunS, RunE> {
  const store = start(runMachine, o, runEffects(o));
  if (o.auto) store.send({ type: "plan" });
  return store;
}
