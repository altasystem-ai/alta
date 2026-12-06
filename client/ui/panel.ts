// The side panel: a thing of the world (inspect) or an agent and its quests (giver).

import type { AgentRole } from "../../core/worldmodel/types";
import { ROLE_COLOR, S, type PanelState } from "../app/state";
import { $, button, el } from "../app/dom";
import { T, agentName, every, has, kindGloss, kindLabel, roleGloss, roleLabel } from "../app/i18n";
import { giverQuests } from "../app/engine";
import { order, questCard } from "../quests/card";
import { configButton } from "../windows/config";
import { openWindow } from "./window";
import { registry } from "../app/registry";

export function openPanel(p: PanelState) { S.panel = p; rerenderPanel(); }
export function closePanel() { S.panel = null; $("panel").hidden = true; }
$("panelClose").onclick = closePanel;

export function rerenderPanel() {
  if (!S.panel || !S.world || !S.ev) return;
  const box = $("panelBody");
  box.replaceChildren();
  $("panel").hidden = false;
  const p = S.panel;
  if (p.type === "inspect") inspectPanel(box, p.id);
  else if (p.type === "giver") giverPanel(box, p.role);
  else { const render = registry.panels.get(p.name); if (render) render(box, p.arg); else closePanel(); }
}

function inspectPanel(box: HTMLElement, id: string) {
  const e = S.world.entities.find(x => x.id === id);
  if (!e) { closePanel(); return; }
  const isThing = !(e.kind === "agent" || e.kind === "core" || e.kind === "market");
  box.append(el("h2", "", isThing ? e.name : kindLabel(e)), el("p", "gloss", `${kindLabel(e)} · ${kindGloss(e)}`));
  if (e.prov === "mock") box.append(el("div", "note mock", `${T("ui.mockTag")} · ${T("ui.mockLong")}`));
  const dl = el("dl");
  const row = (k: string, v: string) => { dl.append(el("dt", "", k), el("dd", "", v)); };
  row(T("ui.real"), e.name);
  row(T("ui.state"), e.state);
  row(T("ui.provenance"), T(`ui.prov.${e.prov}`));
  if (e.periodS) row("", T("ui.every", { period: every(e.periodS) }));
  if (e.role && e.kind.startsWith("automation")) row(T("ui.agent"), agentName(e.role));
  const s = e.src;
  row(T("ui.source"), s ? [s.file, s.key, s.cmd, s.probe].filter(Boolean).join(" · ") : "—");
  if (e.measuredAt) row(T("ui.measured"), e.measuredAt);
  box.append(dl);
  const ib = el("div", "btns");
  // Buttons added by features (repair, install…), the primary ones first.
  const actions = registry.entityActions.map(fn => { try { return fn(e); } catch { return null; } }).filter((a): a is NonNullable<typeof a> => !!a);
  for (const a of [...actions.filter(x => x.primary), ...actions.filter(x => !x.primary)]) ib.append(button(a.label, a.primary ? "btn small primary" : "btn small", () => a.run()));
  ib.append(configButton(e.kind.startsWith("automation") ? "cron" : e.kind === "interface" ? "channels" : "config"));
  box.append(ib);
  if (e.notes?.length) { const ul = el("ul"); for (const n of e.notes) ul.append(el("li", "", n)); box.append(ul); }
  const related = S.ev.views.filter(v => v.steps.some(st => st.check?.detail?.includes(` ${e.name} `) || st.check?.detail?.includes(`"${e.name}"`)));
  if (related.length) {
    box.append(el("h3", "", T("ui.quests")));
    for (const v of related) box.append(questCard(v, () => openWindow({ tab: "quests", uid: v.quest.uid })));
  }
}

function giverPanel(box: HTMLElement, role: string) {
  const g = el("div", "giver");
  const p = el("span", "portrait"); p.style.color = ROLE_COLOR(role);
  const who = el("div"); who.append(el("h2", "", agentName(role)), el("small", "", `${roleLabel(role)} · ${roleGloss(role)}`));
  g.append(p, who);
  box.append(g);
  if (has(`giver.${role}`)) box.append(el("div", "say", T(`giver.${role}`)));
  box.append(el("h3", "", T("ui.giverQuests", { name: agentName(role) })));
  const qs = giverQuests(role).sort((a, b) => order(a) - order(b));
  if (!qs.length) box.append(el("p", "gloss", T("ui.noQuests")));
  for (const v of qs) box.append(questCard(v, () => openWindow({ tab: "quests", uid: v.quest.uid })));
  const e = S.world.entities.find(x => x.role === role && (x.kind === "agent" || x.kind === "core"));
  const gb = el("div", "btns");
  if (e) gb.append(button(T("ui.source"), "btn small", () => openPanel({ type: "inspect", id: e.id })));
  gb.append(configButton("agents"));
  box.append(gb);
}
