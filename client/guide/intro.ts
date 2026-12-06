// The universe's intro card, shown once to whoever skipped the guide.

import { S } from "../app/state";
import { $, el } from "../app/dom";
import { copyOf, tagline } from "../app/i18n";
import { persist } from "../app/save";

export function showIntro() {
  $("introTitle").textContent = S.U.manifest.name;
  const box = $("introLines");
  box.replaceChildren();
  const lines = copyOf().intro;
  (Array.isArray(lines) ? lines : [tagline()]).forEach((l, i) => { const p = el("p", "", l); p.style.animationDelay = `${0.3 + i * 0.9}s`; box.append(p); });
  $("intro").hidden = false;
}
export function closeIntro() { $("intro").hidden = true; S.save.introSeen = true; persist(); }
$("introGo").onclick = closeIntro;
