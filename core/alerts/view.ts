// What a page and `alta alerts` show of the owner's alert modes (docs/standards/alta-alerts-0.1.md §6): the mode of now, the
// next brief, and the messages with why each alerted or not. Pure: what was read, the time and the zone are parameters.

import { alertsDefault, instantOf, localAt, modeAt, nextBrief, planAhead, type Alerts, type Person, type Rule, type Source, type WeekSlot, type Why } from "./modes";
import { titleOf, whoSaid, type Answer, type Said, type Tried } from "./words";

/** A message of the log, as the server keeps it. */
export interface Logged {
  id: string; at: string; source: Source; from?: string[]; agent?: string; channel?: string; text: string;
  /** `new` while it is not decided, `asked` while the last of `tried` tries to settle it before it alerts. */
  alert: "new" | "asked" | "now" | "brief" | "read"; why?: Why; rule?: Rule; mode?: string;
  /** When it alerted, and when a brief gave it. */
  rang?: string; briefed?: string;
  /** Who was asked before the alert, in order: an agent (its runtime name) with what it said of it, or a person (their id) with
   *  what became of it; and the end of the time the last one has. */
  tried?: { agent?: string; person?: string; did?: string; answer?: Answer }[]; until?: string;
}
/** An agent a mode can name: its runtime name, and its title. */
export interface AlertAgent { id: string; title: { en: string; fr: string } | string }
export interface AlertRow { id: string; at: string; source: Source; who: string; title: string; alert: Logged["alert"]; channel?: string; why?: Why; rule?: Rule; mode?: string; briefed?: string; tried?: Tried[]; until?: string }
/** A group of a channel where someone else than the owner can answer. */
export interface AlertPlace { channel: "telegram"; to: string; title?: string }
/** Whether the model answers, since when, and what it said when it does not. */
export interface Judge { ok: boolean; at: string; error?: string }
export interface AlertsView {
  at: string; tz: string; file: Alerts;
  /** The owner has a file; what is wrong with it (it is then not used). */
  own: boolean; problems: string[];
  now: { mode: string; title: string; all: boolean; until?: string; chosen: boolean };
  nextBrief?: string; lastBrief?: string;
  /** The alert channel, or null: nothing is then without a sound. */
  channel: string | null;
  /** The channels where a message can leave without a sound. */
  silent: string[];
  /** Does the runtime's model judge the messages (alta-alerts-0.1 §5): what it answered last, with why when it does not. Absent
   *  until it was asked: a mode without words asks nothing. */
  judge?: Judge;
  /** The agents a mode can ask before it alerts; empty when this server may ask none. */
  agents: AlertAgent[];
  /** Where a person can be asked; empty when this runtime cannot ask one. */
  places: AlertPlace[];
  waiting: number;
  messages: AlertRow[];
}

const DAY_MS = 86_400_000, MAX_ROWS = 200;
/** The title of an agent, or its id when none is known. */
export const agentTitle = (agents: readonly AlertAgent[], id: string, lang: "en" | "fr"): string => { const t = agents.find(a => a.id === id)?.title; return typeof t === "string" ? t : t?.[lang] ?? id; };
/** Who was asked, by their names. */
const triedOf = (m: Logged, agents: readonly AlertAgent[], people: readonly Person[], lang: "en" | "fr"): Tried[] => (m.tried ?? []).map(x => ({
  by: x.person ? people.find(p => p.id === x.person)?.name ?? x.person : agentTitle(agents, x.agent ?? "", lang), ...(x.did ? { did: x.did } : {}), ...(x.answer ? { answer: x.answer } : {}),
}));
/** A message as the words need it: its sender's name, when it has another one than its id. */
export const said = (m: Logged, agents: readonly AlertAgent[] = [], people: readonly Person[] = [], lang: "en" | "fr" = "en"): Said => ({
  source: m.source, name: (m.from ?? []).find(f => f !== m.agent) ?? m.agent, text: m.text, at: m.at, ...(m.why === "unjudged" ? { unjudged: true } : {}),
  ...(m.tried ? { tried: triedOf(m, agents, people, lang) } : {}),
});
/** Does it wait for a brief. */
export const waits = (m: Logged): boolean => m.alert === "brief" && !m.briefed;

export interface ToView { file: Alerts; own: boolean; problems: string[]; messages: readonly Logged[]; channel: string | null; silent: string[]; agents?: AlertAgent[]; places?: AlertPlace[]; judge?: Judge; now: number; tz: string; lang: "en" | "fr" }
export function viewOf({ file, own, problems, messages, channel, silent, agents = [], places = [], judge, now, tz, lang }: ToView): AlertsView {
  const mode = modeAt(file, now, tz), last = messages.reduce((b, m) => (m.briefed && m.briefed > b ? m.briefed : b), "");
  // Since the last brief, and at least the owner's day: what was read this morning is still there to be corrected.
  const from = Math.min(last ? Date.parse(last) : now, instantOf(localAt(now, tz).day, 0, tz));
  const hold = planAhead(file, now, 8, tz)[0], next = nextBrief(file, now, tz);
  return {
    at: new Date(now).toISOString(), tz, file, own, problems,
    now: { mode: mode.id, title: mode.title, all: mode.interrupt === "all", ...(hold && Date.parse(hold.to) - now < 8 * DAY_MS ? { until: hold.to } : {}), chosen: !!file.now && (!file.now.until || now < Date.parse(file.now.until)) },
    ...(next ? { nextBrief: next } : {}), ...(last ? { lastBrief: last } : {}),
    channel, silent, agents, places, ...(judge ? { judge } : {}),
    waiting: messages.filter(waits).length,
    messages: messages.filter(m => waits(m) || m.alert === "asked" || Date.parse(m.at) >= from).reverse().slice(0, MAX_ROWS).map(m => ({
      id: m.id, at: m.at, source: m.source, who: whoSaid(said(m), lang), title: titleOf(m.text), alert: m.alert, ...(m.channel ? { channel: m.channel } : {}),
      ...(m.why ? { why: m.why } : {}), ...(m.rule ? { rule: m.rule } : {}), ...(m.mode ? { mode: m.mode } : {}), ...(m.briefed ? { briefed: m.briefed } : {}),
      ...(m.tried ? { tried: triedOf(m, agents, file.people ?? [], lang) } : {}), ...(m.alert === "asked" && m.until ? { until: m.until } : {}),
    })),
  };
}

/** The demo (content/demo/alerts.demo.json): a week and messages in both languages, at a time of its own. */
export interface AlertsDemo { now: string; tz: string; channel: string; silent: string[]; agents: AlertAgent[]; places: AlertPlace[]; people: (Omit<Person, "share"> & { share: { en: string; fr: string } })[]; week: WeekSlot[]; messages: (Omit<Logged, "id" | "text"> & { text: { en: string; fr: string } })[] }
export const demoView = (d: AlertsDemo, lang: "en" | "fr"): AlertsView => viewOf({
  file: { ...alertsDefault(lang), week: d.week, people: d.people.map(p => ({ ...p, share: p.share[lang] })) }, own: true, problems: [], channel: d.channel, silent: d.silent, agents: d.agents, places: d.places, now: Date.parse(d.now), tz: d.tz, lang,
  messages: d.messages.map((m, i) => ({ ...m, id: `demo-${i}`, text: m.text[lang] })),
});
