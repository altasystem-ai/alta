// One quest in full, as a reference: a compact header (title, type, reward, progress, and its links: track, go see,
// check again), then its steps as the quest panel draws them, to read (<alta-step-chain>): the step to do now has
// one button, "Do it in the quest panel", where every action is done; the story and the "why" under a "Why" fold.

import type { QuestView } from "../../core/quests/standard";
import { ROLE_COLOR, S } from "../app/state";
import { button, el } from "../app/dom";
import { L, T, agentName } from "../app/i18n";
import { poll, questOf } from "../app/engine";
import { persist } from "../app/save";
import { renderHud } from "../hud/topbar";
import { openPanel } from "../ui/panel";
import { closeWindow, rerenderWindow } from "../ui/window";
import { walkTo } from "../world/input";
import { decorate, milestones } from "./card";
import { chainStepOf, openInRail } from "./rail";
import { THEMES } from "../../packages/ui/src/elements/provider";

const firstOpen = (v: QuestView) => v.steps.find(s => !s.step.optional && s.status !== "done" && s.status !== "declared");

export function questDetail(box: HTMLElement, v: QuestView) {
  const q = v.quest, save = S.save;
  const head = el("div", "qdHead");
  const p = el("span", "portrait"); p.style.color = ROLE_COLOR(q.giver);
  p.title = agentName(q.giver);
  head.append(p, el("h2", "", L(q.title)));
  box.append(head);
  // One line: the type (added by its feature), the reward, the progress.
  const meta = el("div", "qMeta");
  meta.append(el("span", "chip xp", `+${q.reward.xp} XP`));
  for (const sk of q.reward.skills ?? []) {
    const skill = S.game.branches.flatMap(b => b.skills).find(x => x.id === sk);
    meta.append(el("span", "chip skill", `✦ ${skill ? L(skill.title) : sk}`));
  }
  const now = firstOpen(v);
  if (v.total > 1) meta.append(milestones(v, now?.step.id));
  box.append(meta);

  // Its links: follow it in the tracker, go to its giver, look again (unless a step has its own "Check again").
  const links = el("div", "qdLinks");
  const tracked = (save.tracked ?? []).includes(q.uid);
  if (v.status !== "done") links.append(button(tracked ? T("ui.untrack") : T("ui.track"), "linkBtn qdTrack", () => {
    S.save.tracked = tracked ? (S.save.tracked ?? []).filter(x => x !== q.uid) : [q.uid, ...(S.save.tracked ?? [])].slice(0, 5);
    persist(); renderHud(); rerenderWindow();
  }));
  links.append(button(T("ui.goTo", { name: agentName(q.giver) }), "linkBtn qdGo", () => { closeWindow(); walkTo(`agent:${q.giver}`); openPanel({ type: "giver", role: q.giver }); }));
  const recheck = button(T("ui.recheck"), "linkBtn qdRecheck", async b => { b.textContent = T("ui.checking"); await poll(true); rerenderWindow(); });
  links.append(recheck);
  box.append(links);

  if (v.status === "locked") {
    if (v.missing.length) box.append(el("div", "note", T("ui.requires", { list: v.missing.map(m => L(questOf(m)?.quest.title) || m).join(", ") })));
    const lvl = v.branch.acts.find(a => a.id === q.act)?.level;
    if (lvl && S.ev.level < lvl) box.append(el("div", "note", T("ui.levelGate", { n: lvl })));
  }
  if (v.proven) box.append(el("div", "note", T("ui.proven", { why: v.proven })));

  // The same step chain as the quest panel, to read; the step to do is done in the panel (one place for every action).
  const chain = document.createElement("alta-step-chain") as HTMLElement & { bodyFor?: unknown; show(q: unknown, steps: unknown[]): void };
  chain.className = "qdChain";
  chain.bodyFor = () => {
    const b = button(T("ui.openInRail"), "", () => { closeWindow(); openInRail(q.uid); });
    b.dataset.variant = "primary"; b.dataset.part = "open-in-rail";
    return { nodes: [b], stop() {} };
  };
  // In the library's look of the game (its first theme), as in the rail.
  const prov = document.createElement("alta-provider");
  prov.setAttribute("theme", THEMES[0]);
  prov.setAttribute("lang", S.lang);
  prov.append(chain);
  box.append(prov);
  chain.show({ id: `journal:${q.uid}`, title: q.title }, v.steps.map(sv => chainStepOf(v, sv)));
  recheckTail(box, v);
}

/** The story under a "Why" fold, and the feature's decorations. */
function recheckTail(box: HTMLElement, v: QuestView) {
  const q = v.quest;
  // The story, folded: the giver's words and why it matters.
  if (q.quote || q.why) {
    const why = el("details", "det qdWhy");
    why.append(el("summary", "", T("ui.why")));
    const body = el("div", "qdWhyBody");
    if (q.quote) body.append(el("div", "say", L(q.quote)));
    if (q.why) body.append(el("p", "gloss", L(q.why)));
    why.append(body);
    box.append(why);
  }
  decorate(v, "detail", box);
}
