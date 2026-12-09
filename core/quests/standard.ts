// Quests in the Alta Quest Standard (schema alta.game/0.3, reads 0.1 and 0.2): branches > acts > quests > steps, skills,
// read-only checks, quest types with their life cycles (campaign, instant, daily, repeatable, repair, system, personal).
// 0.3 adds what a step asks before it acts (`inputs`, core/runs/inputs.ts), references in `run.args`, why a step stays
// with the player (`human`) and a step proven by a later one (`provenBy`). Every 0.3 field is optional, so a 0.2 file
// evaluates the same; `checkGame` refuses the 0.3 fields in a file that declares 0.1 or 0.2.
// This module computes, from the check results, the world, the clock and the game's save, what is done, what is next
// and how much xp and which skills the owner has. It never runs anything: checks are run by the server, read-only;
// `entity`, `world`, `mission` and `item` checks are resolved here from what the client already holds.
//
// The clock is injected (Context.now, Context.tzOffsetMin): every test can play days and weeks in a few lines.
// The xp of non-campaign quests lives only in Save.log, written by record() and turnIn() (pure functions that return
// a new save): evaluate() stays a pure reading of the state.
// The steps and checks a quest is made of (Step, Choice, Check, checkProblems, ...) are the protocol's: they live in
// core/steps/ and are re-exported here for the game's code.

import type { EntityKind, EntityState, WorldState } from "../worldmodel/types";
import { checkSupport, onHost, supports, type Host, type OS, type Support } from "../platform/platform";
import { missing as missingResources, shortText } from "../platform/resources";
import type { Lang, Text } from "../steps/text";
import { RENDERER_CHECKS, checkKey, type Check, type CheckResult } from "../steps/checks";
// The game's own check types (entity, world, mission, seen, item) and step kinds (mission): registered with the
// protocol by importing these.
import "../world/checks";
import "../world/steps";
import { checkStep, stepProof, stepResources, type Step } from "../steps/step";
import { isGeneratedStepId } from "../charts/plan-ids";

export type { ArgValue, Input, InputKind } from "../runs/inputs";
export type { OS } from "../platform/platform";
export { t, type Lang, type Text } from "../steps/text";
export {
  CHECK_TYPE_IDS, RENDERER_CHECKS, checkTypeIds, isCheckType, PERMISSIONS, ACCOUNT_SCOPES, CHANNEL_STATES, BIN_NAME, INSTALL_PARTS, PART_INPUTS,
  MINDS, SIGNIN_MINDS, EMBEDDINGS_PROVIDERS, EMBEDDINGS_MODELS, checkKey, checkProblems, type Check, type CheckResult, type Mind,
} from "../steps/checks";
export { SEEN_KEY, WORLD_CHECK_TYPES, WORLD_CHECK_TYPE_IDS, registerWorldChecks } from "../world/checks";
export { WORLD_STEP_KINDS, WORLD_STEP_KIND_IDS, registerWorldStepKinds, type MissionSpec } from "../world/steps";
export {
  HUMAN_REASONS, STEP_KINDS, CTA_MAX, LEAD_MAX, choicesFor, stepResources, command,
  type Choice, type HumanReason, type RunSpec, type Step,
} from "../steps/step";

export type QuestType = "campaign" | "daily" | "repeatable" | "instant" | "repair" | "system" | "personal";
export const QUEST_TYPES: readonly QuestType[] = ["campaign", "daily", "repeatable", "instant", "repair", "system", "personal"];

/** Reset of a daily quest: local time, no streak, no penalty. */
export interface Reset { every: "day" | "week"; at?: string /* "HH:MM", default "04:00" */; weekday?: 1 | 2 | 3 | 4 | 5 | 6 | 7 }
/** Repeatable: turned in as often as wanted, with an optional cooldown and cap. */
export interface Repeat { cooldownS?: number; max?: number }
/** Where a quest that is not written in a branch comes from. */
export interface Origin { kind: "item" | "entity" | "probe" | "task"; ref: string; since?: string /* ISO */ }



/**
 * A `seen` key that names a scene the player watches or skips ("trailer", "trailer:<world>", "intro:<uid>",
 * "outro:<uid>", "scene:<id>"). Any other key ("heard:…", "played:…", "read:…", "ran:…", "asked:…", "tour:…") is
 * marked by the game itself when the step's own action succeeded: its run, its message to the agent, or the guide's
 * stop that visits it.
 */
export const isSceneKey = (key: string) => key === "trailer" || /^(trailer|intro|outro|scene):/.test(key);


export interface QuestDef {
  id: string;
  uid: string;
  act: number;
  giver: string;
  main?: boolean;
  title: Text;
  summary?: Text;
  quote?: Text;
  why?: Text;
  ask?: Text;
  requires?: string[] | null;
  level?: number;
  reward: { xp: number; skills?: string[] };
  steps: Step[];
  type?: QuestType;          // absent = "campaign"
  reset?: Reset;             // required for daily
  repeat?: Repeat;           // allowed for repeatable
  origin?: Origin;           // required for repair and personal
  target?: string;           // linked entity id
  expires?: string;          // ISO
  support?: Support;
  /**
   * 0.3: its action steps come from a chart's install plan (RFC 0003 §4, core/charts/plan.ts; rendered by `renderFrom`,
   * core/quests/from-chart.ts). An entry of `steps` whose id is a generated id (`isGeneratedStepId`,
   * core/charts/plan-ids.ts) gives words to the generated step; any other entry is an own step.
   */
  from?: QuestFrom;
  /**
   * Set by the renderer (core/quests/from.ts expandFrom), never in a file: the chart of `from` cannot be installed
   * here (a condition reason and one line); the quest is shown with it, never done.
   */
  fromBlocked?: { reason: string; detail: string };
}

/**
 * What a quest renders of a chart (RFC 0003 §4): the chart's id, and the parts, sign-ins (the chart's own `signins`),
 * needs and values it names, and `ready: true` for the chart's ready proofs. Each comes with its generated steps.
 */
export interface QuestFrom { chart: string; parts?: string[]; signins?: string[]; needs?: string[]; values?: string[]; ready?: true }
export const FROM_KEYS = ["chart", "parts", "signins", "needs", "values", "ready"] as const;
const FROM_LISTS = ["parts", "signins", "needs", "values"] as const;

/** The fields a quest's entry for a generated step may give (words only), and those of one of its choices or inputs. */
export const FROM_WORDS = ["id", "title", "hint", "ask", "choices", "inputs"] as const;
export const FROM_ITEM_WORDS = ["id", "label", "hint"] as const;

export interface Skill { id: string; title: Text; desc?: Text; agent?: string; after?: string; place?: { angle: number; radius: number } }
export interface Act { id: number; title: Text; sub?: Text; level?: number; /** An unavailable quest of an optional act does not block. */ optional?: boolean }
export interface Branch {
  id: string; version: string; price?: string; requires?: string[]; title: Text; summary?: Text; why?: Text;
  planned?: { quests: number; skills: number } | null; constellation?: { color?: number[] } | null;
  acts: Act[]; skills: Skill[]; quests: QuestDef[];
  item?: string;
  generated?: boolean;       // reserved ids: "_repair", "_system", "_personal"
  support?: Support;
}
export interface Game { schema: "alta.game/0.1" | "alta.game/0.2" | "alta.game/0.3" | string; langs: Lang[]; branches: Branch[] }
/** Quests added to an existing branch (content/quests/*.json, or a store item). */
export interface QuestFragment { schema: "alta.quests/0.2" | "alta.quests/0.3"; branch: string; acts?: Act[]; skills?: Skill[]; quests: QuestDef[] }
export const GAME_SCHEMAS = ["alta.game/0.1", "alta.game/0.2", "alta.game/0.3"] as const;
export const FRAGMENT_SCHEMAS = ["alta.quests/0.2", "alta.quests/0.3"] as const;
/** The version a game or fragment file declares, as a number (0.1, 0.2, 0.3), or 0 when unknown. */
export const versionOf = (schema: unknown): number => { const m = /^alta\.(game|quests)\/0\.([1-3])$/.exec(String(schema)); return m ? +`0.${m[2]}` : 0; };


export interface LogEntry { n: number; xp: number; last: string; period?: string }
export interface Save {
  v?: 2;
  /** Key "uid/step", or "uid@period/step" for daily and repeatable quests. */
  ticked?: Record<string, true>;
  answers?: Record<string, string>;
  /** What was accomplished: the only source of xp for non-campaign quests. */
  log?: Record<string, LogEntry>;
  /** Repair incidents, by entity id (or origin ref). */
  incidents?: Record<string, { since: string; doneAt?: string }>;
  tasks?: { id: string; title: string; done?: boolean; at: string }[];
  /** Cutscenes and trailers already seen ("trailer:<universe>", "intro:<uid>"). */
  seen?: Record<string, true>;
}

export interface Context {
  game: Game;
  os: OS;
  checks: Record<string, CheckResult>;
  provenQuests: Record<string, string>;
  save: Save;
  now?: number;
  /** Local time minus UTC, in minutes (Paris in winter: 60). Default: the runtime's. */
  tzOffsetMin?: number;
  world?: WorldState;
  /** Missions by step key, in the current period. */
  missions?: Record<string, "out" | "ok" | "failed">;
  items?: Record<string, "installed" | "disabled" | "archived">;
  host?: Host;
}

export type StepStatus = "done" | "declared" | "open" | "failing";
export interface StepView {
  step: Step; key: string; status: StepStatus; check?: CheckResult; answer?: string;
  /** A step not done yet that this machine is too small for: the reason, naming what is missing (`resources`). */
  short?: Text;
}
export type QuestStatus = "locked" | "open" | "active" | "done" | "cooldown" | "unavailable";
export interface QuestView {
  quest: QuestDef;
  branch: Branch;
  status: QuestStatus;
  steps: StepView[];
  done: number;
  total: number;
  missing: string[];
  proven?: string;
  xp: number;
  type: QuestType;
  /** Current period key (daily: the day or week; repeatable: the round). */
  period?: string;
  /** When the daily quest resets, or the cooldown ends (ms). */
  resetsAt?: number;
  /** How many times it was accomplished (log). */
  count: number;
  /** A campaign quest done once whose proof fell back: xp kept, to redo. */
  reopened?: boolean;
  /** A repeatable quest whose steps are all done: it can be turned in. */
  ready?: boolean;
  /** Why the quest cannot be played on this host. */
  unavailable?: { reason: string; detail: string };
}

export const LEVELS = [0, 180, 420, 750, 1150, 1600, 2100, 2700, 3400];
export const STEP_XP = 10;
/** Constants of the life cycles (PLAN-V2 §2.1). */
export const XP = {
  repair: 40, system: 20, personal: 5, personalPerDay: 25, repeatableMax: 30, instantMin: 10, instantMax: 30, dailyPerBranch: 60,
} as const;
/** A new incident on the same entity within this time is the same incident (no second xp). */
export const INCIDENT_MERGE_MS = 24 * 3600 * 1000;
const HEALTHY: EntityState[] = ["running", "ok"];

export const typeOf = (q: QuestDef): QuestType => q.type ?? "campaign";


export function stepKey(q: QuestDef, s: Step, period?: string) { return period ? `${q.uid}@${period}/${s.id}` : `${q.uid}/${s.id}`; }
const answerKey = (q: QuestDef, s: Step, period?: string) => s.saves ? (period ? `${s.saves}@${period}` : s.saves) : stepKey(q, s, period);

// ---------------------------------------------------------------- clock

const DAY = 86400000;
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (dayIndex: number) => { const d = new Date(dayIndex * DAY); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
export const nowOf = (ctx: { now?: number }) => ctx.now ?? Date.now();
export const tzOf = (ctx: { now?: number; tzOffsetMin?: number }) => ctx.tzOffsetMin ?? -new Date(nowOf(ctx)).getTimezoneOffset();

function atMinutes(at: string | undefined): number {
  const m = /^(\d{2}):(\d{2})$/.exec(at ?? "04:00");
  return m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : 240;
}

/** The period a reset is in at `now`: its key ("2026-12-05", or "w2026-11-30" for a week) and when it ends (ms). */
export function periodOf(r: Reset, now: number, tzOffsetMin: number): { key: string; endsAt: number } {
  const shift = atMinutes(r.at) * 60000;
  const local = now + tzOffsetMin * 60000 - shift;
  const day = Math.floor(local / DAY);
  const toUtc = (d: number) => d * DAY + shift - tzOffsetMin * 60000;
  if (r.every === "week") {
    const wd = new Date(day * DAY).getUTCDay() || 7;
    const start = day - ((wd - (r.weekday ?? 1) + 7) % 7);
    return { key: `w${dayKey(start)}`, endsAt: toUtc(start + 7) };
  }
  return { key: dayKey(day), endsAt: toUtc(day + 1) };
}
/** The local day of `now` (midnight to midnight), for daily caps. */
export const dayOf = (now: number, tzOffsetMin: number) => dayKey(Math.floor((now + tzOffsetMin * 60000) / DAY));

// ---------------------------------------------------------------- checks resolved in the core

function coreCheck(c: Check, ctx: Context, key: string): CheckResult | undefined {
  if (c.type === "entity") {
    if (!ctx.world) return undefined;
    const e = ctx.world.entities.find(x => x.id === c.id);
    if (!e) return { status: "fail", detail: `${String(c.id)} is not on the map` };
    const want = (c.state as EntityState[] | undefined) ?? HEALTHY;
    return want.includes(e.state) ? { status: "pass", detail: `${e.id} is ${e.state}` } : { status: "fail", detail: `${e.id} is ${e.state}` };
  }
  if (c.type === "world") {
    if (!ctx.world) return undefined;
    const states = (c.state as EntityState[] | undefined) ?? [];
    const n = ctx.world.entities.filter(e => e.kind === c.kind && (!states.length || states.includes(e.state))).length;
    const min = typeof c.min === "number" ? c.min : typeof c.max === "number" ? 0 : 1;
    const max = typeof c.max === "number" ? c.max : Infinity;
    return n >= min && n <= max ? { status: "pass", detail: `${n} ${String(c.kind)}` } : { status: "fail", detail: `${n} ${String(c.kind)}` };
  }
  if (c.type === "mission") {
    const m = ctx.missions?.[key];
    if (m === "ok") return { status: "pass", detail: "the agent came back" };
    if (m === "failed") return { status: "fail", detail: "the mission failed" };
    if (m === "out") return { status: "unverifiable", detail: "the agent is on its way" };
    return undefined;
  }
  if (c.type === "seen") {
    // A scene watched or skipped in the game (Save.seen): "trailer" is the trailer of any world.
    const want = String(c.key), keys = Object.keys(ctx.save.seen ?? {});
    const ok = want === "trailer" ? keys.some(k => k.startsWith("trailer:")) : keys.includes(want);
    return ok ? { status: "pass", detail: "watched or skipped in the game" } : { status: "unverifiable", detail: "not watched yet" };
  }
  if (c.type === "item") {
    if (!ctx.items) return undefined;
    const st = ctx.items[String(c.id)];
    return st === "installed" ? { status: "pass", detail: `${String(c.id)} installed` } : { status: "fail", detail: `${String(c.id)} ${st ?? "not installed"}` };
  }
  if (c.type === "host") {
    // The mode this world runs in (the host the server described).
    if (!ctx.host) return undefined;
    return ctx.host.mode === c.mode ? { status: "pass", detail: `a ${ctx.host.mode} world` } : { status: "fail", detail: `not a ${String(c.mode)} world` };
  }
  return undefined;
}

// ---------------------------------------------------------------- evaluation

function shownOnSystem(s: Step, ctx: { os: OS; host?: Host }): boolean {
  const os = ctx.host?.os ?? ctx.os;
  if (s.os?.length && !s.os.includes(os)) return false;
  if (s.arch?.length && ctx.host && !s.arch.includes(ctx.host.arch)) return false;
  return true;
}
function shown(s: Step, ctx: { os: OS; host?: Host }): boolean {
  return shownOnSystem(s, ctx) && onHost(s.host, ctx.host);
}


function visible(s: Step, ctx: Context): boolean {
  if (!shown(s, ctx)) return false;
  if (s.when) return (ctx.save.answers ?? {})[s.when.answer] === s.when.equals;
  return true;
}

/** `chart { id, value }` or `chart { id, need }`: an answer of a chart's install, kept in its release. */
const answerOfRelease = (c: Check) => c.type === "chart" && ((c as { value?: unknown }).value !== undefined || (c as { need?: unknown }).need !== undefined);

function stepStatus(q: QuestDef, s: Step, ctx: Context, period?: string): StepView {
  const key = stepKey(q, s, period);
  const ticked = !!ctx.save.ticked?.[key];
  const answer = (ctx.save.answers ?? {})[answerKey(q, s, period)];
  // A choice a chart generates (its consent, a need step, a value step: RFC 0003 §7) is proven by its check, which reads
  // the release: the answer is kept there, never in the save. Until it passes, the step is to answer (open).
  if (s.kind === "choice" && s.check && !RENDERER_CHECKS.has(s.check.type)) {
    const r = ctx.checks[checkKey(s.check)];
    return { step: s, key, status: r?.status === "pass" ? "done" : "open", ...(r ? { check: r } : {}) };
  }
  if (s.kind === "choice") return { step: s, key, status: answer ? "done" : "open", answer };
  if (s.check?.type === "answer") {
    const a = (ctx.save.answers ?? {})[String(s.check.key)];
    return { step: s, key, status: a ? "done" : "open", check: a ? { status: "pass", detail: "answered in the game" } : undefined };
  }
  const check = stepProof(s);
  // An item check is the core's when the client knows the installed items, else the server's (checks/item.mjs, S1);
  // a host check is the core's when the host is described, else the server's (checks/host.mjs).
  if (check && RENDERER_CHECKS.has(check.type) && !(check.type === "item" && !ctx.items) && !(check.type === "host" && !ctx.host)) {
    // Resolved from the map, the missions or the game's registry: never declarable.
    const r = coreCheck(check, ctx, key);
    return { step: s, key, status: r?.status === "pass" ? "done" : r?.status === "fail" ? "failing" : "open", check: r };
  }
  if (check) {
    const r = ctx.checks[checkKey(check)];
    if (r?.status === "pass") return { step: s, key, status: "done", check: r };
    // A check that exists and fails is never overridden by a tick. A check this build cannot run can be declared.
    // A value step a chart generates (`chart { id, value }`, a field with no run) is to answer, not failing.
    if (r?.status === "fail") return { step: s, key, status: answerOfRelease(check) ? "open" : "failing", check: r };
    return { step: s, key, status: ticked ? "declared" : "open", check: r };
  }
  return { step: s, key, status: ticked ? "declared" : "open" };
}

/**
 * 0.3 `provenBy`: a step without a proof of its own is done as soon as the step it names is proven (following a chain
 * of `provenBy`, never a loop). Only a proof counts: a target ticked by hand proves nothing.
 */
function applyProvenBy(q: QuestDef, views: StepView[], ctx: Context, period?: string): StepView[] {
  if (!views.some(v => v.step.provenBy)) return views;
  const byId = new Map(views.map(v => [v.step.id, v]));
  const proven = (id: string, seen: Set<string>): boolean => {
    if (seen.has(id)) return false;
    seen.add(id);
    const st = q.steps.find(s => s.id === id);
    if (!st) return false;
    const v = byId.get(id) ?? stepStatus(q, st, ctx, period);
    if (v.status === "done" && stepProof(st)) return true;
    return !!st.provenBy && proven(st.provenBy, seen);
  };
  return views.map(v => (v.step.provenBy && v.status !== "done" && proven(v.step.provenBy, new Set([v.step.id])) ? { ...v, status: "done" as const } : v));
}

export function allQuests(game: Game): { q: QuestDef; b: Branch }[] {
  return game.branches.flatMap(b => b.quests.map(q => ({ q, b })));
}

export function levelOf(xp: number) {
  let level = 1;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) level = i + 1;
  return { level, floor: LEVELS[level - 1], next: LEVELS[level] ?? null };
}

function unavailability(q: QuestDef, b: Branch, ctx: { os: OS; host?: Host }): { reason: string; detail: string } | undefined {
  if (q.fromBlocked) return q.fromBlocked;
  const host: Host = ctx.host ?? { os: ctx.os, arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo", "gpu"] };
  for (const s of [b.support, q.support]) {
    if (!s) continue;
    // Without a described host only the system itself is compared.
    const r = ctx.host ? supports(s, host) : s.platforms.some(p => p.os === host.os) ? { ok: true as const } : supports(s, host);
    if (!r.ok) return { reason: r.reason, detail: r.detail };
  }
  const req = q.steps.filter(s => !s.optional);
  if (req.length && !req.some(s => shown(s, ctx))) {
    // Steps for this system exist, but none in this mode: the quest belongs to the other door (ONBOARDING-V2 §4.5).
    if (req.some(s => shownOnSystem(s, ctx))) return { reason: "host", detail: `not played in a ${host.mode} world` };
    return { reason: "os", detail: `no step for ${host.os}` };
  }
  return undefined;
}

/** Why a quest cannot be played on this host (undefined: it can). Used by the validators of the guide. */
export function unavailableOn(q: QuestDef, b: Branch, host: Host) { return unavailability(q, b, { os: host.os, host }); }

/** Every quest's state, the skills owned, xp and level. Done quests unlock the ones that require them. */
export function evaluate(ctx: Context) {
  const list = allQuests(ctx.game);
  const views = new Map<string, QuestView>();
  const doneUids = new Set<string>();
  const skills = new Set<string>();
  const now = nowOf(ctx), tz = tzOf(ctx), log = ctx.save.log ?? {};
  // Fixed point: completing a quest can unlock another one; at most as many passes as there are quests.
  for (let pass = 0; pass <= list.length; pass++) {
    let changed = false;
    let xp = 0;
    for (const { q, b } of list) {
      const type = typeOf(q), entry = log[q.uid];
      const act = b.acts.find(a => a.id === q.act);
      let period: string | undefined, resetsAt: number | undefined;
      if (type === "daily" && q.reset) ({ key: period, endsAt: resetsAt } = periodOf(q.reset, now, tz));
      if (type === "repeatable") period = `r${entry?.n ?? 0}`;
      const proven = ctx.provenQuests[q.uid];
      const steps = applyProvenBy(q, q.steps.filter(s => visible(s, ctx)).map(s => stepStatus(q, s, ctx, period)), ctx, period)
        .map(s => proven && !s.step.optional && s.status !== "done" ? { ...s, status: "done" as const } : s)
        .map(s => {
          if (s.status === "done") return s;
          const short = missingResources(stepResources(s.step, ctx.host?.os ?? ctx.os), ctx.host);
          return short.length ? { ...s, short: shortText(short) } : s;
        });
      const req = steps.filter(s => !s.step.optional);
      const done = proven ? req.length : req.filter(s => s.status === "done" || s.status === "declared").length;
      const missing = (q.requires ?? []).filter(r => !doneUids.has(r) && !skills.has(r));
      const lvl = levelOf(xp).level;
      const empty = q.steps.length === 0;
      const complete = !empty && (!!proven || (req.length > 0 && done === req.length));
      const unavailable = unavailability(q, b, ctx);
      const stepXp = steps.filter(s => s.status === "done" || s.status === "declared").length * STEP_XP;
      let status: QuestStatus;
      let vxp = 0, reopened: boolean | undefined, ready: boolean | undefined;
      const gate = () => empty || missing.length > 0 || lvl < Math.max(act?.level ?? 0, q.level ?? 0);
      const progress = (): QuestStatus => steps.some(s => s.status !== "open") ? "active" : "open";
      if (unavailable) status = "unavailable";
      else if (type === "campaign") {
        if (complete) status = "done";
        else if (gate()) status = "locked";
        else status = progress();
        vxp = stepXp + (status === "done" ? q.reward.xp : 0);
        // Done once: the xp stays, the quest asks to be redone (QUEST-STANDARD §7). Done again (maybe by other steps: a
        // choice changed), it keeps the xp it was recorded with: nothing is earned twice.
        if (status !== "done" && entry) { reopened = true; vxp = entry.xp; if (status === "open" || status === "locked") status = "active"; }
        else if (entry) vxp = entry.xp;
      } else if (type === "instant" || type === "personal") {
        status = entry || complete ? "done" : gate() ? "locked" : progress();
        vxp = entry?.xp ?? 0;
      } else if (type === "daily") {
        status = entry?.period === period || complete ? "done" : gate() ? "locked" : progress();
        vxp = entry?.xp ?? 0;
      } else if (type === "repeatable") {
        const cooldownEnds = entry && q.repeat?.cooldownS ? Date.parse(entry.last) + q.repeat.cooldownS * 1000 : 0;
        if (q.repeat?.max && (entry?.n ?? 0) >= q.repeat.max) status = "locked";
        else if (cooldownEnds > now) { status = "cooldown"; resetsAt = cooldownEnds; }
        else if (gate()) status = "locked";
        else if (complete) { status = "done"; ready = true; }
        else status = progress();
        vxp = entry?.xp ?? 0;
      } else {
        // repair, system: the machine decides; the xp is given once per incident by record().
        status = complete ? "done" : gate() ? "locked" : progress();
        vxp = entry?.xp ?? 0;
      }
      const v: QuestView = {
        quest: q, branch: b, status, steps, done, total: req.length, missing, proven, xp: vxp, type, count: entry?.n ?? 0,
        ...(period ? { period } : {}), ...(resetsAt ? { resetsAt } : {}), ...(reopened ? { reopened } : {}), ...(ready ? { ready } : {}),
        ...(unavailable ? { unavailable } : {}),
      };
      xp += v.xp;
      // What unlocks the quests that require this one: done now, done once (log), or unavailable in an optional act.
      const counts = status === "done" || !!reopened || (status === "unavailable" && !!act?.optional) || (type !== "campaign" && !!entry);
      if (counts && !doneUids.has(q.uid)) {
        doneUids.add(q.uid);
        if (status !== "unavailable") for (const s of q.reward.skills ?? []) skills.add(s);
        changed = true;
      }
      views.set(q.uid, v);
    }
    if (!changed) break;
  }
  const all = [...views.values()];
  // A generated quest that left the game (its entity left the map, its task left its source) keeps the xp it won.
  const kept = Object.entries(log).filter(([uid]) => uid.startsWith("_") && !views.has(uid)).reduce((n, [, e]) => n + e.xp, 0);
  const xp = all.reduce((n, v) => n + v.xp, 0) + kept;
  const totalSkills = ctx.game.branches.reduce((n, b) => n + b.skills.length, 0);
  return { views: all, skills, xp, ...levelOf(xp), totalSkills };
}
export type Evaluation = ReturnType<typeof evaluate>;

// ---------------------------------------------------------------- history (pure: each returns a new save)

const iso = (ms: number) => new Date(ms).toISOString();
const incidentId = (q: QuestDef) => q.origin?.ref ?? q.target ?? q.uid;

/** Drops the ticks and answers of a quest's other periods. */
function purge(save: Save, uid: string, keep?: string): Save {
  const drop = (k: string) => k.startsWith(`${uid}@`) && (!keep || !k.startsWith(`${uid}@${keep}/`));
  const ticked = Object.fromEntries(Object.entries(save.ticked ?? {}).filter(([k]) => !drop(k))) as Record<string, true>;
  const answers = Object.fromEntries(Object.entries(save.answers ?? {}).filter(([k]) => !drop(k)));
  return { ...save, ticked, answers };
}

/**
 * Writes into the history what the evaluation shows as accomplished: instant, daily (once per period), personal
 * (capped per day), repair and system (once per incident), and campaign quests (frozen xp) unless
 * `campaign: false`. Opens and closes repair incidents. Pure: returns the new save and the xp gained.
 */
export function record(ctx: Context, ev: Evaluation, opts: { campaign?: boolean } = {}): { save: Save; gained: { uid: string; xp: number }[] } {
  const now = nowOf(ctx), tz = tzOf(ctx), at = iso(now), today = dayOf(now, tz);
  let save: Save = { ...ctx.save, log: { ...(ctx.save.log ?? {}) }, incidents: { ...(ctx.save.incidents ?? {}) } };
  const log = save.log!, incidents = save.incidents!, gained: { uid: string; xp: number }[] = [];
  const gain = (uid: string, xp: number, period?: string) => {
    const e = log[uid];
    log[uid] = { n: (e?.n ?? 0) + 1, xp: (e?.xp ?? 0) + xp, last: at, ...(period ? { period } : {}) };
    gained.push({ uid, xp });
  };
  let personalToday = Object.entries(log).filter(([uid, e]) => e.period === today && (uid.startsWith("_personal.") || ev.views.find(v => v.quest.uid === uid)?.type === "personal"))
    .reduce((n, [, e]) => n + Math.min(e.xp, XP.personal), 0);
  for (const v of ev.views) {
    const uid = v.quest.uid, e = log[uid];
    if (v.status === "unavailable") continue;
    if (v.type === "campaign") { if (opts.campaign !== false && v.status === "done" && !e) gain(uid, v.xp); }
    else if (v.type === "instant") { if (v.status === "done" && !e) gain(uid, Math.max(XP.instantMin, Math.min(XP.instantMax, v.quest.reward.xp))); }
    else if (v.type === "personal") {
      if (v.status === "done" && !e) { const xp = Math.max(0, Math.min(XP.personal, XP.personalPerDay - personalToday)); personalToday += xp; gain(uid, xp, today); }
    } else if (v.type === "daily") {
      if (v.period) save = purge(save, uid, v.period);
      if (v.status === "done" && e?.period !== v.period) gain(uid, v.quest.reward.xp, v.period);
    } else if (v.type === "repair" || v.type === "system") {
      const id = incidentId(v.quest), inc = incidents[id];
      if (v.status !== "done") {
        if (!inc || (inc.doneAt && now - Date.parse(inc.doneAt) > INCIDENT_MERGE_MS)) incidents[id] = { since: at };
      } else if (inc && !inc.doneAt) {
        incidents[id] = { ...inc, doneAt: at };
        gain(uid, v.type === "repair" ? XP.repair : XP.system);
      }
    }
  }
  return { save: { ...save, v: 2, log: { ...log }, incidents }, gained };
}

/** Turns in a repeatable quest whose steps are all done: one more in the history, its ticks of that round purged. */
export function turnIn(ctx: Context, v: QuestView): Save {
  if (v.type !== "repeatable" || !v.ready) return ctx.save;
  const now = nowOf(ctx), e = ctx.save.log?.[v.quest.uid];
  const save = purge(ctx.save, v.quest.uid);
  return { ...save, v: 2, log: { ...(save.log ?? {}), [v.quest.uid]: { n: (e?.n ?? 0) + 1, xp: (e?.xp ?? 0) + Math.min(XP.repeatableMax, v.quest.reward.xp), last: iso(now) } } };
}

/** A save without `v` is read as is; its history is rebuilt for the campaign quests already done. */
export function upgradeSave(ctx: Context): Save {
  if (ctx.save.v === 2) return ctx.save;
  return record(ctx, evaluate(ctx), { campaign: true }).save;
}

// ---------------------------------------------------------------- reading files

/**
 * Brings a game file (0.1, 0.2 or 0.3) to the shape the evaluator reads, in memory, without writing anything. Throws
 * on another schema. A 0.1 file becomes 0.2; a 0.2 or 0.3 file keeps its version, because the version says which
 * rules `checkGame` applies (a 0.2 file has no `human` on its manual steps). Every 0.3 field is optional: a 0.2 file
 * evaluates the same as the same file declared 0.3 (tested on content/branches.json).
 */
export function upgradeGame(g: unknown): Game {
  const o = g as Game;
  if (!o || typeof o !== "object" || !Array.isArray(o.branches)) throw new Error("game: not a game file");
  if (!(GAME_SCHEMAS as readonly unknown[]).includes(o.schema)) throw new Error(`game: unsupported schema ${String(o.schema)}`);
  return {
    ...o, schema: o.schema === "alta.game/0.1" ? "alta.game/0.2" : o.schema, langs: Array.isArray(o.langs) ? o.langs : ["en"],
    branches: o.branches.map(b => ({
      ...b, acts: b.acts ?? [], skills: b.skills ?? [],
      quests: (b.quests ?? []).map(q => ({ ...q, type: q.type ?? "campaign" })),
    })),
  };
}

/** Adds fragments to the branches they name. A fragment for an unknown branch, or a repeated uid, is left out. */
export function mergeFragments(g: Game, fragments: QuestFragment[]): Game {
  const branches = g.branches.map(b => ({ ...b, acts: [...b.acts], skills: [...b.skills], quests: [...b.quests] }));
  const uids = new Set(branches.flatMap(b => b.quests.map(q => q.uid)));
  for (const f of fragments) {
    const b = branches.find(x => x.id === f?.branch);
    if (!b || !(FRAGMENT_SCHEMAS as readonly unknown[]).includes(f.schema)) continue;
    for (const a of f.acts ?? []) if (!b.acts.some(x => x.id === a.id)) b.acts.push(a);
    for (const s of f.skills ?? []) if (!b.skills.some(x => x.id === s.id)) b.skills.push(s);
    for (const q of f.quests ?? []) if (!uids.has(q.uid)) { uids.add(q.uid); b.quests.push({ ...q, type: q.type ?? "campaign" }); }
  }
  return { ...g, branches };
}

// ---------------------------------------------------------------- validation


const machineStep = (s: Step) => { const c = stepProof(s); return !!c && c.type !== "answer"; };




const ID = /^[a-z][a-z0-9-]{0,31}$/;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);

/**
 * The rules of `from` that need no chart (RFC 0003 §4; the chart's own ids, the cover and the order are checked by
 * core/quests/from.ts `fromProblems`, with the charts): `quest.from` (its shape), `quest.from-step` (an own step acts
 * on nothing, an entry for a generated step gives words only, the consent keeps its hint).
 */
function fromShape(q: QuestDef, v: number, p: string[]) {
  const f = q.from as unknown;
  if (v < 0.3) { p.push(`${q.uid}: from needs alta.game/0.3`); return; }
  if (!isObj(f)) { p.push(`${q.uid}: from: an object { "chart": "<id>", "parts": [ … ], … }`); return; }
  for (const k of Object.keys(f)) if (!(FROM_KEYS as readonly string[]).includes(k)) p.push(`${q.uid}: from: unknown key ${k} (${FROM_KEYS.join(", ")})`);
  if (typeof f.chart !== "string" || !/^[a-z][a-z0-9-]{1,40}$/.test(f.chart)) p.push(`${q.uid}: from: chart must be a chart id`);
  for (const k of FROM_LISTS) {
    const l = f[k];
    if (l === undefined) continue;
    if (!Array.isArray(l) || !l.length) { p.push(`${q.uid}: from: ${k} is a list of ids, one at least`); continue; }
    const seen = new Set<unknown>();
    for (const id of l) {
      if (typeof id !== "string" || !ID.test(id)) p.push(`${q.uid}: from: ${k}: ${String(id)} is not an id`);
      else if (seen.has(id)) p.push(`${q.uid}: from: ${k}: ${id} is named twice`);
      seen.add(id);
    }
  }
  if (f.ready !== undefined && f.ready !== true) p.push(`${q.uid}: from: ready is true or absent`);
  if (!FROM_LISTS.some(k => Array.isArray(f[k]) && (f[k] as unknown[]).length) && f.ready !== true) p.push(`${q.uid}: from: names no part, sign-in, need, value or ready`);
  for (const s of Array.isArray(q.steps) ? q.steps : []) {
    const at = `${q.uid}/${String(s?.id)}`;
    if (!isObj(s)) continue;
    if (!isGeneratedStepId(s.id)) {
      // An own step acts on nothing: a check of a moment, a manual step, a link.
      const acts = (["run", "inputs", "choices", "saves"] as const).filter(k => s[k] != null);
      if (acts.length) p.push(`${at}: from: an own step acts on nothing (${acts.join(", ")}): the chart's parts act`);
      continue;
    }
    const extra = Object.keys(s).filter(k => !(FROM_WORDS as readonly string[]).includes(k));
    if (extra.length) p.push(`${at}: from: a generated step takes words only (${FROM_WORDS.slice(1).join(", ")}), not ${extra.join(", ")}`);
    if (s.id === "consent" && s.hint !== undefined) p.push(`${at}: from: the consent keeps its hint (what the chart asks for); give its title only`);
    for (const [k, txt] of [["title", s.title], ["hint", s.hint], ["ask", s.ask]] as const)
      if (txt !== undefined && !(isObj(txt) && typeof txt.en === "string")) p.push(`${at}: from: ${k} is a text with English`);
    for (const k of ["choices", "inputs"] as const) {
      const l = s[k] as unknown;
      if (l === undefined) continue;
      if (!Array.isArray(l)) { p.push(`${at}: from: ${k} is a list of { id, label?, hint? }`); continue; }
      for (const x of l) {
        if (!isObj(x) || typeof x.id !== "string") { p.push(`${at}: from: ${k} is a list of { id, label?, hint? }`); continue; }
        const more = Object.keys(x).filter(y => !(FROM_ITEM_WORDS as readonly string[]).includes(y));
        if (more.length) p.push(`${at}: from: ${k} ${x.id} takes words only (label, hint), not ${more.join(", ")}`);
      }
    }
  }
}

/** Problems of a game file (empty = playable). Covers the rules of 0.1, 0.2 and 0.3, by the version it declares. */
/** `generated`: uids of quests the game generates from a chart (`chartToQuests`): they may write a chart's values. */
export function checkGame(g: Game, o: { generated?: ReadonlySet<string> } = {}): string[] {
  const p: string[] = [];
  if (!(GAME_SCHEMAS as readonly unknown[]).includes(g?.schema)) p.push(`schema must be alta.game/0.1, 0.2 or 0.3`);
  const v = versionOf(g?.schema) || 0.3;
  if (!Array.isArray(g?.branches)) return [...p, "branches missing"];
  const branchIds = new Set<string>(), uids = new Set<string>();
  for (const b of g.branches) {
    if (!b.id || branchIds.has(b.id)) p.push(`branch id missing or repeated: ${b.id}`);
    branchIds.add(b.id);
    if (b.id?.startsWith("_") && !b.generated) p.push(`${b.id}: ids starting with _ are reserved to generated branches`);
    if (b.support) p.push(...checkSupport(b.support).map(x => `${b.id}: ${x}`));
    let dailyXp = 0;
    for (const q of b.quests ?? []) {
      const type = typeOf(q);
      if (!q.uid || uids.has(q.uid)) p.push(`quest uid missing or repeated: ${q.uid}`);
      uids.add(q.uid);
      if (!q.uid?.startsWith(`${b.id}.`)) p.push(`${q.uid}: uid must start with the branch id ${b.id}.`);
      if (!QUEST_TYPES.includes(type)) { p.push(`${q.uid}: unknown type ${type}`); continue; }
      if (!Array.isArray(q.steps)) { p.push(`${q.uid}: steps missing`); continue; }
      if (typeof q.reward?.xp !== "number" || q.reward.xp < 0) p.push(`${q.uid}: reward.xp missing`);
      if ((type === "daily") !== !!q.reset) p.push(`${q.uid}: reset is required for daily quests and only for them`);
      if (q.reset && (!["day", "week"].includes(q.reset.every) || (q.reset.at !== undefined && !/^\d{2}:\d{2}$/.test(q.reset.at))
        || (q.reset.weekday !== undefined && (q.reset.every !== "week" || q.reset.weekday < 1 || q.reset.weekday > 7)))) p.push(`${q.uid}: reset malformed`);
      if (q.repeat && type !== "repeatable") p.push(`${q.uid}: repeat only on repeatable quests`);
      if ((type === "daily" || type === "repeatable") && !q.steps.some(machineStep)) p.push(`${q.uid}: a ${type} quest needs at least one step proven by the machine`);
      if (type === "repeatable" && q.reward.xp > XP.repeatableMax) p.push(`${q.uid}: a repeatable quest gives at most ${XP.repeatableMax} xp`);
      if (type === "instant" && (q.steps.length !== 1 || q.reward.xp < XP.instantMin || q.reward.xp > XP.instantMax)) p.push(`${q.uid}: an instant quest has one step and ${XP.instantMin} to ${XP.instantMax} xp`);
      if ((type === "repair" || type === "personal") && !q.origin) p.push(`${q.uid}: a ${type} quest needs an origin`);
      if (type === "repair" && !q.steps.some(s => s.check?.type === "entity")) p.push(`${q.uid}: a repair quest is proven by an entity check`);
      if (type === "personal" && q.reward.xp > XP.personal) p.push(`${q.uid}: a personal quest gives at most ${XP.personal} xp`);
      if (type === "daily") dailyXp += q.reward.xp;
      if (q.support) p.push(...checkSupport(q.support).map(x => `${q.uid}: ${x}`));
      if (q.from !== undefined) fromShape(q, v, p);
      for (const s of q.steps) {
        // In a quest with `from`, an entry for a generated step gives words only (rule quest.from-step).
        if (q.from !== undefined && isGeneratedStepId(s?.id)) continue;
        checkStep(q, s, p, v, b.support, !!o.generated?.has(q.uid));
        if (g.schema === "alta.game/0.1" && (s.host != null || s.resources != null || (s.choices ?? []).some(c => c.host !== undefined || c.off !== undefined || c.resources !== undefined))) p.push(`${q.uid}/${s.id}: host needs alta.game/0.2`);
      }
    }
    if (dailyXp > XP.dailyPerBranch) p.push(`${b.id}: daily quests give at most ${XP.dailyPerBranch} xp a day (${dailyXp})`);
  }
  return p;
}

/**
 * Problems of a quest fragment against the game it joins (empty = it can be merged). `generated`: the fragment comes
 * from `chartToQuests` (never from a file): its value steps write the chart's release (`saves: "values.<id>"`).
 */
export function checkFragment(f: QuestFragment, g: Game, o: { generated?: boolean } = {}): string[] {
  const p: string[] = [];
  if (!(FRAGMENT_SCHEMAS as readonly unknown[]).includes(f?.schema)) p.push("schema must be alta.quests/0.2 or 0.3");
  if (!g.branches.some(b => b.id === f?.branch)) return [...p, `unknown branch ${f?.branch}`];
  const known = new Set(allQuests(g).map(x => x.q.uid));
  for (const q of f.quests ?? []) if (known.has(q.uid)) p.push(`${q.uid}: already in the game`);
  if (p.length) return p;
  // The fragment's quests are checked by the fragment's own version (a 0.3 pack may join a 0.2 game, and the reverse).
  const merged = { ...mergeFragments(g, [f]), schema: `alta.game/0.${String(f.schema).slice(-1)}` };
  return checkGame(merged, o.generated ? { generated: new Set((f.quests ?? []).map(q => q.uid)) } : {}).filter(x => (f.quests ?? []).some(q => x.startsWith(`${q.uid}:`) || x.startsWith(`${q.uid}/`)) || x.startsWith(`${f.branch}:`));
}

// ---------------------------------------------------------------- helpers

/** The quest to show first: a main quest in progress, else the first open main quest, else any open one. */
export function nextQuest(views: QuestView[]): QuestView | undefined {
  // The campaign leads: a daily or a repeatable never stands in for the next quest while the campaign has one.
  const c = views.filter(v => typeOf(v.quest) === "campaign");
  return c.find(v => v.status === "active" && v.quest.main) ?? c.find(v => v.status === "open" && v.quest.main)
    ?? c.find(v => v.status === "active") ?? c.find(v => v.status === "open")
    ?? views.find(v => v.status === "active") ?? views.find(v => v.status === "open");
}

/** Every distinct check of the game. */
export function allChecks(game: Game): Check[] {
  const seen = new Map<string, Check>();
  for (const { q } of allQuests(game)) for (const s of q.steps) if (s.check) seen.set(checkKey(s.check), s.check);
  return [...seen.values()];
}
/** The checks the server runs (the others are resolved here; item and host are run by both). */
export const serverChecks = (game: Game) => allChecks(game).filter(c => c.type === "item" || c.type === "host" || !RENDERER_CHECKS.has(c.type));


export type { EntityKind };
