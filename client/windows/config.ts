// OpenClaw's own Control UI, opened beside the game: it refuses to be framed, and its sign-in stays its own.

import { S, universes } from "../app/state";
import { button, el, toast } from "../app/dom";
import { T } from "../app/i18n";
import { openWindow } from "../ui/window";
import { applyUniverse } from "../hud/switch";
import { slot } from "../hud/actionbar";
import { stateCard } from "../hud/topbar";
import { mindCard } from "./mind";

const SECTIONS = ["chat", "agents", "channels", "skills", "cron", "config"] as const;
let configSection = "";

export function openConfig(section: string = "") {
  if (!S.controlUi) { toast(T("ui.configOff")); return; }
  if (S.controlUiEmbed) { configSection = section; openWindow({ tab: "openclaw" }); return; }
  window.open(`${S.controlUi}/${section}`, "openclaw");
}
export function configButton(section: string, label = T("ui.configHere")) {
  return button(label, "btn small", () => openConfig(section), !S.controlUi);
}

export function configWindow(body: HTMLElement) {
  const controlUi = S.controlUi;
  const mind = mindCard();
  if (S.controlUiEmbed && controlUi) {
    // Same origin through the hosted reverse proxy: OpenClaw's panel sits inside the game, under the Daemon's mind.
    const f = el("iframe", "embed") as HTMLIFrameElement;
    f.src = `${controlUi}/${configSection}`;
    f.title = T("ui.configTitle");
    const wrap = el("div", "cfgEmbed");
    if (mind) wrap.append(mind);
    wrap.append(f);
    body.append(wrap);
    return;
  }
  const col = el("div", "col wide");
  body.append(col);
  col.append(displayRow());
  if (mind) col.append(mind);
  col.append(stateCard());
  col.append(el("h2", "", T("ui.configTitle")), el("p", "gloss", controlUi ? T("ui.configWhy") : T("ui.configOff")));
  const grid = el("div", "stats");
  for (const s of SECTIONS) {
    const b = el("button", "stat link");
    b.dataset.section = s;
    b.append(el("b", "", T(`ui.cfg.${s}`)), el("small", "", T(`ui.cfg.${s}.d`)));
    b.onclick = () => openConfig(s);
    b.disabled = !controlUi;
    grid.append(b);
  }
  col.append(grid);
  const btns = el("div", "btns");
  btns.append(button(T("ui.configOpen"), "btn primary", () => openConfig(""), !controlUi));
  col.append(btns);
  if (controlUi) col.append(el("small", "gloss", controlUi));
}

/** The universe and the language of this screen: here too, so a phone (whose HUD has no switch) keeps them. */
function displayRow(): HTMLElement {
  const row = el("div", "btns cfgDisplay");
  row.setAttribute("aria-label", T("ui.universe"));
  for (const u of universes) {
    const b = button(u.manifest.name, "btn small" + (u === S.U ? " on" : ""), () => { if (u !== S.U) applyUniverse(u, true); });
    b.dataset.universe = u.manifest.id;
    b.setAttribute("aria-pressed", String(u === S.U));
    row.append(b);
  }
  const lang = button(T("ui.lang"), "btn small cfgLang", () => slot("lang"));
  lang.dataset.slot = "lang";
  row.append(lang);
  return row;
}
