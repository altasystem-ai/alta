// The budget of messages to the owner about decisions (docs/standards/alta-decisions-0.1.md §4, RFC 0022 §5): one
// per machine, across spaces, for what the engine sends outside the apps. A message is a digest, never an item: how
// many items wait, per space, by the spaces' titles; an open item is named again at most twice. This module says when
// the next message may leave (`nextMessage`), what a digest holds (`digestOf`) and its words (`digestText`). The
// sending is the server's, through the owner's alert channel. Pure: the settings, the times of the messages sent, the
// queue, the time and the owner's time zone are parameters. No disk, no clock, no network.

import { GAP, MAX_PER_DAY, MAX_REMINDED, QUIET, type Decision, type DecisionAsk, type Decisions, type Notify } from "./queue";

/** `[notify]` of `~/.config/alta/system.toml`, each key optional. */
export interface NotifySettings { perDay?: number; quiet?: string; gap?: string }
/** What applies when `[notify]` says nothing. */
export const NOTIFY_DEFAULTS: Required<NotifySettings> = { perDay: 4, quiet: "21:00-08:00", gap: "2h" };
/** An open item is named again after one day, then after three (`reminded` 1, then 2). */
export const REMIND_AFTER_DAYS = [1, 3] as const;
const MIN = 60_000, DAY = 86_400_000;

/** Why these settings cannot be written (empty: they can). */
export function notifyProblems(s: unknown): string[] {
  const p: string[] = [];
  if (!s || typeof s !== "object" || Array.isArray(s)) return ["notify: an object { perDay?, quiet?, gap? }"];
  const o = s as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!["perDay", "quiet", "gap"].includes(k)) p.push(`${k}: unknown key`);
  if (o.perDay !== undefined && (!Number.isInteger(o.perDay) || (o.perDay as number) < 0 || (o.perDay as number) > MAX_PER_DAY)) p.push(`perDay: 0 to ${MAX_PER_DAY}`);
  if (o.quiet !== undefined && (typeof o.quiet !== "string" || !QUIET.test(o.quiet))) p.push("quiet: HH:MM-HH:MM, the owner's time");
  if (o.gap !== undefined && (typeof o.gap !== "string" || !GAP.test(o.gap) || gapMs(o.gap) > DAY)) p.push("gap: 1m to 24h, in minutes or hours: 30m, 2h");
  return p;
}

/** The settings with their defaults. */
export const notifySettings = (s: NotifySettings = {}): Required<NotifySettings> => ({ ...NOTIFY_DEFAULTS, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) });

export const gapMs = (gap: string): number => { const m = GAP.exec(gap); return m ? Number(m[1]) * (m[2] === "h" ? 60 * MIN : MIN) : 0; };

/** The owner's local date and minute of the day at a time, in a time zone (an IANA name; UTC when it is not one). */
export function localTime(iso: string, tz = "UTC"): { day: string; minute: number } {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso)); }
  catch { return localTime(iso, "UTC"); }
  const get = (t: string) => parts.find(x => x.type === t)?.value ?? "00";
  return { day: `${get("year")}-${get("month")}-${get("day")}`, minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** The quiet hours as minutes of the day: [start, end); equal ends mean none. */
const quietOf = (q: string): [number, number] => { const m = QUIET.exec(q); return m ? [Number(m[1]) * 60 + Number(m[2]), Number(m[3]) * 60 + Number(m[4])] : [0, 0]; };
/** Is this minute of the day in the quiet hours? */
export function inQuiet(minute: number, quiet: string): boolean {
  const [a, b] = quietOf(quiet);
  if (a === b) return false;
  return a < b ? minute >= a && minute < b : minute >= a || minute < b;
}

/** The messages sent on the owner's day of `now`. */
export const usedOn = (sent: readonly string[], now: string, tz?: string) => { const day = localTime(now, tz).day; return sent.filter(s => localTime(s, tz).day === day).length; };

/** The first time at or after `from` when a message may leave: out of the quiet hours, gap after the last, under the day's count. */
function firstFree(s: Required<NotifySettings>, sent: readonly string[], from: number, tz?: string): number | null {
  if (s.perDay <= 0) return null;
  const last = sent.map(x => Date.parse(x)).filter(Number.isFinite).sort((a, b) => b - a)[0];
  let t = Math.max(from, last !== undefined ? last + gapMs(s.gap) : from);
  for (let n = 0; n < 16; n++) {
    const iso = new Date(t).toISOString();
    const { minute } = localTime(iso, tz);
    if (inQuiet(minute, s.quiet)) { const end = quietOf(s.quiet)[1]; t += (((end - minute) % 1440) + 1440) % 1440 * MIN || MIN; continue; }
    if (usedOn(sent, iso, tz) >= s.perDay) { t += (1440 - minute) * MIN; continue; }
    return t;
  }
  return null;
}

/** When the quiet hours last ended, at or before `now` (null: none in the last two days, or no quiet hours). */
function lastQuietEnd(quiet: string, now: number, tz?: string): number | null {
  const [a, b] = quietOf(quiet);
  if (a === b) return null;
  const { minute } = localTime(new Date(now).toISOString(), tz);
  if (inQuiet(minute, quiet)) return lastQuietEnd(quiet, now - ((minute - a + 1440) % 1440) * MIN - MIN, tz);
  return now - ((minute - b + 1440) % 1440) * MIN;
}

/** Is a reminder due for this item now: named again after one day, then after three, never before its `later`. */
export function reminderDue(d: Pick<Decision, "since" | "reminded" | "later">, now: string): boolean {
  if (d.reminded >= MAX_REMINDED) return false;
  const n = Date.parse(now);
  if (d.later && Date.parse(d.later) > n) return false;
  return n - Date.parse(d.since) >= (REMIND_AFTER_DAYS[d.reminded as 0 | 1] ?? Infinity) * DAY;
}

/** The items that wait for a message: open and not put aside. */
export const waiting = (q: Pick<Decisions, "open">, now: string) => q.open.filter(d => !d.later || Date.parse(d.later) <= Date.parse(now));

export interface MessageContext {
  /** When the messages about decisions were sent (ISO dates). */
  sent: readonly string[];
  now: string;
  /** The owner's time zone (an IANA name). Default UTC. */
  tz?: string;
}

/**
 * May a message leave now, and when may the next one? A message is due when something waits and there is something
 * to say: an item opened since the last message, a reminder due, or no message yet since the quiet hours ended (the
 * day's digest). It leaves when the gap has passed, outside the quiet hours, under the day's count; over the budget, it
 * waits for the next free time (`at`). With `perDay` 0, nothing ever leaves (the apps only).
 */
export function nextMessage(settings: NotifySettings, q: Pick<Decisions, "open">, ctx: MessageContext): { now: boolean; at?: string; used: number; due: boolean } {
  const s = notifySettings(settings);
  const n = Date.parse(ctx.now);
  const used = usedOn(ctx.sent, ctx.now, ctx.tz);
  const items = waiting(q, ctx.now);
  const last = ctx.sent.map(x => Date.parse(x)).filter(Number.isFinite).sort((a, b) => b - a)[0] ?? -Infinity;
  const quietEnd = lastQuietEnd(s.quiet, n, ctx.tz);
  const fresh = items.some(d => Date.parse(d.since) > last) || items.some(d => reminderDue(d, ctx.now)) || (quietEnd !== null && last < quietEnd);
  const due = items.length > 0 && fresh;
  if (!due) return { now: false, used, due };
  const t = firstFree(s, ctx.sent, n, ctx.tz);
  if (t === null) return { now: false, used, due };
  return { now: t <= n, ...(t > n ? { at: new Date(t).toISOString() } : {}), used, due };
}

/** The queue's `notify`: the budget as a page shows it ("Next message at 08:00"), never computed by the page. */
export function notifyState(settings: NotifySettings, q: Pick<Decisions, "open">, ctx: MessageContext): Notify {
  const s = notifySettings(settings);
  const m = nextMessage(s, q, ctx);
  return { perDay: s.perDay, quiet: s.quiet, gap: s.gap, used: m.used, ...(m.due && (m.at || m.now) ? { next: m.at ?? new Date(Date.parse(ctx.now)).toISOString() } : {}) };
}

/** What one message holds: counts, the spaces' titles, the chart's words of the oldest item. Never a run's title, an
 *  agent's words, a comment or an item a run wrote. */
export interface Digest {
  total: number;
  /** Per space, most first; `space` absent for the machine scope. */
  spaces: { space?: string; title?: string; count: number }[];
  /** The items named again: how long they have waited, what they ask, their space's title. */
  reminders: { id: string; days: number; ask: DecisionAsk; space?: string; title?: string }[];
  /** The chart's words of the oldest item. */
  oldest?: { title: { en: string; fr?: string }; space?: string };
}

/** The digest of the queue now (`spaces`: the spaces' titles by id, RFC 0020), and the queue with the reminders counted. */
export function digestOf(q: Decisions, now: string, spaces: Readonly<Record<string, string>> = {}): { digest: Digest; queue: Decisions } {
  const items = waiting(q, now);
  const by = new Map<string, number>();
  for (const d of items) by.set(d.space ?? "", (by.get(d.space ?? "") ?? 0) + 1);
  const titleOf = (sp?: string) => (sp && Object.hasOwn(spaces, sp) ? String(spaces[sp]).replace(/[\r\n]+/g, " ").slice(0, 80) : undefined);
  const groups = [...by.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([sp, count]) => ({ ...(sp ? { space: sp } : {}), ...(titleOf(sp) ? { title: titleOf(sp) } : {}), count }));
  const due = items.filter(d => reminderDue(d, now));
  const reminders = due.map(d => ({ id: d.id, days: Math.floor((Date.parse(now) - Date.parse(d.since)) / DAY), ask: d.ask, ...(d.space ? { space: d.space } : {}), ...(titleOf(d.space) ? { title: titleOf(d.space) } : {}) }));
  const first = items[0];
  const digest: Digest = { total: items.length, spaces: groups, reminders, ...(first ? { oldest: { title: { en: first.title.en, ...(first.title.fr ? { fr: first.title.fr } : {}) }, ...(first.space ? { space: first.space } : {}) } } : {}) };
  const named = new Set(due.map(d => d.id));
  const open = q.open.map(d => (named.has(d.id) ? { ...d, reminded: Math.min(MAX_REMINDED, d.reminded + 1) as 0 | 1 | 2 } : d));
  return { digest, queue: { ...q, open } };
}

const ASK_WORDS: Record<DecisionAsk, { en: string; fr: string }> = {
  review: { en: "Review", fr: "Relire" }, pick: { en: "Choose", fr: "Choisir" }, files: { en: "Files", fr: "Fichiers" },
  text: { en: "Write", fr: "Écrire" }, card: { en: "Agree", fr: "Accepter" }, confirm: { en: "Confirm", fr: "Confirmer" },
};

/** The words of a message, in English or French, addressing nobody: "3 decisions are waiting: 2 for Acme, 1 for Studio." */
export function digestText(d: Digest, lang: "en" | "fr" = "en"): string {
  const machine = lang === "fr" ? "la machine" : "the machine";
  const name = (g: { space?: string; title?: string }) => g.title ?? g.space ?? machine;
  const head = lang === "fr" ? `${d.total} décision${d.total > 1 ? "s" : ""} en attente` : `${d.total} decision${d.total > 1 ? "s are" : " is"} waiting`;
  const split = d.spaces.length > 1 ? (lang === "fr" ? " : " : ": ") + d.spaces.map(g => `${g.count} ${lang === "fr" ? "pour" : "for"} ${name(g)}`).join(", ") : "";
  const lines = [`${head}${split}.`];
  for (const r of d.reminders) {
    const ask = ASK_WORDS[r.ask][lang];
    const where = r.space || r.title ? ` (${name(r)})` : "";
    lines.push(lang === "fr" ? `En attente depuis ${r.days} jour${r.days > 1 ? "s" : ""} : ${ask}${where}.` : `Waiting for ${r.days} day${r.days > 1 ? "s" : ""}: ${ask}${where}.`);
  }
  return lines.join("\n");
}
