// The step chain: which step of a quest is open, which are done, folded, next or locked. Ported from the step list of
// the game's first quest card and the guide's "current step", written as a pure machine. The chain decides only
// the order and the folding: each step's own flow (run, sign-in, choice) says when it is proven.
//
//   load (steps, keep?)          → active (the first step neither done nor skipped is current) | complete
//   active   + done (id, value)  → active (the next step is current, `fresh` marks the one just done) | complete
//   active   + skip (id)         → the step skipped (an optional one), the next is current
//   any      + open (id)         → a done step is unfolded to read (one at a time); the current one stays current
//   any      + fold              → nothing reopened
//   complete + reopen (id)       → active: a proof fell back, the step is current again
//
// A step is `locked` when the step says what must come first (`locked: reason`); a locked step is never current.
import type { Text } from "../model";
import { patch, type Machine } from "../machine";

export const CHAIN_STATES = ["idle", "active", "complete"] as const;
export type ChainState = (typeof CHAIN_STATES)[number];
export const STEP_STATES = ["done", "current", "next", "locked", "skipped"] as const;
export type StepState = (typeof STEP_STATES)[number];
export const STEP_KINDS = ["consent", "value", "signin", "part", "proof", "require"] as const;
export type StepKind = (typeof STEP_KINDS)[number];

/** One step as the chain draws it (built from a quest's steps, or a chart's fragment). */
export interface ChainStep {
  id: string;
  title: Text;
  kind: StepKind;
  /** Proven by a check, or by the owner's word (the hollow mark). */
  proof?: "machine" | "word";
  /** The guide's line at the top of the step. */
  why?: Text;
  hint?: Text;
  /** The verb on the button that does its run, and its one sentence in a brief view (the quest step's `cta`, `lead`). */
  cta?: Text;
  lead?: Text;
  done?: boolean;
  skipped?: boolean;
  optional?: boolean;
  /** What must come first (`condition.reason.PartFirst`, a sentence): the step stays locked. */
  locked?: Text;
  /** The chosen answer, shown on the folded step. */
  value?: Text;
  /** What the step does: an executor and its arguments (part, sign-in). */
  run?: { do: string; args?: Record<string, unknown> };
  /** A choice to make (value). */
  choices?: unknown[];
  /** The choice takes any number of answers, none included (a step with `many`: the step `options`). */
  many?: boolean;
  /** Fields to fill before it acts. */
  inputs?: unknown[];
  /** Where the answer is kept in the save (`answers.<quest>.<key>`). */
  saves?: string;
  /** Another chart or quest to install first (require). */
  require?: { name: Text; quest?: string };
  /**
   * The answer goes to a chart's release, not to the save (a step a chart generates for a quest with `from`, RFC 0003
   * §7): its consent (POST /api/charts/consent), a need (`need`: the provider picked) or a value (`value`: the answer),
   * POST /api/charts/answer, or the charts chosen at the step `options` (`options`: the list). The chain sends it
   * through its client, then the step is proven by its check.
   */
  release?: ReleaseAnswer;
  /** Done, its answer can be changed: a Change button reopens the choice (a need with more than one provider, a value). */
  change?: boolean;
  /** The answer it has now (a choice's id, a field's value): the choice drawn as picked when it is reopened. */
  answer?: string;
}
/** Where a generated step's answer goes: the chart, and its consent, a need, a value or the step `options`. */
export type ReleaseAnswer = { chart: string; consent: true } | { chart: string; need: string } | { chart: string; value: string } | { chart: string; options: true };
export interface ChainQuest { id: string; title: Text; steps: ChainStep[] }

export interface ChainS {
  state: ChainState;
  steps: ChainStep[];
  current?: string;
  /** A done step reopened to read. */
  open?: string;
  /** The step that was just proven (its mark fills once). */
  fresh?: string;
  /** The sentence for the polite region: "Step 3 of 6 done: …" (as data: n, the step's place among the steps, total, the step). */
  said?: { n: number; total: number; id: string } | { complete: true };
}

export type ChainE =
  | { type: "load"; steps: ChainStep[]; keep?: boolean }
  | { type: "done"; id: string; value?: Text }
  | { type: "skip"; id: string }
  | { type: "open"; id: string }
  | { type: "fold" }
  | { type: "reopen"; id: string };

/** The step that comes now: the first neither done, skipped nor locked. */
export function currentOf(steps: ChainStep[]): string | undefined {
  return steps.find(s => !s.done && !s.skipped && !s.locked)?.id;
}
/** A step's place among the steps (1 for the first); `was` when it is no longer there. */
const placeOf = (steps: ChainStep[], id: string, was: number) => { const i = steps.findIndex(x => x.id === id); return i < 0 ? was : i + 1; };
/** Each step's word of the closed list. */
export function stepState(s: ChainS, step: ChainStep): StepState {
  if (step.done) return "done";
  if (step.skipped) return "skipped";
  if (step.locked) return "locked";
  return step.id === s.current ? "current" : "next";
}
const settle = (s: ChainS): ChainS => {
  const current = currentOf(s.steps);
  const complete = s.steps.length > 0 && s.steps.every(x => x.done || x.skipped || (x.optional && !x.done && x.locked));
  return patch(s, { current, state: s.steps.length === 0 ? "idle" : complete ? "complete" : "active" });
};

export const chainMachine: Machine<ChainS, ChainE, never, { steps?: ChainStep[] }> = {
  states: CHAIN_STATES,
  initial: i => settle({ state: "idle", steps: i.steps ?? [] }),
  reduce(s, e) {
    switch (e.type) {
      // `keep`: the same quest drawn again (an answer changed which steps apply): what was just said stays.
      case "load": return { s: settle(e.keep ? patch(s, { steps: e.steps, open: e.steps.some(x => x.id === s.open) ? s.open : undefined, said: s.said && "n" in s.said ? { ...s.said, n: placeOf(e.steps, s.said.id, s.said.n), total: e.steps.length } : s.said }) : patch(s, { steps: e.steps, open: undefined, fresh: undefined, said: undefined })) };
      case "done": {
        const at = s.steps.findIndex(x => x.id === e.id);
        if (at < 0 || s.steps[at].done) return { s };
        const steps = s.steps.map((x, i) => (i === at ? { ...x, done: true, ...(e.value !== undefined ? { value: e.value } : {}) } : x));
        const next = settle(patch(s, { steps, fresh: e.id, open: s.open === e.id ? undefined : s.open }));
        // "Step 3 of 6 done": the step's own place among the steps, never how many are done (one skipped or proven
        // out of order would make them differ).
        return { s: patch(next, { said: next.state === "complete" ? { complete: true } : { n: at + 1, total: steps.length, id: e.id } }) };
      }
      case "skip": {
        const at = s.steps.findIndex(x => x.id === e.id);
        if (at < 0 || s.steps[at].done || !s.steps[at].optional) return { s };
        return { s: settle(patch(s, { steps: s.steps.map((x, i) => (i === at ? { ...x, skipped: true } : x)) })) };
      }
      case "open": {
        const step = s.steps.find(x => x.id === e.id);
        if (!step || !step.done || s.open === e.id) return { s };
        return { s: patch(s, { open: e.id }) };
      }
      case "fold": return s.open ? { s: patch(s, { open: undefined }) } : { s };
      case "reopen": {
        const at = s.steps.findIndex(x => x.id === e.id);
        if (at < 0 || !s.steps[at].done) return { s };
        return { s: settle(patch(s, { steps: s.steps.map((x, i) => (i === at ? { ...x, done: false } : x)), open: undefined, fresh: undefined, said: undefined })) };
      }
    }
    return { s };
  },
};

// ------------------------------------------------------------------------------------------ from a quest

/** A quest step as content/branches.json and the pack standard write it (the fields the chain reads). */
export interface QuestStepLike {
  id: string; kind?: string; title: Text; hint?: Text; why?: Text; optional?: boolean; cta?: Text; lead?: Text;
  run?: { do: string; args?: Record<string, unknown> }; check?: { type: string; [k: string]: unknown };
  choices?: unknown[]; inputs?: unknown[]; saves?: string;
  /** A generated choice step of many answers (the step `options`; set by the server). */
  many?: boolean | null;
  when?: { answer: string; equals?: unknown; in?: unknown[] };
  /** The selector a step a chart generates comes with (`consent`, `need:<id>`, `value:<id>`, …; set by the server). */
  selector?: string;
}

/**
 * Where the answer of a step a chart generates goes (RFC 0003 §7), read from its id and its selector, never guessed from
 * words: `consent` (selector `consent`), `need-<id>` (selector `need:<id>`), `value-<id>` (selector `value:<id>`),
 * `options` (selector `options`).
 * `chart`: the chart the quest renders (its `from.chart`); else the chart its check reads (`chart {id}`). Undefined for
 * any other step.
 */
export function releaseOf(step: Pick<QuestStepLike, "id" | "selector" | "check">, chart?: string): ReleaseAnswer | undefined {
  chart ??= step.check?.type === "chart" && typeof step.check.id === "string" ? step.check.id : undefined;
  if (!chart || !step.selector) return undefined;
  if (step.id === "consent" && step.selector === "consent") return { chart, consent: true };
  if (step.id === "options" && step.selector === "options") return { chart, options: true };
  const m = /^(need|value)-(.+)$/.exec(step.id);
  if (!m || step.selector !== `${m[1]}:${m[2]}`) return undefined;
  return m[1] === "need" ? { chart, need: m[2] } : { chart, value: m[2] };
}
/**
 * The answer a chart's step has now, read on the step as the server renders it (core/charts/quests.ts): a need answered
 * lists the provider it goes with first and recommends none (`needStep`; not answered, the proposed one is
 * `recommended`), a value's answer is its field's `default` (`valueStep`). Undefined when it has none.
 */
export function releaseAnswerOf(step: Pick<QuestStepLike, "id" | "selector" | "check" | "choices" | "inputs">): string | undefined {
  const r = releaseOf(step);
  if (!r || "consent" in r || "options" in r) return undefined;
  if ("need" in r) {
    const choices = (step.choices ?? []) as { id: string; recommended?: boolean }[];
    return choices.length && !choices.some(c => c.recommended) ? choices[0].id : undefined;
  }
  const d = (step.inputs as { default?: unknown }[] | undefined)?.[0]?.default;
  return d === undefined || d === "" ? undefined : String(d);
}
/** Whether a done step's answer may be changed: a need with more than one provider to pick, any value. */
export function changeable(r: ReleaseAnswer | undefined, choices: unknown[] | undefined): boolean {
  if (!r || "consent" in r || "options" in r) return false;
  return "need" in r ? (choices?.length ?? 0) > 1 : true;
}

/** Whether a step applies with these answers (`when`). */
export function applies(step: QuestStepLike, answers: Record<string, unknown>): boolean {
  const w = step.when;
  if (!w) return true;
  const v = answers[w.answer];
  if ("equals" in w) return v === w.equals;
  if (Array.isArray(w.in)) return w.in.includes(v);
  return v !== undefined;
}

/** The kind of a quest step for the chain: what it hosts. */
export function kindOf(step: QuestStepLike): StepKind {
  // A chart's consent (RFC 0003 §2): "What this asks for", then an explicit yes.
  if (step.id === "consent" && step.selector === "consent") return "consent";
  if (step.kind === "choice" || (step.choices && !step.run)) return "value";
  // A field to fill with no run (a chart's value step): its answer is the step.
  if (!step.run && step.inputs?.length) return "value";
  if (step.run?.do === "signin.cli") return "signin";
  if (step.run) return "part";
  if (step.kind === "consent") return "consent";
  return "proof";
}

/**
 * A quest's steps as the chain draws them, with the answers given so far: steps whose `when` does not hold are left
 * out (they come in when the answer changes), the chosen answer is the folded step's value.
 */
export function chainSteps(steps: QuestStepLike[], o: { answers?: Record<string, unknown>; done?: string[]; label?: (step: QuestStepLike, value: unknown) => Text; chart?: string } = {}): ChainStep[] {
  const answers = o.answers ?? {};
  return steps.filter(s => applies(s, answers)).map(s => {
    const release = releaseOf(s, o.chart);
    // A chart's step: its answer is the release's, as the server renders the step (never the save's).
    const answer = release ? releaseAnswerOf(s) : undefined;
    const value = release ? answer : s.saves ? answers[s.saves] : undefined;
    const kind = kindOf(s);
    return {
      id: s.id, title: s.title, kind, why: s.why, hint: s.hint, optional: s.optional, ...(s.cta ? { cta: s.cta } : {}), ...(s.lead ? { lead: s.lead } : {}),
      // A chart's answer is proven by its release (its check), not by the owner's word.
      proof: !release && (kind === "value" || s.check?.type === "seen") ? "word" : "machine",
      done: o.done?.includes(s.id) ?? false,
      ...(value !== undefined ? { value: o.label ? o.label(s, value) : String(value) } : {}),
      ...(s.run ? { run: s.run } : {}), ...(s.choices ? { choices: s.choices } : {}), ...(s.many ? { many: true } : {}), ...(s.inputs ? { inputs: s.inputs } : {}),
      ...(s.saves ? { saves: s.saves } : {}),
      ...(release ? { release, ...(changeable(release, s.choices) ? { change: true } : {}), ...(answer !== undefined ? { answer } : {}) } : {}),
    };
  });
}
