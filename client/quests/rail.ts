// The quest rail (packages/ui, <alta-quest-rail>): the game's one quest panel, on the right of the world (a bottom
// sheet on a phone). It shows the quest of the guide's beat while the guide plays one, else the quest the player
// opened (tracker, journal, a giver), else the first one followed.
//
// The steps are the game's: the engine proves them (core/quests), the rail draws them and hosts their flows. The
// library draws what it knows (a plan card and its run, a sign-in, a choice); the game draws, in the same place, what
// only it does (./bodies.ts: a film, a word to an agent, a command to copy, "I did it", a kind added by a feature).
// Every change of the rail's size is said to the world (alta-rail-size): the camera, the HUD and the pointer move out
// from under it (world/scene.ts `inset`).
//
// While the guide plays, the rail is on demand (the library's mode="on-demand"): closed while the Daemon talks, open
// only when the step of the guide's quest needs the player, a chip while a run goes, the seal, then closed again. The
// narrator's bubble follows it through `rail:panel`. Once the guide ends, it is the full rail again.

import "@fontsource/hanken-grotesk/400.css";
import "@fontsource/hanken-grotesk/500.css";
import "@fontsource/hanken-grotesk/600.css";
import "../../packages/ui/src/register";
import { THEMES } from "../../packages/ui/src/elements/provider";
import { createAltaClient, type AltaClient, type RunView, type Target } from "../../packages/ui-core/src/client";
import { changeable, railWidth, releaseAnswerOf, releaseOf, type ChainStep, type QuestStepLike, type RailS, type StepKind, type UnlockItem } from "../../packages/ui-core/src/index";
import type { BodyFor, PlanExtra } from "../../packages/ui/src/elements/step-chain";
import { inGuideWords, type OnbStep } from "../../core/onboarding/onboarding";
import { pick } from "../../core/platform/platform";
import { isSceneKey, type QuestView, type StepView } from "../../core/quests/standard";
import { S } from "../app/state";
import { $ } from "../app/dom";
import { L, T } from "../app/i18n";
import { token } from "../app/api";
import { poll, questOf, recompute } from "../app/engine";
import { markSeen, persist } from "../app/save";
import { bus } from "../app/bus";
import * as fx from "../fx";
import { inset } from "../world/scene";
import { gameBody, refreshBodies } from "./bodies";
import { stepGate } from "./gate";
import { oneClickOf } from "./click";
import { recorderExtra } from "./voice";
import { pickAnswer, ranAgain, takeBack } from "./redo";
import { failSentenceOf } from "./fails";

type RailEl = HTMLElement & {
  quest?: unknown; answers?: Record<string, unknown>; unlocks?: UnlockItem[]; client?: AltaClient; host?: unknown;
  readonly chainElement: ChainEl | null; railStore?: { get(): RailS; subscribe(fn: (s: RailS) => void): () => void }; focusCurrent(): void; toggle(): void;
};
type ChainEl = HTMLElement & { bodyFor?: BodyFor; planExtra?: PlanExtra; answers?: Record<string, unknown>; show(q: { id: string; title?: unknown }, steps: ChainStep[]): void; focusCurrent(): void; rehost(id: string): void };

/** Who decides the quest in the rail: the guide (its beat), else the player. */
const focus: { beat?: { uid: string; line?: (sv: StepView) => unknown; auto?: boolean; only?: string[]; words?: Record<string, OnbStep> }; picked?: string } = {};
let rail: RailEl | null = null;
let provider: HTMLElement | null = null;


/** The last view of a step's run (by "quest/step"), from the game's client. */
let lastRunOf: (k: string) => RunView | undefined = () => undefined;
/** Why the step's last run stopped, in one sentence (the narrator says it while the step waits). */
export const railFailSay = (quest: string, step: string) => failSentenceOf(lastRunOf(`${quest}/${step}`));

/** The game's client of the library: the server's routes with the tab's token, and the game's own proof. */
function gameClient(): AltaClient {
  const base = createAltaClient({ token });
  const saves = new Map<string, Record<string, string>>();
  // The last view of each step's run (by "quest/step"), for a step proven by its own run ("heard:…", "ran:…").
  const planTarget = new Map<string, string>(), runTarget = new Map<string, string>(), lastRun = new Map<string, RunView>();
  const seenRun = (id: string, r: RunView) => {
    const k = runTarget.get(id);
    if (!k) return r;
    const was = lastRun.get(k)?.state;
    lastRun.set(k, r);
    if (was !== r.state) bus.emit("rail:run");
    return r;
  };
  lastRunOf = k => lastRun.get(k);
  return {
    ...base,
    async plan(t) {
      const p = await base.plan(t);
      if (p.saves) saves.set(p.planId, p.saves);
      if ("quest" in t) {
        const k = `${t.quest}/${t.step}`;
        planTarget.set(p.planId, k);
        // Planned again (tried again): the last run's failure is no longer what the step says.
        if (lastRun.get(k)?.state === "failed") { lastRun.delete(k); bus.emit("rail:run"); }
      }
      return p;
    },
    async agree(planId, o) {
      const r = await base.agree(planId, o);
      const k = planTarget.get(planId);
      if (k) { runTarget.set(r.id, k); lastRun.set(k, r); bus.emit("rail:run"); }
      // What the step keeps (`saves`): plain values only, never a secret (the server never names one).
      const kept = Object.entries(saves.get(planId) ?? {});
      if (kept.length) { S.save.answers ??= {}; for (const [k, v] of kept) S.save.answers[`answers.${k}`] = v; persist(); }
      return r;
    },
    async run(id) { return seenRun(id, await base.run(id)); },
    // A chart's answer (RFC 0003 §7): the server writes the release, then the game reads the machine again.
    async chartConsent(id) { const r = await base.chartConsent(id); await poll(true, true); return r; },
    async chartAnswer(a) { const r = await base.chartAnswer(a); await poll(true, true); return r; },
    // A provider changed after Ready: the plan reads only; the agreement writes the new revision, then the same read.
    chartChangePlan: a => base.chartChangePlan(a),
    async chartChange(a) { const r = await base.chartChange(a); await poll(true, true); return r; },
    async undo(id) { return seenRun(id, await base.undo(id)); },
    /** The engine decides: the server reads the machine again, the quest is evaluated, the step is done or not. */
    async prove(t: Target) {
      if (!("quest" in t)) return "unverifiable";
      // A step proven by its own run (a `seen` key that is not a scene): the run that ended well marks it, unless the
      // executor says its proof did not pass (voice.hear heard nothing).
      const check = questOf(t.quest)?.steps.find(s => s.step.id === t.step)?.step.check;
      const r = lastRun.get(`${t.quest}/${t.step}`);
      if (check?.type === "seen" && !isSceneKey(String(check.key)) && r?.state === "ok" && r.result?.ok !== false && r.result?.pass !== false) markSeen(String(check.key));
      // A step to run again (its answer changed): this run, ended well here, makes its proof count again.
      const sk = questOf(t.quest)?.steps.find(s => s.step.id === t.step)?.key;
      if (sk && r?.state === "ok" && ranAgain(S.save, sk)) persist();
      await poll(true, true);
      const sv = questOf(t.quest)?.steps.find(s => s.step.id === t.step);
      if (!sv) return "fail";
      if (sv.status === "done" || sv.status === "declared") return "pass";
      return sv.check?.status === "unverifiable" ? "unverifiable" : "fail";
    },
  };
}

export function mountRail() {
  if (rail) return;
  provider = document.createElement("alta-provider");
  provider.id = "aui";
  // The library's first theme is the game's own look (it reads the universe's colours and fonts).
  provider.setAttribute("theme", THEMES[0]);
  if (fx.reducedMotion()) provider.setAttribute("motion", "off");
  rail = document.createElement("alta-quest-rail") as RailEl;
  rail.id = "rail";
  rail.setAttribute("persist", "world.rail");
  rail.setAttribute("width", "400");
  (provider as HTMLElement & { client?: AltaClient }).client = gameClient();
  provider.append(rail);
  document.body.append(provider);
  document.body.classList.add("railed");
  rail.addEventListener("alta-rail-size", e => sized((e as CustomEvent).detail));
  addEventListener("resize", tight);
  // A choice picked in the rail: the game keeps it (and what follows from it), the engine moves on.
  rail.addEventListener("alta-picked", e => picked(e as CustomEvent));
  // A step the player says they did (their word): ticked in the save.
  rail.addEventListener("alta-step-done", e => worded(e as CustomEvent));
  rail.addEventListener("alta-require-open", e => { const q = (e as CustomEvent).detail.quest; if (q) openInRail(q); });
  rail.addEventListener("alta-panel", e => { const d = (e as CustomEvent).detail; bus.emit("rail:panel", { state: d.state, need: d.need, step: d.step }); });
  bus.on("guide:start", () => onDemand(true));
  bus.on("guide:end", () => onDemand(false));
  bus.on("state", syncRail);
  bus.on("lang", () => { paintLang(); syncRail(); });
  bus.on("universe", syncRail);
  bus.on("runs:table", syncRail);
  paintLang();
  syncRail();
  // The size it starts with (kept from the last visit), then every resize of the window.
  // On a phone the sheet starts low (the world in view); its height moves the world as its width does.
  if (rail.railStore?.get().layout === "sheet") (rail.railStore as unknown as { send(e: unknown): void }).send({ type: "detent", detent: "peek" });
  rail.railStore?.subscribe(() => requestAnimationFrame(() => fromStore()));
  requestAnimationFrame(() => fromStore());
  addEventListener("resize", () => fromStore());
}

/** On demand while the guide plays; the full rail after. */
function onDemand(on: boolean) {
  if (!rail || on === (rail.getAttribute("mode") === "on-demand")) return;
  if (on) rail.setAttribute("mode", "on-demand"); else rail.removeAttribute("mode");
  syncRail();
  requestAnimationFrame(() => fromStore());
}
const isOnDemand = () => rail?.getAttribute("mode") === "on-demand";

/** The size from the rail's own store (the first paint, a resize): the event only says changes. */
function fromStore() {
  // On demand, the panel says what it takes (nothing while closed) with each change.
  if (isOnDemand()) { const open = rail!.dataset.panel !== "closed"; sized({ size: rail!.railStore?.get().state ?? "normal", width: open ? Math.round(rail!.getBoundingClientRect().width) : 0 }); return; }
  const s = rail?.railStore?.get();
  if (s) sized({ size: s.state, width: s.layout === "sheet" ? 0 : railWidth(s, innerWidth) });
}

function paintLang() {
  if (!provider) return;
  provider.setAttribute("lang", S.lang);
  (provider as HTMLElement & { host?: unknown }).host = S.host;
}

/** The rail's width (or the sheet's height) leaves the world: camera centre, HUD, pointer (world/scene.ts). */
function sized(d: { size: string; width: number }) {
  const sheet = rail?.railStore?.get().layout === "sheet";
  inset.right = sheet || d.size === "full" ? 0 : d.width;
  inset.bottom = sheet ? Math.round(innerHeight - rail!.getBoundingClientRect().top) : 0;
  document.body.style.setProperty("--rail-w", `${inset.right}px`);
  document.body.style.setProperty("--rail-h", `${inset.bottom}px`);
  document.body.dataset.rail = d.size;
  tight();
}

/** What is left beside the rail is too narrow for the action bar beside the minimap: the minimap goes above the bar. */
function tight() {
  const bar = document.getElementById("actionbar")?.offsetWidth ?? 0;
  document.body.classList.toggle("railTight", innerWidth - inset.right < bar + 2 * 260);
  // Not room for the party, the top bar and the right column side by side: the top bar beside the party, the right
  // column under it.
  document.body.classList.toggle("railNarrow", inset.right > 0 && innerWidth - inset.right < 1020);
}

/** The guide plays a quest beat: its quest is in the rail, with the narrator's line on its current step. */
export function railBeat(b: { uid: string; line?: (sv: StepView) => unknown; auto?: boolean; only?: string[]; words?: Record<string, OnbStep> } | null) {
  focus.beat = b ?? undefined;
  syncRail();
}
/** The player opens a quest (tracker, journal, a giver): it is in the rail, opened. */
export function openInRail(uid: string) {
  focus.picked = uid;
  syncRail();
  const s = rail?.railStore?.get();
  if (s?.state === "collapsed") rail!.toggle();
  rail?.focusCurrent();
}
/** Opens a quest in the rail with a done step reopened to change its answer (its Change button), else its step to do. */
export function changeInRail(uid: string, step?: string) {
  openInRail(uid);
  const chain = rail?.chainElement as (ChainEl & { change?: (id: string) => void }) | null | undefined;
  if (step) chain?.change?.(step);
}
export const railQuest = () => shownUid();

function shownUid(): string | undefined {
  if (focus.beat) return focus.beat.uid;
  const ok = (uid?: string) => { const v = uid ? questOf(uid) : undefined; return v && v.status !== "unavailable" ? uid : undefined; };
  return ok(focus.picked)
    ?? (S.save.tracked ?? []).map(ok).find(u => u && questOf(u)!.status !== "done")
    ?? S.ev?.views.filter(v => v.status === "active" || v.status === "open").sort((a, b) => Number(!!b.quest.main) - Number(!!a.quest.main) || a.quest.act - b.quest.act)[0]?.quest.uid;
}

const isDone = (sv: StepView) => sv.status === "done" || sv.status === "declared";

/**
 * A failing step that waits, and the next opens: the player already did their part (nothing to run here), or its
 * action cannot run on this server (its body says why). As the guide's current step (client/guide/guide.ts).
 */
function aside(sv: StepView) {
  if (releaseOf(sv.step as QuestStepLike) && sv.status !== "done") return !!stepGate(sv);
  if (sv.status !== "failing") return false;
  const run = pick(sv.step.run ?? null, S.host?.os ?? S.os);
  if (run || releaseOf(sv.step as QuestStepLike)) return !!stepGate(sv);
  return !!(S.save.ticked?.[sv.key] || sv.answer);
}

/**
 * One step of the game as the chain draws it. `served`: the step as the server rendered it, before a guide's words (a
 * chart's step reads its answer there).
 */
export function chainStepOf(v: QuestView, sv: StepView, line?: unknown, served = sv.step): ChainStep {
  const s = sv.step;
  // A chart's consent, need or value (RFC 0003 §7): its answer goes to the release, proven by its check.
  const release = releaseOf(s as QuestStepLike);
  const run = pick(s.run ?? null, S.host?.os ?? S.os);
  const custom = s.kind !== "choice" && !!s.kind && !["manual", "check", "action", "command", "link", "mission"].includes(s.kind);
  // An action this server cannot run (capability off, other system) is a step to prove, with the reason in its body.
  const can = !!run && !sv.short && !stepGate(sv) && !oneClickOf(sv);
  const kind: StepKind = release ? ("consent" in release ? "consent" : "value") : custom ? "proof" : s.kind === "choice" ? "value" : can && run?.do === "signin.cli" ? "signin" : can ? "part" : "proof";
  const answer = release ? releaseAnswerOf(served as QuestStepLike) : undefined;
  const choice = release ? s.choices?.find(c => c.id === answer) : s.kind === "choice" && sv.answer ? s.choices?.find(c => c.id === sv.answer) : undefined;
  const value = choice ? L(choice.label) : release ? answer : s.saves && S.save.answers?.[s.saves] && s.kind !== "choice" ? S.save.answers[s.saves] : undefined;
  // A scene seen is the player's word; a key its own run marks ("heard:…", "ran:…") is proven by that run (gameClient.prove).
  const word = !release && (s.kind === "choice" || !s.check || (s.check.type === "seen" && (isSceneKey(String(s.check.key)) || !run)) || s.check.type === "answer" || sv.status === "declared");
  return {
    id: s.id, title: s.title as ChainStep["title"], kind, proof: word ? "word" : "machine",
    done: isDone(sv), optional: !!s.optional,
    ...(line ? { why: line as ChainStep["why"] } : s.hint ? { hint: s.hint as ChainStep["hint"] } : {}),
    ...(value ? { value } : {}),
    ...(s.cta ? { cta: s.cta as ChainStep["cta"] } : {}), ...(s.lead ? { lead: s.lead as ChainStep["lead"] } : {}),
    ...(v.status === "locked" ? { locked: T("ui.step.later") } : aside(sv) ? { locked: stepGate(sv) ?? T(sv.check?.reason ? `ui.step.reason.${sv.check.reason}` : "ui.step.failingHelp") } : {}),
    ...(run ? { run: { do: run.do, args: run.args as Record<string, unknown> } } : {}),
    ...(s.choices ? { choices: s.choices } : {}), ...(s.inputs ? { inputs: s.inputs } : {}), ...(s.saves ? { saves: s.saves } : {}),
    ...(release ? { release, ...(changeable(release, s.choices ?? undefined) ? { change: true } : {}), ...(answer !== undefined ? { answer } : {}) } : {}),
  };
}

/**
 * The steps of a quest the chain shows: the arrival quests that complete by themselves show their required steps; a
 * guide beat that names `only` (alta.onboarding/0.3) shows those steps alone.
 */
export const shownSteps = (v: QuestView, auto = false, only?: string[]) =>
  (auto ? v.steps.filter(s => !s.step.optional) : v.steps).filter(s => !only || only.includes(s.step.id));

/** Draws the rail again from the engine's state (after every evaluation). */
export function syncRail() {
  if (!rail || !S.ev) return;
  // On demand, the panel holds only the quest the guide plays with the player (not an arrival quest that completes
  // by itself, not a line or a tour): between them it stays closed and empty.
  const uid = isOnDemand() ? (focus.beat && !focus.beat.auto ? focus.beat.uid : undefined) : shownUid();
  const v = uid ? questOf(uid) : undefined;
  if (!v) { rail.quest = undefined; return; }
  const q = rail.quest as { id?: string } | undefined;
  if (q?.id !== v.quest.uid) {
    rail.quest = { id: v.quest.uid, title: v.quest.title, steps: [], eyebrow: { en: T("onb.questLabel"), [S.lang]: T("onb.questLabel") } };
    rail.unlocks = unlocksOf(v);
  }
  const chain = rail.chainElement;
  if (!chain) return;
  chain.bodyFor ??= (step, quest) => gameBody(quest, step.id);
  chain.planExtra ??= recorderExtra;
  chain.answers = { ...(S.save.answers ?? {}) };
  const b = focus.beat?.uid === v.quest.uid ? focus.beat : undefined;
  // A guide's own words for a step (alta.onboarding/0.3 `steps.<id>.title`, `hint`, `choices`, `inputs`), in place of
  // the quest's.
  const steps = shownSteps(v, b?.auto, b?.only).map(sv => {
    const w = b?.words?.[sv.step.id];
    const c = chainStepOf(v, w ? { ...sv, step: inGuideWords(sv.step, w) } : sv, b?.line?.(sv), sv.step);
    return w ? { ...c, ...(w.title ? { title: w.title as ChainStep["title"] } : {}), ...(w.hint && c.hint ? { hint: w.hint as ChainStep["hint"] } : {}) } : c;
  });
  chain.show({ id: v.quest.uid, title: v.quest.title as never }, steps);
  refreshBodies();
}

/** Marks the steps of an arrival quest one by one (the guide's auto beats). */
export async function railSeal(v: QuestView, wait: (ms: number) => Promise<unknown>) {
  const chain = rail?.chainElement;
  // On demand, the panel stays closed: the Daemon says it, the quest completes with its celebration.
  if (!chain || isOnDemand()) return;
  const steps = shownSteps(v, true).map(sv => ({ ...chainStepOf(v, sv), done: false }));
  chain.show({ id: v.quest.uid, title: v.quest.title as never }, steps);
  for (let i = 0; i < steps.length; i++) {
    await wait(fx.reducedMotion() ? 60 : 380);
    steps[i] = { ...steps[i], done: true };
    chain.show({ id: v.quest.uid, title: v.quest.title as never }, [...steps]);
  }
}

function unlocksOf(v: QuestView): UnlockItem[] {
  return (v.quest.reward.skills ?? []).map(id => {
    const skill = S.game.branches.flatMap(b => b.skills).find(x => x.id === id);
    return { kind: "skill" as const, id, label: (skill?.title ?? id) as UnlockItem["label"], unlocked: v.status === "done" };
  });
}

/** The step of the quest in the rail, by the id the chain gives. */
const stepOf = (id: string) => { const uid = shownUid(); return uid ? questOf(uid)?.steps.find(s => s.step.id === id) : undefined; };
const stepIdOf = (e: Event) => (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-part="step"]')?.dataset.step;

function picked(e: CustomEvent) {
  const id = stepIdOf(e), sv = id ? stepOf(id) : undefined;
  const c = sv?.step.choices?.find(x => x.id === e.detail.id);
  // A chart's answer goes to its release (the chain sends it), never to the save.
  if (!sv || !c || releaseOf(sv.step as QuestStepLike)) return;
  if (isDone(sv) && sv.answer !== c.id) takeBack(S.save, sv);
  pickAnswer(S.save, S.game, sv, c);
  persist();
  recompute();
}

function worded(e: CustomEvent) {
  const sv = stepOf(e.detail.step);
  if (!sv || e.detail.proof !== "word" || isDone(sv) || sv.step.kind === "choice") return;
  S.save.ticked ??= {};
  S.save.ticked[sv.key] = true;
  persist();
  recompute();
}

/** The current step's first action has the focus (the guide's focus follows the step to do). */
export function focusRail() { rail?.focusCurrent(); }
/** Whether the focus is in the rail. */
export const railHasFocus = () => !!rail && rail.contains(document.activeElement);
export const railElement = () => rail ?? ($("rail") as RailEl | null);
