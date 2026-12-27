// How the pages of the alert modes write a time, a mode and a rule. The times are the owner's (the view's zone).
import { instantOf, localAt, type Alerts, type Mode, type Person, type Rule } from "@alta/core/alerts/modes";
import type { Lang } from "../i18n/strings";
import type { AlertsView } from "./source";
import { t, type Key } from "./strings";

const format = (iso: string, tz: string, lang: Lang, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang === "fr" ? "fr" : "en-GB", { timeZone: tz, ...o }).format(new Date(iso));
export const clock = (iso: string, tz: string, lang: Lang) => format(iso, tz, lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
/** The hour alone on the day of `at`, the day with it otherwise. */
export function whenOf(iso: string, v: Pick<AlertsView, "at" | "tz">, lang: Lang): string {
  const time = clock(iso, v.tz, lang);
  return localAt(Date.parse(iso), v.tz).day === localAt(Date.parse(v.at), v.tz).day ? time : t(lang, "day", { day: format(iso, v.tz, lang, { weekday: "short", day: "numeric", month: "short" }), time });
}
export const interruptKey = (m: Pick<Mode, "interrupt">): "all" | "none" | "some" => (typeof m.interrupt === "string" ? m.interrupt : "some");
/** A mode in one line, under its name. */
export const modeLine = (m: Mode, lang: Lang) => [t(lang, `${interruptKey(m)}.short`), ...(m.briefs.length ? [t(lang, "briefs.line", { hours: m.briefs.join(", ") })] : [])].join(" ");
/** What a rule matches: "An agent, from Ada, with “bank”". */
export const ruleWords = (r: Rule, lang: Lang) => [
  r.source ? t(lang, `source.${r.source}` as Key) : t(lang, "rule.any"), ...(r.from ? [t(lang, "rule.fromWho", { name: r.from })] : []), ...(r.contains ? [t(lang, "rule.with", { text: r.contains })] : []),
].join(", ");
/** The ISO time of what a `datetime-local` field holds, on the owner's clocks; undefined while it holds none. */
export function isoOf(field: string, tz: string): string | undefined {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(field);
  return m ? new Date(instantOf(m[1], Number(m[2]) * 60 + Number(m[3]), tz)).toISOString() : undefined;
}
/** This evening (absent once it is past) and tomorrow morning, on the owner's clocks. */
export function endsOf(v: Pick<AlertsView, "at" | "tz">): { tonight?: string; tomorrow: string } {
  const now = Date.parse(v.at), { day } = localAt(now, v.tz), next = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const tonight = instantOf(day, 18 * 60, v.tz);
  return { ...(tonight > now ? { tonight: new Date(tonight).toISOString() } : {}), tomorrow: new Date(instantOf(next, 8 * 60, v.tz)).toISOString() };
}
/** Does something of the file name this mode. */
export const namesMode = (f: Alerts, id: string) => f.mode === id || !!f.week?.some(s => s.mode === id) || !!f.dates?.some(s => s.mode === id);
/** An id for a new mode, from its name, free in the file. */
export function idFor(title: string, f: Alerts): string {
  const base = (title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "") || "mode").slice(0, 36), taken = [...f.modes.map(m => m.id), "week"];
  return freeId(base, taken);
}
/** This id, or the first of `<id>-2`, `<id>-3`… that is not taken. */
export function freeId(base: string, taken: readonly string[]): string {
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}
/** The file with the people its modes name, and no other. */
export function withPeople(f: Alerts, people: readonly Person[]): Alerts {
  const { people: _p, ...rest } = f, named = people.filter(p => f.modes.some(m => m.before?.some(b => "person" in b && b.person === p.id))).map(p => ({ ...p, name: p.name.trim(), share: p.share.trim() }));
  return { ...rest, ...(named.length ? { people: named } : {}) };
}
