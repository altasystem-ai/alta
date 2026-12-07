// ?page=panel: the panel on demand, on the game's screen. The world on the left, the guide's bubble at the bottom (an
// <alta-narrator-line> that says each step's hint, from the rail's `alta-panel`), the rail on the right in mode
// on-demand with "Wake your Daemon", played by the fake client. Nothing talks to a server.
//   &at=<step>      the step in front (the ones before it are done): base, machine, mind, signin-claude, name…
//   &run=hold|fail|unverifiable  a run that stays at 42 % (the chip), ends on a download that could not reach the
//                   network, or ends well with a proof that cannot be read here until checked again
//   &seal=<ms>      how long the seal stays (0: until closed)
//   &company        the same panel for an interface that is not the game: no guide, the steps of the journey
import { textOf } from "../../ui-core/src/index";
import type { Params } from "./fixtures";
import { h } from "./dom";
import { journeyEl } from "./journey";
import { LOCAL_MAC, WAKE_INPUT, WAKE_UNLOCKS, questClient } from "./quest";

const ORDER = WAKE_INPUT.steps.map(s => (s as { id: string }).id);

export function panelPage(provider: HTMLElement, p: Params) {
  if (p.q.has("company")) return companyPanel(provider, p);
  const fr = p.lang === "fr";
  const at = p.q.get("at") ?? "base";
  const before = ORDER.slice(0, Math.max(0, ORDER.indexOf(at)));
  // The mind is chosen when the sign-in to Claude is in front: the other mind's steps are left out.
  const answers: Record<string, unknown> = ORDER.indexOf(at) > ORDER.indexOf("mind") ? { "answers.wake.mind": "claude" } : {};
  const done = before.filter(id => !/codex|local-model/.test(id));

  const voice = h("alta-narrator-line", { speaker: fr ? "Le Daemon" : "The Daemon", typing: "off", "data-test": "guide" }) as HTMLElement & { line?: unknown };
  voice.line = fr ? "J'habite sur ce Mac, mais je n'ai pas encore de maison." : "I live on this Mac, but I don't have a home yet.";
  const world = h("div", { class: "hWorld", "data-test": "world" },
    h("div", { class: "hRing hRingBig", "aria-hidden": "true" }), h("div", { class: "hRing hRingSmall", "aria-hidden": "true" }),
    h("div", { class: "hCore", "aria-hidden": "true" }),
  );
  const guide = h("div", { class: "hGuide" }, voice);
  const run = p.q.get("run");
  const rail = h("alta-quest-rail", { mode: "on-demand", ...(p.q.has("seal") ? { seal: p.q.get("seal")! } : {}) }) as HTMLElement & {
    quest?: unknown; done?: string[]; answers?: unknown; unlocks?: unknown; client?: unknown; host?: unknown; close(): void;
  };
  rail.client = questClient({ run: run === "hold" || run === "fail" || run === "unverifiable" ? run : undefined });
  rail.host = LOCAL_MAC;
  rail.done = done;
  rail.answers = answers;
  rail.unlocks = WAKE_UNLOCKS;
  rail.quest = WAKE_INPUT;
  // The step's hint is the guide's line: said in the bubble, never repeated in the panel.
  rail.addEventListener("alta-panel", e => {
    const d = (e as CustomEvent).detail as { hint?: string; state: string };
    if (d.hint) voice.line = d.hint;
    world.dataset.panel = d.state;
  });
  provider.append(h("div", { class: "hRailStage hPanelStage" }, world, guide, rail));
  Object.assign(window as object, { __rail: rail, __title: textOf(WAKE_INPUT.title, p.lang) });
}

/** Alta Company: the journey of a guide, played in the panel on demand (no guide's voice, the alta theme). */
function companyPanel(provider: HTMLElement, p: Params) {
  const el = journeyEl(p, { play: true });
  el.setAttribute("panel", "");
  if (p.q.has("seal")) el.setAttribute("seal", p.q.get("seal")!);
  provider.setAttribute("register", "formal");
  provider.setAttribute("words", "neutral");
  provider.append(h("div", { class: "hStage hCompany" }, h("div", { class: "hOne" }, el)));
}
