// Automations (RFC "Automations": the automation verbs of alta-runtime §3.6, the routes /api/automations of
// runs-routes-checks). An automation is what an agent does on its own, at a time the runtime keeps: the runtime starts
// it, this file only says what a page reads of it (a row, its runs, the times of a week) and what an owner may ask.
// Pure: no disk, no clock of its own, no network. The protocol names no app.

import { OBJECT_NAME } from "../runtimes/observe.ts";
import { framedContext, runtimeSessionOf, sessionId, withoutContext, type AgentRef } from "../sessions/session.ts";

/** When an automation runs: a cron expression of five fields (with its time zone), an interval, or one time. */
export type When = { cron: string; tz?: string } | { every: string } | { at: string };

export const AUTOMATION_VERBS = ["automation.list", "automation.runs", "automation.write", "automation.remove"] as const;
export const AUTOMATION_STATES = ["on", "off", "unknown"] as const;
export type AutomationState = (typeof AUTOMATION_STATES)[number];
export const RUN_STATUSES = ["ok", "failed", "skipped", "unknown"] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

/** An owner label, as `observe` gives it (alta-runtime §3.2). */
export interface Owner { chart: string; revision: number; space?: string }

/** An automation as an adapter's `automation.list` names it (alta-runtime §3.6). */
export interface RuntimeAutomation {
  key: string;
  agent?: string;
  owner?: Owner;
  /** Something declares it (a chart, the engine's install, a part of the runtime): the automation verbs do not write it. */
  fixed?: boolean;
  title?: string;
  when?: When;
  text?: string;
  state: AutomationState;
  next?: string;
  lastRun?: { at: string; status: RunStatus; ms?: number };
  running?: boolean;
  deliver?: boolean;
}
/** One run of an automation as an adapter's `automation.runs` names it, the newest first. */
export interface RuntimeRun { at: string; status: RunStatus; ms?: number; summary?: string; session?: string }

/** One automation in a list. `mine`: no chart made it, so the owner may change and remove it. */
export interface AutomationRow {
  id: string;
  space: string;
  agent: AgentRef;
  title: string;
  when?: When;
  state: AutomationState;
  next?: string;
  lastRun?: { at: string; status: RunStatus; ms?: number };
  running?: boolean;
  deliver?: boolean;
  project?: { id: string; title: string };
  chart?: string;
  mine: boolean;
}
/** One run in a page; `session` the id of the session it ran in (a row of /api/sessions), when the runtime names it. */
export interface RunRow { at: string; status: RunStatus; ms?: number; summary?: string; session?: string }

// ---------------------------------------------------------------- limits

export const MAX_AUTOMATION_TEXT = 16000;
/** The most a runtime is given and gives back as the text of an automation: a project's context, then the instruction. */
export const MAX_RUNTIME_TEXT = 33000;
export const MAX_AUTOMATION_TITLE = 80;
export const MAX_RUNS = 100;
/** The most times of one automation a range lists: a week of an automation that runs every five minutes. */
export const MAX_TIMES = 2100;
export const MAX_SUMMARY = 300;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
export const EVERY = /^([1-9]\d{0,3})(m|h|d)$/;
const TZ = /^[A-Za-z][A-Za-z0-9_+-]{0,31}(?:\/[A-Za-z0-9_+-]{1,31}){0,2}$/;

/** One line of at most `max` characters. */
export const oneLine = (x: unknown, max = MAX_AUTOMATION_TITLE): string => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** The id of an automation in a route: its runtime key in base64url (as a session's id), URL-safe and stable. */
export const automationId = (key: string): string => sessionId(key);
/** The runtime key of an id, or null. */
export function keyOfId(id: unknown): string | null {
  const key = typeof id === "string" && id.length <= 200 ? runtimeSessionOf(id) : null;
  return key && OBJECT_NAME.test(key) && automationId(key) === id ? key : null;
}

// ---------------------------------------------------------------- cron, five fields

interface Cron { minute: Set<number>; hour: Set<number>; day: Set<number>; month: Set<number>; week: Set<number>; anyDay: boolean; anyWeek: boolean }
const FIELDS: [number, number][] = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];

function fieldOf(src: string, [lo, hi]: [number, number]): Set<number> | null {
  const out = new Set<number>();
  for (const part of src.split(",")) {
    const m = /^(\*|\d{1,2}(?:-\d{1,2})?)(?:\/(\d{1,2}))?$/.exec(part);
    if (!m) return null;
    const step = m[2] === undefined ? 1 : Number(m[2]);
    if (step < 1) return null;
    let a = lo, b = hi;
    if (m[1] !== "*") {
      const [x, y] = m[1]!.split("-").map(Number) as [number, number | undefined];
      a = x; b = y ?? (m[2] === undefined ? x : hi);
    }
    if (a < lo || b > hi || a > b) return null;
    for (let v = a; v <= b; v += step) out.add(v);
  }
  return out;
}
/** A cron expression of five fields (numbers, `*`, lists, ranges, steps), or null. Sunday is 0 or 7. */
export function parseCron(expr: unknown): Cron | null {
  if (typeof expr !== "string" || expr.length > 100) return null;
  const f = expr.trim().split(/\s+/);
  if (f.length !== 5) return null;
  const sets = f.map((x, i) => fieldOf(x, FIELDS[i]!));
  if (sets.some(s => !s)) return null;
  const [minute, hour, day, month, week] = sets as Set<number>[];
  if (week!.has(7)) { week!.delete(7); week!.add(0); }
  return { minute: minute!, hour: hour!, day: day!, month: month!, week: week!, anyDay: f[2] === "*", anyWeek: f[4] === "*" };
}

/** The problems of a `when` an owner gives: none when it can be kept. */
export function whenProblems(w: unknown, at = "when"): string[] {
  if (!isObj(w)) return [`${at}: { cron, tz? }, { every } or { at }`];
  const keys = Object.keys(w);
  if (typeof w.cron === "string") {
    const p: string[] = [];
    if (keys.some(k => k !== "cron" && k !== "tz")) p.push(`${at}: { cron, tz? }`);
    if (!parseCron(w.cron)) p.push(`${at}.cron: five fields of numbers, *, lists, ranges and steps`);
    if (w.tz !== undefined && (typeof w.tz !== "string" || !TZ.test(w.tz) || !zoneOk(w.tz))) p.push(`${at}.tz: a time zone (Europe/Paris)`);
    return p;
  }
  if (typeof w.every === "string") return keys.length === 1 && EVERY.test(w.every) ? [] : [`${at}.every: a number and m, h or d (30m, 2h, 1d)`];
  if (typeof w.at === "string") return keys.length === 1 && ISO.test(w.at) && Number.isFinite(Date.parse(w.at)) ? [] : [`${at}.at: an ISO time with its zone`];
  return [`${at}: { cron, tz? }, { every } or { at }`];
}
function zoneOk(tz: string): boolean {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}
/** A `when` as a runtime gave it, kept only when it is well formed. */
export const whenOf = (w: unknown): When | undefined => (whenProblems(w).length ? undefined : (w as When));

/** The parts of an instant in a zone: its fields, read once per hour by `times`. */
function partsIn(ms: number, tz: string | undefined): { y: number; mo: number; d: number; h: number; mi: number } {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz ?? "UTC", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(new Date(ms))) if (x.type !== "literal") p[x.type] = Number(x.value);
  return { y: p.year!, mo: p.month!, d: p.day!, h: p.hour!, mi: p.minute! };
}

const MINUTE = 60000, HOUR = 60 * MINUTE;
const everyMs = (e: string): number => { const m = EVERY.exec(e)!; return Number(m[1]) * (m[2] === "m" ? MINUTE : m[2] === "h" ? HOUR : 24 * HOUR); };

/**
 * The times an automation runs between `from` (included) and `to` (excluded), ISO, in order, `max` at most. `zone`:
 * the zone a cron with no `tz` is read in (the machine's). An interval is counted from `anchor` (its next run, when the
 * runtime gives one), else it has no time to say. What cannot be read gives none.
 */
export function times(when: When | undefined, from: Date, to: Date, { zone, anchor, max = MAX_TIMES }: { zone?: string; anchor?: string; max?: number } = {}): string[] {
  const a = from.getTime(), b = to.getTime();
  if (!when || !(b > a) || b - a > 62 * 24 * HOUR) return [];
  const out: string[] = [];
  if ("at" in when) {
    const t = Date.parse(when.at);
    return t >= a && t < b ? [new Date(t).toISOString()] : [];
  }
  if ("every" in when) {
    if (!EVERY.test(when.every)) return [];
    const step = everyMs(when.every), t0 = Date.parse(anchor ?? "");
    if (!Number.isFinite(t0)) return [];
    for (let t = t0 + Math.ceil((a - t0) / step) * step; t < b && out.length < max; t += step) out.push(new Date(t).toISOString());
    return out;
  }
  const c = parseCron(when.cron);
  if (!c) return [];
  const tz = when.tz ?? zone;
  // Hour by hour: the zone's fields are read at the start of each hour, the minutes of that hour follow from them.
  for (let h = Math.floor(a / HOUR) * HOUR; h < b && out.length < max; h += HOUR) {
    let p;
    try { p = partsIn(h, tz); } catch { return []; }
    for (let i = 0; i < 60 && out.length < max; i++) {
      const t = h + i * MINUTE;
      if (t < a || t >= b) continue;
      // A zone whose offset is not a whole hour: the local minute and hour of this minute.
      const local = new Date(Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi + i));
      const mi = local.getUTCMinutes(), hr = local.getUTCHours(), d = local.getUTCDate(), mo = local.getUTCMonth() + 1, wd = local.getUTCDay();
      if (!c.minute.has(mi) || !c.hour.has(hr) || !c.month.has(mo)) continue;
      const day = c.day.has(d), week = c.week.has(wd);
      if (c.anyDay && c.anyWeek ? true : c.anyDay ? week : c.anyWeek ? day : day || week) out.push(new Date(t).toISOString());
    }
  }
  return out;
}

// ---------------------------------------------------------------- what a runtime says, made safe

const isoOf = (x: unknown): string | undefined => (typeof x === "string" && Number.isFinite(Date.parse(x)) ? new Date(x).toISOString() : undefined);
const statusOf = (x: unknown): RunStatus => ((RUN_STATUSES as readonly unknown[]).includes(x) ? (x as RunStatus) : "unknown");
const msOf = (x: unknown): number | undefined => (typeof x === "number" && Number.isFinite(x) && x >= 0 && x < 7 * 24 * HOUR ? Math.round(x) : undefined);

/** An automation of `automation.list`, its fields checked one by one; null when it has no key. */
export function runtimeAutomation(x: unknown): RuntimeAutomation | null {
  if (!isObj(x) || typeof x.key !== "string" || !OBJECT_NAME.test(x.key)) return null;
  const o = isObj(x.owner) && typeof x.owner.chart === "string" && Number.isInteger(x.owner.revision) ? x.owner : null;
  const last = isObj(x.lastRun) ? isoOf(x.lastRun.at) : undefined;
  const when = whenOf(x.when), next = isoOf(x.next), ms = isObj(x.lastRun) ? msOf(x.lastRun.ms) : undefined;
  return {
    key: x.key,
    ...(typeof x.agent === "string" && OBJECT_NAME.test(x.agent) ? { agent: x.agent } : {}),
    ...(o ? { owner: { chart: o.chart as string, revision: o.revision as number, ...(typeof o.space === "string" ? { space: o.space } : {}), ...(typeof o.project === "string" ? { project: o.project } : {}) } } : {}),
    ...(x.fixed === true ? { fixed: true } : {}),
    ...(oneLine(x.title) ? { title: oneLine(x.title) } : {}),
    ...(when ? { when } : {}),
    ...(typeof x.text === "string" && x.text ? { text: x.text.slice(0, MAX_RUNTIME_TEXT) } : {}),
    state: (AUTOMATION_STATES as readonly unknown[]).includes(x.state) ? (x.state as AutomationState) : "unknown",
    ...(next ? { next } : {}),
    ...(last ? { lastRun: { at: last, status: statusOf((x.lastRun as Record<string, unknown>).status), ...(ms !== undefined ? { ms } : {}) } } : {}),
    ...(x.running === true ? { running: true } : {}),
    ...(typeof x.deliver === "boolean" ? { deliver: x.deliver } : {}),
  };
}
/** A run of `automation.runs`, its fields checked one by one; null when it has no time. */
export function runtimeRun(x: unknown): RuntimeRun | null {
  if (!isObj(x)) return null;
  const at = isoOf(x.at);
  if (!at) return null;
  const ms = msOf(x.ms), summary = oneLine(x.summary, MAX_SUMMARY);
  return { at, status: statusOf(x.status), ...(ms !== undefined ? { ms } : {}), ...(summary ? { summary } : {}), ...(typeof x.session === "string" && x.session && x.session.length <= 300 ? { session: x.session } : {}) };
}

// ---------------------------------------------------------------- a project's automation

/**
 * The text a runtime is given for an automation of a project: the project's context and its folder, framed as the
 * context of a session's first turn is (RFC 0042 §3), then the owner's instruction.
 */
export function withProject(text: string, context: string | undefined, folder: string): string {
  return `${framedContext([context, `Folder of the project: ${folder}. Work there.`].filter(Boolean).join("\n\n"))}\n\n${text}`;
}
/** The owner's instruction of a text a runtime keeps (the text itself when it carries no project's context). */
export const instructionOf = (text: string): string => withoutContext(text);

// ---------------------------------------------------------------- the demo

function rowProblems(r: unknown, at: string): string[] {
  if (!isObj(r)) return [`${at}: an object`];
  const p: string[] = [];
  if (typeof r.id !== "string" || !keyOfId(r.id)) p.push(`${at}.id: an automation id`);
  if (typeof r.space !== "string") p.push(`${at}.space`);
  if (!isObj(r.agent) || typeof r.agent.chart !== "string" || typeof r.agent.agent !== "string") p.push(`${at}.agent: { chart, agent, title }`);
  if (typeof r.title !== "string" || !r.title) p.push(`${at}.title`);
  if (r.when !== undefined) p.push(...whenProblems(r.when, `${at}.when`));
  if (!(AUTOMATION_STATES as readonly unknown[]).includes(r.state)) p.push(`${at}.state`);
  if (r.next !== undefined && !isoOf(r.next)) p.push(`${at}.next: an ISO time`);
  if (r.lastRun !== undefined && !(isObj(r.lastRun) && isoOf(r.lastRun.at) && (RUN_STATUSES as readonly unknown[]).includes(r.lastRun.status))) p.push(`${at}.lastRun: { at, status, ms? }`);
  if (r.project !== undefined && !(isObj(r.project) && typeof r.project.id === "string" && typeof r.project.title === "string")) p.push(`${at}.project: { id, title }`);
  if (typeof r.mine !== "boolean") p.push(`${at}.mine: true or false`);
  if (r.mine === true && r.chart !== undefined) p.push(`${at}.chart: not on an automation the owner made`);
  return p;
}
/**
 * The problems of the demo's automations file (`content/demo/automations.demo.json`): `{ space, zone, automations:
 * [{ automation, text?, runs }] }`. A row is as the routes answer it, without `next` and `lastRun`: the demo says them
 * from the row's `when` and the day it is read. A run is `{ status, ms?, summary? }`, the newest first: its time is the
 * time the automation last ran before it.
 */
export function checkAutomationsDemo(doc: unknown): string[] {
  if (!isObj(doc) || typeof doc.space !== "string" || typeof doc.zone !== "string" || !zoneOk(doc.zone) || !Array.isArray(doc.automations)) return ["document: { space, zone, automations }"];
  const p: string[] = [];
  const seen = new Set<unknown>();
  doc.automations.forEach((e, n) => {
    const at = `automations[${n}]`;
    if (!isObj(e)) { p.push(`${at}: an object`); return; }
    p.push(...rowProblems(e.automation, `${at}.automation`));
    const row = isObj(e.automation) ? e.automation : {};
    if (row.space !== doc.space) p.push(`${at}.automation.space: ${String(doc.space)}`);
    if (row.next !== undefined || row.lastRun !== undefined) p.push(`${at}.automation: no next nor lastRun, the demo says them`);
    if (!isObj(row.when) || typeof row.when.cron !== "string") p.push(`${at}.automation.when: a cron`);
    if (seen.has(row.id)) p.push(`${at}.automation.id: twice`);
    seen.add(row.id);
    if (e.text !== undefined && typeof e.text !== "string") p.push(`${at}.text: a text`);
    if (!Array.isArray(e.runs) || !e.runs.every(r => isObj(r) && (RUN_STATUSES as readonly unknown[]).includes(r.status) && (r.ms === undefined || msOf(r.ms) !== undefined) && (r.summary === undefined || typeof r.summary === "string")
      && Object.keys(r).every(k => ["status", "ms", "summary"].includes(k)))) p.push(`${at}.runs: [{ status, ms?, summary? }]`);
    for (const k of Object.keys(e)) if (!["automation", "text", "runs"].includes(k)) p.push(`${at}.${k}: unknown key`);
  });
  return p;
}

/**
 * The times an automation ran before `now`, the newest first, `n` at most: read back day by day, 62 days at most.
 * What the demo dates its runs with.
 */
export function timesBefore(when: When | undefined, now: Date, n: number, zone?: string): string[] {
  const out: string[] = [];
  const DAY = 24 * HOUR;
  for (let d = 0; d < 62 && out.length < n; d++) {
    const to = new Date(now.getTime() - d * DAY), from = new Date(to.getTime() - DAY);
    out.push(...times(when, from, to, { zone, max: 1440 }).reverse());
  }
  return out.slice(0, n);
}
