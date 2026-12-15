// ?page=system: the System view of an interface that is not the game (the approved board "lines"), over the demo
// source of ui-core (the demo machine's alta.system/1, content/demo/system.demo.json as it is: Maya's Mac, a proof
// repaired last night, a todo, an agent made by hand outside any chart, two charts available). Nothing talks to a server. Words that address nobody and neutral words unless the address says otherwise.
//   &tab=<chart|agent|skill|automation|connection|proof>   the tab shown
//   &open=<item key>    the drawer open on an item (e.g. maya-mac/briefing/proof/ready/1)
//   &game               leave out what runs outside any chart, as a game does (a company's console shows it)
//   &fail | &empty | &unread | &slow   the server does not answer; a bare machine; not read yet; loading for 1.5 s
//   &register=informal  French with "tu"
import { systemDemo } from "../../ui-core/src/testing/fake-client";
import type { Params } from "./fixtures";
import { h } from "./dom";

export function systemPage(provider: HTMLElement, p: Params) {
  provider.setAttribute("register", p.q.get("register") ?? "impersonal");
  provider.setAttribute("words", p.q.get("words") ?? "neutral");
  const fr = p.lang === "fr";
  const list = h("alta-system-list", {
    ...(p.q.get("tab") ? { tab: p.q.get("tab")! } : {}), ...(p.q.get("open") ? { open: p.q.get("open")! } : {}),
    ...(p.q.has("game") ? {} : { outside: "" }),
  }) as HTMLElement & { source?: unknown };
  list.source = systemDemo({ fail: p.q.has("fail"), empty: p.q.has("empty"), unread: p.q.has("unread"), delay: p.q.has("slow") ? 1500 : 0 });
  // What the page does with an action: here, only say it (a real page plays the step or shows the plan).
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

/** The kitchen's cells of <alta-connection-list>: the demo machine's channels, sources and accounts, and an error. */
export const connectionCells = (p: Params) => [
  { label: "channels", wide: true, make: () => connectionEl(p, "channel", {}) },
  { label: "sources", wide: true, make: () => connectionEl(p, "source", {}) },
  { label: "accounts", wide: true, make: () => connectionEl(p, "account", {}) },
  { label: "error", make: () => connectionEl(p, "channel", { fail: true }) },
];
function connectionEl(p: Params, kind: string, o: Parameters<typeof systemDemo>[0]): HTMLElement {
  const el = h("alta-connection-list", { kind }) as HTMLElement & { source?: unknown };
  el.source = systemDemo(o);
  void p;
  return el;
}

/**
 * ?page=connections: <alta-connection-list> over the same demo source. &kind=<channel|source|account> (default
 * channel), &fail | &unread | &slow, &todo (a todo about the Telegram connection added to the demo document).
 */
export function connectionsPage(provider: HTMLElement, p: Params) {
  provider.setAttribute("register", p.q.get("register") ?? "impersonal");
  provider.setAttribute("words", p.q.get("words") ?? "neutral");
  const el = h("alta-connection-list", { kind: p.q.get("kind") ?? "channel" }) as HTMLElement & { source?: unknown };
  const demo = systemDemo({ fail: p.q.has("fail"), unread: p.q.has("unread"), delay: p.q.has("slow") ? 1500 : 0 });
  el.source = p.q.has("todo") ? {
    ...demo,
    system: async () => {
      const d = await demo.system();
      return d && { ...d, todo: [...d.todo, { chart: "alta-os", space: "machine", step: "signin-need-telegram", title: { en: "Sign in to Telegram", fr: "Se connecter à Telegram" }, why: "ProofFails", needs: "person", connection: "provider/telegram" }] };
    },
  } : demo;
  const said = h("p", { class: "hSysSaid", role: "status", "data-test": "said" });
  el.addEventListener("alta-connection-action", e => { said.textContent = JSON.stringify((e as CustomEvent).detail); });
  const s = h("div", { class: "hStage" });
  s.append(h("div", { class: "hSys" }, el, said));
  provider.append(s);
}
