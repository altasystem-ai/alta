// Bottom of the screen: the action bar; each slot opens a window or toggles something.

import { S, universes, type WinTab } from "../app/state";
import { $, el } from "../app/dom";
import { T } from "../app/i18n";
import { persist } from "../app/save";
import { closeWindow, openWindow } from "../ui/window";
import { applyUniverse } from "./switch";
import { registry, shownTabs } from "../app/registry";
import { bus } from "../app/bus";

const SLOTS = [
  { id: "quests", key: "L", ic: "📜", label: () => T("ui.quests") },
  { id: "character", key: "C", ic: "🛡", label: () => T("ui.character") },
  { id: "skills", key: "K", ic: "✦", label: () => T("ui.skills") },
  { id: "map", key: "M", ic: "🧭", label: () => T("ui.map") },
  { id: "openclaw", key: "O", ic: "⚙", label: () => T("ui.config") },
  { id: "universe", key: "U", ic: "🌐", label: () => T("ui.universe") },
  { id: "lang", key: "", ic: "Aa", label: () => T("ui.lang") },
];

export function renderActionBar() {
  if (!S.ev) return;
  const ab = $("actionbar");
  ab.replaceChildren();
  // Tabs registered by features with `slot: true` sit before the universe and language slots.
  const extra = shownTabs().filter(t => t.slot).map(t => ({ id: t.id, key: t.key?.toUpperCase() ?? "", ic: t.icon, label: t.label }));
  const slots = [...SLOTS.slice(0, 5), ...extra, ...SLOTS.slice(5)];
  for (const s of slots) {
    const b = el("button", "slot" + (S.win?.tab === s.id ? " on" : ""));
    b.dataset.slot = s.id;
    if (s.key) b.append(el("kbd", "", s.key));
    b.append(el("span", "ic", s.ic), el("span", "", s.label()));
    if (s.id === "quests") { const n = S.ev.views.filter(v => v.status === "open").length; if (n) b.append(el("span", "num", String(n))); }
    b.onclick = () => slot(s.id);
    ab.append(b);
  }
}

export function slot(id: string) {
  if (id === "quests" || id === "character" || id === "skills" || id === "openclaw" || shownTabs().some(t => t.id === id)) S.win?.tab === id ? closeWindow() : openWindow({ tab: id as WinTab });
  else if (id === "map") { S.minimapHidden = !S.minimapHidden; $("minimapBox").hidden = S.minimapHidden; }
  else if (id === "universe") applyUniverse(universes[(universes.indexOf(S.U) + 1) % universes.length], true);
  else if (id === "lang") { S.lang = S.lang === "fr" ? "en" : "fr"; S.save.lang = S.lang; persist(); applyUniverse(S.U, false); bus.emit("lang", { lang: S.lang }); }
}
