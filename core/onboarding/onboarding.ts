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
// `title` and `hint` on a step of a beat: what this guide calls the step, in place of the quest's own words, and
// `choices.<id>` and `inputs.<id>` (`label`, `hint`): what it calls the step's choices and the fields it asks.
// RFC 0003 §6: an entry of `only` may be a selector of what a `from` quest renders of a chart (`part:<id>`,
// `need:<id>`, `value:<id>`, `signin:<id>`, `ready`), expanded against the quest's generated steps (`beatShown`).

import { chartToQuests } from "../charts/quests";
import { candidates, needsOf, provider, PROVIDERS } from "../charts/needs";
import { refOf, type Value } from "../charts/values";
import type { Chart } from "../charts/chart";
import { HOST_CONDS, REF_HOSTS, REF_HOST_IDS, isHostCond, onHost, type Host, type HostCond } from "../platform/platform";
import { allQuests, unavailableOn, type Game, type Step, type Text } from "../quests/standard";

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

/** The kinds of selector that take an id; `ready` takes none. */
export const SELECTOR_KINDS = ["part", "need", "value", "signin"] as const;
export type Selector = { kind: (typeof SELECTOR_KINDS)[number]; id: string } | { kind: "ready" };
/** An id of a part, need, value or sign-in of a chart. */
const SELECTOR_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** A quest step id (alta.game). */
const STEP_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
/** The ids `chartToQuests` gives the steps of an install (RFC 0003 §2). */
export const GENERATED_STEP = /^(consent|requires-.+|need-.+|value-.+|signin-.+|part-.+|ready-\d+)$/;

/**
 * What an entry of `only` is: a selector (`part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`), a step id
 * (undefined), or null when it is neither (an unknown kind, an ill-formed id). `ready` is always the selector.
 */
export function selectorOf(x: unknown): Selector | null | undefined {
  if (typeof x !== "string") return null;
  if (x === "ready") return { kind: "ready" };
  const i = x.indexOf(":");
  if (i < 0) return STEP_ID.test(x) ? undefined : null;
  const kind = x.slice(0, i), id = x.slice(i + 1);
  return (SELECTOR_KINDS as readonly string[]).includes(kind) && SELECTOR_ID.test(id) ? { kind: kind as (typeof SELECTOR_KINDS)[number], id } : null;
}

/** The `from` of a quest (RFC 0003 §4), as a guide reads it: what share of a chart the quest renders. */
export interface QuestFrom { chart: string; parts?: string[]; signins?: string[]; needs?: string[]; values?: string[]; ready?: true }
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
  const list = listOf(f, s.kind);
  return Array.isArray(list) && list.includes(s.id);
}

/** A chart as the selectors read it: its main agent's name, its needs, its values. */
export type SelectorChart = Pick<Chart, "id"> & { main?: { name?: unknown }; needs?: unknown; values?: Record<string, Value> | unknown };
/** The value the chart's main agent's name references (`main.name: "$<id>"`), if any. */
const mainValue = (c: SelectorChart | undefined) => refOf((c as { main?: { name?: unknown } } | undefined)?.main?.name);
/** The step ids of a provider's sign-ins (`signin-need-claude`, `signin-need-telegram-pair`). */
const providerSignins = (id: unknown): string[] => (provider(id)?.signins ?? []).map(s => `signin-${s.id}`);
/** Every step id a provider's sign-in has, any provider. */
const PROVIDER_SIGNIN_STEPS: ReadonlyMap<string, string> = new Map(PROVIDERS.flatMap(p => p.signins.map(s => [`signin-${s.id}`, p.id] as const)));

type StepLikeOfQuest = { id: string; choices?: readonly { id?: string }[] | null };

/**
 * The steps of a quest a selector shows, in the quest's order (RFC 0003 §6):
 *   part:<id>   part-<id>
 *   need:<id>   need-<id>, the sign-ins of the providers its step offers that are there, its sites
 *               (signin-need-<id>-site-<n>), part-bind-need-<id>
 *   value:<id>  value-<id>, and part-main when the main agent's name references that value (with the chart; without
 *               it, when value-<id> is the last value step before part-main: the order of RFC 0003 §3 puts it there)
 *   signin:<id> signin-<id>
 *   ready       every ready-<n>
 */
export function selectorSteps(s: Selector, steps: readonly StepLikeOfQuest[], chart?: SelectorChart): string[] {
  const ids = steps.map(x => x.id);
  switch (s.kind) {
    case "part": case "signin": return ids.filter(i => i === `${s.kind}-${s.id}`);
    case "ready": return ids.filter(i => /^ready-\d+$/.test(i));
    case "need": {
      const step = steps.find(x => x.id === `need-${s.id}`);
      if (!step) return [];
      const own = new Set([step.id, `part-bind-need-${s.id}`, ...(step.choices ?? []).flatMap(c => providerSignins(c?.id))]);
      const site = new RegExp(`^signin-need-${s.id}-site-\\d+$`);
      return ids.filter(i => own.has(i) || site.test(i));
    }
    case "value": {
      const at = ids.indexOf(`value-${s.id}`), main = ids.indexOf("part-main");
      const withMain = main >= 0 && (chart ? mainValue(chart) === s.id
        : at >= 0 && at < main && !ids.slice(at + 1, main).some(i => i.startsWith("value-")));
      return ids.filter((i, k) => k === at || (withMain && k === main));
    }
  }
}

/**
 * The steps of its quest a beat shows: null when it shows them all (no `only`). A step id stands for itself; a
 * selector, on a quest with `from`, for the steps it expands to (selectorSteps). When a generated step of a quest that
 * carries `consent` is shown, `consent` is too: a guide never skips what the chart asks for.
 */
export function beatShown(b: Pick<Beat, "only"> | null | undefined, quest?: { steps?: readonly StepLikeOfQuest[] } | null, chart?: SelectorChart): Set<string> | null {
  if (!b?.only) return null;
  const steps = quest?.steps ?? [];
  const from = fromOf(quest);
  const out = new Set<string>();
  for (const x of b.only) {
    const s = selectorOf(x);
    if (s === undefined) out.add(x);
    else if (s && from) for (const id of selectorSteps(s, steps, chart)) out.add(id);
  }
  if (from && steps.some(x => x.id === "consent") && [...out].some(id => id !== "consent" && GENERATED_STEP.test(id))) out.add("consent");
  return out;
}

/**
 * Does this beat's guide show (and wait for) this step of its quest? Every step, unless the beat names `only` (0.3).
 * `quest`: the beat's quest as served, needed when `only` holds selectors (RFC 0003 §6).
 */
export function beatShows(b: Pick<Beat, "only"> | null | undefined, stepId: string, quest?: { steps?: readonly StepLikeOfQuest[] } | null, chart?: SelectorChart): boolean {
  const shown = beatShown(b, quest, chart);
  return !shown || shown.has(stepId);
}
/**
 * Is a quest beat over for its guide? With `only`, when every step it shows that is required and present (on this
 * host, with these answers) is done; without it, when the quest is. `steps`: the quest's steps as evaluated; `quest`:
 * the quest as served (its selectors are expanded against it).
 */
export function beatDone(b: Pick<Beat, "only">, questDone: boolean, steps: { id: string; done: boolean; optional?: boolean }[], quest?: { steps?: readonly StepLikeOfQuest[] } | null): boolean {
  if (questDone) return true;
  if (!b.only) return false;
  const shown = beatShown(b, quest);
  return steps.filter(s => (!shown || shown.has(s.id)) && !s.optional).every(s => s.done);
}

/**
 * Does a generated step id belong to what `f` names (so a selector of it can show it, on some machine)? `consent` and
 * `requires-<chart>` belong to a quest with `from` that names anything. With the chart: a provider's sign-in belongs to
 * a named need whose kind and `accept` take that provider, `part-main` to the value the main agent's name references.
 */
export function generatedOf(id: string, f: QuestFrom, chart?: SelectorChart): boolean {
  const has = (k: (typeof SELECTOR_KINDS)[number], x: string) => fromNames(f, { kind: k, id: x });
  const any = (k: (typeof SELECTOR_KINDS)[number]) => { const l = listOf(f, k); return Array.isArray(l) && l.length > 0; };
  if (id === "consent" || /^requires-/.test(id)) return any("part") || any("need") || any("value") || any("signin") || f.ready === true;
  if (/^ready-\d+$/.test(id)) return f.ready === true;
  let m = /^part-bind-need-(.+)$/.exec(id);
  if (m && has("need", m[1])) return true;
  if (id === "part-main") { const v = mainValue(chart); return chart ? v !== undefined && has("value", v) : any("value"); }
  if ((m = /^signin-need-(.+)-site-\d+$/.exec(id)) && has("need", m[1])) return true;
  const p = PROVIDER_SIGNIN_STEPS.get(id);
  if (p) {
    const needs = chart ? needsOf(chart as never) : undefined;
    if ((f.needs ?? []).some(n => !needs || (needs[n] && candidates(needs[n]).some(c => c.id === p)))) return true;
  }
  if ((m = /^(part|need|value|signin)-(.+)$/.exec(id))) return has(m[1] as "part", m[2]);
  return false;
}
/** `only` read as a `from`: what its selectors name. */
function onlyAsFrom(only: readonly unknown[], chart: string): QuestFrom {
  const f: Required<Omit<QuestFrom, "ready">> & { ready?: true } = { chart, parts: [], signins: [], needs: [], values: [] };
  for (const x of only) {
    const s = selectorOf(x);
    if (!s) continue;
    if (s.kind === "ready") f.ready = true;
    else ({ part: f.parts, need: f.needs, value: f.values, signin: f.signins })[s.kind].push(s.id);
  }
  return f;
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
 * A quest step as this guide says it (0.3): its choices and the fields it asks with the guide's `label` and `hint` in
 * place of the quest's, by id. Ids, rules and what is saved do not change; without words, the step itself.
 */
export function inGuideWords<S extends { choices?: readonly unknown[] | null; inputs?: readonly unknown[] | null }>(step: S, own: Pick<OnbStep, "choices" | "inputs"> | null | undefined): S {
  if (!own?.choices && !own?.inputs) return step;
  const reword = (items: readonly unknown[], words: Record<string, OnbWords>) => items.map(x => {
    const w = words[(x as { id?: string })?.id ?? ""];
    return w ? { ...(x as object), ...(w.label ? { label: w.label } : {}), ...(w.hint ? { hint: w.hint } : {}) } : x;
  });
  return {
    ...step,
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
export function checkOnboarding(o: any, questUids: Set<string>, sceneIds?: Set<string>, opts: { game?: Game; variant?: string; charts?: readonly SelectorChart[] } = {}): string[] {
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
      else if (b.only.some(x => selectorOf(x) === null)) for (const x of b.only.filter(x => selectorOf(x) === null)) p.push(`${b.id}: only names ${x}: neither a step id nor a selector (part:<id>, need:<id>, value:<id>, signin:<id>, ready)`);
      else if (new Set(b.only).size !== b.only.length) p.push(`${b.id}: only names a step twice`);
      else {
        // A line of `steps` is for a step the guide shows: named in `only`, or a generated step one of its selectors
        // can show on some machine (RFC 0003 §6).
        const sel = onlyAsFrom(b.only, "");
        const generated = b.only.some(x => selectorOf(x) || GENERATED_STEP.test(x));
        for (const sid of Object.keys(b.steps ?? {})) {
          if (!b.only.includes(sid) && !(sid === "consent" ? generated : generatedOf(sid, sel))) p.push(`${b.id}.${sid}: not in only`);
        }
      }
    }
    for (const [i, st] of (b.stops ?? []).entries()) if (st?.host !== undefined) {
      if (!v2) p.push(`${b.id}.stops.${i}: host needs 0.2`);
      else if (!isHostCond(st.host)) p.push(`${b.id}.stops.${i}: unknown host ${String(st.host)}`);
    }
    for (const [sid, st] of Object.entries(b.steps ?? {})) {
      if ((st.setup !== undefined || st.cutscene !== undefined) && !v2) p.push(`${b.id}.${sid}: setup and cutscene need 0.2`);
      if ((st.title !== undefined || st.hint !== undefined) && !v3) p.push(`${b.id}.${sid}: title and hint need 0.3`);
      if (st.title !== undefined && !isText(st.title)) p.push(`${b.id}.${sid}: title must be a text`);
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
  if (opts.game) for (const b of o.beats as Beat[]) {
    const q = allQuests(opts.game).find(x => x.q.uid === b.quest)?.q;
    if (!q) continue;
    const from = fromOf(q);
    const chart = from ? opts.charts?.find(c => c?.id === from.chart) : undefined;
    const rendered = chart ? renderedSteps(chart) : [];
    const steps = new Set(q.steps.map((s: Step) => s.id));
    // A step of the quest: one of its own, or (with `from`) a generated step of what its `from` names, on some machine.
    const isStep = (sid: string) => from ? (GENERATED_STEP.test(sid) ? generatedOf(sid, from, chart) : steps.has(sid)) : steps.has(sid);
    for (const sid of Object.keys(b.steps ?? {})) if (!isStep(sid)) p.push(`${b.id}.${sid}: not a step of ${q.uid}`);
    // With the chart, a line for a generated step must be one the beat's selectors can show (a provider of the need's
    // kind, the value the main agent's name references).
    if (chart && v3 && Array.isArray(b.only)) {
      const sel = onlyAsFrom(b.only, from!.chart);
      for (const sid of Object.keys(b.steps ?? {})) {
        if (sid !== "consent" && !b.only.includes(sid) && isStep(sid) && generatedOf(sid, sel) && !generatedOf(sid, sel, chart)) p.push(`${b.id}.${sid}: not in only`);
      }
    }
    for (const [sid, st] of Object.entries(b.steps ?? {})) {
      if (!v3 || !isStep(sid)) continue;
      const own = from && GENERATED_STEP.test(sid) ? generatedWords(sid, chart, rendered) : (() => {
        const qs = q.steps.find((s: Step) => s.id === sid);
        return qs ? { choices: new Set((qs.choices ?? []).map(c => c.id)), inputs: new Set((qs.inputs ?? []).map(i => i.id)) } : undefined;
      })();
      if (!own) continue;
      for (const what of ["choices", "inputs"] as const) {
        const words = st[what], ids = own[what];
        if (ids && words && typeof words === "object" && !Array.isArray(words)) for (const id of Object.keys(words)) {
          if (!ids.has(id)) p.push(`${b.id}.${sid}: ${what}.${id} is not ${what === "choices" ? "a choice" : "an input"} of ${q.uid}/${sid}`);
        }
      }
    }
    for (const st of b.stops ?? []) if (st.tick && !steps.has(st.tick)) p.push(`${b.id}: tick ${st.tick} is not a step of ${q.uid}`);
    if (v3 && Array.isArray(b.only)) {
      for (const x of b.only) {
        const s = selectorOf(x);
        if (s === null) continue;
        if (s) {
          // RFC 0003 §6: a selector is for a quest with `from`, and for something its `from` names.
          if (!from) p.push(`${b.id}: only names ${x}, a selector, but ${q.uid} has no from (selectors name what a quest renders of a chart)`);
          else if (!fromNames(from, s)) p.push(`${b.id}: only names ${x}, which the from of ${q.uid} does not name`);
        } else if (!isStep(x)) p.push(`${b.id}: only names ${x}, not a step of ${q.uid}`);
      }
      // The quest's order: its own steps first, in their order, then the generated steps in the chart's install order
      // (RFC 0003 §3, §4); a selector stands at its first step. Without the chart, the generated steps keep no order here.
      const rank = (x: string): number => {
        const s = selectorOf(x);
        if (s === undefined && !(from && GENERATED_STEP.test(x))) return q.steps.findIndex((st: Step) => st.id === x);
        if (!from || !chart || s === null) return -1;
        const first = s ? selectorSteps(s, rendered, chart)[0] : x;
        const i = first === undefined ? -1 : rendered.findIndex(st => st.id === first);
        return i < 0 ? -1 : q.steps.length + i;
      };
      const order = b.only.map(rank).filter(i => i >= 0);
      if (order.some((x, i) => i > 0 && x < order[i - 1])) p.push(`${b.id}: only must follow the order of ${q.uid}`);
      // A required value with neither `from` nor `default` cannot be left out: no one would answer it (RFC 0003 §6).
      const values = (chart?.values ?? {}) as Record<string, Value>;
      if (from && chart) for (const id of from.values ?? []) {
        const v = values[id];
        if (v && v.required !== false && v.from === undefined && v.default === undefined && !b.only.includes(`value:${id}`) && !b.only.includes(`value-${id}`)) {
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

/** The steps of a chart's install on no machine in particular (the order of RFC 0003 §3), or none when it cannot render. */
function renderedSteps(chart: SelectorChart): Step[] {
  try { return (chartToQuests(chart as Chart).quests[0]?.steps ?? []) as Step[]; } catch { return []; }
}
/**
 * The choice and input ids a guide may reword on a generated step: a need step's are the providers of the need's kind
 * inside its `accept` (any machine; every provider without the chart); a value step's, the value's choices or its one
 * field; any other, the rendered step's. Undefined: not known here.
 */
function generatedWords(sid: string, chart: SelectorChart | undefined, rendered: Step[]): { choices?: Set<string>; inputs?: Set<string> } | undefined {
  const need = /^need-(.+)$/.exec(sid)?.[1];
  if (need !== undefined) {
    const n = chart ? needsOf(chart as never)[need] : undefined;
    return { choices: new Set((chart ? (n ? candidates(n) : []) : PROVIDERS).map(x => x.id)), inputs: new Set() };
  }
  if (!chart) return undefined;
  const value = /^value-(.+)$/.exec(sid)?.[1];
  const v = value !== undefined ? ((chart.values ?? {}) as Record<string, Value>)[value] : undefined;
  if (v) return v.kind === "choice" ? { choices: new Set((v.choices ?? []).map(c => c.id)), inputs: new Set() }
    : v.kind === "boolean" ? { choices: new Set(["true", "false"]), inputs: new Set() } : { choices: new Set(), inputs: new Set([value!]) };
  const r = rendered.find(x => x.id === sid);
  return r ? { choices: new Set((r.choices ?? []).map(c => c.id)), inputs: new Set((r.inputs ?? []).map(i => i.id)) } : undefined;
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
