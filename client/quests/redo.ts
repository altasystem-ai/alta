// A choice taken back ("Change") and picked again with another answer: every step whose action reads that answer
// (`run.args` holding `{ "answer": <key> }`) has to run again with the new value. Until its run succeeds here, its
// earlier proof is set aside: its check reads as failing, so the quest asks for that step again ("Finish setting up
// its mind" after a new mind). Picking the same answer again changes nothing. The save keeps both lists
// (`changed`, `redo`), so a reload in between loses nothing.

import { allQuests, checkKey, RENDERER_CHECKS, stepKey, type CheckResult, type Choice, type Game, type Step, type StepView } from "../../core/quests/standard";
import { isPerOSTable } from "../../core/platform/platform";
import type { Save } from "../app/state";

/** Whether a step's action (on any system) reads this answer. */
export function readsAnswer(s: Step, key: string): boolean {
  if (!s.run) return false;
  const specs = isPerOSTable(s.run) ? Object.values(s.run) : [s.run];
  return specs.some(r => Object.values((r as { args?: Record<string, unknown> })?.args ?? {})
    .some(a => !!a && typeof a === "object" && (a as { answer?: unknown }).answer === key));
}

/** The answer key a choice step saves into. */
export const answerOf = (sv: StepView) => sv.step.saves ?? sv.key;

/** Takes a choice back: its answer is forgotten, the one before is kept until a new one is picked. */
export function takeBack(save: Save, sv: StepView) {
  const key = answerOf(sv), was = save.answers?.[key];
  if (!was) return;
  delete save.answers![key];
  save.changed ??= {};
  save.changed[key] ??= was;
}

/** Picks an answer; when it differs from the one taken back, the steps that read it are to run again. */
export function pickAnswer(save: Save, game: Game, sv: StepView, c: Choice) {
  const key = answerOf(sv), was = save.changed?.[key];
  save.answers ??= {};
  save.answers[key] = c.id;
  if (save.changed) { delete save.changed[key]; if (!Object.keys(save.changed).length) delete save.changed; }
  if (was === undefined || was === c.id) return;
  const redo = new Set(save.redo ?? []);
  for (const { q } of allQuests(game)) for (const s of q.steps) if (s.check && readsAnswer(s, key)) redo.add(stepKey(q, s));
  save.redo = [...redo];
}

/** The step ran again with success here: its proof counts again. */
export function ranAgain(save: Save, key: string): boolean {
  if (!save.redo?.includes(key)) return false;
  save.redo = save.redo.filter(k => k !== key);
  if (!save.redo.length) delete save.redo;
  return true;
}

/**
 * The checks the quests are evaluated with: those of the steps to run again set aside (a failing result that says
 * why). A check of the game itself (an answer, a scene) is never set aside: it has no run to redo.
 */
export function withRedo(checks: Record<string, CheckResult>, game: Game, save: Save): Record<string, CheckResult> {
  if (!save.redo?.length) return checks;
  const out = { ...checks };
  for (const { q } of allQuests(game)) for (const s of q.steps) {
    if (!s.check || RENDERER_CHECKS.has(s.check.type) || !save.redo.includes(stepKey(q, s))) continue;
    out[checkKey(s.check)] = { status: "fail", detail: "to do again: a choice it reads changed" };
  }
  return out;
}
