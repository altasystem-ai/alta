// An agent's reply as a speech bubble (ONBOARDING-V2 §5.7): the agent's orb and colour, its text and nothing else.
// The text of a reply is untrusted content: it is inserted as text, never as HTML.

import { ROLE_COLOR } from "../app/state";
import { button, el } from "../app/dom";
import { T, agentName } from "../app/i18n";

/** What a step heard back from an agent. */
export interface Reply { role: string; state: "wait" | "ok" | "none"; text?: string }

const MAX_LINES = 4;

// Short silent cinematics cut from the Alta trailer (client/public/cinematics), played like a game's loading screen
// while an agent works. They start after a few seconds, so a quick answer never flashes a film.
export const CINEMATICS = ["daemon", "orbits", "pulsars", "elements", "calm", "day"] as const;
let nextFilm = 0;

function cinema(): HTMLElement {
  const box = el("div", "rFilm");
  box.setAttribute("aria-hidden", "true");
  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
  const still = matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const show = () => {
    const name = CINEMATICS[nextFilm++ % CINEMATICS.length];
    v.poster = `cinematics/${name}.jpg`;
    if (!still) { v.src = `cinematics/${name}.mp4`; v.play().catch(() => {}); }
  };
  v.addEventListener("ended", show);
  show();
  box.append(v);
  return box;
}

export function bubble(r: Reply, onRetry?: () => void): HTMLElement {
  const who = agentName(r.role);
  const wrap = el("div", `rBubble ${r.state}`);
  wrap.setAttribute("role", "status");
  const orb = el("span", "rOrb"); orb.style.color = ROLE_COLOR(r.role); orb.setAttribute("aria-hidden", "true");
  const box = el("div", "rText");
  box.setAttribute("aria-label", who);
  if (r.state === "wait") {
    // A real agent turn takes from a few seconds to a minute: the orb breathes, a ring turns, and the time shows.
    wrap.classList.add("thinking");
    const line = el("span", "think", T("ui.reply.wait", { giver: who }));
    const time = el("span", "thinkTime", "");
    box.append(line, time);
    const t0 = Date.now();
    let film: HTMLElement | null = null;
    const id = setInterval(() => {
      if (!wrap.isConnected && Date.now() - t0 > 2000) { clearInterval(id); film?.querySelector("video")?.pause(); return; }
      const s = Math.round((Date.now() - t0) / 1000);
      if (s >= 4 && !film) { film = cinema(); box.append(film); }
      time.textContent = s < 5 ? "" : s < 30 ? `${s} s` : T("ui.reply.long", { s: String(s) });
    }, 1000);
  } else if (r.state === "none") {
    box.append(el("span", "", T("ui.askFail", { giver: who })));
    if (onRetry) box.append(button(T("ui.reply.retry"), "btn small", () => onRetry()));
  } else {
    const p = el("p", "rBody", r.text ?? "");
    box.append(p);
    if ((r.text ?? "").split("\n").length > MAX_LINES || (r.text ?? "").length > 320) {
      p.classList.add("clamp");
      const more = button(T("ui.reply.more"), "linkBtn", b => { p.classList.remove("clamp"); b.remove(); });
      box.append(more);
    }
  }
  wrap.append(orb, box);
  return wrap;
}
