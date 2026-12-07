// ?page=system: the System view of an interface that is not the game (the approved board "lines"), over the demo
// source of ui-core (the standard's example alta.system/1: a morning brief whose chat channel lost its sign-in, an
// agent made by hand outside any chart, two charts available). Nothing talks to a server. "vous" and neutral words unless the address says otherwise.
//   &tab=<chart|agent|skill|automation|connection|proof>   the tab shown
//   &open=<item key>    the drawer open on an item (e.g. mac-mini/morning-brief/connection/channel)
//   &game               leave out what runs outside any chart, as a game does (a company's console shows it)
//   &observed           the example as it is (else as today's servers answer: agents, skills, automations not read yet)
//   &fail | &empty | &slow   the server does not answer; a bare machine; the loading state for 1.5 s
//   &register=informal  French with "tu"
import { systemDemo } from "../../ui-core/src/testing/fake-client";
import type { Params } from "./fixtures";
import { h } from "./dom";

export function systemPage(provider: HTMLElement, p: Params) {
  provider.setAttribute("register", p.q.get("register") ?? "formal");
  provider.setAttribute("words", p.q.get("words") ?? "neutral");
  const fr = p.lang === "fr";
  const list = h("alta-system-list", {
    ...(p.q.get("tab") ? { tab: p.q.get("tab")! } : {}), ...(p.q.get("open") ? { open: p.q.get("open")! } : {}),
    ...(p.q.has("game") ? {} : { outside: "" }),
  }) as HTMLElement & { source?: unknown };
  list.source = systemDemo({ fail: p.q.has("fail"), empty: p.q.has("empty"), observed: p.q.has("observed"), delay: p.q.has("slow") ? 1500 : 0 });
  // What the page does with an action: here, only say it (a real page plays the step, shows the plan, asks the repair).
  const said = h("p", { class: "hSysSaid", role: "status", "data-test": "said" });
  list.addEventListener("alta-system-action", e => { said.textContent = JSON.stringify((e as CustomEvent).detail); });
  const page = h("div", { class: "hSys" },
    h("p", { class: "hEyebrow" }, fr ? "Système" : "System"),
    h("h1", { class: "hSysTitle" }, fr ? "Ce qui tourne sur ce Mac" : "What runs on this Mac"),
    h("p", { class: "hSub" }, fr ? "Filtrez par type. Chaque ligne dit son rôle et d'où elle vient ; un clic ouvre le détail à droite."
      : "Filter by kind. Each row says its role and where it comes from; a click opens the details on the right."),
    list, said);
  const s = h("div", { class: "hStage" });
  s.append(page);
  provider.append(s);
}

/** The kitchen's cells: the list over the demo, without a server, and a bare machine (the drawer is ?page=system's). */
export const systemCells = (p: Params) => [
  { label: "ready", wide: true, make: () => systemEl(p, {}) },
  { label: "agents", wide: true, make: () => systemEl(p, {}, "agent") },
  { label: "error", make: () => systemEl(p, { fail: true }) },
  { label: "bare machine", make: () => systemEl(p, { empty: true }) },
];
function systemEl(p: Params, o: Parameters<typeof systemDemo>[0], tab?: string): HTMLElement {
  const el = h("alta-system-list", { outside: "", ...(tab ? { tab } : {}) }) as HTMLElement & { source?: unknown };
  el.source = systemDemo(o);
  void p;
  return el;
}
