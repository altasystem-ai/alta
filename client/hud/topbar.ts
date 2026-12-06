// Top of the screen: level orb, XP bar, progress; then the rest of the HUD. The state card (demo or live, what is
// measured) is not on the map: it is in the Configure window (stateCard).

import { S } from "../app/state";
import { $, el } from "../app/dom";
import { L, T, levelWord } from "../app/i18n";
import { nextQuest } from "../../core/quests/standard";
import { renderParty } from "./party";
import { renderTracker } from "./tracker";
import { renderActionBar, slot } from "./actionbar";

export function renderHud() {
  const { world, ev } = S;
  if (!world || !ev) return;
  const done = ev.views.filter(v => v.status === "done").length;
  const real = ev.views.filter(v => v.quest.steps.length && !(v.status === "unavailable" && v.unavailable?.reason === "host")).length;
  const nq = nextQuest(ev.views);
  const act = nq ? nq.branch.acts.find(a => a.id === nq.quest.act) : undefined;
  $("lvlOrb").textContent = String(ev.level);
  $("lvlOrb").title = `${levelWord()} ${ev.level}`;
  $("actName").textContent = `${levelWord()} ${ev.level}${act ? " · " + L(act.title) : ""}`;
  $("xpText").textContent = ev.next === null ? `${ev.xp} XP · ${T("ui.maxLevel")}` : `${ev.xp - ev.floor} / ${ev.next - ev.floor} XP ${T("ui.toLevel", { n: ev.level + 1 })}`;
  $("xpBar").style.width = `${ev.next === null ? 100 : Math.round(((ev.xp - ev.floor) / (ev.next - ev.floor)) * 100)}%`;
  $("progText").textContent = `${T("ui.progress")} · ${T("ui.questsDone", { done, total: real })} (${Math.round((done / Math.max(real, 1)) * 100)}%)`;
  $("skillText").textContent = T("ui.skillsOwned", { n: ev.skills.size, total: ev.totalSkills });

  renderParty();
  renderTracker();
  renderActionBar();
}

$("lvlOrb").onclick = () => slot("character");

/** Where the map comes from (demo or live), what is measured, declared or without a source, and the balance. */
export function stateCard(): HTMLElement {
  const { world } = S;
  const card = el("div", "card small");
  card.id = "stateCard";
  const live = el("div"); live.id = "liveBadge";
  live.append(el("span", `badge ${world.demo ? "demo" : "live"}`, world.demo ? T("ui.demo") : T("ui.live")));
  if (!world.demo && world.owner) live.append(document.createTextNode(` · ${world.owner}`));
  const counts = el("div", "", T("ui.counts", { measured: world.counts.measured, declared: world.counts.declared, mock: world.counts.mock }));
  counts.id = "counts";
  const b = world.balance.value;
  const bal = el("div", "", `${T("ui.balance")}: ${b === null ? T("ui.balanceNone") : `${Math.round((1 - b) * 100)}%`}`);
  bal.id = "balance";
  card.append(live, counts, bal);
  return card;
}
