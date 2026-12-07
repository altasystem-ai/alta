// The guided onboarding (core/onboarding: alta.onboarding/0.2): beats played one after another, the world held
// still until the end. Only the beats of this host are played (beatsFor: a Mac plays the install door, a hosted world
// its arrival door), and the file is the variant of the world's axis when there is one (onboardingFor).
// The guide card keeps the narrator's bubble and the buttons (Continue, Later); the quest of a beat is played in the
// quest panel (client/quests/rail.ts), one current step at a time.

import { isSceneKey, type QuestView, type StepView } from "../../core/quests/standard";
import { beatDone, beatShows, beatsFor, catchUpAt, onboardingFor, resumeAt, stopsFor, type Beat, type Onboarding } from "../../core/onboarding/onboarding";
import neutralGuide from "../../content/onboarding.json";
import { ROLE_COLOR, S } from "../app/state";
import { $, button, sleep, toast } from "../app/dom";
import { L, T, agentName, daemonName, ownerName } from "../app/i18n";
import { poll, questOf, recompute } from "../app/engine";
import { markSeen, persist } from "../app/save";
import { bus } from "../app/bus";
import * as fx from "../fx";
import { pick } from "../../core/platform/platform";
import { focusRail, railBeat, railFailSay, railHasFocus, railSeal } from "../quests/rail";
import { setBeatInputs } from "../quests/bodies";
import { releaseOf, type QuestStepLike } from "../../packages/ui-core/src/flows/chain";
import { stepGate } from "../quests/gate";
import { closePanel } from "../ui/panel";
import { closeWindow } from "../ui/window";
import { walkTo } from "../world/input";
import { playCutscene } from "./cutscene";

// Every guide file of the repository, by its path: universes/<u>/onboarding[.<axis>].json, content/onboarding[.<axis>].json.
const FILES: Record<string, unknown> = {};
for (const [p, d] of Object.entries({
  ...import.meta.glob("../../universes/*/onboarding*.json", { eager: true, import: "default" }),
  ...import.meta.glob("../../content/onboarding*.json", { eager: true, import: "default" }),
})) FILES[p.replace(/^(\.\.\/)+/, "")] = d;

/** The guide of the active world: its axis variant, else its own, else the neutral one (GAPS G01). */
export const guide = (): Onboarding => {
  const id = S.U.manifest.id, own = `universes/${id}/onboarding.json`;
  // A universe added by a feature carries its guide in its pack, not in a file.
  const files = S.U.onboarding && FILES[own] === undefined ? { ...FILES, [own]: S.U.onboarding } : FILES;
  return (onboardingFor(files, id, S.host?.axis)?.onboarding ?? neutralGuide) as Onboarding;
};
/** The beats this host plays. */
export const played = () => beatsFor(guide(), S.host);
export const guideOn = () => !!S.save.onb && !S.save.onb.done && !$("guide").hidden;
// With the rail, the steps are played there: every evaluation draws the guide again (its line, Continue, Later).
bus.on("state", () => { if (guideOn()) renderGuide(); });
bus.on("rail:run", () => { if (guideOn()) renderGuide(); });
let gLine = 0, gStop = 0, gBusy = false, gAdvancing = false, gTyping = 0;
// The quest panel on demand (client/quests/rail.ts): while it shows a seal, the next line waits for it to close; while
// it is open for the player, the bubble points to it.
let panel: "closed" | "open" | "sealing" = "closed";
bus.on("rail:panel", d => {
  const was = panel;
  panel = d.state;
  $("guide").dataset.panel = d.state;
  const point = $("gPoint");
  point.hidden = d.state !== "open";
  point.textContent = T(innerWidth < 720 ? "onb.panel.sheet" : "onb.panel.side");
  if (was === "sealing" && d.state !== "sealing" && guideOn()) renderGuide();
});
// `{name}`: the Daemon's name; `{owner}`: the owner's name (the value display-name). Both read at each line, so an
// answer changed in the panel is the one said next.
const vars = () => ({ name: daemonName(), owner: ownerName() ?? "" });
export const say = (x: any) => L(x).replace(/\{(\w+)\}/g, (_m, k) => String((vars() as any)[k] ?? ""));

/** The current beat on this host; a beat this host does not play resumes at the next one it plays (§4.4). */
function beat(): Beat | null {
  const r = resumeAt(guide(), S.save.onb?.at, S.host);
  if (r && r.id !== S.save.onb?.at) { S.save.onb = { at: r.id }; persist(); gLine = 0; gStop = 0; }
  return r;
}
const beatIdx = (b: Beat) => Math.max(0, played().indexOf(b));
/** Is the quest of this beat over for the guide: the quest done, or (0.3 `only`) every step the beat shows. */
const over = (b: Beat, v: QuestView) =>
  beatDone(b, v.status === "done", v.steps.map(s => ({ id: s.step.id, done: s.status === "done" || s.status === "declared", optional: !!s.step.optional })));

export function startGuide() {
  const save = S.save;
  save.onb ??= { at: played()[0]?.id };
  persist();
  closeWindow(); closePanel();
  $("guide").hidden = false;
  document.body.classList.add("guiding");
  gLine = 0; gStop = 0;
  bus.emit("guide:start");
  playBeat();
}

function typeLine(text: string) {
  const box = $("gSay");
  clearInterval(gTyping);
  box.dataset.full = text;
  // The whole line is said once to screen readers; the typing is only drawn.
  $("gLive").textContent = text;
  if (fx.reducedMotion()) { box.textContent = text; return; }
  box.textContent = "";
  let i = 0;
  gTyping = window.setInterval(() => { i += 2; box.textContent = text.slice(0, i); if (i >= text.length) clearInterval(gTyping); }, 18);
}
function finishTyping() { const box = $("gSay"); if (box.dataset.full && box.textContent !== box.dataset.full) { clearInterval(gTyping); box.textContent = box.dataset.full; return true; } return false; }

/** The narrator's name over the bubble: the Daemon's chosen name as soon as the player gives it (redrawn on every render). */
function narrator() {
  const narr = guide().narrator ?? "daemon", who = agentName(narr);
  if ($("gWho").textContent !== who) $("gWho").textContent = who;
  ($("gOrb") as HTMLElement).style.color = ROLE_COLOR(narr);
}

/** Plays the current beat from its start. */
async function playBeat() {
  const b = beat();
  if (!b) return endGuide(played().at(-1));
  narrator();
  $("gStep").textContent = `${beatIdx(b) + 1} / ${played().length}`;
  // One counter at a time: on a quest, its own progress says where the player is (the beat count is kept, not shown).
  $("gStep").hidden = b.kind === "quest";
  if (b.kind === "say") { typeLine(say(lines(b)[gLine])); renderGuide(); return; }
  if (b.kind === "tour") {
    const v = questOf(b.quest!), stops = stopsFor(b, S.host);
    if (v?.status === "done" || gStop >= stops.length) { typeLine(say(b.done ?? b.say)); renderGuide(); return; }
    if (gStop === 0 && gLine === 0) { typeLine(say(b.say)); gLine = 1; renderGuide(); return; }
    const stop = stops[gStop];
    walkTo(stop.walk);
    typeLine(say(stop.say));
    renderGuide();
    return;
  }
  // quest
  const v = questOf(b.quest!)!;
  if (b.auto && v.status !== "done") {
    gBusy = true;
    typeLine(say(b.say));
    renderGuide();
    // The arrival quests complete by themselves: each step of the quest panel seals in turn.
    await railSeal(v, sleep);
    await sleep(fx.reducedMotion() ? 60 : 300);
    recompute();      // the proof of this beat now counts: the quest completes, with its celebration
    await fx.idle();
    gBusy = false;
    renderGuide();
    return;
  }
  typeLine(say(over(b, v) ? (b.done ?? b.say) : currentStepSay(b, v) ?? b.say));
  renderGuide();
}
const lines = (b: Beat) => (Array.isArray(b.say) ? b.say : [b.say]);
/**
 * The current step: the first required one not done. A failing check the player already did their part for (nothing
 * to type, or the value given) steps aside: it stays shown with its seal, and the next step opens.
 */
function firstOpen(v: QuestView, b?: Beat) {
  const waits = (s: StepView) => beatShows(b, s.step.id) && !s.step.optional && s.status !== "done" && s.status !== "declared";
  const input = (s: StepView) => b?.steps?.[s.step.id]?.input;
  // A failing step that acts (Step.run: a sign-in to open) never steps aside: its action is what the player does next;
  // unless it cannot run here (capability off, another system): then its row says why, and it steps aside.
  // A chart's step (consent, need, value) acts too: it writes the release.
  const runsHere = (s: StepView) => (!!pick(s.step.run ?? null, S.host?.os ?? S.os) || !!releaseOf(s.step as QuestStepLike)) && !stepGate(s);
  // A chart's step the server cannot write here steps aside before it is ever tried (its release is never written).
  const aside = (s: StepView) => (s.status === "failing" || (!!releaseOf(s.step as QuestStepLike) && !!stepGate(s))) && !runsHere(s) && (!input(s) || !!S.save.answers?.[input(s)!.saves]);
  // When only stepped-aside steps are left, none is current: their rows say what is missing, and Later is offered.
  return v.steps.find(s => waits(s) && !aside(s));
}
/** What the narrator says on the current step: its line, or, when the step's action stopped, why (in one sentence). */
function currentStepSay(b: Beat, v: QuestView) {
  const open = firstOpen(v, b);
  if (!open) return null;
  // The sentence is already in the player's language: a Text for say().
  const why = railFailSay(v.quest.uid, open.step.id);
  if (why) failSaid.add(why);
  return why ? { en: why, [S.lang]: why } : b.steps?.[open.step.id]?.say;
}
/** The failure sentences the narrator said: once the step is tried again or done, such a line leaves the bubble. */
const failSaid = new Set<string>();

/** One state for the guide and the quest panel: the quests' own; the guide catches up (catchUpAt). */
/** The quest the panel showed while the guide talked: done since (the player went ahead), the guide catches up. */
let leadShown: { beat: string; quest: string } | null = null;
function catchUp(b: Beat): boolean {
  if (gBusy || gAdvancing) return false;
  // Only a quest the player finished in the panel while the guide talked moves the guide: quests done before (a
  // hosted world arrives with its door open) are the beats' own to tell.
  const lead = leadShown;
  if (!lead || lead.beat !== b.id || questOf(lead.quest)?.status !== "done") return false;
  leadShown = null;
  const list = played(), at = list.indexOf(b);
  if (at < 0) return false;
  const to = catchUpAt(list, at, uid => questOf(uid)?.status === "done");
  if (to === at) return false;
  S.save.onb = { at: list[to].id };
  persist();
  gLine = 0; gStop = 0;
  playBeat();
  return true;
}
/** The quest the guide leads to while it only talks: the quest panel shows it, not another one. */
function nextQuestOf(b: Beat): string | undefined {
  const list = played();
  return list.slice(Math.max(0, list.indexOf(b))).find(x => x.quest && questOf(x.quest)?.status !== "done")?.quest;
}

/** Re-renders the guide's quest part and its buttons (after a tick, a choice, a poll). */
let lastGuideQuest = "", lastFocus = "";
export function renderGuide() {
  if (!guideOn() || !S.ev) return;
  const b = beat();
  if (!b) { endGuide(played().at(-1)); return; }
  if (catchUp(b)) return;
  narrator();
  const box = $("gQuest"), btns = $("gBtns");
  const hadFocus = $("guide").contains(document.activeElement) && document.activeElement !== document.body;
  box.replaceChildren(); btns.replaceChildren();
  box.className = "";
  $("gOffline").hidden = !S.offline; $("gOffline").textContent = T("ui.offline");
  let canGo = true, later = false, focusKey = b.id;
  // The quest is drawn in the quest panel (client/quests/rail.ts); the card keeps the narrator and the buttons.
  const leads = b.kind === "say" ? nextQuestOf(b) : undefined;
  leadShown = leads ? { beat: b.id, quest: leads } : null;
  railBeat(b.kind === "quest" || b.kind === "tour" ? { uid: b.quest!, auto: !!b.auto, ...(b.only ? { only: b.only } : {}), ...(b.steps ? { words: b.steps } : {}) } : leads ? { uid: leads, auto: false } : null);
  setBeatInputs(b.kind === "quest" ? (quest, id) => (quest === b.quest ? b.steps?.[id]?.input : undefined) : null);
  if (b.kind === "quest" || b.kind === "tour") {
    const v = questOf(b.quest!)!;
    const autoPlaying = !!b.auto && v.status !== "done";
    const done = b.kind === "quest" ? over(b, v) : v.status === "done";
    const now = done || b.kind === "tour" || autoPlaying ? undefined : firstOpen(v, b);
    if (b.kind === "tour") canGo = true;
    else {
      canGo = done;
      later = !canGo && !b.auto && v.steps.every(s => !beatShows(b, s.step.id) || s.step.optional || s.status === "done" || s.status === "declared" || s.status === "failing"
        || (!!releaseOf(s.step as QuestStepLike) && !!stepGate(s)));
      if (gBusy) canGo = false;
    }
    const key = v.quest.uid + (done ? "done" : v.status);
    if (lastGuideQuest !== key && done && !b.auto && b.kind === "quest") {
      typeLine(say(b.done ?? b.say));
    } else if (b.kind === "quest" && !b.auto && !done) {
      const cur = now && currentStepSay(b, v);
      let sNow = cur ? say(cur) : !now && later ? T("onb.waitSay") : null;
      // A failure line still in the bubble while no step fails any more (tried again, or done): the beat's line again.
      const shown = $("gSay").dataset.full ?? "";
      if (!sNow && failSaid.has(shown)) sNow = say(b.say);
      if (sNow && !failSaid.has(sNow)) failSaid.clear();
      // A seal in the panel: the next step's line waits for it to close (rail:panel says it again).
      if (sNow && shown !== sNow && panel !== "sealing") typeLine(sNow);
    }
    lastGuideQuest = key;
    if (now) focusKey = `${b.id}/${now.step.id}`;
    else if (done) focusKey = `${b.id}/done`;
  }
  box.hidden = !box.childNodes.length;
  if (later) btns.append(button(T("onb.later"), "btn linkBtn", () => guideAdvance()));
  // One primary action per view: Continue exists only when it can be pressed (a line to read on, a quest finished);
  // while a step is to do, the step's own button is the primary one.
  const go = button(T("onb.next"), "btn primary" + (canGo && b.kind === "quest" ? " ready" : ""), () => guideNext(), !canGo);
  if (canGo || b.kind !== "quest") btns.append(go);
  btns.hidden = !btns.childNodes.length;
  // Focus follows the step to do: the new current step, then Continue once the quest is done; never lost after a fold.
  const moved = focusKey !== lastFocus;
  lastFocus = focusKey;
  // The step to do is in the quest panel: the focus goes to its action; Continue once the quest is done.
  if (focusKey.includes("/") && !focusKey.endsWith("/done")) {
    if (moved || (hadFocus && !$("guide").contains(document.activeElement) && !railHasFocus())) focusRail();
    return;
  }
  if ((moved || hadFocus) && canGo) { go.focus({ preventScroll: true }); go.scrollIntoView?.({ block: "nearest" }); }
}

/** Enter or the button: finish the typing, then the next line, stop or beat. */
export async function guideNext() {
  if (gBusy || gAdvancing) return;
  if (finishTyping()) return;
  const b = beat();
  if (!b) return;
  if (b.kind === "say" && gLine < lines(b).length - 1) { gLine++; playBeat(); return; }
  if (b.kind === "tour") {
    const v = questOf(b.quest!), stops = stopsFor(b, S.host);
    if (v?.status !== "done" && gStop < stops.length && gLine > 0) {
      const stop = stops[gStop];
      if (stop.tick) {
        // The stop proves its step: by the step's own `seen` key when it has one (the visit is the proof), else ticked.
        const proof = v?.steps.find(s => s.step.id === stop.tick)?.step.check;
        if (proof?.type === "seen" && !isSceneKey(String(proof.key))) markSeen(String(proof.key));
        else { const save = S.save; save.ticked ??= {}; save.ticked[`${b.quest}/${stop.tick}`] = true; persist(); }
        recompute(); fx.stepDone($("gQuest").querySelector(`[data-step="${stop.tick}"] .st`));
      }
      gStop++;
      gAdvancing = true;
      try { await fx.idle(); } finally { gAdvancing = false; }
      playBeat();
      return;
    }
    if (v?.status !== "done" && gLine === 0) { gLine = 1; playBeat(); return; }
  }
  if (b.kind === "quest") { const v = questOf(b.quest!); if (!v || !over(b, v)) return; }
  await guideAdvance();
}

async function guideAdvance() {
  // One advance at a time: a double click on Continue must not skip a beat.
  if (gAdvancing) return;
  gAdvancing = true;
  try { await advanceOnce(); } finally { gAdvancing = false; }
}
async function advanceOnce() {
  const b = beat();
  if (!b) return;
  await fx.idle();
  const cut = b.quest ? guide().cutscenes?.[b.quest] : undefined;
  if (cut && questOf(b.quest!)?.status === "done") await playCutscene(cut);
  const list = played(), i = list.indexOf(b);
  gLine = 0; gStop = 0;
  if (i + 1 >= list.length) return endGuide(b);
  S.save.onb = { at: list[i + 1].id };
  persist();
  recompute(false);
  playBeat();
}

/** The guide ends on the last beat played on this host: its `track` is followed. */
function endGuide(last: Beat | undefined) {
  if (S.save.onb?.done) return;
  const save = S.save;
  save.onb = { at: last?.id ?? save.onb?.at, done: true };
  bus.emit("guide:end");
  if (last?.track) save.tracked = [last.track, ...(save.tracked ?? []).filter(x => x !== last.track)].slice(0, 5);
  save.introSeen = true;
  persist();
  $("guide").hidden = true;
  $("gPoint").hidden = true;
  document.body.classList.remove("guiding");
  railBeat(null); setBeatInputs(null);
  recompute(false);
  toast(T("onb.free"));
}
