// What the quest types look like and how they are grouped (lot Q1). Pure: no DOM, no state, so tests run it in Node.
// Every type has a glyph and a word, so it reads without colour; the colour is only a second cue.

import { QUEST_TYPES, type QuestType, type QuestView } from "../../../core/quests/standard";

export interface TypeMeta {
  /** A shape that differs from every other type's (read without colour). */
  glyph: string;
  /** Order in the journal and in the tracker. */
  order: number;
  /** The journal section that holds this type; campaign and instant stay in their acts. */
  section: string | null;
}

// U+FE0E asks for the text form of a glyph (no colour emoji).
export const TYPE_META: Record<QuestType, TypeMeta> = {
  daily: { glyph: "☀︎", order: 10, section: "daily" },
  repeatable: { glyph: "⟳", order: 20, section: "repeatable" },
  repair: { glyph: "✚", order: 30, section: "repair" },
  system: { glyph: "⚙︎", order: 40, section: "system" },
  personal: { glyph: "✎", order: 50, section: "personal" },
  instant: { glyph: "⚡︎", order: 60, section: null },
  campaign: { glyph: "◆", order: 0, section: null },
};

/** The journal sections of the lot, in order (the campaign heading is put above the acts). */
export const SECTIONS = ["daily", "repeatable", "repair", "system", "personal"] as const;
export type SectionId = (typeof SECTIONS)[number];

export const typesInOrder = (): QuestType[] => [...QUEST_TYPES].sort((a, b) => TYPE_META[a].order - TYPE_META[b].order);
export const sectionOf = (v: QuestView): string | null => TYPE_META[v.type]?.section ?? null;

const pad = (n: number) => String(n).padStart(2, "0");
/** "HH:MM" of a time, local to the offset given (minutes east of UTC). */
export function clock(ms: number, tzOffsetMin: number): string {
  const d = new Date(ms + tzOffsetMin * 60000);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
/** Whether two times fall on the same local day. */
export function sameDay(a: number, b: number, tzOffsetMin: number): boolean {
  const day = (ms: number) => Math.floor((ms + tzOffsetMin * 60000) / 86400000);
  return day(a) === day(b);
}
export function weekday(ms: number, tzOffsetMin: number, lang: string): string {
  return new Date(ms + tzOffsetMin * 60000).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { weekday: "long", timeZone: "UTC" });
}

export type Line = { key: string; vars?: Record<string, string | number> };

/**
 * The line that says when a quest comes back: a plain clock time, never a countdown (no pressure).
 * daily: "Resets at 00:00" (or "Resets Monday at 00:00" for a weekly one); repeatable at rest: "Again at 14:30".
 */
export function timeLine(v: QuestView, now: number, tzOffsetMin: number, lang: string): Line | null {
  if (!v.resetsAt) return null;
  const time = clock(v.resetsAt, tzOffsetMin);
  const today = sameDay(v.resetsAt, now, tzOffsetMin);
  if (v.type === "daily") {
    return v.quest.reset?.every === "week" ? { key: "qt.resetsWeek", vars: { day: weekday(v.resetsAt, tzOffsetMin, lang), time } } : { key: "qt.resetsAt", vars: { time } };
  }
  if (v.type === "repeatable" && v.status === "cooldown") {
    return today ? { key: "qt.againAt", vars: { time } } : { key: "qt.againOn", vars: { day: weekday(v.resetsAt, tzOffsetMin, lang), time } };
  }
  return null;
}

/** The short state a card shows next to its type. */
export function stateLine(v: QuestView): Line | null {
  if (v.reopened) return { key: "qt.redo" };
  if (v.type === "daily" && v.status === "done") return { key: v.quest.reset?.every === "week" ? "qt.doneWeek" : "qt.doneToday" };
  if (v.type === "repeatable") {
    if (v.ready) return { key: "qt.ready" };
    if (v.quest.repeat?.max && v.count >= v.quest.repeat.max) return { key: "qt.capped" };
    if (v.count > 0) return { key: "qt.count", vars: { n: v.count } };
  }
  return null;
}

/** Groups items by quest type, in the order of TYPE_META; within a type, the order is kept. */
export function groupByType<T>(items: T[], typeOf: (x: T) => QuestType): { type: QuestType; items: T[] }[] {
  const out: { type: QuestType; items: T[] }[] = [];
  for (const type of typesInOrder()) {
    const these = items.filter(x => typeOf(x) === type);
    if (these.length) out.push({ type, items: these });
  }
  return out;
}

/**
 * How many quests of each type the tracker may show by itself, and how many lines in all: four, the first one (the
 * campaign's) with its next step and its bar, the others one line each. The types are told in the journal.
 */
export const TRACKER_CAPS: Record<QuestType, number> = { campaign: 3, daily: 3, repeatable: 2, repair: 2, system: 2, personal: 2, instant: 2 };
export const TRACKER_LINES = 4;

/**
 * The tracker, grouped by type. The quests the owner tracks come first (they replace the campaign's own choice).
 * Then every type that has something gets one line (a type never pushes another one out), and the lines left are
 * shared in the order of the types, up to each type's cap. Within a type: ready to turn in, in progress, then to do,
 * the main quests first. A daily done for today, a repeatable at rest and a locked quest are left out.
 */
export function trackerPlan(views: QuestView[], tracked: string[] = [], lines = TRACKER_LINES): { type: QuestType; items: QuestView[] }[] {
  const live = (v: QuestView) => v.status === "active" || v.status === "open";
  const wanted = (v: QuestView) => live(v) || (v.type === "repeatable" && !!v.ready);
  const pinned = tracked.map(uid => views.find(v => v.quest.uid === uid)).filter((v): v is QuestView => !!v && wanted(v)).slice(0, 5);
  const picked = new Set(pinned);
  const rank = (v: QuestView) => (v.ready ? 0 : v.status === "active" ? 1 : 2) * 10000 + (v.quest.main ? 0 : 1000) + v.quest.act;
  // Tracked quests stand for the campaign; the cycles (dailies, repeatables, repairs…) are still shown.
  const types = typesInOrder().filter(t => !(pinned.length && (t === "campaign" || t === "instant")));
  const queue = new Map(types.map(t => [t, views.filter(v => v.type === t && wanted(v) && !picked.has(v)).sort((a, b) => rank(a) - rank(b))]));
  const room = (t: QuestType) => [...picked].filter(v => v.type === t).length < TRACKER_CAPS[t];
  for (const t of types) if (picked.size < lines && room(t) && !pinned.some(v => v.type === t)) { const v = queue.get(t)!.shift(); if (v) picked.add(v); }
  for (const t of types) while (picked.size < lines && room(t) && queue.get(t)!.length) picked.add(queue.get(t)!.shift()!);
  return groupByType([...picked], v => v.type);
}
