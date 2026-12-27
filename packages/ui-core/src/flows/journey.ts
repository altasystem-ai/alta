// The journey: the steps a guide (alta.onboarding) shows, over the quests the owner's server serves, in order, with
// their state. For an interface that is not the game: no map, no xp, no narrator, the same quests, proofs and
// executors. Pure: it reads the guide, the answer of GET /api/game and the save (GET /api/save); the step states come
// from the quest standard's own evaluation (core `evaluate`: checks, `when`, host, os, `provenBy`), never from here.
//
//   journey(onboarding, game, save)       → { steps, current, done, total, complete }
//   journeyChainSteps(view, beat, lang)   → the steps of one beat for <alta-step-chain>.show()
//   proveFromGame(client, target)         → "pass" | "fail" | "unverifiable", from GET /api/game?fresh=1
//   journeyClient(client)                 → the client with `prove` and the answers a run keeps (`saves`)
//   saveAnswers(client, answers)          → the answers written into the save (POST /api/save/changes)
//   createJourneyStore({ client, onboarding }) → a store that loads, recomputes and keeps answers
//
// A step's state: `done` (proven, or declared), `current` (the first step still to do), `todo`, `locked` (its quest is
// locked for now: a quest of this guide it `requires` is not done, or its act's level is not reached; `only` never
// passes over a lock, so a locked step is never current), or `skipped` (its `when` does not hold with the answers, it
// is not shown on this host or system, its beat is not played here, or its quest cannot be played here). A quest the
// guide does not play is not on its path: required by a quest it plays, it does not lock it (the interface that shows
// the guide stands for it: the game's own install and first launch, for an app that is already open).
// A step that is not done and whose action the owner of this server turned off (`caps` of GET /api/game: the server
// was started without its `--allow-*` flag) says so (`off`), whatever its state.
// A step done by its proof before the person did anything in this session (Claude already connected when the guide
// opens) is `already` (the store keeps the steps its first read found proven by a check; a choice, a word or a step
// proven by its own run never is).
// With `confirm`, an account found connected is not taken silently: its step stays to do (`held`) until the person keeps
// it or connects another one, in a beat that still has something to do. A beat found finished asks nothing.
import { beatDone, beatShown, beatsFor, inGuideWords, type Beat, type Onboarding } from "../../../../core/onboarding/onboarding";
import { installQuestChart } from "../../../../core/quests/from-chart";
import { checkFix, checkKey, type Check } from "../../../../core/steps/checks";
import { evaluate, isSceneKey, upgradeGame, type CheckResult, type Evaluation, type Save, type Step } from "../../../../core/quests/standard";
import { pick, type Host, type OS } from "../../../../core/platform/platform";
import { executorInfo, type Capability } from "../../../../core/runs/executors";
import type { WorldState } from "../../../../core/worldmodel/types";
import type { AltaClient, RunView, Target } from "../client";
import { patch, run as start, type Machine, type Store } from "../machine";
import { textOf, type Text } from "../model";
import { changeable, kindOf, releaseAnswerOf, releaseOf, type ChainStep, type QuestStepLike, type StepKind } from "./chain";
import type { ProofResult } from "./run";
import { heldAccount, type HeldAccount } from "./held";

export const JOURNEY_STEP_STATES = ["done", "current", "todo", "locked", "skipped"] as const;
export type JourneyStepState = (typeof JOURNEY_STEP_STATES)[number];

/** What GET /api/game answers, as far as the journey reads it. */
export interface GameAnswer {
  game: unknown;
  /** Results of the read-only checks, keyed by the canonical JSON of each check (core `checkKey`). */
  checks?: Record<string, CheckResult>;
  /** Quests proven by the machine as a whole. */
  proven?: Record<string, string>;
  host?: Host;
  os?: OS;
  /** What the owner turned on for this server (`--allow-<cap>`); given, a capability absent or false is off. */
  caps?: Partial<Record<Capability, boolean>>;
  /** Some results are the last ones read, served while their checks run again: read the game again in a moment. */
  checking?: boolean;
}
/** What GET /api/save answers, as far as the journey reads it (answers keyed by the step's `saves`, `answers.…`). */
export type SaveAnswer = Save & Record<string, unknown>;

export interface JourneyStep {
  beat: string;
  quest: string;
  step: string;
  /** What the step hosts: `value` (a choice), `signin`, `part` (a plan card and its run), `proof`, `consent`. */
  kind: StepKind;
  title: Text;
  hint?: Text;
  state: JourneyStepState;
  optional?: boolean;
  /** Its check ran and does not pass (a step to do again, or not done yet). */
  failing?: boolean;
  /** The machine is too small for it: what is missing. */
  short?: Text;
  /** The answer it keeps, when given (a choice's id, a value typed). */
  answer?: string;
  /** A chart's need or value (RFC 0003 §7): done, its answer can change (a Change button), while the release is not Ready. */
  change?: boolean;
  /** `locked`: what must be done first, in the guide's words: the title of the first step each quest it waits for
   * still needs. Empty when the quest waits for a level, not for another quest. */
  after?: Text[];
  /** Not done, and its action is turned off on this server by its owner: the capability it needs. */
  off?: Capability;
  /** Done, proven by its check before the person did anything in this session: already in place, taken as it is. */
  already?: true;
  /** An account already connected on the machine, not confirmed yet: the step shows it, to be kept or changed. */
  held?: HeldAccount;
  /** The quest's step as written, its `run` picked for this system, its choices and fields in the guide's words (0.3). */
  def: QuestStepLike;
}
export interface JourneyView {
  steps: JourneyStep[];
  current?: JourneyStep;
  /** Steps done, out of the steps that are not skipped. */
  done: number;
  total: number;
  complete: boolean;
  /** Beats of the guide whose quest the server does not serve. */
  missing: string[];
  /**
   * A need a beat does not show (alta-onboarding 0.3, Selectors): its step still to answer, the quest open for the
   * guide, the provider the chart's rules give with no pick (its recommended choice). The store sends each as the
   * need's answer (POST /api/charts/answer) once the chart's release exists.
   */
  binds: { chart: string; need: string; provider: string }[];
  /**
   * Charts the interface ships (`shipped`) with no release yet and nothing left to do in their beat: every step it
   * shows is already in place, and no other answer than the one given brings it (`screens.beats`). The store writes their release (POST /api/charts/consent), so the machine lists them.
   */
  agree: string[];
}

const doneStatus = (s: string) => s === "done" || s === "declared";

/** The quest's step as the chain and the elements read it, its `run` picked for this system. */
function stepLike(s: Step, os: OS): QuestStepLike {
  const run = s.run ? pick(s.run, os) : null;
  return {
    id: s.id, kind: s.kind, title: s.title as Text, ...(s.hint ? { hint: s.hint as Text } : {}), ...(s.optional ? { optional: true } : {}),
    ...(s.cta ? { cta: s.cta as Text } : {}), ...(s.lead ? { lead: s.lead as Text } : {}),
    ...(run ? { run: { do: run.do, args: run.args as Record<string, unknown> | undefined } } : {}),
    ...(s.check ? { check: s.check } : {}), ...(s.choices ? { choices: s.choices } : {}), ...(s.inputs ? { inputs: s.inputs } : {}),
    ...(s.saves ? { saves: s.saves } : {}), ...(s.when ? { when: s.when } : {}), ...(s.selector ? { selector: s.selector } : {}),
  };
}

/** The capability the step's action needs (`cap` of the executor in the closed list), or null. */
function capOf(def: QuestStepLike): Capability | null {
  const id = def.run?.do;
  return typeof id === "string" ? executorInfo(id)?.cap ?? null : null;
}

/** The quest standard's evaluation of the game as the server serves it, with this save. */
export function evaluateGame(game: GameAnswer, save: SaveAnswer | null | undefined, o: { now?: number; world?: WorldState } = {}): Evaluation {
  const host = game.host;
  return evaluate({
    game: upgradeGame(game.game), os: host?.os ?? game.os ?? "macos", host, checks: game.checks ?? {}, provenQuests: game.proven ?? {},
    save: (save ?? {}) as Save, ...(o.now !== undefined ? { now: o.now } : {}), ...(o.world ? { world: o.world } : {}),
  });
}

export interface JourneyOptions {
  now?: number;
  world?: WorldState;
  /**
   * Which done steps are `already` in place (proven before the person acted): `all`, every step done by its proof now
   * (the first read of a session), or the keys (`beat/step`) found so at that first read. Absent: none.
   */
  already?: "all" | ReadonlySet<string>;
  /**
   * An account found connected waits for the person's word: `said`, the steps (`beat/step`) confirmed or signed in to in
   * this session; `over`, the beats found finished when it opened, which ask nothing. Absent: a proof is enough.
   */
  confirm?: { said: ReadonlySet<string>; over: ReadonlySet<string> };
  /**
   * The charts the interface itself ships: installing the interface is the agreement to them, so the consent step of
   * their install is not shown. Each step still shows its own plan card. Given in code by the interface, never read
   * from a guide or a chart: a chart from elsewhere always shows what it asks for.
   */
  shipped?: readonly string[];
  /**
   * The person answers the questions and has not confirmed yet: what is answered is kept, no chart is installed
   * (`chartConsent` with `adding`). Read at each answer; absent, the shipped charts are agreed to at the first one.
   */
  adding?(): boolean;
}

/**
 * The shipped charts of a guide the owner has not agreed to: no release of theirs on the machine, whatever was answered
 * while adding them. Read on the consent step of each beat as served.
 */
export function notAgreed(onboarding: unknown, game: GameAnswer | undefined, shipped: readonly string[] | undefined): string[] {
  const quests = game ? upgradeGame(game.game).branches.flatMap(b => b.quests) : [];
  return ((onboarding as Onboarding | null)?.beats ?? []).flatMap(b => {
    const consent = quests.find(q => q.uid === (b as Beat).quest)?.steps.find(s => shippedConsent(s, shipped));
    const chart = consent && shippedConsent(consent, shipped), check = consent?.check as (Check & { adding?: boolean }) | undefined;
    return chart && check && (check.adding || game!.checks?.[checkKey(check)]?.status !== "pass") ? [chart] : [];
  });
}

/** The chart whose consent this step is, when the interface ships it (`shipped`): a step this guide does not show. */
const shippedConsent = (s: Step, shipped: readonly string[] | undefined): string | undefined => {
  const r = shipped?.length ? releaseOf(s as QuestStepLike) : undefined;
  return r && "consent" in r && shipped!.includes(r.chart) ? r.chart : undefined;
};

/**
 * A step done by its own proof on the machine: its check passed, and it is not a mark of a run or an answer (`seen`,
 * or a chart's consent, need or value step: the release holds the person's answer).
 */
const byProof = (sv: { status: string; check?: CheckResult; step: Step }) =>
  sv.status === "done" && sv.check?.status === "pass" && !!sv.step.check && sv.step.check.type !== "seen" && !releaseOf(sv.step as QuestStepLike);

/**
 * The steps of a guide, in order, with their state. `onboarding` is an alta.onboarding file (its quest beats are read;
 * `only` says which steps each shows), `game` the answer of GET /api/game, `save` the answer of GET /api/save.
 */
export function journey(onboarding: Onboarding | unknown, game: GameAnswer, save?: SaveAnswer | null, o: JourneyOptions = {}): JourneyView {
  const onb = onboarding as Onboarding;
  const host = game.host, os: OS = host?.os ?? game.os ?? "macos";
  const ev = evaluateGame(game, save, o);
  const played = new Set(beatsFor(onb, host));
  // The quests on this guide's path and the skills they give (only these lock a quest of the guide), and those this
  // guide is over with: the quest done, or every required step its beat shows done (beatDone, 0.3).
  const path = new Set<string>(), over = new Set<string>();
  // The shipped charts with no release yet: their consent step, not shown, is still to do.
  const unsaid = new Set<string>();
  for (const v of ev.views) for (const sv of v.steps) {
    const c = shippedConsent(sv.step, o.shipped);
    if (c && !doneStatus(sv.status)) unsaid.add(c);
  }
  /** For a quest or skill of the path not over yet: the guide's title of the first step it still waits for. */
  const next = new Map<string, Text>();
  for (const b of (onb?.beats ?? []) as Beat[]) {
    const v = b.kind === "quest" && b.quest ? ev.views.find(x => x.quest.uid === b.quest) : undefined;
    if (!v) continue;
    const ids = [v.quest.uid, ...(v.quest.reward.skills ?? [])];
    for (const id of ids) path.add(id);
    const mine = v.steps.filter(sv => !shippedConsent(sv.step, o.shipped));
    const steps = mine.map(sv => ({ id: sv.step.id, done: doneStatus(sv.status), ...(sv.step.optional ? { optional: true } : {}) }));
    if (played.has(b) && beatDone(b, v.status === "done", steps, v.quest)) for (const id of ids) over.add(id);
    const shown = beatShown(b, v.quest);
    const wait = mine.find(sv => (!shown || shown.has(sv.step.id)) && !sv.step.optional && !doneStatus(sv.status));
    if (wait) for (const id of ids) if (!next.has(id)) next.set(id, (b.steps?.[wait.step.id]?.title ?? wait.step.title) as Text);
  }
  /** Why a quest of the guide is locked for it (what must be done first), or null when it is not. */
  const lockOf = (v: (typeof ev.views)[number]): string[] | null => {
    if (v.status !== "locked") return null;
    const act = v.branch.acts.find(a => a.id === v.quest.act);
    const level = ev.level < Math.max(act?.level ?? 0, v.quest.level ?? 0);
    const first = v.missing.filter(m => path.has(m) && !over.has(m));
    // Locked only by quests off the guide's path or that this guide is over with, the level reached: open for it.
    if (!level && v.missing.length > 0 && first.length === 0) return null;
    return first;
  };
  const steps: JourneyStep[] = [];
  const missing: string[] = [];
  const binds: JourneyView["binds"] = [];
  const ready: { beat: string; chart: string }[] = [];
  for (const b of (onb?.beats ?? []) as Beat[]) {
    if (b.kind !== "quest" || !b.quest) continue;
    const v = ev.views.find(x => x.quest.uid === b.quest);
    if (!v) { missing.push(b.id); continue; }
    const off = !played.has(b) || v.status === "unavailable";
    // 0.3: `only` chooses steps, never passes over the quest's lock (`requires`, the act's level).
    const lock = off ? null : lockOf(v);
    // 0.3: the steps `only` names, its selectors expanded against the quest's generated steps (RFC 0003 §6).
    const shown = beatShown(b, v.quest);
    const before = steps.length;
    let silent: string | undefined;
    for (const s of v.quest.steps) {
      const c = shippedConsent(s, o.shipped);
      if (c) { silent = c; continue; }
      if (shown && !shown.has(s.id)) {
        // A need the beat does not show keeps the binding the chart's rules give with no pick: its recommended
        // choice (rule 5: the candidate already connected; rule 6: the recommended one), sent for it.
        const sv = off || lock ? undefined : v.steps.find(x => x.step.id === s.id);
        const r = releaseOf(s as QuestStepLike);
        if (sv && !doneStatus(sv.status) && r && "need" in r && !unsaid.has(r.chart)) {
          const choices = (s.choices ?? []) as { id: string; recommended?: boolean }[];
          const pick = choices.find(c => c.recommended) ?? choices[0];
          // An optional need left out ("none") stays unanswered: the chart's rules bind it once a provider is there.
          if (pick && pick.id !== "none" && !binds.some(x => x.chart === r.chart && x.need === r.need)) binds.push({ chart: r.chart, need: r.need, provider: pick.id });
        }
        continue;
      }
      const sv = off ? undefined : v.steps.find(x => x.step.id === s.id);
      // 0.3: the guide's own words for the step, its choices and its fields, in place of the quest's.
      // The chart's consent keeps its hint, what the chart asks for: a guide's words give it a title only.
      const chartConsent = !!releaseOf(s as QuestStepLike) && s.id === "consent";
      const own = chartConsent && b.steps?.[s.id] ? { ...b.steps[s.id], hint: undefined } : b.steps?.[s.id];
      const def = inGuideWords(stepLike(s, os), own);
      const title = (own?.title ?? s.title) as Text, hint = (own?.hint ?? s.hint) as Text | undefined;
      // A chart's step: its answer is the release's, read on the step as served (before the guide's words).
      const answer = releaseOf(s as QuestStepLike) ? releaseAnswerOf(s as QuestStepLike, !!sv && doneStatus(sv.status)) : s.saves ? save?.answers?.[s.saves] : sv?.answer;
      const proven = !!sv && doneStatus(sv.status);
      const held = proven && o.confirm && !o.confirm.over.has(b.id) && !o.confirm.said.has(`${b.id}/${s.id}`) ? heldAccount(def) : undefined;
      const state: JourneyStepState = !sv ? "skipped" : proven && !held ? "done" : lock ? "locked" : "todo";
      const cap = state === "todo" || state === "locked" ? capOf(def) : null;
      const already = state === "done" && !!sv && byProof(sv) && (o.already === "all" || !!o.already?.has(`${b.id}/${s.id}`));
      steps.push({
        beat: b.id, quest: v.quest.uid, step: s.id, kind: kindOf(def), title,
        ...(hint ? { hint } : {}), ...(s.optional ? { optional: true } : {}),
        state, ...(state === "locked" ? { after: [...new Set((lock ?? []).map(m => next.get(m)).filter((t): t is Text => !!t))] } : {}),
        ...(cap && game.caps && game.caps[cap] !== true ? { off: cap } : {}),
        ...(sv?.status === "failing" ? { failing: true } : {}), ...(sv?.short ? { short: sv.short as Text } : {}),
        ...(answer ? { answer } : {}), ...(changeable(releaseOf(def), def.choices) ? { change: true } : {}), ...(already ? { already: true as const } : {}), ...(held ? { held } : {}), def,
      });
    }
    // Nothing for the person to start in this beat: its release is written without waiting for a step.
    if (silent && unsaid.has(silent) && !off && !lock && steps.slice(before).every(s => s.state === "done" || s.state === "skipped" || s.optional)) ready.push({ beat: b.id, chart: silent });
  }
  // A chart another answer than the one given brings (`screens.beats`) is not agreed to, whatever is already in place.
  const given = (ref: string) => steps.find(s => `${s.beat}/${s.step}` === ref)?.answer ?? "";
  const agree = ready.filter(r => !(onb.screens?.beats ?? []).some(x => x.id === r.beat && !x.when.is.includes(given(x.when.step)))).map(r => r.chart);
  // The current step: the first required one still to do, else the first optional one.
  const todo = steps.filter(s => s.state === "todo");
  const current = todo.find(s => !s.optional) ?? todo[0];
  if (current) current.state = "current";
  const counted = steps.filter(s => s.state !== "skipped" && !s.optional);
  const done = counted.filter(s => s.state === "done").length;
  const complete = !steps.some(s => (s.state === "todo" || s.state === "current" || s.state === "locked") && !s.optional);
  return { steps, current, done, total: counted.length, complete, missing, binds, agree };
}

/**
 * The accounts a guide's quests already use (`beat/step`): those connected now, in the steps the answers ask for. Read
 * before a setting of a chart already added changes, so that only an account the change brings is asked about.
 */
export async function accountsKept(client: Pick<AltaClient, "game" | "save">, onboarding: unknown, install: string[]): Promise<string[]> {
  const [game, save] = await Promise.all([client.game(false, install), client.save()]);
  return journey(onboarding as Onboarding, game as GameAnswer, save as SaveAnswer).steps.filter(s => s.state === "done" && heldAccount(s.def)).map(s => `${s.beat}/${s.step}`);
}

/**
 * The steps of one beat as <alta-step-chain> draws them (`show(quest, steps)`): the skipped ones left out, the answer
 * given as the folded step's value (a choice's label in `lang`).
 */
export function journeyChainSteps(view: JourneyView, beat: string, lang = "en"): ChainStep[] {
  return view.steps.filter(s => s.beat === beat && s.state !== "skipped").map(s => {
    const d = s.def;
    const choice = s.answer ? (d.choices as { id: string; label: Text }[] | undefined)?.find(c => c.id === s.answer) : undefined;
    const value = choice ? textOf(choice.label, lang) : s.answer;
    // A chart's step (RFC 0003 §7): its answer goes to the release, proven by its check; done, it may change.
    const release = releaseOf(d), account = heldAccount(d);
    return {
      id: s.step, title: s.title, kind: s.kind, proof: !release && (s.kind === "value" || d.check?.type === "seen") ? "word" : "machine",
      done: s.state === "done", ...(s.optional ? { optional: true } : {}), ...(s.hint ? { hint: s.hint } : {}),
      ...(value ? { value } : {}), ...(d.run ? { run: d.run } : {}), ...(d.choices ? { choices: d.choices } : {}),
      ...(d.inputs ? { inputs: d.inputs } : {}), ...(d.saves ? { saves: d.saves } : {}),
      ...(d.cta ? { cta: d.cta } : {}), ...(d.lead ? { lead: d.lead } : {}), ...(s.held ? { held: s.held } : {}), ...(account ? { account } : {}),
      ...(release ? { release, ...(changeable(release, d.choices) ? { change: true } : {}), ...(s.answer ? { answer: s.answer } : {}) } : {}),
    };
  });
}

/**
 * Whether a quest step's proof passes now, from the server: GET /api/game?fresh=1 (every check run again) and the save,
 * evaluated by the quest standard. An executor target is "unverifiable" (no step names its proof).
 */
/** The step's view, read fresh from the server (the game evaluated with the save). */
async function stepViewOf(client: AltaClient, target: Target) {
  if (!("quest" in target)) return undefined;
  const chart = installQuestChart(target.quest);
  const [game, save] = await Promise.all([client.game(true, chart ? [chart] : [], [target.quest]) as Promise<GameAnswer>, client.save() as Promise<SaveAnswer>]);
  return evaluateGame(game, save).views.find(v => v.quest.uid === target.quest)?.steps.find(s => s.step.id === target.step);
}
/** The step's check as the server read it, with what to do when it does not pass (core/steps/checks.ts checkFix). */
export async function proofOfGame(client: AltaClient, target: Target) {
  const sv = await stepViewOf(client, target);
  if (!sv?.check) return undefined;
  const c = sv.check;
  const fix = c.fix ?? (sv.step.check ? checkFix(sv.step.check, c) : undefined);
  return { status: c.status, ...(fix ? { fix } : {}) };
}
export async function proveFromGame(client: AltaClient, target: Target): Promise<ProofResult> {
  if (!("quest" in target)) return "unverifiable";
  const sv = await stepViewOf(client, target);
  if (!sv) return "fail";
  if (doneStatus(sv.status)) return "pass";
  return sv.check?.status === "unverifiable" ? "unverifiable" : "fail";
}

/** Writes answers into the save (`answers.…` keys only, as the server keeps them), and nothing else of it. */
export async function saveAnswers(client: AltaClient, answers: Record<string, string>, seen: string[] = []): Promise<void> {
  const keep = Object.fromEntries(Object.entries(answers).filter(([k]) => k.startsWith("answers.")));
  await client.changeSave({ answers: keep, ...(seen.length ? { seen: Object.fromEntries(seen.map(k => [k, true as const])) } : {}) });
}

const WRAPPED = Symbol.for("alta.journeyClient");

/**
 * The client an interface that is not the game gives the elements: the same requests, plus what the game does around
 * them, generically. A plan's `saves` (an input the step keeps) is written into the save once the run is agreed; a step
 * proven by its own run (a `seen` key that is not a scene) is marked when its run ends well; `prove` reads the server
 * again (proveFromGame). Wrapping twice changes nothing. `shipped` (JourneyOptions): the release of a chart the
 * interface ships is written right before the first step of it the person agrees to or answers (or whose plan needs it), since its
 * consent step is not shown.
 */
export function journeyClient(base: AltaClient, o: Pick<JourneyOptions, "shipped" | "adding"> = {}): AltaClient {
  if ((base as unknown as Record<symbol, unknown>)[WRAPPED]) return base;
  const saves = new Map<string, Record<string, string>>();
  const planTarget = new Map<string, Target>();
  const runTarget = new Map<string, string>();
  const lastRun = new Map<string, RunView>();
  const key = (t: Target) => ("quest" in t ? `${t.quest}/${t.step}` : "");
  const seen = (id: string, r: RunView) => { const k = runTarget.get(id); if (k) lastRun.set(k, r); return r; };
  const said = new Set<string>();
  const onceOf = (chart: string) => (o.adding?.() ? `adding ${chart}` : chart);
  /** Whether a shipped chart has no release yet. */
  const due = (chart: string | undefined): chart is string => !!chart && !said.has(chart) && !said.has(onceOf(chart)) && !!o.shipped?.includes(chart);
  /** The release of a shipped chart, written once (the server leaves one that exists as it is). */
  const release = async (chart: string | undefined) => {
    if (!due(chart)) return;
    const once = onceOf(chart), adding = !!o.adding?.();
    await base.chartConsent(chart, adding ? { adding } : undefined);
    said.add(once);
  };
  /** The chart a quest installs: the one its `from` names, or the one whose install quest it is. */
  const chartOf = async (uid: string) => {
    const own = installQuestChart(uid), g = (await base.game(false, own ? [own] : [], [uid])) as GameAnswer & { charts?: Record<string, unknown> };
    const chart = own ?? upgradeGame(g.game).branches.flatMap(b => b.quests).find(q => q.uid === uid)?.from?.chart;
    if (chart && g.charts?.[chart]) said.add(chart);
    return chart;
  };
  /** The shipped chart whose release an agreement writes first, known from the plan. */
  const planChart = new Map<string, string>();
  const c: AltaClient = {
    ...base,
    async chartAnswer(a) { await release(a.id); return base.chartAnswer(a); },
    async plan(t) {
      let p = await base.plan(t);
      const chart = o.shipped?.length && "quest" in t ? await chartOf(t.quest) : undefined;
      // A plan made from the chart's release (the MCP servers it gives) is blocked until there is one: installing the
      // interface is the agreement to a chart it ships, so the release is written and the plan asked again.
      if (p.card?.blocked && due(chart)) { await release(chart); p = await base.plan(t); }
      if (p.saves) saves.set(p.planId, p.saves);
      planTarget.set(p.planId, t);
      if (chart) planChart.set(p.planId, chart);
      return p;
    },
    async agree(planId, how) {
      const t = planTarget.get(planId);
      // Only when there is a release to write: a key typed in the page is taken from its field in this same tick, and
      // the field is gone once the page draws the run.
      const chart = planChart.get(planId);
      if (due(chart)) await release(chart);
      const r = await base.agree(planId, how);
      if (t && "quest" in t) { runTarget.set(r.id, key(t)); lastRun.set(key(t), r); }
      const kept = Object.entries(saves.get(planId) ?? {});
      if (kept.length) await saveAnswers(base, Object.fromEntries(kept.map(([k, v]) => [`answers.${k}`, v]))).catch(() => undefined);
      return r;
    },
    async run(id) { return seen(id, await base.run(id)); },
    async undo(id) { return seen(id, await base.undo(id)); },
    async prove(t) {
      if (!("quest" in t)) return "unverifiable";
      // A step proven by its own run: the run that ended well marks its key, unless the executor said no.
      const r = lastRun.get(key(t));
      if (r?.state === "ok" && r.result?.ok !== false && r.result?.pass !== false) {
        const chart = installQuestChart(t.quest);
        const game = (await base.game(false, chart ? [chart] : [], [t.quest])) as GameAnswer;
        const step = upgradeGame(game.game).branches.flatMap(b => b.quests).find(q => q.uid === t.quest)?.steps.find(s => s.id === t.step);
        const k = step?.check?.type === "seen" ? String(step.check.key) : "";
        if (k && !isSceneKey(k)) await saveAnswers(base, {}, [k]).catch(() => undefined);
      }
      return proveFromGame(base, t);
    },
    async proofOf(t) { return proofOfGame(base, t); },
  };
  (c as unknown as Record<symbol, unknown>)[WRAPPED] = true;
  return c;
}

// ------------------------------------------------------------------------------------------ the store

/** The charts whose install quest (`core.<chart>.install`) a beat of the guide plays: the server serves them on ask. */
export function guideInstalls(onboarding: unknown): string[] {
  const beats = (onboarding as { beats?: { quest?: unknown }[] } | null)?.beats ?? [];
  return [...new Set(beats.map(b => installQuestChart(b.quest)).filter((x): x is string => !!x))];
}

/** The quests the beats of the guide play: the server waits for their checks alone and reads the others behind. */
export function guideQuests(onboarding: unknown): string[] {
  const beats = (onboarding as { beats?: { quest?: unknown }[] } | null)?.beats ?? [];
  return [...new Set(beats.map(b => b.quest).filter((x): x is string => typeof x === "string"))];
}

export const JOURNEY_STATES = ["loading", "ready", "complete", "error"] as const;
export type JourneyState = (typeof JOURNEY_STATES)[number];
export interface JourneyS {
  state: JourneyState;
  onboarding: Onboarding;
  /** The charts the interface ships (JourneyOptions). */
  shipped?: readonly string[];
  game?: GameAnswer;
  save?: SaveAnswer;
  view?: JourneyView;
  /** The error word of the last read that failed. */
  error?: string;
  /** The steps (`beat/step`) proven by their check at the first read and done since: shown `already` in place. */
  already?: string[];
  /** An account found connected waits for the person (JourneyOptions `confirm`): the steps confirmed, the beats that ask nothing. */
  confirm?: { said: string[]; over: string[] };
}
export type JourneyE =
  | { type: "refresh"; fresh?: boolean }
  | { type: "loaded"; game: GameAnswer; save: SaveAnswer }
  | { type: "failed"; code: string }
  | { type: "confirm"; step: string }
  | { type: "answer"; key: string; value: string };
export type JourneyX =
  | { type: "load"; fresh: boolean }
  | { type: "store"; key: string; value: string }
  | { type: "bind"; binds: JourneyView["binds"] }
  | { type: "agree"; charts: string[] }
  | { type: "later" };

const settle = (s: JourneyS): JourneyS => {
  if (!s.game) return s;
  // The first read: every step proven by its check is already in place; after it, only those still done.
  const o: JourneyOptions = { already: s.already ? new Set(s.already) : "all", shipped: s.shipped };
  // The beats finished as the server first says them, before anything is asked: an install opened again asks nothing.
  let confirm = s.confirm;
  if (confirm && !s.already) {
    const found = journey(s.onboarding, s.game, s.save, o);
    const beats = [...new Set(found.steps.map(x => x.beat))];
    confirm = { ...confirm, over: beats.filter(b => found.steps.every(x => x.beat !== b || x.optional || x.state === "done" || x.state === "skipped")) };
  }
  const view = journey(s.onboarding, s.game, s.save, { ...o, ...(confirm ? { confirm: { said: new Set(confirm.said), over: new Set(confirm.over) } } : {}) });
  const already = view.steps.filter(x => x.already).map(x => `${x.beat}/${x.step}`);
  return patch(s, { view, already, confirm, state: view.complete ? "complete" : "ready", error: undefined });
};

export const journeyMachine: Machine<JourneyS, JourneyE, JourneyX, { onboarding: Onboarding; shipped?: readonly string[]; confirm?: boolean; kept?: readonly string[] }> = {
  states: JOURNEY_STATES,
  initial: i => ({ state: "loading", onboarding: i.onboarding, ...(i.shipped ? { shipped: i.shipped } : {}), ...(i.confirm ? { confirm: { said: [...(i.kept ?? [])], over: [] } } : {}) }),
  reduce(s, e) {
    switch (e.type) {
      case "refresh": return { s, fx: [{ type: "load", fresh: !!e.fresh }] };
      case "loaded": {
        const next = settle(patch(s, { game: e.game, save: e.save }));
        // A need the guide does not show: its recommended answer is sent, then the journey is read again.
        // A shipped chart with nothing left to do: its release is written, then the journey is read again.
        const fx: JourneyX[] = [];
        if (next.view?.agree.length) fx.push({ type: "agree", charts: next.view.agree });
        if (next.view?.binds.length) fx.push({ type: "bind", binds: next.view.binds });
        // Results served from the last read while the server reads them again: shown at once, read again in a moment.
        if (e.game.checking) fx.push({ type: "later" });
        return { s: next, fx };
      }
      case "failed": return { s: patch(s, { state: "error", error: e.code }) };
      // Kept as it is, or connected here: its step is done as soon as its proof holds.
      case "confirm": return s.confirm && !s.confirm.said.includes(e.step) ? { s: settle(patch(s, { confirm: { ...s.confirm, said: [...s.confirm.said, e.step] } })) } : { s };
      case "answer": {
        if (!e.key.startsWith("answers.")) return { s };
        // Shown at once; written, then read again from the server.
        const save = { ...(s.save ?? {}), answers: { ...(s.save?.answers ?? {}), [e.key]: e.value } } as SaveAnswer;
        return { s: settle(patch(s, { save })), fx: [{ type: "store", key: e.key, value: e.value }] };
      }
    }
    return { s };
  },
};

export interface JourneyStoreOptions {
  client: AltaClient;
  onboarding: Onboarding | unknown;
  /** Read at once (default true). */
  auto?: boolean;
  /** The charts the interface itself ships (JourneyOptions): their consent step is not shown. */
  shipped?: readonly string[];
  /** The person has not confirmed yet (JourneyOptions `adding`). */
  adding?(): boolean;
  /** An account found connected is shown and waits for the person's word, never taken silently (JourneyOptions `confirm`). */
  confirm?: boolean;
  /** The steps (`beat/step`) whose account the person already gave their word on, before this journey (`accountsKept`). */
  kept?: readonly string[];
}

/**
 * The journey over a client: reads GET /api/game and GET /api/save, recomputes, keeps an answer (`answer`) and reads
 * again; `refresh` with `fresh: true` asks the server to run every check again. A game served while its checks run
 * again (`checking`) is shown at once and read again a moment later.
 */
export function createJourneyStore(o: JourneyStoreOptions): Store<JourneyS, JourneyE> {
  // Each hidden need is answered once by this store: a refusal (no release yet, 409) is not sent again in a loop.
  const sent = new Set<string>();
  // The reads again while the server checks behind: a few, spaced out, one at a time.
  let again = 0, waiting: ReturnType<typeof setTimeout> | undefined;
  // One answer written after the other, in the order given.
  let writing: Promise<unknown> = Promise.resolve();
  // The reads in the order they began: one that lands after a newer one, or that began before the last answer was
  // given, does not hold that answer. It is not shown; what it was for is read again.
  let reads = 0, landed = 0;
  const store = start(journeyMachine, { onboarding: o.onboarding as Onboarding, ...(o.shipped ? { shipped: o.shipped } : {}), ...(o.confirm ? { confirm: true } : {}), ...(o.kept ? { kept: o.kept } : {}) }, (fx, ctx) => {
    const fail = (e: unknown) => ctx.send({ type: "failed", code: (e as { code?: string })?.code ?? "network" });
    if (fx.type === "load") {
      const n = ++reads;
      Promise.all([o.client.game(fx.fresh, guideInstalls(o.onboarding), guideQuests(o.onboarding)) as Promise<GameAnswer>, o.client.save() as Promise<SaveAnswer>])
        .then(([game, save]) => {
          if (n < landed) { ctx.send({ type: "refresh" }); return; }
          landed = n;
          ctx.send({ type: "loaded", game, save: save ?? {} });
        }, fail);
    } else if (fx.type === "later") {
      if (waiting !== undefined || again >= 20) return;
      waiting = setTimeout(() => { waiting = undefined; again++; if (!ctx.stopped) ctx.send({ type: "refresh" }); }, Math.min(1000 + again * 500, 5000));
      ctx.onStop(() => clearTimeout(waiting));
    } else if (fx.type === "agree") {
      const adding = !!o.adding?.(), once = (c: string) => (adding ? `adding ${c}` : c);
      const todo = fx.charts.filter(c => !sent.has(once(c)));
      for (const c of todo) sent.add(once(c));
      if (!todo.length) return;
      Promise.allSettled(todo.map(c => o.client.chartConsent(c, adding ? { adding } : undefined)))
        .then(rs => { if (rs.some(r => r.status === "fulfilled")) ctx.send({ type: "refresh", fresh: true }); });
    } else if (fx.type === "bind") {
      const todo = fx.binds.filter(b => !sent.has(`${b.chart}/${b.need}`));
      for (const b of todo) sent.add(`${b.chart}/${b.need}`);
      if (!todo.length) return;
      Promise.allSettled(todo.map(b => o.client.chartAnswer({ id: b.chart, need: b.need, provider: b.provider })))
        .then(rs => { if (rs.some(r => r.status === "fulfilled")) ctx.send({ type: "refresh", fresh: true }); });
    } else {
      landed = ++reads;
      const wrote = writing.then(() => saveAnswers(o.client, { [fx.key]: fx.value }));
      writing = wrote.catch(() => undefined);
      wrote.then(() => ctx.send({ type: "refresh" }), fail);
    }
  });
  if (o.auto !== false) store.send({ type: "refresh" });
  return store;
}
