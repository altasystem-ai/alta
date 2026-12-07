// One click for an action that changes nothing on the machine (opens a settings pane or an app, says a line aloud,
// reads a state): no plan card, the server runs it at once (POST /api/runs/direct), then the step's proof decides.
// A line to play (voice.say) is played by the page, and having heard it proves the step.

import { executorInfo } from "../../core/runs/executors";
import { pick } from "../../core/platform/platform";
import { isSceneKey, type QuestView, type StepView } from "../../core/quests/standard";
import type { Input } from "../../core/runs/inputs";
import { call } from "../app/api";
import { el, sleep } from "../app/dom";
import { L, T } from "../app/i18n";
import { poll, recompute } from "../app/engine";
import { markSeen } from "../app/save";
import { S } from "../app/state";
import { playSaid } from "./capture";
import { stepGate } from "./gate";
import { planValues, startValues } from "./values";

interface Click { busy?: boolean; said?: string; error?: string }
const clicks: Record<string, Click> = {};

/** The step's one-click action on this system, or null when its action has a plan card (or it has none). */
export function oneClickOf(sv: StepView): { do: string; args: Record<string, unknown> } | null {
  const run = pick(sv.step.run ?? null, S.host?.os ?? S.os);
  return run && executorInfo(run.do)?.card === "none" ? { do: run.do, args: (run.args ?? {}) as Record<string, unknown> } : null;
}

/** Whether the step's one click ran here, this session (it answered, well or not). */
export const clickedHere = (key: string) => !!(clicks[key]?.said || clicks[key]?.error);

const label = (...keys: string[]) => { for (const k of keys) { const t = T(k); if (t && t !== k) return t; } return keys.at(-1)!; };
const words = (x: unknown) => (typeof x === "string" ? x : x && typeof x === "object" ? L(x as never) : "");

/** Its button (primary) and what the click said, for the step's body; `refresh` draws the body again. */
export function clickControl(v: QuestView, sv: StepView, locked: boolean, refresh: () => void): HTMLElement[] {
  const spec = oneClickOf(sv);
  if (!spec) return [];
  const k = sv.key, cl = clicks[k];
  const first = Object.values(spec.args).find(x => typeof x === "string") as string | undefined;
  const text = label(...(first ? [`run.do.${spec.do}.${first}`] : []), `run.do.${spec.do}`, "run.open");
  const why = stepGate(sv);
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = cl?.busy ? T("run.preparing") : text;
  b.dataset.variant = "primary";
  b.dataset.part = "one-click";
  b.disabled = locked || !!why || !!cl?.busy;
  b.onclick = () => click(v, sv, spec, refresh);
  const out: HTMLElement[] = [b];
  if (cl?.said) { const p = el("p", "railNote", cl.said); p.dataset.part = "said"; out.push(p); }
  if (cl?.error) { const p = el("p", "railNote", cl.error); p.dataset.part = "error"; p.setAttribute("role", "alert"); out.push(p); }
  return out;
}

async function click(v: QuestView, sv: StepView, spec: { do: string }, refresh: () => void) {
  const k = sv.key;
  const cl: Click = clicks[k] = { busy: true };
  refresh();
  const inputs = (sv.step.inputs ?? []) as Input[];
  try {
    const r = await call("/api/runs/direct", { method: "POST", body: JSON.stringify({ quest: v.quest.uid, step: sv.step.id, values: planValues(inputs, startValues(inputs, S.save.answers ?? {})) }) });
    const res = r?.result ?? {};
    if (r?.state === "ok" && res.ok !== false) {
      cl.said = words(res.said) || T("run.said");
      if (typeof res.play === "string") {
        cl.busy = false; refresh();
        if (await playSaid(res)) { markSeen(`played:${sv.step.id}`); recompute(); prove(sv, res); }
      } else prove(sv, res);
      if (sv.step.check || sv.step.provenBy) void follow(k); // a step proven by a later one: that proof, looked at again
    } else cl.error = T("run.failed");
  } catch (e: any) {
    const b = e?.body ?? {};
    cl.error = e?.status === 403 ? T("run.capOff", { cap: b.cap ?? spec.do }) : T("run.failed");
  }
  cl.busy = false;
  refresh();
}

/** A `seen` proof of a run (not a scene): the click that answered well is the proof. */
function prove(sv: StepView, res: { ok?: boolean; pass?: boolean }) {
  const k = sv.step.check;
  if (k?.type !== "seen" || isSceneKey(String(k.key)) || res.ok === false || res.pass === false) return;
  markSeen(String(k.key));
  recompute();
}

/** The step's proof looked at again for a while after the click (a pane opened: the player acts there). */
const following = new Set<string>();
async function follow(key: string) {
  if (following.has(key)) return;
  following.add(key);
  try {
    for (let i = 0; i < 40; i++) {
      await sleep(3000);
      await poll(false, true);
      if (S.ev?.views.some(v => v.steps.some(s => s.key === key && (s.status === "done" || s.status === "declared")))) return;
    }
  } finally { following.delete(key); }
}
