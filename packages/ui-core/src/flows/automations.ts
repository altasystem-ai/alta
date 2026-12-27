// The automations of a space, over the owner's server (runs-routes-checks, "Automations"): what the agents do on
// their own and when, their runs, and the automations the owner makes, in the space or in one of its projects.
//
//   GET  /api/automations?space=…[&project=…][&from=…&to=…]   the list, and the times of a week
//   POST /api/automations                                     a new one
//   GET  /api/automations/<id>                                one, its instruction and its runs
//   POST /api/automations/<id>/change | state | run | remove
//
//   automationsSource({ token })   the owner's server; automationsDemo() (testing/) without one.
//
// Below the source: what a page needs to say a time (the shape of a `when`, the week of a day in the machine's zone,
// the cells of a week). Pure: the words are the page's.
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import { cronNumbers } from "../../../../core/automations/cron";
import { parseCron, times, type AutomationRow, type RunRow, type When } from "../../../../core/automations/automation";

export type { AutomationRow, RunRow, When } from "../../../../core/automations/automation";
export { MAX_AUTOMATION_TEXT, MAX_AUTOMATION_TITLE } from "../../../../core/automations/automation";

/** The list of a space: `support` "none" when the machine's runtime lists no automation; `zone` the machine's time zone. */
export interface AutomationsList { automations: AutomationRow[]; support: "full" | "none"; zone: string; times?: Record<string, string[]> }
/** One automation: `text` the owner's instruction, `runs` the newest first. */
export interface AutomationOne { automation: AutomationRow; text?: string; runs: RunRow[]; zone: string }
/** What an owner gives of an automation. `project`: the id of a project of the space, `null` for none. */
export interface AutomationGiven { title: string; when: When; text: string; deliver?: boolean; agent?: { chart: string; agent: string }; project?: string | null }
export interface AutomationDraft extends AutomationGiven { space: string; agent: { chart: string; agent: string } }

export interface AutomationsSource {
  list(space: string, o?: { project?: string; from?: string; to?: string }): Promise<AutomationsList>;
  get(id: string, n?: number): Promise<AutomationOne>;
  create(draft: AutomationDraft): Promise<AutomationRow>;
  change(id: string, given: AutomationGiven): Promise<AutomationRow>;
  turn(id: string, state: "on" | "off"): Promise<AutomationRow>;
  /** Starts it now; the run is not waited for. */
  run(id: string): Promise<void>;
  remove(id: string): Promise<void>;
  mode(): "live" | "demo";
}

export function automationsSource(o: ClientOptions = {}): AutomationsSource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return automationsSourceOver(fetchTransport(o), { token });
}
/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function automationsSourceOver(transport: Transport, o: { token?: () => string } = {}): AutomationsSource {
  const call = callerOver(transport, o);
  const e = encodeURIComponent;
  const at = (id: string) => `/api/automations/${e(id)}`;
  return {
    list: (space, q = {}) => call<AutomationsList>("GET", `/api/automations?space=${e(space)}${q.project ? `&project=${e(q.project)}` : ""}${q.from && q.to ? `&from=${e(q.from)}&to=${e(q.to)}` : ""}`)
      .then(r => ({ automations: r.automations ?? [], support: r.support === "none" ? "none" : "full", zone: r.zone || "UTC", ...(r.times ? { times: r.times } : {}) })),
    get: (id, n) => call<AutomationOne>("GET", `${at(id)}${n ? `?n=${n}` : ""}`).then(r => ({ ...r, runs: r.runs ?? [], zone: r.zone || "UTC" })),
    create: draft => call<{ automation: AutomationRow }>("POST", "/api/automations", draft).then(r => r.automation),
    change: (id, given) => call<{ automation: AutomationRow }>("POST", `${at(id)}/change`, given).then(r => r.automation),
    turn: (id, state) => call<{ automation: AutomationRow }>("POST", `${at(id)}/state`, { state }).then(r => r.automation),
    run: id => call<unknown>("POST", `${at(id)}/run`, {}).then(() => undefined),
    remove: id => call<unknown>("POST", `${at(id)}/remove`, {}).then(() => undefined),
    mode: () => "live",
  };
}

// ---------------------------------------------------------------- the groups of a list

/** Whether an automation asks for a look: its last run failed. */
export const automationFailed = (r: Pick<AutomationRow, "lastRun" | "state">): boolean => r.state === "on" && r.lastRun?.status === "failed";
/** The rows of a list in three groups: those to look at, the others that are on, those that are off. */
export function automationGroups(rows: readonly AutomationRow[]): { look: AutomationRow[]; on: AutomationRow[]; off: AutomationRow[] } {
  return {
    look: rows.filter(r => automationFailed(r)),
    on: rows.filter(r => r.state === "on" && !automationFailed(r)),
    off: rows.filter(r => r.state !== "on"),
  };
}
/** The agents of a list, each once, in the order met. */
export function automationAgents(rows: readonly AutomationRow[]): AutomationRow["agent"][] {
  const seen = new Map<string, AutomationRow["agent"]>();
  for (const r of rows) if (!seen.has(`${r.agent.chart}/${r.agent.agent}`)) seen.set(`${r.agent.chart}/${r.agent.agent}`, r.agent);
  return [...seen.values()];
}

// ---------------------------------------------------------------- the shape of a `when`, for words and for a form

/** A `when` as a form asks it. `days`: the days of the week it runs (0 Sunday … 6 Saturday), absent for every day. */
export type WhenShape =
  | { kind: "hourly"; minute: number; /** Only between these two hours of the day, both included. */ from?: number; to?: number }
  | { kind: "daily"; hour: number; minute: number; days?: number[] }
  | { kind: "monthly"; day: number; hour: number; minute: number }
  | { kind: "every"; n: number; unit: "m" | "h" | "d" }
  | { kind: "once"; at: string }
  | { kind: "cron"; cron: string };

const NUM = /^\d{1,2}$/;
/** The shape of a `when`: the plain ones by name, any other cron expression as written. */
export function shapeOf(when: When): WhenShape {
  if ("at" in when) return { kind: "once", at: when.at };
  if ("every" in when) {
    const m = /^(\d+)(m|h|d)$/.exec(when.every);
    return m ? { kind: "every", n: Number(m[1]), unit: m[2] as "m" | "h" | "d" } : { kind: "cron", cron: when.every };
  }
  const f = when.cron.trim().split(/\s+/);
  const c = parseCron(when.cron);
  if (c && f.length === 5 && NUM.test(f[0]!) && NUM.test(f[1]!) && NUM.test(f[2]!) && f[3] === "*" && f[4] === "*") return { kind: "monthly", day: Number(f[2]), hour: Number(f[1]), minute: Number(f[0]) };
  if (!c || f.length !== 5 || !NUM.test(f[0]!) || f[2] !== "*" || f[3] !== "*") return { kind: "cron", cron: when.cron };
  const minute = Number(f[0]);
  if (f[1] === "*" && f[4] === "*") return { kind: "hourly", minute };
  const span = /^(\d{1,2})-(\d{1,2})$/.exec(f[1]!);
  if (span && f[4] === "*") return { kind: "hourly", minute, from: Number(span[1]), to: Number(span[2]) };
  if (!NUM.test(f[1]!)) return { kind: "cron", cron: when.cron };
  const days = [...c.week].sort((a, b) => a - b);
  return { kind: "daily", hour: Number(f[1]), minute, ...(f[4] === "*" || days.length === 7 ? {} : { days }) };
}
/** An hour and a minute of the day. */
type Clock = [hour: number, minute: number];
/** What a cron expression says, ready for words: its days (each absent when it says any), then its times. */
export interface CronShape {
  /** Days of the week (0 Sunday … 6 Saturday), days of the month, months (1 to 12). With days of both kinds, either runs it. */
  week?: number[]; dates?: number[]; months?: number[];
  times:
    | { kind: "at"; at: Clock[] }
    | { kind: "everyM"; n: number; from?: Clock; to?: Clock; /** Only in these hours. */ hours?: number[] }
    | { kind: "everyH"; n: number; from: Clock; to: Clock }
    | { kind: "minutes"; minutes: number[]; hours?: number[] };
}
/** At most this many times of a day are listed one by one. */
const LISTED = 4;
/** The step of a list of at least three numbers as far apart from one another, else 0. */
const stepOf = (xs: number[]): number => (xs.length > 2 && xs.every((x, i) => i === 0 || x - xs[i - 1]! === xs[1]! - xs[0]!) ? xs[1]! - xs[0]! : 0);
/** The shape of a cron expression of five fields, or null when it cannot be read. */
export function cronWordsOf(expr: string): CronShape | null {
  const c = parseCron(cronNumbers(expr.trim().replace(/\s+/g, " ")));
  if (!c) return null;
  const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);
  const M = sorted(c.minute), H = sorted(c.hour), allDay = H.length === 24;
  const first: Clock = [H[0]!, M[0]!], last: Clock = [H[H.length - 1]!, M[M.length - 1]!];
  const n = stepOf(M), whole = n > 0 && 60 % n === 0 && M.length === 60 / n;   // the same step from one hour to the next
  const inARow = H.length === 1 || last[0] - first[0] === H.length - 1;
  const hours = allDay ? {} : { hours: H };
  const times: CronShape["times"] =
    M.length * H.length <= LISTED ? { kind: "at", at: H.flatMap(h => M.map((m): Clock => [h, m])) }
    : whole && allDay ? { kind: "everyM", n }
    : n > 0 && (H.length === 1 || (whole && inARow)) ? { kind: "everyM", n, from: first, to: last }
    : whole ? { kind: "everyM", n, hours: H }
    : M.length === 1 && stepOf(H) ? { kind: "everyH", n: stepOf(H), from: first, to: last }
    : M.length === 1 ? { kind: "at", at: H.map((h): Clock => [h, M[0]!]) }
    : { kind: "minutes", minutes: M, ...hours };
  return {
    ...(c.week.size < 7 && !c.anyWeek ? { week: sorted(c.week) } : {}),
    ...(c.day.size < 31 && !c.anyDay ? { dates: sorted(c.day) } : {}),
    ...(c.month.size < 12 ? { months: sorted(c.month) } : {}),
    times,
  };
}
/** The `when` of a shape; a cron one is read in `tz` (the machine's zone). */
export function whenOfShape(s: WhenShape, tz?: string): When {
  const zone = tz ? { tz } : {};
  if (s.kind === "once") return { at: s.at };
  if (s.kind === "every") return { every: `${s.n}${s.unit}` };
  if (s.kind === "monthly") return { cron: `${s.minute} ${s.hour} ${s.day} * *`, ...zone };
  if (s.kind === "hourly") return { cron: `${s.minute} ${s.from !== undefined && s.to !== undefined ? `${s.from}-${s.to}` : "*"} * * *`, ...zone };
  if (s.kind === "daily") return { cron: `${s.minute} ${s.hour} * * ${s.days?.length && s.days.length < 7 ? [...s.days].sort((a, b) => a - b).join(",") : "*"}`, ...zone };
  return { cron: s.cron, ...zone };
}
/** The next times of an automation after `now`, `max` at most, within a month. */
export const nextTimes = (row: Pick<AutomationRow, "when" | "next" | "state">, now: Date | number, zone: string, max = 5): string[] =>
  (row.state === "on" ? times(row.when, new Date(now), new Date(+new Date(now) + 31 * 24 * 3600 * 1000), { zone, anchor: row.next, max }) : []);
/** Whether five cron fields can be read (numbers, `*`, lists, ranges, steps, each within its bounds). */
export const cronOk = (cron: string): boolean => !!parseCron(cron);
/** Monday to Friday. */
export const WEEKDAYS: readonly number[] = [1, 2, 3, 4, 5];
export const isWeekdays = (days: readonly number[] | undefined): boolean => !!days && days.length === 5 && WEEKDAYS.every(d => days.includes(d));

// ---------------------------------------------------------------- a week in the machine's zone

const pad = (n: number) => String(n).padStart(2, "0");
function partsIn(ms: number, zone: string): { y: number; mo: number; d: number; h: number; mi: number } {
  let f: Intl.DateTimeFormat;
  try { f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }); }
  catch { f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }); }
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(new Date(ms))) if (x.type !== "literal") p[x.type] = Number(x.value);
  return { y: p.year!, mo: p.month!, d: p.day!, h: p.hour!, mi: p.minute! };
}
/** The instant of a wall time in a zone (a time a change of hour skips: the instant an hour later). */
export function zoneInstant(y: number, mo: number, d: number, h: number, mi: number, zone: string): number {
  const want = Date.UTC(y, mo - 1, d, h, mi);
  let t = want;
  for (let i = 0; i < 3; i++) {
    const p = partsIn(t, zone);
    const diff = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - want;
    if (!diff) break;
    t -= diff;
  }
  return t;
}
/** The day of an instant in a zone, `YYYY-MM-DD`. */
export function dayIn(at: string | number | Date, zone: string): string {
  const p = partsIn(+new Date(at), zone);
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}`;
}
/** The minutes since midnight of an instant in a zone. */
export function minutesIn(at: string | number | Date, zone: string): number {
  const p = partsIn(+new Date(at), zone);
  return p.h * 60 + p.mi;
}
/** The day `n` days after a day (`YYYY-MM-DD`). */
export function dayPlus(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
/** The instant a day starts in a zone, ISO. */
export function dayStart(day: string, zone: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(zoneInstant(y, m, d, 0, 0, zone)).toISOString();
}
export interface Week { from: string; to: string; days: string[]; today: string }
/** The week (Monday to Sunday) of `now` in a zone, `shift` weeks later: its seven days, and the instants it starts and ends. */
export function weekOf(now: Date | number, zone: string, shift = 0): Week {
  const today = dayIn(now, zone);
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const monday = dayPlus(today, -((wd + 6) % 7) + shift * 7);
  const days = Array.from({ length: 7 }, (_, i) => dayPlus(monday, i));
  return { from: dayStart(monday, zone), to: dayStart(dayPlus(monday, 7), zone), days, today };
}

/** One card of a day: one run to come or done at `at`, or, for an automation that runs often, all its times of the day. */
export interface WeekCell { row: AutomationRow; at: string; count: number; last: string }
/** An automation with more times than this in one day is shown as one card. */
export const WEEK_FOLD = 4;
/**
 * The cards of each day of a week, in the order of their time: every time of every automation (`times`, by id), an
 * automation that runs more than WEEK_FOLD times in a day folded into one card at its first time.
 */
export function weekCells(rows: readonly AutomationRow[], times: Readonly<Record<string, string[]>> | undefined, week: Week, zone: string): Record<string, WeekCell[]> {
  const out: Record<string, WeekCell[]> = Object.fromEntries(week.days.map(d => [d, []]));
  for (const row of rows) {
    const byDay = new Map<string, string[]>();
    for (const at of times?.[row.id] ?? []) {
      const day = dayIn(at, zone);
      if (out[day]) byDay.set(day, [...(byDay.get(day) ?? []), at]);
    }
    for (const [day, list] of byDay) {
      if (list.length > WEEK_FOLD) out[day]!.push({ row, at: list[0]!, count: list.length, last: list[list.length - 1]! });
      else for (const at of list) out[day]!.push({ row, at, count: 1, last: at });
    }
  }
  for (const d of week.days) out[d]!.sort((a, b) => a.at.localeCompare(b.at) || a.row.title.localeCompare(b.row.title));
  return out;
}
