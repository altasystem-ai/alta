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

import type { EntityKind, EntityState, WorldState } from "../worldmodel/types";
import { ENTITY_KINDS } from "../worldmodel/types";
import { checkSupport, isHostCond, isPerOSTable, onHost, pick, supports, OSES, REF_HOSTS, REF_HOST_IDS, type Arch, type Host, type HostCond, type OS, type PerOS, type Support } from "../platform/platform";
import { checkResources, mergeResources, missing as missingResources, shortText, SMALLEST_MACHINE, type Resources } from "../platform/resources";
import { EXECUTOR_IDS, executorAccepts, executorInfo, paramKind, paramValues, type ParamSpec } from "../runs/executors";
import { SIGNIN_TOOL_IDS, defaultFlow, signinArgsProblems, type SigninFlow } from "../runs/signin";
import { isRange } from "../charts/semver";
import { ALERT_PROVIDERS } from "../charts/needs";
import { ANSWER_REF, INPUT_ID, INPUT_KINDS, NOT_MAX, TEXT_CAP, isAnswerRef, isInputRef, paramProblems, safePattern, type ArgValue, type Input } from "../runs/inputs";

export type { ArgValue, Input, InputKind } from "../runs/inputs";

export type { OS } from "../platform/platform";
export type Lang = "en" | "fr";
export type Text = Partial<Record<Lang, string>> | null | undefined;

export type QuestType = "campaign" | "daily" | "repeatable" | "instant" | "repair" | "system" | "personal";
export const QUEST_TYPES: readonly QuestType[] = ["campaign", "daily", "repeatable", "instant", "repair", "system", "personal"];

/** Reset of a daily quest: local time, no streak, no penalty. */
export interface Reset { every: "day" | "week"; at?: string /* "HH:MM", default "04:00" */; weekday?: 1 | 2 | 3 | 4 | 5 | 6 | 7 }
/** Repeatable: turned in as often as wanted, with an optional cooldown and cap. */
export interface Repeat { cooldownS?: number; max?: number }
/** Where a quest that is not written in a branch comes from. */
export interface Origin { kind: "item" | "entity" | "probe" | "task"; ref: string; since?: string /* ISO */ }
/** Sending an agent: who goes, with which instructions, towards what on the map. */
export interface MissionSpec {
  agent?: string;            // default: the giver; "daemon" becomes "main" on the server
  brief: Text;               // prefilled instructions
  editable?: boolean;        // default true
  target?: string;           // entity id the orb goes to; default QuestDef.target, else the edge of the world
}
/** An executor of the closed list and its arguments: literals, or (0.3) `{ input }` and `{ answer }` references. */
export interface RunSpec { do: string; args?: Record<string, ArgValue> }

export interface Check { type: string; [k: string]: unknown }
// 0.1 types: config, file, answer, skill, automation, service, script, identity, module.
// 0.2 types: entity {id, state[]}, world {kind, state[], min?, max?}, mission {}, item {id}, task {id}, bin,
// signin {tool} (or {mind}), model {mind}, seen {key}.
// 0.3 types: bin {name}, permission {name}, channel {id, state?}, account {service, scope?}, backup {maxAgeHours?,
// restoreTested?}, host {mode}, part {id} (a part of the Alta install is applied), fresh {} (the fresh start's marker:
// a previous install was set aside, or the install's clean-start note; engine/STEPS.md §7).
// Agent Charts: agent {id}, chart {id, version? | value? | need?}, service {id} (next to {url}), automation {key, ranWithinHours?}.
// Runtimes (alta-runtime §4): runtime {id, state?: installed | alive}.
// Voice (alta-runtime §4): transcription {local: true} (the bound runtime transcribes voice notes on this machine).
// Telling (alta-chart §13, RFC 0004 §5h): alert {provider} (the owner's alert channel file names that provider).
// Memory: embeddings {provider} (the embeddings model the memory indexes with is on this machine; not the mind).

/** Why a step stays with the player (0.3, required on a manual step). */
export const HUMAN_REASONS = ["speak", "approve", "device", "external", "judge", "before"] as const;
export type HumanReason = (typeof HUMAN_REASONS)[number];
/** Permissions of the runtime's app on this Mac a `permission` check reads. */
export const PERMISSIONS = ["microphone", "speech", "accessibility", "screen", "notifications", "camera", "location"] as const;
/** Accounts an `account` check reads, and the scopes it can ask for. */
export const ACCOUNT_SCOPES: Readonly<Record<string, readonly string[]>> = { google: ["gmail", "calendar"] };
export const CHANNEL_STATES = ["configured", "paired"] as const;
/** A program name of a `bin` check (found by the server's lib/bins.mjs). */
export const BIN_NAME = /^[a-z0-9][a-z0-9._+-]{0,63}$/;
/** The parts of the Alta install a `part` check reads (engine/STEPS.md; the executors' ALTA_PARTS). */
export const INSTALL_PARTS = ["machine", "mind", "memory", "agents", "map", "modules"] as const;
/**
 * The inputs a part of the Alta install is applied with, that its marker keeps (engine/STEPS.md §4): `alta-step
 * --model` and `--channel`. A `part` check may name them (`inputs`): it passes only when the part was applied with them.
 */
export const PART_INPUTS = ["model", "channel"] as const;
const CHANNEL_ID = /^[a-z][a-z0-9-]{1,31}$/;

/** The minds a Daemon can think with, as checks and executors name them. */
export const MINDS = ["claude", "codex", "local"] as const;
export type Mind = (typeof MINDS)[number];
/** The providers an `embeddings` check names: the providers of the need kind `embeddings` (core/charts/needs.ts,
 *  tested equal). `EMBEDDINGS_MODELS`: the model of the local one, the model the memory part pulls and indexes with
 *  (engine/scripts/install/alta-bootstrap `OLLAMA_EMBED`, tested equal); a cloud provider's model is the memory's own. */
export const EMBEDDINGS_PROVIDERS = ["ollama", "openai", "voyage"] as const;
export const EMBEDDINGS_MODELS: Readonly<Partial<Record<(typeof EMBEDDINGS_PROVIDERS)[number], string>>> = { ollama: "qwen3-embedding:0.6b" };
/** Minds signed in through their own command line tool (`signin` check, `llm.signin` executor). */
export const SIGNIN_MINDS: readonly Mind[] = ["claude", "codex"];
/**
 * Every check type a step may name: the core's own (answer, entity, world, mission, seen, item, host) and the server's
 * table (server/checks/index.mjs, tested equal), plus `probe` (the system's measures) and `script` (bridged to
 * another type). An unknown type would never be proven: `checkGame` refuses it (rule `check.type`).
 */
export const CHECK_TYPE_IDS = [
  "answer", "entity", "world", "mission", "seen", "item", "host",
  "identity", "module", "automation", "config", "file", "skill", "service", "task", "signin", "model",
  "bin", "permission", "channel", "account", "backup", "part", "fresh", "probe", "script",
  // Agent Charts (docs/standards/alta-chart-0.1.md §19): an agent is in the runtime's list; a chart is installed; a
  // need of a chart is met (its bound provider's own proof); a runtime is installed or alive (alta-runtime §4).
  "agent", "chart", "need", "runtime",
  // Voice notes are transcribed on this machine by the bound runtime (alta-runtime §4).
  "transcription",
  // The owner's alert channel is set, to a provider (alta-chart §13, "Telling").
  "alert",
  // Every check of a list passes (one list, never nested): declared by an author, and what the game builds for the step
  // of a chart's part (its first proof and those that name a need).
  "all",
  // The embeddings model the memory indexes with is on this machine (server/checks/embeddings.mjs).
  "embeddings",
] as const;

/** A scene key of `seen`: "trailer" (the trailer of any world), or a key the game saves ("intro:core.wake"). */
export const SEEN_KEY = /^(trailer|[a-z]{1,16}:[a-z0-9.\-_]{1,80})$/;
/**
 * A `seen` key that names a scene the player watches or skips ("trailer", "trailer:<world>", "intro:<uid>",
 * "outro:<uid>", "scene:<id>"). Any other key ("heard:…", "played:…", "read:…", "ran:…", "asked:…", "tour:…") is
 * marked by the game itself when the step's own action succeeded: its run, its message to the agent, or the guide's
 * stop that visits it.
 */
export const isSceneKey = (key: string) => key === "trailer" || /^(trailer|intro|outro|scene):/.test(key);

/** One answer of a choice step (0.2 adds host, off, resources, hint, recommended; none of them changes the evaluation). */
export interface Choice {
  id: string; label: Text;
  /** Shown only there. */
  host?: HostCond;
  /** Shown there but cannot be picked, with the reason said to the player. */
  off?: { host: HostCond; why: Text };
  /**
   * What it needs of the machine (core/platform/resources.ts): greyed where the server measured less, with the reason
   * that names what is missing. A resource not measured is never refused. `off` comes first when both hold.
   */
  resources?: Resources;
  /** One sentence under the label: what this choice promises. */
  hint?: Text;
  /** Shown with a "Recommended" tag. */
  recommended?: boolean;
}

export interface Step {
  id: string;
  /** The kinds of the standard, or a kind drawn by a client feature (registerStepKind); unknown, it renders as "action". */
  kind: "manual" | "choice" | "check" | "action" | "command" | "link" | "mission" | (string & {});
  title: Text;
  hint?: Text;
  /** 0.3: the verb on the button that does the step's `run`, one to three words; before the executor's own. */
  cta?: Text;
  /** 0.3: the one sentence under the step's title in a brief view (what it does for the player); before the executor's. */
  lead?: Text;
  os?: OS[] | null;
  arch?: Arch[] | null;
  /** Where this step exists (0.2): hidden elsewhere, like a step of another system. */
  host?: HostCond | null;
  optional?: boolean;
  check?: Check | null;
  choices?: Choice[] | null;
  saves?: string | null;
  cmd?: PerOS<string> | null;
  open?: PerOS<string> | null;
  ask?: Text;
  when?: { answer: string; equals: string } | null;
  agent?: string | null;
  mission?: MissionSpec | null;
  /** An action of the closed list of executors; never run without a plan card (unless it changes nothing). */
  run?: PerOS<RunSpec> | null;
  /** 0.3: what the step asks the player before its `run` (a form in the plan card). */
  inputs?: Input[] | null;
  /**
   * What it needs of the machine, with those of the executor it runs (core/platform/resources.ts): where the server
   * measured less, the step says what is missing instead of its "Do it". Never hides it, never proves it.
   */
  resources?: Resources | null;
  /** 0.3: why only the player can do this step. Required on a manual step. */
  human?: HumanReason | null;
  /** 0.3: the id of another step of the same quest whose proof proves this one too. */
  provenBy?: string | null;
  /**
   * 0.3, set by the game on a step generated from a chart only (RFC 0003 §4, §6): the selector it comes with
   * (`consent`, `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`, `ready`). A `from` and a guide's `only` read it.
   */
  selector?: string | null;
  /**
   * 0.3, set by the game on a generated choice step only (today the step `options` of a chart with `suggests`): the
   * answer is a list of choice ids, any number of them, zero included. A file never writes it (rule `step.many`).
   */
  many?: true | null;
}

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
  /** 0.3: its action steps come from a chart's generated install steps (RFC 0003 §4, core/charts/quests.ts renderFrom). */
  from?: QuestFrom;
  /**
   * Set by the renderer (core/quests/from.ts expandFrom), never in a file: the chart of `from` cannot be installed
   * here (a condition reason and one line); the quest is shown with it, never done.
   */
  fromBlocked?: { reason: string; detail: string };
}

/**
 * What a quest renders of a chart (RFC 0003 §4): the chart's id, and the parts, sign-ins (the chart's own `signins`),
 * needs and values it names, `ready: true` for the chart's ready proofs, and `options: true` for the step `options` of
 * a chart with `suggests`. Each comes with its generated steps.
 */
export interface QuestFrom { chart: string; parts?: string[]; signins?: string[]; needs?: string[]; values?: string[]; ready?: true; options?: true }
export const FROM_KEYS = ["chart", "parts", "signins", "needs", "values", "ready", "options"] as const;
const FROM_LISTS = ["parts", "signins", "needs", "values"] as const;

/**
 * Is this a step id a chart generates (RFC 0003 §2): `consent`, `requires-<chart>`, `need-<id>`, `value-<id>`,
 * `signin-<id>` (and `signin-need-…`), `part-<id>` (and `part-bind-need-<id>`, `part-main`), `ready-<n>`, `options`? In a
 * quest with `from`, such an entry of `steps` gives words to the generated step; any other entry is an own step.
 */
export const isGeneratedStepId = (id: unknown): boolean => typeof id === "string" && /^(consent|options|ready-[1-9][0-9]*|(requires|need|value|signin|part)-[a-z0-9][a-z0-9-]*)$/.test(id);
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

/** Result of one check, as the server returns it. Never carries a value read from the machine. */
export interface CheckResult {
  status: "pass" | "fail" | "unverifiable"; detail: string;
  /** Why it fails, as a word the game can say to the player in their language ("not-installed": the program is missing). */
  reason?: "not-installed";
}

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
/** Checks resolved by the core from what the client holds; the server never runs them. */
export const CORE_CHECKS = new Set(["answer", "entity", "world", "mission", "item", "seen", "host"]);
const HEALTHY: EntityState[] = ["running", "ok"];

export const t = (x: Text, lang: Lang): string => (x && (x[lang] ?? x.en)) || "";
export const typeOf = (q: QuestDef): QuestType => q.type ?? "campaign";

/** A stable key for a check: the same check in two steps is run once. */
export function checkKey(c: Check): string {
  return JSON.stringify(Object.keys(c).sort().reduce((o, k) => ({ ...o, [k]: c[k] }), {} as Record<string, unknown>));
}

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

/** The choices of a step on this host: those it shows, each with the reason it cannot be picked here (`off`). */
export function choicesFor(s: Step, host: Host | undefined): { choice: Choice; off?: Text }[] {
  return (s.choices ?? []).filter(c => onHost(c.host, host)).map(c => {
    if (c.off && onHost(c.off.host, host)) return { choice: c, off: c.off.why };
    const short = missingResources(c.resources, host);
    return short.length ? { choice: c, off: shortText(short) } : { choice: c };
  });
}

/** What a step needs of the machine: its own `resources` and those of the executor it runs on this system. */
export function stepResources(s: Step, os: OS): Resources | undefined {
  const run = s.run ? pick(s.run, os) : undefined;
  return mergeResources(s.resources, run ? executorInfo(run.do)?.resources : undefined);
}

function visible(s: Step, ctx: Context): boolean {
  if (!shown(s, ctx)) return false;
  if (s.when) return (ctx.save.answers ?? {})[s.when.answer] === s.when.equals;
  return true;
}

/** `chart { id, value }`, `chart { id, need }` or `chart { id, options }`: an answer of a chart's install, kept in its release. */
const answerOfRelease = (c: Check) => c.type === "chart" && ((c as { value?: unknown }).value !== undefined || (c as { need?: unknown }).need !== undefined || (c as { options?: unknown }).options !== undefined);

function stepStatus(q: QuestDef, s: Step, ctx: Context, period?: string): StepView {
  const key = stepKey(q, s, period);
  const ticked = !!ctx.save.ticked?.[key];
  const answer = (ctx.save.answers ?? {})[answerKey(q, s, period)];
  // A choice a chart generates (its consent, a need step, a value step: RFC 0003 §7) is proven by its check, which reads
  // the release: the answer is kept there, never in the save. Until it passes, the step is to answer (open).
  if (s.kind === "choice" && s.check && !CORE_CHECKS.has(s.check.type)) {
    const r = ctx.checks[checkKey(s.check)];
    return { step: s, key, status: r?.status === "pass" ? "done" : "open", ...(r ? { check: r } : {}) };
  }
  if (s.kind === "choice") return { step: s, key, status: answer ? "done" : "open", answer };
  if (s.check?.type === "answer") {
    const a = (ctx.save.answers ?? {})[String(s.check.key)];
    return { step: s, key, status: a ? "done" : "open", check: a ? { status: "pass", detail: "answered in the game" } : undefined };
  }
  const check = s.check ?? (s.kind === "mission" ? { type: "mission" } : null);
  // An item check is the core's when the client knows the installed items, else the server's (checks/item.mjs, S1);
  // a host check is the core's when the host is described, else the server's (checks/host.mjs).
  if (check && CORE_CHECKS.has(check.type) && !(check.type === "item" && !ctx.items) && !(check.type === "host" && !ctx.host)) {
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
    if (v.status === "done" && (st.check || st.kind === "mission")) return true;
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

/**
 * The step kinds of the standard. A file an author writes uses one of these (`alta lint`, rule `step.kind`); the game
 * itself may also draw a kind a client feature registers (registerStepKind), so checkGame only checks the format.
 */
export const STEP_KINDS = ["manual", "choice", "check", "action", "command", "link", "mission"] as const;

const machineStep = (s: Step) => s.kind === "mission" || (!!s.check && s.check.type !== "answer");

function checkStep(q: QuestDef, s: Step, p: string[], v = 0.3, branchSupport?: Support, generated = false) {
  const at = `${q.uid}/${s.id}`;
  if (!s.id || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(s.id)) p.push(`${at}: step id malformed`);
  if (typeof s.kind !== "string" || !/^[a-z][a-z0-9-]{1,31}$/.test(s.kind)) p.push(`${at}: kind malformed ${String(s.kind)}`);
  if (s.kind === "mission" && !s.mission?.brief) p.push(`${at}: a mission step needs mission.brief`);
  if (s.mission && s.kind !== "mission") p.push(`${at}: mission only on a mission step`);
  if (s.os && s.os.some(o => !OSES.includes(o))) p.push(`${at}: unknown os`);
  if (s.host != null && !isHostCond(s.host)) p.push(`${at}: unknown host ${String(s.host)}`);
  // `saves: "values.<id>"` writes a value of a chart's release: only a step generated from a chart has it (RFC 0003).
  if (!generated && typeof s.saves === "string" && s.saves.startsWith("values.")) p.push(`${at}: saves values.<id> is only on a step generated from a chart; an answer of the game is answers.<key>`);
  // `selector` says what a generated step comes with: the game sets it, never a file (RFC 0003 §6).
  if (!generated && s.selector != null) p.push(`${at}: selector is only on a step generated from a chart; remove it (a guide's only names the step or a selector)`);
  // `many` takes a list of choices on a step the game generates (the step `options`), never on a step of a file.
  if (!generated && s.many != null) p.push(`${at}: many is only on a step generated from a chart; remove it (a quest offers charts with from.options)`);
  if (generated && s.many != null && (s.many !== true || s.kind !== "choice")) p.push(`${at}: many is true, on a choice step only`);
  if (s.resources != null) for (const x of checkResources(s.resources)) p.push(`${at}: ${x}`);
  for (const c of s.choices ?? []) {
    if (c.host !== undefined && !isHostCond(c.host)) p.push(`${at}: choice ${c.id}: unknown host ${String(c.host)}`);
    if (c.off !== undefined) {
      if (!c.off || !isHostCond(c.off.host)) p.push(`${at}: choice ${c.id}: off.host unknown`);
      if (!c.off?.why?.en || !c.off?.why?.fr) p.push(`${at}: choice ${c.id}: off.why needs en and fr`);
    }
    if (c.resources !== undefined) for (const x of checkResources(c.resources)) p.push(`${at}: choice ${c.id}: ${x}`);
    if (c.recommended !== undefined && typeof c.recommended !== "boolean") p.push(`${at}: choice ${c.id}: recommended must be true or false`);
  }
  if (s.kind === "choice" && s.choices?.length) {
    // Every reference host and, when a choice needs resources, each of them as the smallest machine (one core, 1 GB of
    // memory, no free disk, no GPU). A problem the small machine shares with its reference host is said once.
    const small = s.choices.some(c => c.resources);
    const hosts = REF_HOST_IDS.flatMap(id => [[id, id, REF_HOSTS[id]], ...(small ? [[id, `${id} as the smallest machine`, { ...REF_HOSTS[id], machine: SMALLEST_MACHINE }]] : [])] as [string, string, Host][]);
    const said = new Set<string>();
    const say = (k: string, msg: string) => { if (!said.has(k)) { said.add(k); p.push(msg); } };
    for (const [base, id, h] of hosts) {
      if (!onHost(s.host, h)) continue;
      const cs = choicesFor(s, h);
      if (!cs.some(c => !c.off)) say(`none:${base}`, `${at}: no choice can be picked ${id}`);
      for (const c of cs) if (c.off && c.choice.recommended) say(`off:${base}:${c.choice.id}`, `${at}: choice ${c.choice.id}: recommended but off ${id}`);
      // One "Recommended" per choice: two would leave the player where they started.
      const rec = cs.filter(c => c.choice.recommended);
      if (rec.length > 1) say(`rec:${base}`, `${at}: choice ${rec[1].choice.id}: recommended twice on ${id} (${rec.map(c => c.choice.id).join(", ")})`);
    }
  }
  if (s.check != null) p.push(...checkProblems(at, s.check));
  const opens = s.open == null ? [] : isPerOSTable(s.open) ? Object.values(s.open) : [s.open];
  for (const o of opens) if (typeof o !== "string" || !o.startsWith("https://")) p.push(`${at}: open must be an https:// address`);
  if (s.run != null) {
    const rows: [string, RunSpec | undefined][] = isPerOSTable(s.run) ? Object.entries(s.run) as [string, RunSpec][] : [["*", s.run as RunSpec]];
    for (const [os, r] of rows) {
      if (!r || !EXECUTOR_IDS.includes(r.do)) p.push(`${at}: run.do ${String(r?.do)} is not an executor`);
      else if (os !== "*" && !executorAccepts(r.do, os as OS)) p.push(`${at}: executor ${r.do} does not run on ${os}`);
      else for (const x of paramProblems(r.do, r.args)) p.push(`${at}: run.args of ${r.do}: ${x}`);
      if (r?.do === "signin.cli") signinStep(at, s, r, p);
      if (r && EXECUTOR_IDS.includes(r.do) && s.kind === "manual" && executorInfo(r.do)?.card !== "none") p.push(`${at}: a manual step only runs a helper that changes nothing (${r.do} shows a plan card)`);
    }
  }
  checkV3(q, s, v, p, generated);
  // The per-OS tables of a step (cmd, open, run) are checked against the support that applies: the quest's, else its
  // branch's. With neither, the step's own tables say where it plays, so they must name the same systems.
  const tables = ([["cmd", s.cmd], ["open", s.open], ["run", s.run]] as const).filter(([, t]) => isPerOSTable(t));
  const support = q.support ?? branchSupport;
  if (support) for (const [name, t] of tables) p.push(...checkSupport(support, { [`${at}.${name}`]: t }).filter(x => x.startsWith(`${at}.`)));
  else if (tables.length > 1) {
    const systems = new Set(tables.flatMap(([, t]) => Object.keys(t as object)));
    for (const [name, t] of tables) for (const os of systems) if (!(os in (t as object))) p.push(`${at}.${name}: missing ${os}`);
  }
}

/**
 * Problems of one check against the closed list of check types and the fields each type takes (rule `check.*`).
 * Used by quest steps and by the proofs of a chart (core/charts/chart.ts).
 */
export function checkProblems(at: string, c: Check): string[] {
  const p: string[] = [];
  if (!c || typeof c !== "object") return [`${at}: a check needs a type`];
  if ((typeof c.type !== "string" || !(CHECK_TYPE_IDS as readonly string[]).includes(c.type))) p.push(`${at}: ${typeof c.type === "string" ? `unknown check type ${c.type}` : "a check needs a type"}`);
  if (c.type === "entity" && (typeof c.id !== "string" || !Array.isArray(c.state))) p.push(`${at}: entity check needs id and state[]`);
  if (c.type === "world" && !(ENTITY_KINDS as readonly string[]).includes(String(c.kind))) p.push(`${at}: world check needs a known kind`);
  if (c.type === "signin") {
    const byTool = c.tool !== undefined, byMind = c.mind !== undefined;
    if (byTool === byMind || (byTool && !SIGNIN_TOOL_IDS.includes(String(c.tool))) || (byMind && !(SIGNIN_MINDS as readonly unknown[]).includes(c.mind))) {
      p.push(`${at}: signin check needs tool ${SIGNIN_TOOL_IDS.join(", ")} (or mind ${SIGNIN_MINDS.join(" or ")}), one of them`);
    }
  }
  if (c.type === "model" && !(MINDS as readonly unknown[]).includes(c.mind)) p.push(`${at}: model check needs mind ${MINDS.join(", ")}`);
  if (c.type === "seen" && !SEEN_KEY.test(String(c.key ?? ""))) p.push(`${at}: seen check needs a scene key`);
  if (c.type === "bin" && !BIN_NAME.test(String(c.name ?? ""))) p.push(`${at}: bin check needs a program name`);
  if (c.type === "permission" && !(PERMISSIONS as readonly unknown[]).includes(c.name)) p.push(`${at}: permission check needs name ${PERMISSIONS.join(", ")}`);
  if (c.type === "channel" && (!CHANNEL_ID.test(String(c.id ?? "")) || (c.state !== undefined && !(CHANNEL_STATES as readonly unknown[]).includes(c.state)))) p.push(`${at}: channel check needs an id and a state of ${CHANNEL_STATES.join(", ")}`);
  if (c.type === "account") {
    const scopes = ACCOUNT_SCOPES[String(c.service)];
    if (!scopes || (c.scope !== undefined && !scopes.includes(String(c.scope)))) p.push(`${at}: account check needs service ${Object.keys(ACCOUNT_SCOPES).join(", ")} and a scope it has`);
  }
  if (c.type === "backup" && ((c.maxAgeHours !== undefined && !(typeof c.maxAgeHours === "number" && c.maxAgeHours > 0 && c.maxAgeHours <= 24 * 366))
    || (c.restoreTested !== undefined && c.restoreTested !== true))) p.push(`${at}: backup check takes maxAgeHours (hours, more than 0) and restoreTested (true)`);
  if (c.type === "host" && c.mode !== "local" && c.mode !== "hosted") p.push(`${at}: host check needs mode local or hosted`);
  if (c.type === "part" && !(INSTALL_PARTS as readonly unknown[]).includes(c.id)) p.push(`${at}: part check needs id ${INSTALL_PARTS.join(", ")}`);
  if (c.type === "part" && c.inputs !== undefined) {
    const ins = c.inputs as unknown;
    const ok = !!ins && typeof ins === "object" && !Array.isArray(ins) && Object.keys(ins).length > 0
      && Object.entries(ins as Record<string, unknown>).every(([k, v]) => (PART_INPUTS as readonly string[]).includes(k) && typeof v === "string" && /^(need:)?[a-z][a-z0-9-]{0,31}$/.test(v));
    if (!ok) p.push(`${at}: part check takes inputs { ${PART_INPUTS.join(" | ")}: a word or "need:<id>" }, at least one`);
  }
  if (c.type === "agent" && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.id ?? ""))) p.push(`${at}: agent check needs an agent id`);
  if (c.type === "chart" && (!/^[a-z][a-z0-9-]{1,40}$/.test(String(c.id ?? "")) || (c.version !== undefined && !isRange(String(c.version))))) p.push(`${at}: chart check needs a chart id, and a version range when given`);
  // chart { id, value }, chart { id, need } or chart { id, options: true }: an answer of the install is in the release
  // record (RFC 0003 §7; the answer of the step options).
  const answers = [c.value, c.need, c.options].filter(x => x !== undefined).length;
  if (c.type === "chart" && (answers > 1
    || (c.value !== undefined && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.value))) || (c.need !== undefined && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.need)))
    || (c.options !== undefined && c.options !== true)
    || (answers > 0 && c.version !== undefined))) p.push(`${at}: chart check takes value or need (an id of the chart) or options: true, one of them, and no version with it`);
  if (c.type === "need" && (!/^[a-z][a-z0-9-]{0,31}$/.test(String(c.id ?? "")) || (c.chart !== undefined && !/^[a-z][a-z0-9-]{1,40}$/.test(String(c.chart))))) p.push(`${at}: need check needs the id of a need of the chart (and the chart id when it is not the chart's own proof)`);
  if (c.type === "runtime" && (!/^[a-z][a-z0-9-]{1,31}$/.test(String(c.id ?? "")) || (c.state !== undefined && c.state !== "installed" && c.state !== "alive"))) p.push(`${at}: runtime check needs a runtime id, and a state installed or alive when given`);
  if (c.type === "embeddings" && !(EMBEDDINGS_PROVIDERS as readonly unknown[]).includes(c.provider)) p.push(`${at}: embeddings check needs provider ${EMBEDDINGS_PROVIDERS.join(", ")}`);
  if (c.type === "transcription" && c.local !== true) p.push(`${at}: transcription check needs local: true (the only form today)`);
  if (c.type === "alert" && c.provider !== undefined && !ALERT_PROVIDERS.includes(String(c.provider))) p.push(`${at}: an alert check's provider is one the guard can alert on (${ALERT_PROVIDERS.join(", ")}), or absent (any)`);
  if (c.type === "service" && (c.url === undefined) === (c.id === undefined)) p.push(`${at}: service check needs url or id, one of them`);
  if (c.type === "service" && c.id !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(String(c.id))) p.push(`${at}: service check needs a service id`);
  if (c.type === "all") {
    const of = (c as { of?: unknown }).of;
    if (!Array.isArray(of) || of.length < 1 || of.length > 16) p.push(`${at}: all check needs of: 1 to 16 checks`);
    else of.forEach((k, i) => {
      const t = (k as Check | null)?.type;
      if (t === "all") p.push(`${at}: all check holds no all in of (of[${i}]): list its checks in the one list`);
      else if (CORE_CHECKS.has(String(t))) p.push(`${at}: all check holds checks the server reads, not ${String(t)} (of[${i}])`);
      else p.push(...checkProblems(`${at}.of[${i}]`, k as Check));
    });
  }
  if (c.type === "automation" && c.ranWithinHours !== undefined && !(typeof c.ranWithinHours === "number" && c.ranWithinHours > 0 && c.ranWithinHours <= 24 * 366)) p.push(`${at}: automation check takes ranWithinHours (hours, more than 0)`);
  return p;
}

/**
 * A `signin.cli` step against the closed table of sign-in tools (core/runs/signin.ts): its tool offers the flow, its
 * hosts are the tool's own, the `secret` flow takes its token from a secret input (and only it does), and the step is
 * proven by `signin` with the same tool. Literal arguments only (a value from an input is checked when it is planned).
 */
function signinStep(at: string, s: Step, r: RunSpec, p: string[]) {
  const a = r.args ?? {};
  const lit = Object.fromEntries(Object.entries(a).filter(([k, v]) => k !== "token" && (typeof v === "string" || typeof v === "number" || typeof v === "boolean")));
  if (typeof lit.tool !== "string" || !SIGNIN_TOOL_IDS.includes(lit.tool)) return;
  for (const x of signinArgsProblems(lit)) p.push(`${at}: signin.cli ${x}`);
  const flow = (typeof lit.flow === "string" ? lit.flow : defaultFlow(lit.tool)) as SigninFlow;
  const token = a.token as { input?: string } | undefined;
  const secretInput = token && typeof token === "object" && typeof token.input === "string" && (s.inputs ?? []).some(i => i.id === token.input && i.kind === "secret");
  if (flow === "secret" && !secretInput) p.push(`${at}: signin.cli token: the secret flow needs "token": { "input": "<id> of a secret input" }`);
  if (flow !== "secret" && token !== undefined) p.push(`${at}: signin.cli token: only the secret flow takes a token`);
  const k = s.check;
  if (!k || k.type !== "signin" || (k.tool ?? k.mind) !== lit.tool) p.push(`${at}: signin.cli proof: the step needs "check": { "type": "signin", "tool": "${lit.tool}" }`);
}

/** Does an input fit an executor's parameter? A secret only meets a secret; a closed list takes a choice inside it. */
function inputFits(i: Input, spec: ParamSpec): boolean {
  const pk = paramKind(spec), vs = paramValues(spec);
  if (pk === "secret" || i.kind === "secret") return pk === "secret" && i.kind === "secret";
  if (vs) return i.kind === "choice" && !!i.choices?.length && i.choices.every(c => vs.includes(c.id));
  return pk === i.kind || (pk === "text" && (i.kind === "choice" || i.kind === "email" || i.kind === "path"));
}

function defaultFits(i: Input): boolean {
  const d = (i as { default?: unknown }).default;
  if (d === undefined) return true;
  if (i.kind === "number") return typeof d === "number" && Number.isFinite(d);
  if (i.kind === "boolean") return typeof d === "boolean";
  if (i.kind === "choice") return typeof d === "string" && !!i.choices?.some(c => c.id === d);
  return typeof d === "string";
}

/** The longest `cta` (a button) and `lead` (one sentence), in characters, in every language. */
export const CTA_MAX = 32, LEAD_MAX = 200;

/** The rules of alta.game/0.3: inputs, references in run.args, human, provenBy, cta and lead. `v` is the version the file declares. */
function checkV3(q: QuestDef, s: Step, v: number, p: string[], generated = false) {
  const at = `${q.uid}/${s.id}`;
  const rows: RunSpec[] = s.run == null ? [] : isPerOSTable(s.run) ? Object.values(s.run).filter(Boolean) as RunSpec[] : [s.run as RunSpec];
  const refs = rows.some(r => Object.values(r?.args ?? {}).some(a => a !== null && typeof a === "object"));
  if (v < 0.3) {
    for (const [f, has] of [["inputs", s.inputs != null], ["human", s.human != null], ["provenBy", s.provenBy != null], ["cta", s.cta != null], ["lead", s.lead != null], ["a reference in run.args", refs]] as const)
      if (has) p.push(`${at}: ${f} needs alta.game/0.3`);
    return;
  }
  // The words of a brief view: a verb short enough for a button, one sentence; only for a step that acts.
  for (const [f, v, max] of [["cta", s.cta, CTA_MAX], ["lead", s.lead, LEAD_MAX]] as const) {
    if (v == null) continue;
    const texts = typeof v === "string" ? [v] : Object.values(v as Record<string, unknown>);
    if (!texts.length || texts.some(x => typeof x !== "string" || !x.trim() || x.length > max)) p.push(`${at}: ${f} is a text of 1 to ${max} characters in each language`);
  }
  if (s.cta != null && s.run == null) p.push(`${at}: cta names the button of a run: the step has no run`);
  // Why a step stays with the player.
  if (s.human != null && !(HUMAN_REASONS as readonly unknown[]).includes(s.human)) p.push(`${at}: human must be one of ${HUMAN_REASONS.join(", ")}`);
  if (s.kind === "manual" && s.human == null) p.push(`${at}: a manual step says why only the player can do it (human)`);
  // Proven by another step: it exists, the chain ends on a proof, never a loop.
  if (s.provenBy != null) {
    const seen = new Set([s.id]);
    let id: string | null | undefined = s.provenBy, problem = "";
    while (id != null) {
      const t = q.steps.find(x => x.id === id);
      if (!t) { problem = `provenBy ${id} is not a step of this quest`; break; }
      if (seen.has(id)) { problem = `provenBy ${s.provenBy} makes a loop`; break; }
      seen.add(id);
      if (t.check || t.kind === "mission") break;
      if (t.provenBy == null) { problem = `provenBy ${id} has no proof of its own`; break; }
      id = t.provenBy;
    }
    if (problem) p.push(`${at}: ${problem}`);
    if (s.check) p.push(`${at}: provenBy is for a step without a check of its own`);
  }
  // Inputs.
  if (s.inputs != null && !Array.isArray(s.inputs)) { p.push(`${at}: inputs must be a list`); return; }
  const inputs = s.inputs ?? [];
  // A value step a chart generates (`value-<id>`) asks its one field with no run: the answer goes to the release.
  const toRelease = (i: Input | undefined) => generated && typeof (i as { saves?: unknown } | undefined)?.saves === "string" && String((i as { saves?: unknown }).saves).startsWith("values.");
  if (inputs.length && !rows.length && !inputs.every(toRelease)) p.push(`${at}: inputs need a run to feed`);
  const ids = new Set<string>();
  for (const i of inputs) {
    const id = String(i?.id);
    if (!i || typeof i !== "object" || !INPUT_ID.test(id)) { p.push(`${at}: input ${id}: id malformed`); continue; }
    if (ids.has(id)) p.push(`${at}: input ${id}: id repeated`);
    ids.add(id);
    if (!i.label || typeof i.label !== "object" || !i.label.en) p.push(`${at}: input ${id}: label needs en`);
    if (!(INPUT_KINDS as readonly unknown[]).includes(i.kind)) { p.push(`${at}: input ${id}: unknown kind ${String(i.kind)}`); continue; }
    if (i.required !== undefined && typeof i.required !== "boolean") p.push(`${at}: input ${id}: required must be true or false`);
    const o = i as unknown as Record<string, unknown>;
    if (i.kind === "secret") {
      const extra = ["default", "from", "saves", "pattern", "choices", "must", "max", "min", "not"].filter(k => o[k] !== undefined);
      if (extra.length) p.push(`${at}: input ${id}: a secret has no ${extra.join(", ")} (it is never prefilled, kept or shown)`);
      continue;
    }
    if (o.choices !== undefined && i.kind !== "choice") p.push(`${at}: input ${id}: choices only on a choice input`);
    if (i.kind === "choice" && (!Array.isArray(i.choices) || !i.choices.length || i.choices.some(c => !c?.id))) p.push(`${at}: input ${id}: a choice input needs choices`);
    if (o.must !== undefined && (i.kind !== "path" || !["exist", "dir", "file"].includes(String(o.must)))) p.push(`${at}: input ${id}: must is exist, dir or file, on a path input`);
    if (o.pattern !== undefined && (i.kind !== "text" || !safePattern(String(o.pattern)))) p.push(`${at}: input ${id}: pattern is an anchored expression (^…$, 200 characters at most) on a text input`);
    if (o.not !== undefined) {
      const n = o.not as { values?: unknown; why?: { en?: unknown } } | null;
      if (i.kind !== "text") p.push(`${at}: input ${id}: not only on a text input`);
      else if (!n || typeof n !== "object" || !Array.isArray(n.values) || !n.values.length || n.values.length > NOT_MAX || n.values.some(x => typeof x !== "string" || !x || x.length > TEXT_CAP))
        p.push(`${at}: input ${id}: not.values is a list of 1 to ${NOT_MAX} texts`);
      else if (!n.why || typeof n.why !== "object" || typeof n.why.en !== "string" || !n.why.en) p.push(`${at}: input ${id}: not.why needs en`);
    }
    if ((o.min !== undefined || o.max !== undefined) && i.kind !== "text" && i.kind !== "number") p.push(`${at}: input ${id}: min and max only on a text or number input`);
    for (const k of ["min", "max"] as const) if (o[k] !== undefined && (typeof o[k] !== "number" || !Number.isFinite(o[k]))) p.push(`${at}: input ${id}: ${k} must be a number`);
    if (i.kind === "text" && typeof i.max === "number" && (i.max < 1 || i.max > TEXT_CAP)) p.push(`${at}: input ${id}: max is 1 to ${TEXT_CAP} characters`);
    if (!defaultFits(i)) p.push(`${at}: input ${id}: default does not fit its kind`);
    for (const k of ["from", "saves"] as const) if (o[k] !== undefined && !ANSWER_REF.test(String(o[k])) && !(k === "saves" && toRelease(i))) p.push(`${at}: input ${id}: ${k} must be answers.<key>`);
  }
  // References in run.args.
  const used = new Set<string>();
  for (const r of rows) {
    const spec = r && typeof r.do === "string" ? executorInfo(r.do)?.args : undefined;
    for (const [k, a] of Object.entries(r?.args ?? {})) {
      const ps = spec?.[k];
      if (isInputRef(a)) {
        const i = inputs.find(x => x?.id === a.input);
        if (!i) { p.push(`${at}: run.args.${k}: unknown input ${a.input}`); continue; }
        used.add(i.id);
        if (i.kind === "secret" && (!ps || paramKind(ps) !== "secret")) p.push(`${at}: run.args.${k}: a secret input only feeds an argument the executor declares secret`);
        else if (ps && paramKind(ps) === "secret" && i.kind !== "secret") p.push(`${at}: run.args.${k}: a secret argument only takes a secret input`);
        else if (ps && !inputFits(i, ps)) p.push(`${at}: run.args.${k}: input ${i.id} (${i.kind}) does not fit this argument (${paramValues(ps) ? `one of ${paramValues(ps)!.join(", ")}` : paramKind(ps)})`);
      } else if (isAnswerRef(a)) {
        if (!ANSWER_REF.test(a.answer)) p.push(`${at}: run.args.${k}: an answer reference is answers.<key>`);
        if (ps && paramKind(ps) === "secret") p.push(`${at}: run.args.${k}: a secret argument only takes a secret input`);
      } else if (a !== null && typeof a === "object") p.push(`${at}: run.args.${k}: a reference is { "input": id } or { "answer": "answers.<key>" }`);
    }
  }
  for (const i of inputs) if (i?.id && INPUT_ID.test(String(i.id)) && !used.has(i.id) && !(i.kind !== "secret" && i.saves))
    p.push(`${at}: input ${i.id} is not used by run.args${i.kind === "secret" ? "" : " and not saved"}`);
}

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
  if (f.options !== undefined && f.options !== true) p.push(`${q.uid}: from: options is true or absent`);
  if (!FROM_LISTS.some(k => Array.isArray(f[k]) && (f[k] as unknown[]).length) && f.ready !== true && f.options !== true) p.push(`${q.uid}: from: names no part, sign-in, need, value, ready or options`);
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
export const serverChecks = (game: Game) => allChecks(game).filter(c => c.type === "item" || c.type === "host" || !CORE_CHECKS.has(c.type));

export function command(s: Step, os: OS): string | null { return pick(s.cmd, os); }

export type { EntityKind };
