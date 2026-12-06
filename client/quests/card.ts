// A quest as a card (giver panel, journal, character window) and the status icon shared by quests and steps.

import type { QuestView } from "../../core/quests/standard";
import { bar, el } from "../app/dom";
import { S } from "../app/state";
import { L, T } from "../app/i18n";
import { registry, type QuestPlace } from "../app/registry";

/** Lets the features decorate a quest where it is shown (type badge, mission mark…). */
export function decorate(v: QuestView, where: QuestPlace, node: HTMLElement) {
  for (const fn of registry.decorators) { try { fn(v, where, node); } catch {} }
}

export const order = (v: QuestView) => ({ active: 0, open: 1, cooldown: 2, locked: 2, unavailable: 3, done: 3 })[v.status] * 100 + v.quest.act;

/**
 * One node per required step shown, a bar on small screens, and the progress said in words. While a choice not made
 * yet can still add steps (a step `when` an answer not given), the total would change under the player's eyes: then
 * only the bar shows, and the words say "Step 3", never "2 of 6".
 */
export function milestones(v: QuestView, current?: string) {
  const answers = S.save?.answers ?? {};
  const grows = v.status !== "done" && v.quest.steps.some(s => s.when && answers[s.when.answer] === undefined);
  const box = el("div", "qMiles" + (grows ? " grows" : ""));
  const track = el("div", "nodes"); track.setAttribute("aria-hidden", "true");
  const req = v.steps.filter(s => !s.step.optional);
  const lit = (s: (typeof req)[number]) => v.status === "done" || s.status === "done" || s.status === "declared";
  req.forEach((s, i) => {
    if (i) track.append(el("span", "link" + (lit(s) ? " lit" : "")));
    const n = el("span", "node " + (v.status === "done" || s.status === "done" ? "done" : s.status === "declared" ? "word" : s.step.id === current ? "now" : "todo"));
    n.dataset.step = s.step.id;
    track.append(n);
  });
  const done = req.filter(lit).length;
  const at = current ? req.findIndex(s => s.step.id === current) + 1 : done + 1;
  box.append(track, bar(req.length ? done / req.length : 1, "bar qBar"), el("span", "qCount", grows ? T("ui.stepNo", { n: at || done + 1 }) : T("ui.stepProgress", { done, total: req.length })));
  return box;
}

export function statusIcon(s: string) { return el("span", `st ${s}`, s === "done" || s === "declared" ? "✓" : s === "locked" ? "·" : s === "failing" ? "!" : s === "active" ? "…" : ""); }

export function questCard(v: QuestView, onclick: () => void, selected = false) {
  const b = el("button", `qcard ${v.status}${selected ? " sel" : ""}`);
  b.dataset.uid = v.quest.uid;
  const head = el("b"); head.append(statusIcon(v.status), document.createTextNode(L(v.quest.title)));
  b.append(head);
  if (v.quest.summary) b.append(el("small", "", L(v.quest.summary)));
  const meta = el("div", "meta");
  const chips = el("span"); chips.append(el("span", "chip xp", `+${v.quest.reward.xp} XP`));
  meta.append(chips, el("span", "", v.status === "locked" ? T("ui.status.locked") : `${v.done}/${v.total} · ${T(`ui.status.${v.status}`)}`));
  b.append(meta);
  if (v.status === "active") b.append(bar(v.done / Math.max(v.total, 1)));
  b.onclick = onclick;
  decorate(v, "card", b);
  return b;
}
