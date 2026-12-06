// The quest log: branch tabs, acts and quest cards on the left, the selected quest on the right.

import { nextQuest } from "../../core/quests/standard";
import { S } from "../app/state";
import { button, el } from "../app/dom";
import { L, T } from "../app/i18n";
import { rerenderWindow } from "../ui/window";
import { questCard } from "./card";
import { questDetail } from "./detail";
import { registry } from "../app/registry";

export const hiddenHere = (v: { status: string; unavailable?: { reason: string } }) => v.status === "unavailable" && v.unavailable?.reason === "host";

export function questWindow(body: HTMLElement) {
  const win = S.win!, game = S.game;
  // On a phone one column shows: the list, or the quest picked (with a way back to the list).
  const cols = el("div", "cols" + (win.picked ? " picked" : "")), left = el("div", "col"), right = el("div", "col");
  cols.append(left, right);
  body.append(cols);
  const branch = game.branches.find(b => b.id === win.branch) ?? game.branches[0];
  win.branch = branch.id;
  const tabs = el("div", "branchTabs");
  for (const b of game.branches) {
    tabs.append(button(`${L(b.title)}${b.price === "paid" ? " · " + T("ui.paid") : ""}`, b.id === branch.id ? "on" : "", () => { S.win!.branch = b.id; S.win!.uid = undefined; S.win!.picked = false; rerenderWindow(); }));
  }
  left.append(tabs);
  // Sections registered by features (daily, repairs…): the quests they match, across branches, above the acts.
  for (const sec of registry.sections) {
    const vs = S.ev.views.filter(v => { try { return !hiddenHere(v) && sec.match(v); } catch { return false; } });
    if (!vs.length) continue;
    const h = el("div", "actHead", sec.title()); h.dataset.section = sec.id; h.append(el("span", "", `${vs.filter(v => v.status === "done").length}/${vs.length}`));
    left.append(h);
    sec.header?.(left);
    for (const v of vs) left.append(questCard(v, () => { S.win!.uid = v.quest.uid; S.win!.branch = v.branch.id; S.win!.picked = true; rerenderWindow(); }, v.quest.uid === win.uid));
  }
  if (!branch.quests.length) {
    left.append(el("p", "gloss", L(branch.summary)));
    if (branch.requires?.length) left.append(el("p", "gloss", T("ui.branchLocked", { list: branch.requires.join(", ") })));
    if (branch.planned) left.append(el("p", "gloss", T("ui.planned", { q: branch.planned.quests })));
    right.append(el("h2", "", L(branch.title)), el("p", "gloss", L(branch.why) || L(branch.summary)));
    return;
  }
  // A quest of the other door (unavailable for the reason "host") is not listed (ONBOARDING-V2 §2.1).
  const views = S.ev.views.filter(v => v.branch.id === branch.id && !hiddenHere(v));
  if (!win.uid || !views.some(v => v.quest.uid === win.uid)) win.uid = (nextQuest(views) ?? views[0]).quest.uid;
  for (const act of [...branch.acts].sort((a, b) => a.id - b.id)) {
    const inAct = views.filter(v => v.quest.act === act.id);
    if (!inAct.length) continue;
    const h = el("div", "actHead", L(act.title)); h.append(el("span", "", `${inAct.filter(v => v.status === "done").length}/${inAct.length}`));
    left.append(h);
    if (act.sub) left.append(el("small", "gloss", L(act.sub)));
    for (const v of inAct) left.append(questCard(v, () => { S.win!.uid = v.quest.uid; S.win!.picked = true; rerenderWindow(); }, v.quest.uid === win.uid));
  }
  right.append(button(T("ui.back"), "linkBtn colBack", () => { S.win!.picked = false; rerenderWindow(); }));
  questDetail(right, views.find(v => v.quest.uid === win.uid)!);
}
