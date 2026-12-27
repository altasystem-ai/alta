// The owner's alert modes (docs/standards/alta-alerts-0.1.md): agents always write in their channels; a mode says only
// whether a message alerts now, waits for the next brief, or is there to be read. This module checks the file
// (`alertsProblems`), says which mode applies at a time (`modeAt`), when the next brief is (`nextBrief`), what happens to
// a message (`decide`, then `settle` once the owner's words were judged), and the days ahead as segments a runtime can
// hold without the engine (`planAhead`). Pure: the file, the message, the time and the owner's time zone are parameters.
// No disk, no clock, no network.

export const ALERTS_SCHEMA = "alta.alerts/0.1";
/** What a message comes from. A closed list. */
export const SOURCES = ["agent", "automation", "guard", "decisions", "gateway"] as const;
export type Source = (typeof SOURCES)[number];

/** An exact rule: every key given must match. `from` is the sender's id or name, `contains` a part of the text. */
export interface Rule { source?: Source; from?: string; contains?: string }
/** What may interrupt: the owner's words (judged), and the exact rules, read first. */
export interface Criterion { words?: string; always?: Rule[]; never?: Rule[] }
export interface Mode {
  id: string;
  title: string;
  /** The hours of the briefs, HH:MM, the owner's time. */
  briefs: string[];
  /** Everything alerts, nothing does, or what the criterion says. */
  interrupt: "all" | "none" | Criterion;
  /** Who tries to settle what the words let through, one after the other, before it alerts. */
  before?: Before[];
}
/** An agent, by its runtime name, or a person of the file, by its id, and the minutes they have. */
export type Before = { agent: string; minutes: number } | { person: string; minutes: number };
/** Someone who can take care of a message: a group of a channel where they answer, and the owner's words on what may be passed on to them. */
export interface Person { id: string; name: string; channel: "telegram"; to: string; share: string }
/** A part of the week in a mode. `days`: 1 (Monday) to 7; `to` before `from` ends the next day; `to` may be 24:00. */
export interface WeekSlot { days: number[]; from: string; to: string; mode: string }
/** Whole days in a mode, both included, YYYY-MM-DD. */
export interface DateSlot { from: string; to: string; mode: string }
export interface Alerts {
  schema: typeof ALERTS_SCHEMA;
  /** The mode when nothing else says one. */
  mode: string;
  /** The mode chosen by hand; it ends at `until`, or when another one is chosen. */
  now?: { mode: string; until?: string };
  week?: WeekSlot[];
  dates?: DateSlot[];
  /** Who a mode can name in `before`, beside the agents. */
  people?: Person[];
  modes: Mode[];
}

const mode = (id: string, title: string, briefs: string[], interrupt: Mode["interrupt"]): Mode => ({ id, title, briefs, interrupt });
/**
 * What applies while the owner has set nothing: everything alerts, as without modes, and three modes ready to be chosen or
 * changed. The gateway that stops always alerts: without it, no agent can say anything else.
 */
export function alertsDefault(lang: "en" | "fr" = "en"): Alerts {
  const fr = lang === "fr", always: Rule[] = [{ source: "gateway" }];
  return { schema: ALERTS_SCHEMA, mode: "normal", modes: [
    mode("normal", "Normal", [], "all"),
    mode("deep-focus", "Deep focus", ["08:00", "12:00", "18:00"], { words: fr ? "Un client ne peut plus commander ou payer. Une échéance tombe avant le prochain brief." : "A customer can no longer order or pay. A deadline falls before the next brief.", always }),
    mode("holidays", fr ? "Vacances" : "Holidays", ["18:00"], { words: fr ? "Une décision que personne d'autre ne peut prendre, ou une perte d'argent si rien n'est fait dans la journée." : "A decision nobody else can take, or money lost if nothing is done within the day.", always }),
    mode("offline", "Offline", ["18:00"], { words: fr ? "Plusieurs semaines de travail seraient perdues si rien n'est fait maintenant." : "Several weeks of work would be lost if nothing is done now.", always }),
  ] };
}
export const ALERTS_DEFAULT: Alerts = alertsDefault();

export const MAX_MODES = 20, MAX_BRIEFS = 12, MAX_RULES = 50, MAX_SLOTS = 50, MAX_WORDS = 1000, MAX_BEFORE_MIN = 240, MAX_BEFORE = 3, MAX_PEOPLE = 20;
const AGENT = /^[a-z0-9][a-z0-9_-]{0,63}$/;
/** A Telegram group: a negative number. Never a person's own chat: to answer there, they would need the owner's own access to the agents. */
const GROUP = /^-[1-9]\d{4,20}$/;
const ID = /^[a-z][a-z0-9-]{0,40}$/, HOUR = /^([01]\d|2[0-3]):[0-5]\d$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
const MIN = 60_000, DAY_MS = 86_400_000;

// ---------------------------------------------------------------- the file

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isDay = (v: unknown): v is string => typeof v === "string" && DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
const isTime = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:\d{2})$/.test(v) && !Number.isNaN(Date.parse(v));
const isText = (v: unknown, max: number): v is string => typeof v === "string" && v.trim() !== "" && v.length <= max;

/** Why this is not a file of modes (empty: it is one). An unknown key is a problem: a rule misspelt must not be lost. */
export function alertsProblems(file: unknown): string[] {
  const out: string[] = [];
  const keys = (o: Record<string, unknown>, allowed: string[], at: string) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) out.push(`${at}${k}: unknown key`); };
  if (!isObject(file)) return ["alerts: an object"];
  keys(file, ["schema", "mode", "now", "week", "dates", "people", "modes"], "");
  if (file.schema !== ALERTS_SCHEMA) out.push(`schema: ${ALERTS_SCHEMA}`);
  const modes = Array.isArray(file.modes) ? file.modes : [];
  if (!modes.length || modes.length > MAX_MODES) out.push(`modes: 1 to ${MAX_MODES} modes`);
  const ids = new Set<string>(), people = new Set<string>();
  if (file.people !== undefined) {
    if (!Array.isArray(file.people) || file.people.length > MAX_PEOPLE) out.push(`people: a list, at most ${MAX_PEOPLE}`);
    else file.people.forEach((p: unknown, i) => {
      const at = `people[${i}]`;
      if (!isObject(p)) { out.push(`${at}: an object`); return; }
      keys(p, ["id", "name", "channel", "to", "share"], `${at}.`);
      if (typeof p.id !== "string" || !ID.test(p.id)) out.push(`${at}.id: a-z, 0-9 and -, starting with a letter`);
      else if (people.has(p.id)) out.push(`${at}.id: ${p.id} is there twice`);
      else people.add(p.id);
      if (!isText(p.name, 60)) out.push(`${at}.name: 1 to 60 characters`);
      if (p.channel !== "telegram") out.push(`${at}.channel: telegram`);
      if (typeof p.to !== "string" || !GROUP.test(p.to)) out.push(`${at}.to: a group's id, such as -1001234567890`);
      if (!isText(p.share, MAX_WORDS)) out.push(`${at}.share: what may be passed on, 1 to ${MAX_WORDS} characters`);
    });
  }
  modes.forEach((m: unknown, i) => {
    const at = `modes[${i}]`;
    if (!isObject(m)) { out.push(`${at}: an object`); return; }
    keys(m, ["id", "title", "briefs", "interrupt", "before"], `${at}.`);
    if (typeof m.id !== "string" || !ID.test(m.id)) out.push(`${at}.id: a-z, 0-9 and -, starting with a letter`);
    else if (ids.has(m.id)) out.push(`${at}.id: ${m.id} is there twice`);
    else ids.add(m.id);
    if (!isText(m.title, 60)) out.push(`${at}.title: 1 to 60 characters`);
    const briefs = Array.isArray(m.briefs) ? m.briefs : null;
    if (!briefs || briefs.length > MAX_BRIEFS || briefs.some(b => typeof b !== "string" || !HOUR.test(b))) out.push(`${at}.briefs: at most ${MAX_BRIEFS} hours, HH:MM`);
    else if (new Set(briefs).size !== briefs.length) out.push(`${at}.briefs: an hour is there twice`);
    // Without a brief, what does not alert would never be told.
    else if (!briefs.length && m.interrupt !== "all") out.push(`${at}.briefs: one at least, unless everything alerts`);
    if (m.before !== undefined) {
      const steps = m.before;
      if (!Array.isArray(steps) || !steps.length || steps.length > MAX_BEFORE) out.push(`${at}.before: 1 to ${MAX_BEFORE} of { agent, minutes } or { person, minutes }`);
      else steps.forEach((b: unknown, j) => {
        const w = `${at}.before[${j}]`;
        if (!isObject(b) || ("agent" in b) === ("person" in b)) { out.push(`${w}: { agent, minutes } or { person, minutes }`); return; }
        keys(b, ["agent", "person", "minutes"], `${w}.`);
        if ("agent" in b && (typeof b.agent !== "string" || !AGENT.test(b.agent))) out.push(`${w}.agent: the runtime name of an agent`);
        if ("person" in b && (typeof b.person !== "string" || !people.has(b.person))) out.push(`${w}.person: the id of a person of the file`);
        if (!Number.isInteger(b.minutes) || (b.minutes as number) < 1 || (b.minutes as number) > MAX_BEFORE_MIN) out.push(`${w}.minutes: 1 to ${MAX_BEFORE_MIN}`);
        if (steps.findIndex(x => isObject(x) && x.agent === b.agent && x.person === b.person) !== j) out.push(`${w}: there twice`);
      });
      // An exact rule of `always` alerts at once: without words, nobody would ever be asked.
      if (!isObject(m.interrupt) || m.interrupt.words === undefined) out.push(`${at}.before: only with words that say what may interrupt`);
    }
    if (m.interrupt === "all" || m.interrupt === "none") return;
    if (!isObject(m.interrupt)) { out.push(`${at}.interrupt: "all", "none" or { words?, always?, never? }`); return; }
    const c = m.interrupt;
    keys(c, ["words", "always", "never"], `${at}.interrupt.`);
    if (c.words !== undefined && !isText(c.words, MAX_WORDS)) out.push(`${at}.interrupt.words: 1 to ${MAX_WORDS} characters`);
    if (c.words === undefined && !(Array.isArray(c.always) && c.always.length)) out.push(`${at}.interrupt: words or a rule of always; "none" when nothing interrupts`);
    for (const k of ["always", "never"] as const) {
      if (c[k] === undefined) continue;
      const rules = c[k];
      if (!Array.isArray(rules) || rules.length > MAX_RULES) { out.push(`${at}.interrupt.${k}: at most ${MAX_RULES} rules`); continue; }
      rules.forEach((r: unknown, j) => {
        const w = `${at}.interrupt.${k}[${j}]`;
        if (!isObject(r) || !Object.keys(r).length) { out.push(`${w}: { source?, from?, contains? }, one at least`); return; }
        keys(r, ["source", "from", "contains"], `${w}.`);
        if (r.source !== undefined && !SOURCES.includes(r.source as Source)) out.push(`${w}.source: ${SOURCES.join(", ")}`);
        if (r.from !== undefined && !isText(r.from, 120)) out.push(`${w}.from: 1 to 120 characters`);
        if (r.contains !== undefined && !isText(r.contains, 120)) out.push(`${w}.contains: 1 to 120 characters`);
      });
    }
  });
  const known = (v: unknown, at: string) => { if (typeof v !== "string" || !ids.has(v)) out.push(`${at}: the id of a mode of the file`); };
  known(file.mode, "mode");
  if (file.now !== undefined) {
    if (!isObject(file.now)) out.push("now: { mode, until? }");
    else {
      keys(file.now, ["mode", "until"], "now.");
      known(file.now.mode, "now.mode");
      if (file.now.until !== undefined && !isTime(file.now.until)) out.push("now.until: an ISO date and time with its zone");
    }
  }
  const slots = (v: unknown, at: string, each: (s: Record<string, unknown>, at: string) => void) => {
    if (v === undefined) return;
    if (!Array.isArray(v) || v.length > MAX_SLOTS) { out.push(`${at}: a list, at most ${MAX_SLOTS}`); return; }
    v.forEach((s, i) => { if (isObject(s)) { known(s.mode, `${at}[${i}].mode`); each(s, `${at}[${i}]`); } else out.push(`${at}[${i}]: an object`); });
  };
  slots(file.week, "week", (s, at) => {
    keys(s, ["days", "from", "to", "mode"], `${at}.`);
    if (!Array.isArray(s.days) || !s.days.length || s.days.some(d => !Number.isInteger(d) || (d as number) < 1 || (d as number) > 7) || new Set(s.days).size !== s.days.length) out.push(`${at}.days: 1 (Monday) to 7, each once`);
    if (typeof s.from !== "string" || !HOUR.test(s.from)) out.push(`${at}.from: HH:MM`);
    if (typeof s.to !== "string" || !(HOUR.test(s.to) || s.to === "24:00")) out.push(`${at}.to: HH:MM, or 24:00`);
    if (s.from === s.to) out.push(`${at}.to: another hour than from`);
  });
  slots(file.dates, "dates", (s, at) => {
    keys(s, ["from", "to", "mode"], `${at}.`);
    if (!isDay(s.from) || !isDay(s.to)) out.push(`${at}: from and to, YYYY-MM-DD`);
    else if (s.to < s.from) out.push(`${at}.to: not before from`);
  });
  return out;
}

// ---------------------------------------------------------------- the owner's time

const formats = new Map<string, Intl.DateTimeFormat>();
function formatOf(tz: string): Intl.DateTimeFormat {
  let f = formats.get(tz);
  if (!f) {
    const make = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    try { f = make(tz); } catch { f = make("UTC"); }
    formats.set(tz, f);
  }
  return f;
}
/** The owner's day (YYYY-MM-DD) and minute of the day at a time; UTC when the zone is not one. */
export function localAt(ms: number, tz = "UTC"): { day: string; minute: number } {
  const p = Object.fromEntries(formatOf(tz).formatToParts(ms).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() || 7;
const minuteOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
/** The time at which the owner's clocks show this minute of this day (an hour the clocks skip: just after the change). */
export function instantOf(day: string, minute: number, tz = "UTC"): number {
  const wanted = Date.parse(`${day}T00:00:00Z`) + minute * MIN;
  const offset = (ms: number) => { const l = localAt(ms, tz); return Date.parse(`${l.day}T00:00:00Z`) + l.minute * MIN - ms; };
  const first = wanted - offset(wanted);
  return wanted - offset(first);
}

// ---------------------------------------------------------------- the mode

const byId = (a: Alerts, id: string): Mode => a.modes.find(m => m.id === id) ?? a.modes[0]!;
/** The mode at a time: the one chosen by hand, else the dates', else the week's, else the usual one. */
export function modeAt(a: Alerts, ms: number, tz?: string): Mode {
  if (a.now && (!a.now.until || ms < Date.parse(a.now.until))) return byId(a, a.now.mode);
  const { day, minute } = localAt(ms, tz);
  const d = a.dates?.find(s => day >= s.from && day <= s.to);
  if (d) return byId(a, d.mode);
  const today = weekday(day), yesterday = today === 1 ? 7 : today - 1;
  const w = a.week?.find(s => {
    const from = minuteOf(s.from), to = minuteOf(s.to);
    if (from < to) return s.days.includes(today) && minute >= from && minute < to;
    return (s.days.includes(today) && minute >= from) || (s.days.includes(yesterday) && minute < to);
  });
  return byId(a, w ? w.mode : a.mode);
}

/** How far the next brief is looked for. */
const LOOK_DAYS = 8;
/** The times of the briefs after `from`, up to `to`: an hour counts for the mode it falls in, and for the one that ends at it. */
export function briefsBetween(a: Alerts, from: number, to: number, tz?: string): number[] {
  const hours = [...new Set(a.modes.flatMap(m => m.briefs))], out = new Set<number>(), last = localAt(to, tz).day;
  for (let day = localAt(from, tz).day; day <= last; day = addDays(day, 1)) for (const h of hours) {
    const t = instantOf(day, minuteOf(h), tz);
    if (t > from && t <= to && (modeAt(a, t, tz).briefs.includes(h) || modeAt(a, t - MIN, tz).briefs.includes(h))) out.add(t);
  }
  return [...out].sort((x, y) => x - y);
}
/** The next brief after a time (ISO), or undefined when none comes within eight days. */
export function nextBrief(a: Alerts, ms: number, tz?: string): string | undefined {
  const t = briefsBetween(a, ms, ms + LOOK_DAYS * DAY_MS, tz)[0];
  return t === undefined ? undefined : new Date(t).toISOString();
}

/**
 * Does what has waited since `oldest` go to the owner now: an hour of brief has passed, or the mode of now lets everything
 * alert (the owner is there again: nothing waits any longer).
 */
export const briefDue = (a: Alerts, oldest: number, now: number, tz?: string): boolean =>
  modeAt(a, now, tz).interrupt === "all" || briefsBetween(a, oldest, now, tz).length > 0;

// ---------------------------------------------------------------- a message

export interface AlertMessage { source: Source; /** The sender's id and name. */ from?: string[]; text?: string }
/** Why a message alerted or not. A closed list: the words are the page's. */
export type Why = "mode-all" | "mode-none" | "always" | "never" | "judged-yes" | "judged-no" | "handled" | "taken" | "unsure" | "no-rule";
export interface Decision {
  /** Alert now, at the next brief, never (it is there to be read), or ask for a judgment of the owner's words. */
  alert: "now" | "brief" | "read" | "judge";
  /** Absent while a judgment is asked. */
  why?: Why;
  mode: string;
  /** The rule that decided. */
  rule?: Rule;
  /** At the head of the brief: nobody could tell whether it was urgent. */
  first?: true;
}
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
/** Does a rule match: each key it gives. */
export function matches(r: Rule, m: AlertMessage): boolean {
  if (r.source !== undefined && r.source !== m.source) return false;
  if (r.from !== undefined && !(m.from ?? []).some(f => plain(f) === plain(r.from!))) return false;
  if (r.contains !== undefined && !plain(m.text ?? "").includes(plain(r.contains))) return false;
  return true;
}
/** What happens to a message at a time. The exact rules first, `always` before `never`: a doubt never hides what must alert. */
export function decide(a: Alerts, m: AlertMessage, ms: number, tz?: string): Decision {
  const mode = modeAt(a, ms, tz), c = mode.interrupt;
  if (c === "all") return { alert: "now", why: "mode-all", mode: mode.id };
  if (c === "none") return { alert: "brief", why: "mode-none", mode: mode.id };
  const yes = c.always?.find(r => matches(r, m));
  if (yes) return { alert: "now", why: "always", mode: mode.id, rule: yes };
  const no = c.never?.find(r => matches(r, m));
  if (no) return { alert: "read", why: "never", mode: mode.id, rule: no };
  return c.words ? { alert: "judge", mode: mode.id } : { alert: "brief", why: "no-rule", mode: mode.id };
}
/** A decision once the words were judged: yes alerts, no waits, anything else (no answer, an odd one) is first in the brief. */
export function settle(d: Decision, verdict: unknown): Decision {
  if (d.alert !== "judge") return d;
  if (verdict === "yes") return { alert: "now", why: "judged-yes", mode: d.mode };
  if (verdict === "no") return { alert: "brief", why: "judged-no", mode: d.mode };
  return { alert: "brief", why: "unsure", mode: d.mode, first: true };
}

// ---------------------------------------------------------------- the days ahead

export interface Segment { from: string; to: string; mode: string; interrupt: Mode["interrupt"] }
/** The modes from a time, for `days` days, as segments that touch: what a runtime holds while the engine is stopped. */
export function planAhead(a: Alerts, ms: number, days: number, tz?: string): Segment[] {
  const end = ms + days * DAY_MS, cuts = new Set<number>([ms]);
  const add = (t: number) => { if (t > ms && t < end) cuts.add(t); };
  if (a.now?.until) add(Date.parse(a.now.until));
  const last = localAt(end, tz).day;
  for (let day = localAt(ms, tz).day; day <= last; day = addDays(day, 1)) {
    add(instantOf(day, 0, tz));
    for (const s of a.week ?? []) for (const h of [s.from, s.to]) if (h !== "24:00") add(instantOf(day, minuteOf(h), tz));
  }
  const at = [...cuts].sort((x, y) => x - y), out: Segment[] = [];
  at.forEach((t, i) => {
    const mode = modeAt(a, t, tz), to = new Date(at[i + 1] ?? end).toISOString(), before = out.at(-1);
    if (before?.mode === mode.id) before.to = to;
    else out.push({ from: new Date(t).toISOString(), to, mode: mode.id, interrupt: mode.interrupt });
  });
  return out;
}
