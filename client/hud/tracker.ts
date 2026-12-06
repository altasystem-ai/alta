// Right of the screen: four quests followed, the first with its next step and its bar; a click opens the quest log on
// that quest.

import type { QuestView, StepView } from "../../core/quests/standard";
import { S } from "../app/state";
import { $, bar, el } from "../app/dom";
import { L, T, agentName } from "../app/i18n";
import { questOf } from "../app/engine";
import { decorate } from "../quests/card";
import { openInRail } from "../quests/rail";

function trackedViews(): QuestView[] {
  const tracked = (S.save.tracked ?? []).map(questOf).filter((v): v is QuestView => !!v && v.status !== "done");
  if (tracked.length) return tracked.slice(0, 4);
  return S.ev.views.filter(v => v.status === "active" || v.status === "open")
    .sort((a, b) => (a.status === "active" ? 0 : 1) - (b.status === "active" ? 0 : 1) || Number(!!b.quest.main) - Number(!!a.quest.main) || a.quest.act - b.quest.act)
    .slice(0, 4);
}

function nextStep(v: QuestView): StepView | undefined {
  return v.steps.find(s => !s.step.optional && (s.status === "open" || s.status === "failing"));
}

export function renderTracker() {
  const box = $("tracker");
  box.replaceChildren(el("h4", "", T("ui.tracker")));
  const list = trackedViews();
  if (!list.length) box.append(el("small", "gloss", T("ui.trackerEmpty")));
  for (const v of list) {
    const b = el("button", "tq");
    b.dataset.uid = v.quest.uid;
    const head = el("b", "", L(v.quest.title)); head.append(el("span", "", `${v.done}/${v.total}`));
    const ns = nextStep(v);
    // Only the first line keeps its next step and its bar (CSS): the others are one line each.
    b.append(head, el("small", "", ns ? T("ui.next", { step: L(ns.step.title) }) : agentName(v.quest.giver)), bar(v.done / Math.max(v.total, 1)));
    // With the rail, the quest opens there; else in the journal.
    b.onclick = () => openInRail(v.quest.uid);
    decorate(v, "tracker", b);
    box.append(b);
  }
}
