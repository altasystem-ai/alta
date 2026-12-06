// The character window: the Daemon, its level and stats on the left, progress by act and quests done on the right.

import { ROLE_COLOR, S } from "../app/state";
import { $, bar, el } from "../app/dom";
import { L, T, daemonName, levelWord, roleLabel } from "../app/i18n";
import { questCard } from "../quests/card";
import { openWindow } from "../ui/window";

export function characterWindow(body: HTMLElement) {
  const { world, ev, game } = S;
  const cols = el("div", "cols"), left = el("div", "col"), right = el("div", "col");
  cols.append(left, right);
  body.append(cols);
  const g = el("div", "giver");
  const p = el("span", "portrait"); p.style.color = ROLE_COLOR("daemon");
  const who = el("div"); who.append(el("h2", "", daemonName()), el("small", "", `${roleLabel("daemon")} · ${levelWord()} ${ev.level}`));
  g.append(p, who);
  left.append(g, bar(ev.next === null ? 1 : (ev.xp - ev.floor) / (ev.next - ev.floor), "bar big"), el("p", "gloss", $("xpText").textContent ?? ""));
  left.append(el("h3", "", T("ui.stats")));
  const mods = world.entities.filter(e => e.kind === "module" || e.kind === "account" || e.kind === "device" || e.kind === "interface");
  const autos = world.entities.filter(e => e.kind.startsWith("automation"));
  const agents = world.entities.filter(e => e.kind === "agent");
  const stats = el("div", "stats");
  const stat = (v: string, k: string) => { const s = el("div", "stat"); s.append(el("b", "", v), el("small", "", k)); stats.append(s); };
  stat(`${mods.filter(m => m.state === "running").length}/${mods.filter(m => m.state !== "available").length}`, T("ui.statModules"));
  stat(`${autos.filter(a => a.state === "ok").length}/${autos.length}`, T("ui.statAutomations"));
  stat(String(autos.filter(a => a.state === "error").length), T("ui.statErrors"));
  stat(`${agents.filter(a => a.state === "running").length}/${agents.length}`, T("ui.statAgents"));
  stat(`${ev.skills.size}/${ev.totalSkills}`, T("ui.skills"));
  stat(world.balance.value === null ? "—" : `${Math.round((1 - world.balance.value) * 100)}%`, T("ui.balance"));
  left.append(stats, el("p", "gloss", T("ui.counts", { measured: world.counts.measured, declared: world.counts.declared, mock: world.counts.mock })));
  left.append(el("small", "gloss", S.gameSource));

  right.append(el("h3", "", T("ui.byAct")));
  for (const b of game.branches.filter(b => b.quests.length)) {
    for (const act of [...b.acts].sort((x, y) => x.id - y.id)) {
      const vs = ev.views.filter(v => v.branch.id === b.id && v.quest.act === act.id && v.quest.steps.length && !(v.status === "unavailable" && v.unavailable?.reason === "host"));
      if (!vs.length) continue;
      const d = vs.filter(v => v.status === "done").length;
      const row = el("div", "actRow"), top = el("div");
      top.append(el("span", "", `${L(b.title)} · ${L(act.title)}`), el("span", "", `${d}/${vs.length}`));
      row.append(top, bar(d / vs.length, "bar" + (d === vs.length ? " ok" : "")));
      right.append(row);
    }
  }
  right.append(el("h3", "", T("ui.recent")));
  for (const v of ev.views.filter(v => v.status === "done")) right.append(questCard(v, () => openWindow({ tab: "quests", uid: v.quest.uid })));
}
