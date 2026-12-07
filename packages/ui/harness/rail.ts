// ?page=rail: the approved rail mock rebuilt from the components. The world on the left (the Daemon's rings and its
// line), the rail on the right with "Wake your Daemon", "Prepare your Mac" current, played by the fake client.
// &size=normal|wide|full|collapsed · &sheet=peek|half|full on a phone · &persist=<key> · &done=film,consent,part-base
import { textOf } from "../../ui-core/src/index";
import type { Params } from "./fixtures";
import { h } from "./dom";
import { LOCAL_MAC, WAKE_INPUT, WAKE_UNLOCKS, questClient } from "./quest";

export function railPage(provider: HTMLElement, p: Params) {
  const fr = p.lang === "fr";
  const world = h("div", { class: "hWorld", "data-test": "world" },
    h("div", { class: "hRing hRingBig", "aria-hidden": "true" }), h("div", { class: "hRing hRingSmall", "aria-hidden": "true" }),
    h("div", { class: "hCore", "aria-hidden": "true" }),
    h("p", { class: "hVoice" }, fr ? "D'abord, je prépare cette machine." : "First, I get this machine ready."),
    h("p", { class: "hWho" }, fr ? "Le Daemon" : "The Daemon"),
  );
  const rail = h("alta-quest-rail", {
    width: p.q.get("width") ?? "440", ...(p.q.get("size") ? { size: p.q.get("size")! } : {}), ...(p.q.get("persist") ? { persist: p.q.get("persist")! } : {}),
  }) as HTMLElement & { quest?: unknown; done?: string[]; answers?: unknown; unlocks?: unknown; client?: unknown; host?: unknown; railStore?: { send(e: unknown): void } };
  rail.client = questClient({ slow: true });
  rail.host = LOCAL_MAC;
  rail.done = (p.q.get("done") ?? "film,consent").split(",").filter(Boolean);
  rail.answers = {};
  rail.unlocks = WAKE_UNLOCKS;
  rail.quest = { ...WAKE_INPUT, eyebrow: fr ? "Quête" : "Quest" };
  // The world moves out from under the rail, as the game's HUD will (alta-rail-size).
  rail.addEventListener("alta-rail-size", e => world.style.setProperty("--rail-w", `${(e as CustomEvent).detail.width}px`));
  const stage = h("div", { class: "hRailStage" }, world, rail);
  provider.append(stage);
  queueMicrotask(() => {
    const sheet = p.q.get("sheet");
    if (sheet) rail.railStore?.send({ type: "detent", detent: sheet });
    const w = (rail as unknown as { railStore?: { get(): { state: string; width: number } } }).railStore?.get();
    if (w) world.style.setProperty("--rail-w", `${w.state === "collapsed" ? 56 : w.state === "full" ? 0 : w.width}px`);
  });
  Object.assign(window as object, { __rail: rail, __title: textOf(WAKE_INPUT.title, p.lang) });
}
