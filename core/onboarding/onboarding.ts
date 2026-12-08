// The onboarding standard (alta.onboarding/0.2, reads 0.1): a guided chain of beats, played like a video game's tutorial.
// Each world can ship its own file (universes/<id>/onboarding.json); content/onboarding.json is the neutral fallback.
//
// A beat is one of:
//   - say:   the narrator speaks (one or more lines), the player continues.
//   - quest: a quest of the Alta Quest Standard, played inside the guide. `auto` names a proof the game holds by
//            itself ("app-open": this app running proves the install quests on a Mac; "hosted": a hosted world proves
//            its arrival quest), and the quest completes on its own, step after step. `steps` gives the narrator a
//            line per step and can ask for an input in place.
//   - tour:  the camera walks the player to things in the world while the narrator presents them; each stop can
//            tick a step of a quest.
// The last played beat may name a quest to `track` once the guide ends. `cutscenes` (by quest uid) play when a quest
// completes, inside the guide or later (0.1; in 0.2 scenes live in alta.cinematics, see core/cinematics).
// 0.2 adds (PLAN-V2 §2.2): a step can show a setup plan card (`setup`) and play a scene (`cutscene`); a beat can move
// on once its run has started (`wait: "started"`); the proof "hosted".
// 0.2 also adds (ONBOARDING-V2 §4.4) a `host` condition on a beat and on a tour stop: where it is played (local,
// hosted, hosted-free, hosted-paid). An `auto` beat implies its host (app-open = local, hosted = hosted). The marketing
// axis is a file variant (onboarding.<axis>.json, see onboardingFor); a host mode is never a variant name.
// 0.3 adds `only` on a quest beat: the steps of the quest this guide shows, in quest order. The other steps are neither
// shown nor waited for by this guide (they stay steps of the quest: the quest itself is done only when they are). And
// `title`, `hint` and `lead` on a step of a beat: what this guide calls the step and the sentence that opens its card,
// in place of the quest's own words, and `choices.<id>` and `inputs.<id>` (`label`, `hint`): what it calls the step's
// choices and the fields it asks.
// RFC 0003 §6: an entry of `only` may be a selector of what a `from` quest renders of a chart (`part:<id>`,
// `need:<id>`, `value:<id>`, `signin:<id>`, `ready`, `options`), matched against the `selector` each generated step carries (`beatShown`).

import { installSteps } from "../charts/quests";
import type { Value } from "../charts/values";
import type { Chart } from "../charts/chart";
import { HOST_CONDS, REF_HOSTS, REF_HOST_IDS, isHostCond, onHost, type Host, type HostCond } from "../platform/platform";
import { allQuests, isGeneratedStepId, unavailableOn, type Game, type QuestFrom, type Step, type Text } from "../quests/standard";
import { consentCarriers, renderable } from "../quests/from";

export interface OnbStep {
  say?: Text; sayDone?: Text; input?: { saves: string; placeholder?: Text; ask?: Text };
  /** Id of an element of /api/setup: the step shows its plan card. */
  setup?: string;
  /** Id of a scene (cinematics.scenes) played on this step. */
  cutscene?: string;
  /** 0.3: what this guide calls the step, in place of the quest's title (an interface with its own words). */
  title?: Text;
  /** 0.3: the line under the step, in place of the quest's hint. */
  hint?: Text;
  /** 0.3: the sentence that opens the step's card, in place of the quest step's `lead`. */
  lead?: Text;
  /** 0.3: what this guide calls the step's choices, by choice id, in place of the quest's label and hint. */
  choices?: Record<string, OnbWords>;
  /** 0.3: what this guide calls the fields the step asks (`inputs`), by input id, in place of the quest's label and hint. */
  inputs?: Record<string, OnbWords>;
}
/** A guide's own words for a choice or a field of a step (0.3). */
export interface OnbWords { label?: Text; hint?: Text }
export interface OnbStop { walk: string; say: Text; tick?: string; /** Where this stop is played (0.2). */ host?: HostCond }
export interface Beat {
  id: string;
  kind: "say" | "quest" | "tour";
  say?: Text | Text[];
  quest?: string;
  auto?: "app-open" | "hosted";
  steps?: Record<string, OnbStep>;
  stops?: OnbStop[];
  /** Line said once the quest of this beat is done. */
  done?: Text;
  track?: string;
  /** "started": the guide moves on as soon as the run is started (0.2). */
  wait?: "done" | "started";
  /** Where this beat is played (0.2). Absent: everywhere, or the host its `auto` implies. */
  host?: HostCond;
  /**
   * The steps of the quest this guide shows, in the quest's order (0.3). The others are neither shown nor waited for
   * by this guide. Absent: every step of the quest.
   */
  only?: string[];
}
/** A short video played when a quest completes (in the guide or later). Skipping it shows its recap as text,
 *  so the player always learns what was just done and why it matters. Without a video, the recap plays as a
 *  narrated card. */
export interface Cutscene { video?: string; title: Text; recap: Text[] }
export interface Onboarding { schema: "alta.onboarding/0.1" | "alta.onboarding/0.2" | "alta.onboarding/0.3"; narrator: string; beats: Beat[]; cutscenes?: Record<string, Cutscene> }

export const AUTO_PROOFS = new Set(["app-open", "hosted"]);
export const ONBOARDING_SCHEMAS = ["alta.onboarding/0.1", "alta.onboarding/0.2", "alta.onboarding/0.3"] as const;
const SCHEMAS: readonly string[] = ONBOARDING_SCHEMAS;
/** Names a variant can never take: the host mode is a condition inside the file, not a file of its own. */
export const HOST_VARIANT_NAMES: readonly string[] = ["local", "hosted", "free", "paid", "hosted-free", "hosted-paid"];

/** The host a beat is played on: its own `host`, else the one its `auto` proof implies, else everywhere. */
export function beatHost(b: Beat): HostCond | undefined {
  return b.host ?? (b.auto === "app-open" ? "local" : b.auto === "hosted" ? "hosted" : undefined);
}
/** The beats this host plays, in file order. */
export function beatsFor(o: Onboarding, host: Host | undefined): Beat[] {
  return (o?.beats ?? []).filter(b => onHost(beatHost(b), host));
}
/** The stops of a tour this host plays. */
export function stopsFor(b: Beat, host: Host | undefined): OnbStop[] {
  return (b.stops ?? []).filter(s => onHost(s.host, host));
}
/**
 * Where the guide resumes on this host: the saved beat if it is played here, else the first played beat after it in
 * the file (null: the guide ends). An unknown or absent beat resumes at the first played beat.
 */
export function resumeAt(o: Onboarding, at: string | undefined, host: Host | undefined): Beat | null {
  const played = beatsFor(o, host);
  const i = o.beats.findIndex(b => b.id === at);
  if (i < 0) return played[0] ?? null;
  return o.beats.slice(i).find(b => played.includes(b)) ?? null;
}

// ------------------------------------------------------------------ selectors (RFC 0003 §6)

/** The kinds of selector that take an id; `ready` and `options` take none. */
export const SELECTOR_KINDS = ["part", "need", "value", "signin"] as const;
export type Selector = { kind: (typeof SELECTOR_KINDS)[number]; id: string } | { kind: "ready" } | { kind: "options" };
/** An id of a part, need, value or sign-in of a chart. */
const SELECTOR_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** A quest step id (alta.game). */
const STEP_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * What an entry of `only` is: a selector (`part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`, `options`), a
 * step id (undefined), or null when it is neither (an unknown kind, an ill-formed id). `ready` and `options` are always
 * the selector (the step `options` comes with the selector `options`).
 */
export function selectorOf(x: unknown): Selector | null | undefined {
  if (typeof x !== "string") return null;
  if (x === "ready") return { kind: "ready" };
  if (x === "options") return { kind: "options" };
  const i = x.indexOf(":");
  if (i < 0) return STEP_ID.test(x) ? undefined : null;
  const kind = x.slice(0, i), id = x.slice(i + 1);
  return (SELECTOR_KINDS as readonly string[]).includes(kind) && SELECTOR_ID.test(id) ? { kind: kind as (typeof SELECTOR_KINDS)[number], id } : null;
}
/** A selector as written, and as a generated step's `selector` says it: "need:mind", "ready". */
export const selectorText = (s: Selector): string => ("id" in s ? `${s.kind}:${s.id}` : s.kind);

/** The quest's `from`, when it has one. */
export const fromOf = (q: unknown): QuestFrom | undefined => {
  const f = (q as { from?: unknown } | null | undefined)?.from;
  return f && typeof f === "object" && !Array.isArray(f) ? (f as QuestFrom) : undefined;
};
const listOf = (f: QuestFrom, kind: (typeof SELECTOR_KINDS)[number]): unknown =>
  ({ part: f.parts, need: f.needs, value: f.values, signin: f.signins })[kind];
/** Does a `from` name what the selector names? */
export function fromNames(f: QuestFrom, s: Selector): boolean {
  if (s.kind === "ready") return f.ready === true;
  if (s.kind === "options") return f.options === true;
  const list = listOf(f, s.kind);
  return Array.isArray(list) && list.includes(s.id);
}
/** `only` read as a `from`: what its selectors name. */
function onlyAsFrom(only: readonly unknown[], chart: string): QuestFrom {
  const f = { chart, parts: [] as string[], signins: [] as string[], needs: [] as string[], values: [] as string[] } as QuestFrom;
  for (const x of only) {
    const s = selectorOf(x);
    if (!s) continue;
    if (s.kind === "ready") f.ready = true;
    else if (s.kind === "options") f.options = true;
    else (listOf(f, s.kind) as string[]).push(s.id);
  }
  return f;
}

type StepOfQuest = { id: string; selector?: string | null };

/**
 * The steps of a quest a selector shows, in the quest's order: those whose `selector` (set by the game on each step it
 * generates from a chart, RFC 0003 §4) is that selector. `need:mind` shows `need-mind`, its provider's sign-ins and
 * sites and `part-bind-need-mind`; `value:name` shows `value-name`, and `part-main` when the main agent's name
 * references it; `ready` every `ready-<n>`; `options` the step `options`.
 */
export function selectorSteps(s: Selector, steps: readonly StepOfQuest[]): string[] {
  const k = selectorText(s);
  return steps.filter(x => x.selector === k).map(x => x.id);
}

/**
 * The steps of its quest a beat shows: null when it shows them all (no `only`). A step id stands for itself; a
 * selector, on a quest with `from`, for the steps it comes with (selectorSteps). When a generated step of a quest that
 * carries `consent` is shown, `consent` is too: a guide never skips what the chart asks for.
 */
export function beatShown(b: Pick<Beat, "only"> | null | undefined, quest?: { steps?: readonly StepOfQuest[] } | null): Set<string> | null {
  if (!b?.only) return null;
  const steps = quest?.steps ?? [];
  const from = fromOf(quest);
  const out = new Set<string>();
  for (const x of b.only) {
    const s = selectorOf(x);
    if (s === undefined) out.add(x);
    else if (s && from) for (const id of selectorSteps(s, steps)) out.add(id);
  }
  const consent = steps.find(x => x.id === "consent");
  if (from && consent && steps.some(x => out.has(x.id) && x.id !== "consent" && x.selector != null)) out.add("consent");
  return out;
}

/**
 * Does this beat's guide show (and wait for) this step of its quest? Every step, unless the beat names `only` (0.3).
 * `quest`: the beat's quest as served, needed when `only` holds selectors (RFC 0003 §6).
 */
export function beatShows(b: Pick<Beat, "only"> | null | undefined, stepId: string, quest?: { steps?: readonly StepOfQuest[] } | null): boolean {
  const shown = beatShown(b, quest);
  return !shown || shown.has(stepId);
}
/**
 * Is a quest beat over for its guide? With `only`, when every step it shows that is required and present (on this
 * host, with these answers) is done; without it, when the quest is. `steps`: the quest's steps as evaluated; `quest`:
 * the quest as served (its selectors are matched against it).
 */
export function beatDone(b: Pick<Beat, "only">, questDone: boolean, steps: { id: string; done: boolean; optional?: boolean }[], quest?: { steps?: readonly StepOfQuest[] } | null): boolean {
  if (questDone) return true;
  if (!b.only) return false;
  const shown = beatShown(b, quest);
  return steps.filter(s => (!shown || shown.has(s.id)) && !s.optional).every(s => s.done);
}

/**
 * One state for the guide and the quest panel: the quests' own (the engine's proofs). When the player went ahead in
 * the quest panel (a later beat's quest is done), the guide catches up: it goes to the first beat whose quest is not
 * done, with the lines just before it, so the narrator never talks about a step already behind. A quest beat not
 * done yet is never left. Pure.
 */
export function catchUpAt(list: Beat[], at: number, done: (uid: string) => boolean): number {
  // A quest still to finish holds the guide: it never leaves one behind.
  const here = list[at];
  if (here?.kind === "quest" && here.quest && !done(here.quest)) return at;
  const ahead = list.findIndex((b, k) => k > at && !!b.quest && done(b.quest));
  if (ahead < 0) return at;
  let next = list.findIndex((b, k) => k > at && !!b.quest && !done(b.quest));
  if (next < 0) next = list.length - 1;
  // The lines that lead into that quest are said first.
  while (next - 1 > at && list[next - 1].kind === "say") next--;
  return Math.max(at, next);
}

/**
 * A quest step as this guide says it (0.3): its `lead`, and its choices and the fields it asks with the guide's `label`
 * and `hint`, in place of the quest's, by id. Ids, rules and what is saved do not change; without words, the step itself.
 */
export function inGuideWords<S extends { choices?: readonly unknown[] | null; inputs?: readonly unknown[] | null; lead?: unknown }>(step: S, own: Pick<OnbStep, "choices" | "inputs" | "lead"> | null | undefined): S {
  if (!own?.choices && !own?.inputs && !own?.lead) return step;
  const reword = (items: readonly unknown[], words: Record<string, OnbWords>) => items.map(x => {
    const w = words[(x as { id?: string })?.id ?? ""];
    return w ? { ...(x as object), ...(w.label ? { label: w.label } : {}), ...(w.hint ? { hint: w.hint } : {}) } : x;
  });
  return {
    ...step,
    ...(own.lead ? { lead: own.lead } : {}),
    ...(step.choices && own.choices ? { choices: reword(step.choices, own.choices) } : {}),
    ...(step.inputs && own.inputs ? { inputs: reword(step.inputs, own.inputs) } : {}),
  };
}

/** Is this a variant name a file may carry? (A host mode never is.) */
export const variantOk = (v: string | null | undefined): v is string => !!v && /^[a-z][a-z0-9-]{0,31}$/.test(v) && !HOST_VARIANT_NAMES.includes(v);

/**
 * The file to play: the first that exists, in this order (GAPS G01, PLAN-V4 §3). Pure.
 *   universes/<u>/onboarding.<v>.json → universes/<u>/onboarding.json → content/onboarding.<v>.json → content/onboarding.json
 * A variant named after a host mode is ignored.
 */
export function onboardingFor(files: Record<string, unknown>, universe: string, variant?: string | null): { path: string; onboarding: unknown } | null {
  const v = variantOk(variant) ? variant : null;
  const chain = [
    ...(v ? [`universes/${universe}/onboarding.${v}.json`] : []), `universes/${universe}/onboarding.json`,
    ...(v ? [`content/onboarding.${v}.json`] : []), "content/onboarding.json",
  ];
  for (const path of chain) if (files[path] !== undefined && files[path] !== null) return { path, onboarding: files[path] };
  return null;
}

/**
 * Problems of an onboarding file, against the quests of the game (and the scene ids of the cinematics, when known).
 * Empty when it can be played. The 0.2 fields are refused in a 0.1 file. With `opts.game`, every beat played on a
 * reference host must name a quest that host can play; with `opts.variant`, the name of the file's variant.
 */
export function checkOnboarding(o: any, questUids: Set<string>, sceneIds?: Set<string>, opts: { game?: Game; variant?: string; charts?: readonly Chart[] } = {}): string[] {
  const p: string[] = [];
  if (opts.variant !== undefined && HOST_VARIANT_NAMES.includes(opts.variant)) p.push(`variant ${opts.variant}: a host mode is not a variant (use host conditions)`);
  if (!SCHEMAS.includes(o?.schema)) p.push("schema must be alta.onboarding/0.1, 0.2 or 0.3");
  const v3 = o?.schema === "alta.onboarding/0.3";
  const v2 = o?.schema === "alta.onboarding/0.2" || v3;
  if (!Array.isArray(o?.beats) || !o.beats.length) return [...p, "beats missing"];
  const ids = new Set<string>();
  for (const b of o.beats as Beat[]) {
    if (!b.id || ids.has(b.id)) p.push(`beat id missing or repeated: ${b.id}`);
    ids.add(b.id);
    if (!["say", "quest", "tour"].includes(b.kind)) p.push(`${b.id}: unknown kind ${b.kind}`);
    if (b.kind === "quest" && (!b.quest || !questUids.has(b.quest))) p.push(`${b.id}: unknown quest ${b.quest}`);
    if (b.auto && !AUTO_PROOFS.has(b.auto)) p.push(`${b.id}: unknown proof ${b.auto}`);
    if (b.kind === "tour" && !b.stops?.length) p.push(`${b.id}: a tour needs stops`);
    if (b.track && !questUids.has(b.track)) p.push(`${b.id}: unknown quest to track ${b.track}`);
    if (b.auto === "hosted" && !v2) p.push(`${b.id}: the proof hosted needs 0.2`);
    if (b.wait !== undefined && (!v2 || !["done", "started"].includes(b.wait))) p.push(`${b.id}: wait must be done or started (0.2)`);
    if (b.host !== undefined) {
      if (!v2) p.push(`${b.id}: host needs 0.2`);
      else if (!isHostCond(b.host)) p.push(`${b.id}: unknown host ${String(b.host)} (${HOST_CONDS.join(", ")})`);
      else if ((b.auto === "app-open" && b.host !== "local") || (b.auto === "hosted" && b.host === "local")) p.push(`${b.id}: host ${b.host} contradicts auto ${b.auto}`);
    }
    if (b.only !== undefined) {
      if (!v3) p.push(`${b.id}: only needs 0.3`);
      else if (b.kind !== "quest") p.push(`${b.id}: only is for a quest beat`);
      else if (!Array.isArray(b.only) || !b.only.length || b.only.some(x => typeof x !== "string" || !x)) p.push(`${b.id}: only must list step ids or selectors`);
      else if (b.only.some(x => selectorOf(x) === null)) for (const x of b.only.filter(x => selectorOf(x) === null)) p.push(`${b.id}: only names ${x}: neither a step id nor a selector (part:<id>, need:<id>, value:<id>, signin:<id>, ready, options)`);
      else if (new Set(b.only).size !== b.only.length) p.push(`${b.id}: only names a step twice`);
      else {
        // A line of `steps` is for a step the guide shows: named in `only`, or a generated step one of its selectors
        // can show on some machine (RFC 0003 §6).
        // Which generated steps a selector shows is the chart's to say: checked with the game and the chart.
        const generated = b.only.some(x => selectorOf(x) || isGeneratedStepId(x));
        for (const sid of Object.keys(b.steps ?? {})) {
          if (!b.only.includes(sid) && !(generated && isGeneratedStepId(sid))) p.push(`${b.id}.${sid}: not in only`);
        }
        // The chart's consent says what the chart asks for: a guide gives it a title only (alta-game 0.3, `from`).
        if (generated && b.steps?.consent?.hint !== undefined) p.push(`${b.id}.consent: the consent keeps its hint (what the chart asks for); give its title only`);
      }
    }
    for (const [i, st] of (b.stops ?? []).entries()) if (st?.host !== undefined) {
      if (!v2) p.push(`${b.id}.stops.${i}: host needs 0.2`);
      else if (!isHostCond(st.host)) p.push(`${b.id}.stops.${i}: unknown host ${String(st.host)}`);
    }
    for (const [sid, st] of Object.entries(b.steps ?? {})) {
      if ((st.setup !== undefined || st.cutscene !== undefined) && !v2) p.push(`${b.id}.${sid}: setup and cutscene need 0.2`);
      if ((st.title !== undefined || st.hint !== undefined || st.lead !== undefined) && !v3) p.push(`${b.id}.${sid}: title, hint and lead need 0.3`);
      if (st.title !== undefined && !isText(st.title)) p.push(`${b.id}.${sid}: title must be a text`);
      if (st.lead !== undefined && !isText(st.lead)) p.push(`${b.id}.${sid}: lead must be a text`);
      for (const what of ["choices", "inputs"] as const) {
        const words = st[what];
        if (words === undefined) continue;
        if (!v3) { p.push(`${b.id}.${sid}: ${what} needs 0.3`); continue; }
        if (!words || typeof words !== "object" || Array.isArray(words)) { p.push(`${b.id}.${sid}: ${what} must map ids to words`); continue; }
        for (const [id, w] of Object.entries(words)) {
          const keys = w && typeof w === "object" && !Array.isArray(w) ? Object.keys(w) : null;
          if (!keys || !keys.length || keys.some(x => x !== "label" && x !== "hint")) p.push(`${b.id}.${sid}: ${what}.${id} must give a label or a hint`);
          else if ((w.label !== undefined && !isText(w.label)) || (w.hint !== undefined && !isText(w.hint))) p.push(`${b.id}.${sid}: ${what}.${id} label and hint must be texts`);
        }
      }
      if (st.setup !== undefined && !/^[a-z0-9][a-z0-9.\-]{0,63}$/.test(st.setup)) p.push(`${b.id}.${sid}: setup id malformed`);
      if (st.cutscene !== undefined && sceneIds && !sceneIds.has(st.cutscene)) p.push(`${b.id}.${sid}: unknown scene ${st.cutscene}`);
      if (st.input && !/^[a-z0-9][a-z0-9.\-_]{0,79}$/.test(st.input.saves ?? "")) p.push(`${b.id}.${sid}: input.saves malformed`);
    }
  }
  // Every mode plays something, and a quest is played by one beat at most on a host (checked once the beats are sound).
  if (!p.length) for (const id of REF_HOST_IDS) {
    const host = REF_HOSTS[id], played = beatsFor(o, host);
    if (!played.length) { p.push(`no beat is played ${id}`); continue; }
    const seen = new Map<string, string>();
    for (const b of played) if (b.quest) {
      if (seen.has(b.quest)) p.push(`${b.id}: ${b.quest} is already played by ${seen.get(b.quest)} ${id}`);
      else seen.set(b.quest, b.id);
    }
    if (opts.game) p.push(...againstGame(played, opts.game, host, id));
  }
  const carriers = opts.game ? consentCarriers(opts.game) : new Map<string, string>();
  if (opts.game) for (const b of o.beats as Beat[]) {
    const q = allQuests(opts.game).find(x => x.q.uid === b.quest)?.q;
    if (!q) continue;
    const from = fromOf(q);
    const chart = from ? opts.charts?.find(c => c?.id === from.chart) : undefined;
    const carries = !!from && carriers.get(from.chart) === q.uid;
    // What the quest renders of the chart on some machine, and what the beat's selectors show of it (core/quests/from.ts
    // `renderable`, the generated steps' own `selector`): without the chart, any generated id of a `from` quest.
    const renders = chart ? renderable(chart, from!, carries) : undefined;
    const only = v3 && Array.isArray(b.only) ? b.only : undefined;
    const shows = chart && only ? renderable(chart, onlyAsFrom(only, from!.chart), carries && only.some(x => selectorOf(x) || isGeneratedStepId(x))) : undefined;
    const steps = new Set(q.steps.map((s: Step) => s.id));
    // A step of the quest: one of its own, or (with `from`) a generated step it renders.
    const isStep = (sid: string) => (from && isGeneratedStepId(sid) ? (renders ? renders.has(sid) : true) : steps.has(sid) && !(from && isGeneratedStepId(sid)));
    for (const sid of Object.keys(b.steps ?? {})) {
      if (!isStep(sid)) p.push(`${b.id}.${sid}: not a step of ${q.uid}`);
      else if (shows && only && !only.includes(sid) && isGeneratedStepId(sid) && !shows.has(sid)) p.push(`${b.id}.${sid}: not in only`);
    }
    for (const [sid, st] of Object.entries(b.steps ?? {})) {
      if (!v3 || !isStep(sid)) continue;
      const qs = q.steps.find((s: Step) => s.id === sid);
      const own = from && isGeneratedStepId(sid) ? renders?.get(sid) ?? undefined
        : qs ? { choices: new Set((qs.choices ?? []).map(c => c.id)), inputs: new Set((qs.inputs ?? []).map(i => i.id)) } : undefined;
      if (!own) continue;
      for (const what of ["choices", "inputs"] as const) {
        const words = st[what], ids = own[what];
        if (ids && words && typeof words === "object" && !Array.isArray(words)) for (const id of Object.keys(words)) {
          if (!ids.has(id)) p.push(`${b.id}.${sid}: ${what}.${id} is not ${what === "choices" ? "a choice" : "an input"} of ${q.uid}/${sid}`);
        }
      }
    }
    for (const st of b.stops ?? []) if (st.tick && !steps.has(st.tick)) p.push(`${b.id}: tick ${st.tick} is not a step of ${q.uid}`);
    if (only) {
      for (const x of only) {
        const s = selectorOf(x);
        if (s === null) continue;
        if (s) {
          // RFC 0003 §6: a selector is for a quest with `from`, and for something its `from` names.
          if (!from) p.push(`${b.id}: only names ${x}, a selector, but ${q.uid} has no from (selectors name what a quest renders of a chart)`);
          else if (!fromNames(from, s)) p.push(`${b.id}: only names ${x}, which the from of ${q.uid} does not name`);
        } else if (!isStep(x)) p.push(`${b.id}: only names ${x}, not a step of ${q.uid}`);
      }
      // The quest's order: its own steps first, in their order, then the generated steps in the chart's install order
      // (RFC 0003 §3, §4; `installSteps` and the selector each step comes with); a selector stands at its first step.
      // Without the chart, the generated steps keep no order here.
      const plain = chart ? installSteps(chart, {}) : undefined;
      const rank = (x: string): number => {
        const s = selectorOf(x);
        if (s === undefined && !(from && isGeneratedStepId(x))) return q.steps.findIndex((st: Step) => st.id === x);
        if (!plain || s === null) return -1;
        // The step options comes last (after the ready proofs), whatever the catalogue offers.
        if (s?.kind === "options") return q.steps.length + plain.steps.length;
        const i = plain.steps.findIndex(st => (s ? plain.of.get(st.id) === selectorText(s) : st.id === x));
        return i < 0 ? -1 : q.steps.length + i;
      };
      const order = only.map(rank).filter(i => i >= 0);
      if (order.some((x, i) => i > 0 && x < order[i - 1])) p.push(`${b.id}: only must follow the order of ${q.uid}`);
      // A required value with neither `from` nor `default` cannot be left out: no one would answer it (RFC 0003 §6).
      const values = (chart?.values ?? {}) as Record<string, Value>;
      if (from && chart) for (const id of from.values ?? []) {
        const v = values[id];
        if (v && v.required !== false && v.from === undefined && v.default === undefined && !only.includes(`value:${id}`) && !only.includes(`value-${id}`)) {
          p.push(`${b.id}: only must show value:${id}, a required value of ${from.chart} with neither from nor default`);
        }
      }
    }
  }
  for (const [uid, c] of Object.entries((o.cutscenes ?? {}) as Record<string, Cutscene>)) {
    if (!questUids.has(uid)) p.push(`cutscene for unknown quest ${uid}`);
    if (!c?.title || !Array.isArray(c.recap) || !c.recap.length) p.push(`cutscene ${uid}: title and recap needed`);
    if (c?.video && !/^(\/|https:\/\/)/.test(c.video)) p.push(`cutscene ${uid}: video must be a path or https`);
  }
  return p;
}

/** A text: an object with at least one non-empty string. */
const isText = (t: unknown): boolean => !!t && typeof t === "object" && !Array.isArray(t) && Object.values(t).some(x => typeof x === "string" && x.trim());

/** A played beat must name a quest this host can play, and track one. */
function againstGame(played: Beat[], game: Game, host: Host, id: string): string[] {
  const p: string[] = [];
  const find = (uid: string) => allQuests(game).find(x => x.q.uid === uid);
  for (const b of played) {
    const qb = b.quest ? find(b.quest) : undefined;
    if (qb && unavailableOn(qb.q, qb.b, host)) p.push(`${b.id}: ${b.quest} cannot be played ${id}`);
    const tb = b.track ? find(b.track) : undefined;
    if (tb && unavailableOn(tb.q, tb.b, host)) p.push(`${b.id}: tracks ${b.track}, which cannot be played ${id}`);
  }
  return p;
}

/**
 * Quests proven by the guide itself: the `auto` quests of the beats this host plays that the player has already
 * reached (or all of them, once the guide is done).
 */
export function guideProofs(o: Onboarding, at: string | undefined, done: boolean, host?: Host): string[] {
  const played = beatsFor(o, host);
  const idx = done ? o.beats.length : o.beats.findIndex(b => b.id === at);
  return o.beats.filter((b, i) => played.includes(b) && b.auto && b.quest && i <= idx).map(b => b.quest!);
}
