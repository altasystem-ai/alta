// The universe switch, and what changes with a universe: palette, fonts, skin, texts, every view.

import type { Universe } from "../../core/universe/contract";
import { S, universes } from "../app/state";
import { $, el, toast } from "../app/dom";
import { T, copyOf, tagline } from "../app/i18n";
import { persist } from "../app/save";
import { renderHud } from "./topbar";
import { rerenderPanel } from "../ui/panel";
import { rerenderWindow } from "../ui/window";
import { bus } from "../app/bus";

export function applyUniverse(u: Universe, animate: boolean) {
  const go = () => {
    S.U = u;
    const r = document.documentElement.style;
    for (const [k, v] of Object.entries(S.U.palette)) r.setProperty(`--${k}`, v);
    r.setProperty("--display", S.U.manifest.fonts.display);
    r.setProperty("--body", S.U.manifest.fonts.body);
    let skin = document.getElementById("skin");
    if (!skin) { skin = document.createElement("style"); skin.id = "skin"; document.head.append(skin); }
    skin.textContent = S.U.skin ?? "";
    document.documentElement.dataset.universe = S.U.manifest.id;
    document.documentElement.lang = S.lang;
    document.title = T("ui.title");
    S.save.universe = S.U.manifest.id;
    renderAll();
    bus.emit("universe", { id: S.U.manifest.id });
  };
  if (!animate) return go();
  const f = $("fade");
  f.classList.add("on");
  setTimeout(() => {
    go(); f.classList.remove("on");
    const intro = copyOf().intro;
    toast(Array.isArray(intro) ? intro[0] : tagline());
    persist();
  }, 360);
}

function renderAll() {
  renderSwitch();
  renderHud();
  rerenderPanel();
  rerenderWindow();
  $("help").textContent = T("ui.help");
}

function renderSwitch() {
  const nav = $("switch");
  nav.replaceChildren();
  universes.forEach((u, i) => {
    const b = el("button");
    b.append(el("kbd", "", String(i + 1)), document.createTextNode(u.manifest.name));
    b.setAttribute("aria-pressed", String(u === S.U));
    b.dataset.universe = u.manifest.id;
    b.onclick = () => { if (u !== S.U) applyUniverse(u, true); };
    nav.appendChild(b);
  });
}
