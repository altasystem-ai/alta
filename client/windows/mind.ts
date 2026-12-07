// The Daemon's mind in Configure: the answer of "Choose its mind" (the need `mind` of the chart the wake quest renders,
// RFC 0003), what proves it (the signed-in tool, the model OpenClaw thinks with) and "Change". "Change" opens the quest
// in the quest panel with its need step reopened (its Change button): the provider picked there goes to the chart's
// release, then the steps that follow from it (sign-in or local model, then the rest of the mind) each with its plan
// card. Nothing runs before the player agrees on a card. On a Mac and on a hosted world alike: the steps the host does
// not play are not shown there.

import { signinTool } from "../../core/runs/signin";
import type { QuestView, StepView } from "../../core/quests/standard";
import { releaseAnswerOf, type QuestStepLike } from "../../packages/ui-core/src/index";
import { S } from "../app/state";
import { button, el } from "../app/dom";
import { L, T } from "../app/i18n";
import { questOf } from "../app/engine";
import { changeInRail } from "../quests/rail";
import { guideOn, renderGuide } from "../guide/guide";
import { closeWindow } from "../ui/window";

/** Where the mind is chosen: the need step of the wake quest. */
const MIND = { quest: "core.wake", step: "need-mind", selector: "need:mind" } as const;

const done = (s: StepView) => s.status === "done" || s.status === "declared";

/** The words under the mind: signed in, thinks with which model, or what is left to do. */
function proofWords(v: QuestView, sv: StepView, mindModel?: string): string[] {
  // The steps that come with the need (its sign-ins, its bind into the runtime). All proven, the mind is ready.
  const after = v.steps.filter(s => s !== sv && (s.step as { selector?: string }).selector === MIND.selector);
  const words: string[] = [];
  const signin = after.find(s => s.step.check?.type === "signin");
  const tool = signin && signinTool(signin.step.check?.tool);
  if (signin && done(signin) && tool) words.push(T("ui.mind.signedIn", { tool: tool.product }));
  const model = after.find(s => s.step.check?.type === "model");
  if (model && done(model)) words.push(mindModel ? T("ui.mind.model", { model: mindModel }) : T("ui.mind.thinks"));
  if (after.some(s => !done(s))) words.push(T("ui.mind.unfinished"));
  return words;
}

/** The mind's row: null when this world has no such choice (another game, a quest unavailable here). */
export function mindCard(): HTMLElement | null {
  const v = questOf(MIND.quest);
  if (!v || v.status === "unavailable") return null;
  const sv = v.steps.find(s => s.step.id === MIND.step && s.step.kind === "choice");
  if (!sv) return null;
  const card = el("div", "card small cfgMind");
  card.id = "mindCard";
  const answer = done(sv) ? releaseAnswerOf(sv.step as QuestStepLike) : undefined;
  const choice = sv.step.choices?.find(c => c.id === answer);
  const row = el("div", "cfgMindRow");
  const txt = el("div", "cfgMindText");
  txt.append(el("small", "k", T("ui.mind")), el("b", "cfgMindVal", choice ? L(choice.label) : T("ui.mind.notChosen")));
  const words = choice ? proofWords(v, sv, S.mindModel ?? undefined) : [];
  if (words.length) {
    // One piece per proof, kept whole on its line when it fits.
    const proof = el("small", "gloss cfgMindProof");
    words.forEach((w, i) => { if (i) proof.append(" · "); proof.append(el("span", "", w)); });
    txt.append(proof);
  }
  const locked = v.status === "locked";
  // Only a choice to change: one provider fits here, nothing to pick.
  const can = (sv.step.choices?.length ?? 0) > 1;
  if (!choice || can) {
    const go = button(choice ? T("ui.choice.change") : T("ui.mind.choose"), "btn small cfgMindChange", () => openMind(!!choice), locked);
    go.setAttribute("aria-label", `${choice ? T("ui.choice.change") : T("ui.mind.choose")} · ${T("ui.mind")}`);
    row.append(txt, go);
  } else row.append(txt);
  card.append(row);
  return card;
}

/** "Change": the quest in the quest panel, its need step reopened (a choice not made yet: the step to do). */
function openMind(chosen: boolean) {
  closeWindow();
  if (guideOn()) renderGuide();
  changeInRail(MIND.quest, chosen ? MIND.step : undefined);
}
