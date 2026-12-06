// The big window: one tab at a time (quest log, character, skills, configuration).

import { S, type WinTab } from "../app/state";
import { $, button, el } from "../app/dom";
import { T } from "../app/i18n";
import { renderActionBar } from "../hud/actionbar";
import { questWindow } from "../quests/log";
import { characterWindow } from "../windows/character";
import { configWindow } from "../windows/config";
import { skillsWindow } from "../windows/skills";
import { closePanel } from "./panel";
import { registry, shownTabs } from "../app/registry";

const CORE: WinTab[] = ["quests", "character", "skills", "openclaw"];

export function openWindow(w: { tab: WinTab; uid?: string; arg?: unknown }) {
  S.win = { tab: w.tab, uid: w.uid ?? S.win?.uid, branch: w.uid ? w.uid.split(".")[0] : S.win?.branch, arg: w.arg, picked: w.uid ? true : S.win?.tab === w.tab && !!S.win?.picked };
  closePanel();
  rerenderWindow();
  renderActionBar();
}
export function closeWindow() { S.win = null; $("window").hidden = true; document.body.classList.remove("windowed"); renderActionBar(); }
$("winClose").onclick = closeWindow;

export function rerenderWindow() {
  const win = S.win;
  if (!win || !S.ev) return;
  $("window").hidden = false;
  // While the window is open, the tracker and the party do not peek out around it.
  document.body.classList.add("windowed");
  const head = $("winHead");
  head.replaceChildren();
  for (const tab of CORE) head.append(button(tab === "openclaw" ? T("ui.config") : T(`ui.${tab}`), tab === win.tab ? "on" : "", () => openWindow({ tab })));
  // Tabs registered by features, in their order, after the core's.
  for (const t of shownTabs()) {
    const b = button(`${t.icon} ${t.label()}`, t.id === win.tab ? "on" : "", () => openWindow({ tab: t.id }));
    b.dataset.tab = t.id;
    const n = t.badge?.(); if (n) b.append(el("span", "num", n));
    head.append(b);
  }
  const body = $("winBody");
  const scroll = [...body.querySelectorAll(".col")].map(c => c.scrollTop);
  body.replaceChildren();
  const extra = shownTabs().find(t => t.id === win.tab);
  if (win.tab === "quests") questWindow(body);
  else if (win.tab === "character") characterWindow(body);
  else if (win.tab === "openclaw") configWindow(body);
  else if (extra) extra.render(body, win.arg);
  else skillsWindow(body);
  body.querySelectorAll(".col").forEach((c, i) => { c.scrollTop = scroll[i] ?? 0; });
}
