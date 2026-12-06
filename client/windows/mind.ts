// The Daemon's mind in Configure: the answer of "Choose its mind" (quest "Wake your Daemon"), what proves it (the
// signed-in tool, the model OpenClaw thinks with) and "Change". "Change" takes the answer back and opens the quest in the
// quest panel, on its choice (as picking another answer on the reopened step does there); then the steps that follow
// from it (sign-in or local model, then the rest of the mind) each with its plan card. Nothing runs or is written before the player
// agrees on a card. On a Mac and on a hosted world alike: the steps the host does not play are not shown there.

import { pick } from "../../core/platform/platform";
import { signinTool } from "../../core/runs/signin";
import type { QuestView, StepView } from "../../core/quests/standard";
import { S } from "../app/state";
import { button, el } from "../app/dom";
import { L, T } from "../app/i18n";
import { questOf } from "../app/engine";
import { answerOf, readsAnswer, takeBack } from "../quests/redo";
import { openInRail } from "../quests/rail";
import { persist } from "../app/save";
import { recompute } from "../app/engine";
import { guideOn, renderGuide } from "../guide/guide";
import { closeWindow } from "../ui/window";

/** Where the mind is chosen: the choice step of the wake quest. */
const MIND = { quest: "core.wake", step: "mind" } as const;

const done = (s: StepView) => s.status === "done" || s.status === "declared";

/** The words under the mind: signed in, thinks with which model, or what is left to do. */
function proofWords(v: QuestView, sv: StepView): string[] {
  if (!sv.answer) return [];
  // The steps that follow from this answer: shown by it (`when`), or whose action reads it. All proven, the mind is ready.
  const key = answerOf(sv);
  const after = v.steps.filter(s => !s.step.optional && (s.step.when?.answer === key || readsAnswer(s.step, key)));
  const own = after.filter(s => s.step.when?.answer === key);
  const words: string[] = [];
  const signin = own.find(s => s.step.check?.type === "signin");
  const tool = signin && signinTool(signin.step.check?.tool ?? pick(signin.step.run ?? null, S.host?.os ?? S.os)?.args?.tool);
  if (signin && done(signin) && tool) words.push(T("ui.mind.signedIn", { tool: tool.product }));
  const model = own.find(s => s.step.check?.type === "model");
  if (model && done(model)) words.push(S.mindModel ? T("ui.mind.model", { model: S.mindModel }) : T("ui.mind.thinks"));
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
  const choice = sv.step.choices?.find(c => c.id === sv.answer);
  const row = el("div", "cfgMindRow");
  const txt = el("div", "cfgMindText");
  txt.append(el("small", "k", T("ui.mind")), el("b", "cfgMindVal", choice ? L(choice.label) : T("ui.mind.notChosen")));
  const words = proofWords(v, sv);
  if (words.length && choice) {
    // One piece per proof, kept whole on its line when it fits.
    const proof = el("small", "gloss cfgMindProof");
    words.forEach((w, i) => { if (i) proof.append(" · "); proof.append(el("span", "", w)); });
    txt.append(proof);
  }
  const locked = v.status === "locked";
  const go = button(sv.answer ? T("ui.choice.change") : T("ui.mind.choose"), "btn small cfgMindChange", () => openMind(sv), locked);
  go.setAttribute("aria-label", `${sv.answer ? T("ui.choice.change") : T("ui.mind.choose")} · ${T("ui.mind")}`);
  row.append(txt, go);
  card.append(row);
  return card;
}

/** "Change": the choice is taken back, then shown in the quest panel, the focus on it. */
function openMind(sv: StepView) {
  if (sv.answer) { takeBack(S.save, sv); persist(); recompute(); }
  closeWindow();
  if (guideOn()) renderGuide();
  openInRail(MIND.quest);
}
