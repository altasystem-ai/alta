// A plan that records sound first (voice.hear, voice.make: card.capture): the recorder sits under the plan card, and
// the agreement waits until a recording was sent for this plan (unless the plan says the recording is optional).
// The recording goes to the player's own server only (client/quests/capture.ts).

import type { PlanExtra } from "../../packages/ui/src/elements/step-chain";
import type { RunS } from "../../packages/ui-core/src/index";
import { mountCapture, showHeard } from "./capture";

export const recorderExtra: PlanExtra = (_step, store, card) => {
  const node = document.createElement("div");
  node.className = "pcCapture";
  node.dataset.part = "capture";
  node.hidden = true;
  let planId = "", ok = false, stopRec = () => {};
  const hold = () => {
    const s = store.get() as RunS;
    const cap = s.plan?.card?.capture;
    const wait = !!cap && cap.required !== false && !ok && (s.state === "planned" || s.state === "stale");
    // The plan card draws its agreement in its own render: set after it.
    requestAnimationFrame(() => card.querySelector("alta-agreement")?.toggleAttribute("disabled", wait));
  };
  let heardOf = "";
  const sync = (s: RunS) => {
    // What the run heard, given once by the server in the finished run's view: said under the card, never kept.
    const r = s.run as (RunS["run"] & { result?: { heard?: unknown; pass?: boolean } }) | undefined;
    if (r && r.id !== heardOf && typeof r.result?.heard === "string") {
      heardOf = r.id;
      node.querySelector(".capHeard")?.remove();
      node.hidden = false;
      showHeard(node, r.result as { heard: string; pass?: boolean });
      return;
    }
    if (heardOf) return;
    const plan = s.plan, cap = plan?.card?.capture;
    if (!plan || !cap) { node.hidden = true; hold(); return; }
    node.hidden = false;
    if (plan.planId !== planId) {
      stopRec();
      planId = plan.planId; ok = false;
      node.replaceChildren();
      stopRec = mountCapture(node, { planId, read: plan.card.read as string | null | undefined, maxSeconds: cap.maxSeconds }, r => { ok = r.ok; hold(); });
    }
    hold();
  };
  const off = store.subscribe(sync);
  sync(store.get() as RunS);
  return { nodes: [node], stop() { off(); stopRec(); } };
};
