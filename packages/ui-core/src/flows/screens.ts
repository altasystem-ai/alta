// The guide as a few screens (alta-onboarding 0.3, `screens`, RFC 0018): the questions first, then one list of what is
// installed, agreed to once, then the install. Pure: it reads the guide and the journey (./journey.ts), it keeps
// nothing and talks to no one; <alta-setup> draws it.
//
//   questionsOf(guide, view)            the screens with what each asks on this machine
//   answersOf(guide, view, picks)       each question's answer now: picked here, else the one the machine keeps
//   rowsOf(guide, view, answers, on)    the lines of the install, for these answers, with their state
//   nextOf(guide, view, rows, answers)  the step the install does next, or null when nothing is left
//   readyOf(guide, view)               whether the agent answers already (`screens.ready`), the rest still to install
//   weightOf(guide, view, rows, answers) the megabytes and the minutes still to go (estimates)
//   cardOf(guide, view, answers, until) what is being made, as far as the questions already passed say it
import type { GuideScreens, InstallRow, QuestionScreen, ScreenAsk } from "../../../../core/onboarding/onboarding";
import type { Choice } from "../../../../core/quests/standard";
import type { Host } from "../../../../core/platform/platform";
import type { Text } from "../model";
import { choiceRows } from "./choice";
import type { JourneyStep, JourneyView } from "./journey";
import type { FieldSpec } from "./values";

export type { GuideScreens, InstallRow, QuestionScreen, ScreenAsk };
export const SETUP_PHASES = ["loading", "start", "questions", "review", "install", "done", "error"] as const;
export type SetupPhase = (typeof SETUP_PHASES)[number];

export const screensOf = (onboarding: unknown): GuideScreens | undefined => (onboarding as { screens?: GuideScreens } | null | undefined)?.screens;
export const refOfStep = (s: Pick<JourneyStep, "beat" | "step">): string => `${s.beat}/${s.step}`;
const find = (v: JourneyView, ref: string) => v.steps.find(s => refOfStep(s) === ref);
const choicesOf = (s: JourneyStep) => (s.def.choices ?? []) as Choice[];
export const fieldOf = (s: JourneyStep): FieldSpec | undefined => (choicesOf(s).length ? undefined : ((s.def.inputs ?? []) as FieldSpec[])[0]);

export interface Asked { ask: ScreenAsk; step: JourneyStep; /** Drawn: a real choice, or a text. Else its one answer is given by itself. */ shown: boolean; only?: string }
export interface AskedScreen { screen: QuestionScreen; asks: Asked[] }

/** Is this step in a beat another answer than the one given brings (`screens.beats`)? */
const leftOut = (g: GuideScreens, beat: string, answers: Readonly<Record<string, string>>): boolean =>
  (g.beats ?? []).some(b => b.id === beat && !b.when.is.includes(answers[b.when.step] ?? ""));
const beatOf = (ref: string) => ref.slice(0, ref.indexOf("/"));

/** The screens with their questions on this machine, for these answers: one whose questions have each a single answer is not shown. */
export function questionsOf(g: GuideScreens, v: JourneyView, host?: Host, answers: Readonly<Record<string, string>> = {}): AskedScreen[] {
  return g.questions.filter(q => !q.asks.every(a => leftOut(g, beatOf(a.step), answers))).map(screen => ({
    screen,
    asks: screen.asks.flatMap((ask): Asked[] => {
      const step = find(v, ask.step);
      if (!step || step.state === "skipped") return [];
      const rows = choiceRows(choicesOf(step), host, undefined);
      if (!rows.length) return fieldOf(step) ? [{ ask, step, shown: true }] : [];
      const can = rows.filter(r => !r.off);
      return [{ ask, step, shown: rows.length > 1, ...(can.length === 1 ? { only: can[0].choice.id } : {}) }];
    }),
  })).filter(x => x.asks.some(a => a.shown));
}

/** What a question proposes before anyone answers: the kept answer, the recommended choice, the field's own default, the first idea. */
export function proposed(a: Asked, host?: Host): string | undefined {
  if (a.step.answer !== undefined) return a.step.answer;
  if (a.only) return a.only;
  const f = fieldOf(a.step);
  if (f) return f.default !== undefined && f.default !== "" ? String(f.default) : a.ask.ideas?.[0];
  const can = choiceRows(choicesOf(a.step), host, undefined).filter(r => !r.off);
  return (can.find(r => r.choice.recommended) ?? can[0])?.choice.id;
}

/** Every answer by step: picked here first, else what the machine keeps. */
export function answersOf(v: JourneyView, picks: Readonly<Record<string, string>> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of v.steps) if (s.answer !== undefined) out[refOfStep(s)] = s.answer;
  return { ...out, ...picks };
}

export const ROW_STATES = ["todo", "done"] as const;
export interface RowView {
  row: InstallRow;
  /** Its steps on this machine, the guide's order. */
  steps: JourneyStep[];
  state: (typeof ROW_STATES)[number];
  optional: boolean;
  on: boolean;
  /** Only an account to connect: said in what will be asked, not in what is installed. */
  account: boolean;
}

/** The lines of the install for these answers: a line whose `when` does not hold, or with no step here, is left out. */
export function rowsOf(g: GuideScreens, v: JourneyView, answers: Readonly<Record<string, string>>, on: Readonly<Record<string, boolean>> = {}): RowView[] {
  const out: RowView[] = [];
  for (const row of g.install) {
    if (row.when && !row.when.is.includes(answers[row.when.step] ?? "")) continue;
    if (row.steps.every(r => leftOut(g, beatOf(r), answers))) continue;
    // The sign-in of an answer just given is not served yet: the line is shown from the guide alone.
    const steps = row.steps.map(r => find(v, r)).filter((s): s is JourneyStep => !!s && s.state !== "skipped");
    const account = row.steps.some(r => /\/signin-/.test(r)) && !!row.asks;
    if (!steps.length && !account) continue;
    const keeps = row.optional?.answer ? answers[row.optional.answer] : undefined;
    const isOn = !row.optional || (on[row.id] ?? (keeps !== undefined ? keeps === "true" : row.optional.on));
    out.push({ row, steps, state: steps.length > 0 && steps.every(s => s.state === "done") ? "done" : "todo", optional: !!row.optional, on: isOn, account });
  }
  return out;
}

/** The step the install does next: the first of the guide's steps not done, the lines left out passed over. */
export function nextOf(g: GuideScreens, v: JourneyView, rows: readonly RowView[], answers: Readonly<Record<string, string>> = {}): JourneyStep | null {
  const wanted = new Set(rows.filter(r => r.on).flatMap(r => r.row.steps));
  const named = new Set(g.install.flatMap(r => r.steps));
  for (const s of v.steps) {
    if (s.state === "done" || s.state === "skipped" || leftOut(g, s.beat, answers)) continue;
    const ref = refOfStep(s);
    // A sign-in the guide lists nowhere comes from an answer changed since (Telegram picked once the agent is ready): it
    // is played where it was asked, and an install that ended stays ended.
    if (named.has(ref) ? !wanted.has(ref) : s.optional || /\/signin-/.test(ref)) continue;
    return s;
  }
  return null;
}

/** The agent answers (`screens.ready`, RFC 0051): that step is done. False when the guide names none. */
export const readyOf = (g: GuideScreens, v: JourneyView): boolean => !!g.ready && find(v, g.ready)?.state === "done";

/** The answer the guide gives by itself to a question it does not ask (`screens.answers`, a single choice), or undefined. */
export function givenAnswer(g: GuideScreens, step: JourneyStep, answers: Readonly<Record<string, string>>, host?: Host): string | undefined {
  const ref = refOfStep(step);
  const a = g.answers?.find(x => x.step === ref);
  if (a) return a.is ?? (a.as ? answers[a.as] : undefined);
  const row = g.install.find(r => r.optional?.answer === ref);
  if (row) return answers[ref] ?? String(row.optional!.on);
  const asked = g.questions.some(q => q.asks.some(x => x.step === ref));
  if (asked && answers[ref] !== undefined) return answers[ref];
  const can = choiceRows(choicesOf(step), host, undefined).filter(r => !r.off);
  return can.length === 1 ? can[0].choice.id : undefined;
}

/** What is left to download and to wait, from the lines on and not done (the guide's estimates). */
export function weightOf(rows: readonly RowView[]): { mb: number; minutes: number; total: number } {
  let mb = 0, minutes = 0, total = 0;
  for (const r of rows) if (r.on) {
    total += r.row.minutes ?? 1;
    if (r.state === "done") continue;
    mb += r.row.size ?? 0; minutes += r.row.minutes ?? 1;
  }
  return { mb, minutes, total };
}

/** Where a run was when its pace began to be read (at each of its phases again), and when (ms). */
export interface Pace { run: string; phase?: string; at: number; percent: number }
/**
 * The minutes a run still needs, at the pace it has gone since `from`; undefined while too little was seen to tell. A
 * large download on a slow network takes far longer than the row's estimate: what is said then is what is measured.
 */
export function runMinutesLeft(from: Pace | undefined, now: Pace): number | undefined {
  if (!from || from.run !== now.run || from.phase !== now.phase) return undefined;
  const ms = now.at - from.at, gone = now.percent - from.percent;
  if (ms < 30_000 || gone < 3 || now.percent >= 100) return undefined;
  return ((100 - now.percent) * ms) / gone / 60_000;
}

export interface MadeCard { icon?: string; name?: string | Text; kind?: Text; facts: { label: Text; values: (string | Text)[]; icon?: string }[] }
/** What is being made, as the screens before `until` answered it. */
export function cardOf(g: GuideScreens, v: JourneyView, answers: Readonly<Record<string, string>>, until = Infinity): MadeCard {
  const c = g.card;
  if (!c) return { facts: [] };
  const passed = new Set(g.questions.slice(0, until).flatMap(q => q.asks.map(a => a.step)));
  const said = (ref: string | undefined) => {
    if (!ref || !passed.has(ref) || answers[ref] === undefined) return undefined;
    const s = find(v, ref);
    const ch = s && choicesOf(s).find(x => x.id === answers[ref]);
    return { text: (ch ? (ch.label as Text) : answers[ref]) as string | Text, icon: ch?.icon };
  };
  const name = said(c.name), kind = said(c.kind);
  return {
    icon: said(c.icon)?.icon, name: name?.text ?? kind?.text, ...(name && kind ? { kind: kind.text as Text } : {}),
    facts: c.facts.map(f => { const all = f.steps.map(said).filter(x => !!x); return { label: f.label, values: all.map(x => x!.text), icon: all[0]?.icon }; }),
  };
}
