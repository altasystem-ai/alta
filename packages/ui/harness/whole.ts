// The whole quest, live: the chain, the unlock tags under it, and a toast for each proof (the success sequence:
// the mark fills, the seal, the chain moves on, the toast). `?c=quest&slow` makes each run take a few seconds more.
import { textOf } from "../../ui-core/src/index";
import { AltaAchievementToast } from "../src/elements/achievement-toast";
import type { Params } from "./fixtures";
import { h } from "./dom";
import { WAKE_UNLOCKS, questClient, wakeChain } from "./quest";
import { WAKE } from "./wake";

export function wholeQuest(p: Params): HTMLElement {
  const client = questClient({ slow: p.q.has("slow") });
  const chain = wakeChain({ client });
  const tags = h("alta-unlock-tags", {}) as HTMLElement & { items?: unknown };
  tags.items = WAKE_UNLOCKS;
  const toasts = h("div", { class: "hToasts", "data-test": "toasts" });
  const title = h("h2", { class: "hQuestTitle" }, textOf(WAKE.title, p.lang));
  const wrap = h("div", { class: "hQuest hPanel hRoomy" }, h("p", { class: "hEyebrow" }, p.lang === "fr" ? "Quête" : "Quest"), title, chain, tags);
  chain.addEventListener("alta-step-done", e => {
    const id = (e as CustomEvent).detail.step as string;
    const step = WAKE.steps.find(s => s.id === id);
    AltaAchievementToast.show({ heading: p.lang === "fr" ? "Étape faite" : "Step done", text: textOf(step?.title, p.lang), kind: "proof", duration: 2500 }, toasts);
  });
  chain.addEventListener("alta-chain-complete", () => {
    tags.items = WAKE_UNLOCKS.map(t => ({ ...t, unlocked: true }));
    AltaAchievementToast.show({ heading: p.lang === "fr" ? "Quête terminée" : "Quest complete", text: `${textOf(WAKE.title, p.lang)} · +${WAKE.reward?.xp ?? 0} XP`, kind: "quest", duration: 0 }, toasts);
  });
  Object.assign(window as object, { __client: client, __chain: chain });
  return h("div", { class: "hQuestPage" }, wrap, toasts);
}
