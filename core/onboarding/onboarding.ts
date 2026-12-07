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

/** Does this beat's guide show (and wait for) this step of its quest? Every step, unless the beat names `only` (0.3). */
export function beatShows(b: Pick<Beat, "only"> | null | undefined, stepId: string): boolean {
  return !b?.only || b.only.includes(stepId);
}
/**
 * Is a quest beat over for its guide? With `only`, when every step it shows that is required and present (on this
 * host, with these answers) is done; without it, when the quest is. `steps`: the quest's steps as evaluated.
 */
export function beatDone(b: Pick<Beat, "only">, questDone: boolean, steps: { id: string; done: boolean; optional?: boolean }[]): boolean {
  if (questDone) return true;
  if (!b.only) return false;
  return steps.filter(s => beatShows(b, s.id) && !s.optional).every(s => s.done);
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
export function checkOnboarding(o: any, questUids: Set<string>, sceneIds?: Set<string>, opts: { game?: Game; variant?: string } = {}): string[] {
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
      else if (!Array.isArray(b.only) || !b.only.length || b.only.some(x => typeof x !== "string" || !x)) p.push(`${b.id}: only must list step ids`);
      else if (new Set(b.only).size !== b.only.length) p.push(`${b.id}: only names a step twice`);
      else for (const sid of Object.keys(b.steps ?? {})) if (!b.only.includes(sid)) p.push(`${b.id}.${sid}: not in only`);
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
    const steps = new Set(q.steps.map((s: Step) => s.id));
    for (const sid of Object.keys(b.steps ?? {})) if (!steps.has(sid)) p.push(`${b.id}.${sid}: not a step of ${q.uid}`);
    for (const [sid, st] of Object.entries(b.steps ?? {})) {
      const qs = q.steps.find((s: Step) => s.id === sid);
      if (!qs || !v3) continue;
      const own = { choices: new Set((qs.choices ?? []).map(c => c.id)), inputs: new Set((qs.inputs ?? []).map(i => i.id)) };
      for (const what of ["choices", "inputs"] as const) {
        const words = st[what];
        if (words && typeof words === "object" && !Array.isArray(words)) for (const id of Object.keys(words)) {
          if (!own[what].has(id)) p.push(`${b.id}.${sid}: ${what}.${id} is not ${what === "choices" ? "a choice" : "an input"} of ${q.uid}/${sid}`);
        }
      }
    }
    for (const st of b.stops ?? []) if (st.tick && !steps.has(st.tick)) p.push(`${b.id}: tick ${st.tick} is not a step of ${q.uid}`);
    if (v3 && Array.isArray(b.only)) {
      for (const sid of b.only) if (typeof sid === "string" && !steps.has(sid)) p.push(`${b.id}: only names ${sid}, not a step of ${q.uid}`);
      const order = b.only.map(sid => q.steps.findIndex((s: Step) => s.id === sid)).filter(i => i >= 0);
      if (order.some((x, i) => i > 0 && x < order[i - 1])) p.push(`${b.id}: only must follow the order of ${q.uid}`);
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
