// What the game draws itself inside a step of the rail (./rail.ts): the kinds the library does not know. The library
// draws a plan card and its run, a sign-in and a choice; here, for a step with no action to run here:
//   a kind added by a feature (registerStepKind) · a film to watch or skip · a command to copy · a word to an agent
//   (the step's `ask`, its reply as a bubble) · "I did it" (no proof can see it) · "That's done" (a check this build
//   cannot run: the owner's word) · a step only the player can do, whose proof the game looks for by itself.
// Every body is drawn again after each evaluation (refreshBodies), in place: the focus stays where it was.
// The player never reads a path, a check name or a step key here (AGENTS.md §5).

import { command, isSceneKey, type QuestView, type StepView } from "../../core/quests/standard";
import { pick } from "../../core/platform/platform";
import { releaseOf } from "../../packages/ui-core/src/flows/chain";
import { S } from "../app/state";
import { el } from "../app/dom";
import { L, T, agentName } from "../app/i18n";
import { askAgent } from "../app/api";
import { poll, questOf, recompute } from "../app/engine";
import { markSeen, persist } from "../app/save";
import { bus } from "../app/bus";
import { registry } from "../app/registry";
import { stepGate } from "./gate";
import { clickControl, oneClickOf } from "./click";
import { bubble, type Reply } from "../ui/bubble";
import type { OnbStep } from "../../core/onboarding/onboarding";

type BeatInput = NonNullable<OnbStep["input"]>;
/** The guide's beat may ask a value on a step (alta.onboarding `steps.<id>.input`): the guide says which. */
let beatInputs: ((quest: string, id: string) => BeatInput | undefined) | null = null;
export function setBeatInputs(fn: typeof beatInputs) { beatInputs = fn; }

/** Replies of agents to messages sent from a step, by step key. */
export const replies: Record<string, Reply> = {};

const live = new Map<string, { box: HTMLElement; draw(): void }>();

/** A button in the library's look (the rail's CSS). */
function btn(label: string, variant: "primary" | "quiet" | "link", fn: (b: HTMLButtonElement) => void, part = "game-action") {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.part = part;
  b.dataset.variant = variant;
  b.textContent = label;
  b.onclick = () => fn(b);
  return b;
}

const viewOf = (quest: string) => questOf(quest);
const stepOfView = (v: QuestView | undefined, id: string) => v?.steps.find(s => s.step.id === id);

/** Whether the game draws this step itself (null: the library draws it). */
export function gameBody(quest: string, id: string): { nodes: HTMLElement[]; stop(): void } | null {
  const v = viewOf(quest), sv = stepOfView(v, id);
  if (!v || !sv) return null;
  const s = sv.step;
  const custom = registry.stepKinds.get(s.kind);
  const run = pick(s.run ?? null, S.host?.os ?? S.os);
  const asked = beatInputs?.(quest, id);
  // A choice, a step the library runs, or a chart's consent, need or value (its answer goes to the release): the chain draws it.
  if (!custom && !asked && (s.kind === "choice" || releaseOf(s as never) || (run && !sv.short && !stepGate(sv) && !oneClickOf(sv)))) return null;
  const box = el("div", "railBody");
  box.dataset.part = "game-body";
  const key = `${quest}/${id}`;
  const draw = () => {
    const v2 = viewOf(quest), sv2 = stepOfView(v2, id);
    if (!v2 || !sv2) return;
    const had = box.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
    const mark = had?.dataset.part ?? null;
    const input = beatInputs?.(quest, id);
    // What is being typed stays typed: a proof read meanwhile draws the step again.
    const typed = box.querySelector<HTMLInputElement>('[data-part="beat-value"]'), at = typed && [typed.selectionStart, typed.selectionEnd] as const;
    box.replaceChildren(...(input && !isDone(sv2) ? [inputRow(sv2, input)] : []), ...bodyOf(v2, sv2));
    const again = typed && box.querySelector<HTMLInputElement>('[data-part="beat-value"]');
    if (again) again.value = typed.value;
    if (mark) box.querySelector<HTMLElement>(`[data-part="${mark}"]`)?.focus();
    if (again && at && mark === "beat-value") again.setSelectionRange(at[0], at[1]);
  };
  draw();
  live.set(key, { box, draw });
  return { nodes: [box], stop() { live.delete(key); } };
}

/** Every body in view is drawn again (after an evaluation, a reply). */
export function refreshBodies() { for (const b of live.values()) if (b.box.isConnected) b.draw(); }

const isDone = (sv: StepView) => sv.status === "done" || sv.status === "declared";
const tick = (sv: StepView, on: boolean) => {
  S.save.ticked ??= {};
  if (on) S.save.ticked[sv.key] = true; else delete S.save.ticked[sv.key];
  persist(); recompute();
};

function bodyOf(v: QuestView, sv: StepView): HTMLElement[] {
  const s = sv.step, out: HTMLElement[] = [];
  const locked = v.status === "locked";
  const custom = registry.stepKinds.get(s.kind);
  if (custom) {
    const node = custom({ view: v, step: sv, locked, refresh: refreshBodies });
    if (node) return [node];
  }
  if (isDone(sv)) {
    // A done step opened to read: what it said, and "Not done after all" for the owner's word.
    if (replies[sv.key]) out.push(bubble(replies[sv.key]));
    if (sv.status === "declared") out.push(btn(T("ui.untick"), "link", () => tick(sv, false), "untick"));
    return out;
  }
  // This machine is too small for the step: the reason names what is missing, and nothing to do here.
  if (sv.short) { out.push(note(L(sv.short), "short")); return out; }
  if (sv.status === "failing" && sv.check?.reason) out.push(note(T(`ui.step.reason.${sv.check.reason}`), "reason"));
  // Its action cannot run on this server: the reason, then the step is proven another way (its check, or the word).
  const gate = stepGate(sv);
  if (gate) out.push(note(gate, "gate"));
  const cmd = command(s, S.os);
  if (cmd) {
    const row = el("div", "railCmd");
    row.dataset.part = "command";
    row.append(el("pre", "", cmd), btn(T("ui.copy"), "quiet", b => { navigator.clipboard?.writeText(cmd); b.textContent = T("ui.copied"); }, "copy"));
    out.push(row);
  }
  const ctl = el("div", "railCtl");
  ctl.dataset.part = "controls";
  // One click for an action that changes nothing (a pane, an app, a line said): it is the step's primary action.
  const one = oneClickOf(sv) && !stepGate(sv);
  if (one) ctl.append(...clickControl(v, sv, locked, refreshBodies));
  if (s.check?.type === "seen" && isSceneKey(String(s.check.key))) {
    // A scene to watch or skip: both are a real proof, saved by the game.
    const key = String(s.check.key);
    const after = () => recompute();
    ctl.append(btn(T("scene.watch"), "primary", () => bus.emit("scene:play", { key, done: after }), "watch"));
    ctl.append(btn(T("scene.skip"), "quiet", () => { markSeen(key === "trailer" ? `trailer:${S.U.manifest.id}` : key); after(); }, "skip"));
  } else if (s.check && s.human != null) {
    // Only the player can do it, and a proof can see it: the game looks by itself.
    out.push(note(T("run.waitProof"), "wait"));
    ctl.append(btn(T("run.recheck"), "quiet", async b => { b.disabled = true; b.textContent = T("ui.checking"); await poll(true, true); refreshBodies(); }, "recheck"));
  } else if (s.check && s.check.type !== "seen") {
    // A check that runs decides alone; one this build cannot run can be declared by the owner: their word.
    if (sv.check?.status !== "fail" && !one) ctl.append(btn(T("ui.declare"), "primary", () => tick(sv, true), "declare"));
    ctl.append(btn(T("ui.recheck"), "quiet", async b => { b.disabled = true; b.textContent = T("ui.checking"); await poll(true, true); refreshBodies(); }, "recheck"));
  } else if (!s.check && !one) {
    ctl.append(btn(T("ui.tick"), "primary", () => tick(sv, true), "tick"));
  }
  if (locked) for (const b of ctl.querySelectorAll("button")) b.disabled = true;
  if (ctl.childNodes.length) out.push(ctl);
  const ask = s.ask ?? (s.kind === "action" && !s.run ? v.quest.ask : null);
  if (ask && L(ask)) out.push(askBox(v, sv, L(ask), locked));
  return out;
}

function note(text: string, part: string) {
  const p = el("p", "railNote", text);
  p.dataset.part = part;
  return p;
}

/** A message for the step's agent: copy it, or send it (when the server may), and its reply under it. */
function askBox(v: QuestView, sv: StepView, text: string, locked: boolean) {
  const s = sv.step, giver = s.agent ?? v.quest.giver;
  const box = el("div", "railAsk");
  box.dataset.part = "ask";
  box.append(el("b", "", T("ui.askTitle", { giver: agentName(giver) })), el("q", "", text));
  const row = el("div", "railCtl");
  const send = async () => {
    replies[sv.key] = { role: giver, state: "wait" }; refreshBodies();
    try {
      const r = await askAgent(giver === "daemon" ? "main" : giver, text);
      replies[sv.key] = r.ok ? { role: giver, state: "ok", text: r.reply } : { role: giver, state: "none" };
      // A step proven by its message (a `seen` key that is not a scene): answered, it is done.
      if (r.ok && s.check?.type === "seen" && !isSceneKey(String(s.check.key))) { markSeen(String(s.check.key)); recompute(); }
    } catch { replies[sv.key] = { role: giver, state: "none" }; }
    await poll(true); refreshBodies();
  };
  row.append(btn(T("ui.copy"), "quiet", b => { navigator.clipboard?.writeText(text); b.textContent = T("ui.copied"); }, "copy"));
  const go = btn(T("ui.askSend", { giver: agentName(giver) }), "primary", () => send(), "send");
  go.disabled = !S.allowAsk || locked;
  row.append(go);
  box.append(row);
  if (!S.allowAsk) box.append(el("small", "", T("ui.askOff", { giver: agentName(giver) })));
  if (replies[sv.key]) box.append(bubble(replies[sv.key], send));
  return box;
}

/** A value the guide asks on a step (a name): kept in the save, sent to the agent when the beat says so. */
function inputRow(sv: StepView, cfg: BeatInput) {
  const wrap = el("form", "railCtl");
  wrap.dataset.part = "beat-input";
  const inp = document.createElement("input");
  inp.dataset.part = "beat-value";
  inp.maxLength = 40; inp.placeholder = L(cfg.placeholder);
  inp.setAttribute("aria-label", L(sv.step.title));
  inp.value = S.save.answers?.[cfg.saves] ?? "";
  const go = btn(T("onb.send"), "primary", () => wrap.requestSubmit(), "beat-send");
  go.type = "submit";
  wrap.onsubmit = async e => {
    e.preventDefault();
    const value = inp.value.trim();
    if (!value) { inp.focus(); return; }
    S.save.answers ??= {}; S.save.answers[cfg.saves] = value;
    // The value is the player's choice: the step is theirs once given, unless its check says otherwise.
    if (sv.check?.status !== "fail") { S.save.ticked ??= {}; S.save.ticked[sv.key] = true; }
    persist();
    if (S.allowAsk && cfg.ask) {
      go.disabled = true; go.textContent = "…";
      replies[sv.key] = { role: "daemon", state: "wait" };
      try { const r = await askAgent("main", L(cfg.ask).replace("{value}", value)); replies[sv.key] = r.ok ? { role: "daemon", state: "ok", text: r.reply } : { role: "daemon", state: "none" }; }
      catch { replies[sv.key] = { role: "daemon", state: "none" }; }
      await poll(true);
    }
    recompute();
  };
  wrap.append(inp, go);
  return wrap;
}
