// The guide as a few screens (alta-onboarding 0.3, `screens`, RFC 0018): the questions first, then one list of what is
// installed, agreed to once, then the install. Pure: it reads the guide and the journey (./journey.ts), it keeps
// nothing and talks to no one; <alta-setup> draws it.
//
//   questionsOf(guide, view)            the screens with what each asks on this machine
//   answersOf(guide, view, picks)       each question's answer now: picked here, else the one the machine keeps
//   rowsOf(guide, view, answers, on)    the lines of the install, for these answers, with their state
//   onMachine(rows, memory, holds)      the same lines on this machine: its model, nothing downloaded twice
//   nextOf(guide, view, rows, answers)  the step the install does next, or null when nothing is left
//   readyOf(guide, view, rows, answers) whether only lines in the background are left (`background`): the app can be opened
//   weightOf(guide, view, rows, answers) the megabytes to download and on the disk, and the minutes still to go (estimates)
//   shortOf(rows)                       what the machine lacks for a line to install, said before anything starts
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

export interface Asked { ask: ScreenAsk; step: JourneyStep; /** Drawn: a real choice, or a text. Else its one answer is given by itself. */ shown: boolean; only?: string; /** The choices an earlier answer rules out, with the reason (`off`, RFC 0065). */ off?: Record<string, Text> }
export interface AskedScreen { screen: QuestionScreen; asks: Asked[] }

/** Is this question asked with these answers: no `when`, or the answer it waits for, itself asked (RFC 0058)? */
const askedNow = (g: GuideScreens, q: QuestionScreen, answers: Readonly<Record<string, string>>): boolean => broughtBy(g, q.when, answers);
/** The same for one question of a screen, its own `when` counted (RFC 0059): the hour of a brief turned off is not asked. */
const askNow = (g: GuideScreens, ref: string, answers: Readonly<Record<string, string>>): boolean => {
  const q = questionOf(g, ref), a = q?.asks.find(x => x.step === ref);
  return !q || !a || (askedNow(g, q, answers) && broughtBy(g, a.when, answers));
};
/** The question a step is asked on, or undefined. */
const questionOf = (g: GuideScreens, ref: string) => g.questions.find(x => x.asks.some(a => a.step === ref));
/**
 * Do these answers bring what `when` says: a question, a line of the install, a beat, a use? The answer of a question
 * another answer leaves out does not count, whatever was picked there before.
 */
export const broughtBy = (g: GuideScreens, when: { step: string; is: string[] } | undefined, answers: Readonly<Record<string, string>>): boolean => {
  if (!when) return true;
  return when.is.includes(answers[when.step] ?? "") && askNow(g, when.step, answers);
};

/** Is this step in a beat another answer than the one given brings (`screens.beats`)? */
export const leftOut = (g: GuideScreens, beat: string, answers: Readonly<Record<string, string>>): boolean =>
  (g.beats ?? []).some(b => b.id === beat && !broughtBy(g, b.when, answers));
const beatOf = (ref: string) => ref.slice(0, ref.indexOf("/"));

/** The screens with their questions on this machine, for these answers: one whose questions have each a single answer is not shown. */
export function questionsOf(g: GuideScreens, v: JourneyView, host?: Host, answers: Readonly<Record<string, string>> = {}): AskedScreen[] {
  return g.questions.filter(q => askedNow(g, q, answers) && !q.asks.every(a => leftOut(g, beatOf(a.step), answers))).map(screen => {
    // What the screen proposes counts for the questions under it: a switch shows under the choice proposed, before it is picked.
    const seen: Record<string, string> = {};
    const asks = screen.asks.flatMap((ask): Asked[] => {
      if (!broughtBy(g, ask.when, { ...seen, ...answers })) return [];
      const step = find(v, ask.step);
      const asked = step && askedOf(g, ask, step, { ...seen, ...answers }, host), says = asked && proposed(asked, host);
      if (says !== undefined) seen[ask.step] = says;
      return asked ? [asked] : [];
    });
    return { screen, asks };
  }).filter(x => x.asks.some(a => a.shown));
}
/** One question as this machine asks it, or undefined when its step has nothing to answer. */
function askedOf(g: GuideScreens, ask: ScreenAsk, step: JourneyStep, answers: Readonly<Record<string, string>>, host?: Host): Asked | undefined {
  if (step.state === "skipped") return undefined;
  // A switch is drawn from the guide alone: its step may offer one choice until the answer that brings it is sent.
  if (ask.switch) return { ask, step, shown: true };
  const rows = choiceRows(choicesOf(step), host, undefined);
  if (!rows.length) return fieldOf(step) ? { ask, step, shown: true } : undefined;
  const no = (ask.off ?? []).filter(x => broughtBy(g, x.when, answers));
  const can = rows.filter(r => !r.off && !no.some(x => x.choice === r.choice.id));
  return { ask, step, shown: rows.length > 1, ...(no.length ? { off: Object.fromEntries(no.map(x => [x.choice, x.why])) } : {}), ...(can.length === 1 ? { only: can[0].choice.id } : {}) };
}

/**
 * What the machine keeps of a switch: its answer while the step offers both sides; off when it offers one, which nobody
 * chose (the ranking a memory indexed with one service comes with says nothing of another one).
 */
const switchAnswer = (sw: NonNullable<ScreenAsk["switch"]>, s: JourneyStep): string => {
  const offered = choicesOf(s).map(c => c.id);
  return s.answer !== undefined && offered.includes(sw.on) && offered.includes(sw.off) ? s.answer : sw.off;
};

/** What a question proposes before anyone answers: the kept answer, the recommended choice, the field's own default, the first idea. */
export function proposed(a: Asked, host?: Host): string | undefined {
  if (a.ask.switch) return switchAnswer(a.ask.switch, a.step);
  if (a.step.answer !== undefined && !a.off?.[a.step.answer]) return a.step.answer;
  if (a.only) return a.only;
  const f = fieldOf(a.step);
  if (f) return f.default !== undefined && f.default !== "" ? String(f.default) : a.ask.ideas?.[0];
  const can = choiceRows(choicesOf(a.step), host, undefined).filter(r => !r.off && !a.off?.[r.choice.id]);
  return (can.find(r => r.choice.recommended) ?? can[0])?.choice.id;
}

/** Every answer by step: picked here first, else what the machine keeps. */
export function answersOf(g: GuideScreens, v: JourneyView, picks: Readonly<Record<string, string>> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of v.steps) {
    const ref = refOfStep(s), sw = questionOf(g, ref)?.asks.find(a => a.step === ref)?.switch;
    if (s.answer !== undefined) out[ref] = sw ? switchAnswer(sw, s) : s.answer;
  }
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
    if (!broughtBy(g, row.when, answers)) continue;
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
    if (!askNow(g, ref, answers)) continue;
    // A sign-in the guide lists nowhere comes from an answer changed since (Telegram picked once the agent is ready): it
    // is played where it was asked, and an install that ended stays ended.
    if (named.has(ref) ? !wanted.has(ref) : s.optional || /\/signin-/.test(ref)) continue;
    return s;
  }
  return null;
}

/** Only lines in the background are left (`background`, RFC 0051): the app can be opened. False when nothing is left. */
export function readyOf(g: GuideScreens, v: JourneyView, rows: readonly RowView[], answers: Readonly<Record<string, string>> = {}): boolean {
  const next = nextOf(g, v, rows, answers);
  return !!next && rows.some(r => r.on && r.row.background && r.row.steps.includes(refOfStep(next)));
}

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

/**
 * The lines on this machine (RFC 0067): the model its memory takes (`models`), and nothing to download for a model or a
 * program a line before it brings. A line whose downloads all come from elsewhere says its other words (`there`).
 */
export function onMachine(rows: readonly RowView[], memory?: number, holds: readonly string[] = []): RowView[] {
  const brought = new Set<string>(), gb = memory ? Math.floor(memory / 2 ** 30) : undefined;
  return rows.map(r => {
    let row = r.row;
    const m = row.models && (gb === undefined ? row.models.at(-1)! : row.models.find(x => (x.memory ?? 0) <= gb)!);
    if (m) row = { ...row, size: m.size, saves: [{ has: m.has, size: m.size }] };
    if (row.saves) {
      const own = row.saves, twice = own.filter(x => brought.has(x.has)), size = twice.reduce((n, x) => n + x.size, 0);
      if (row.there && own.every(x => brought.has(x.has) || holds.includes(x.has))) row = { ...row, title: row.there.title, why: row.there.why };
      if (twice.length) row = { ...row, size: (row.size ?? 0) - size, ...(row.disk === undefined ? {} : { disk: Math.max(0, row.disk - size) }), saves: own.filter(x => !twice.includes(x)), minutes: Math.max(0.5, (row.minutes ?? 1) - size / PLANNED_SPEED) };
      if (r.on) for (const x of own) brought.add(x.has);
    }
    return row === r.row ? r : { ...r, row };
  });
}

/** A line's estimates on this machine: what it has already (`saves`, `host.holds`) is neither downloaded nor waited for,
 * nor is the part of it already downloaded before its turn (`ahead`, 0 to 1). */
export function planOf(row: InstallRow, holds: readonly string[] = [], ahead = 0): { mb: number; disk: number; minutes: number } {
  const mb = row.size ?? 0, there = Math.min(mb, (row.saves ?? []).filter(x => holds.includes(x.has)).reduce((n, x) => n + x.size, 0)), saved = there + (mb - there) * ahead;
  return { mb: mb - saved, disk: Math.max(0, (row.disk ?? mb) - there), minutes: Math.max(0.5, (row.minutes ?? 1) - saved / PLANNED_SPEED) };
}
/** What is left to download, the room it takes on the disk, and what is left to wait, from the lines on and not done (the guide's estimates). */
export function weightOf(rows: readonly RowView[], holds: readonly string[] = []): { mb: number; disk: number; minutes: number; total: number } {
  let mb = 0, disk = 0, minutes = 0, total = 0;
  for (const r of rows) if (r.on) {
    const plan = planOf(r.row, holds);
    total += plan.minutes;
    if (r.state === "done") continue;
    mb += plan.mb; disk += plan.disk; minutes += plan.minutes;
  }
  return { mb, disk, minutes, total };
}

/** What this machine lacks for the lines on and not done (their steps' own `short`): each said once, in the lines' order. */
export function shortOf(rows: readonly RowView[]): Text[] {
  const said = new Map<string, Text>();
  for (const r of rows) if (r.on && r.state !== "done") for (const s of r.steps) if (s.short && s.state !== "done") said.set(JSON.stringify(s.short), s.short);
  return [...said.values()];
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

/**
 * How much of a run that says no percentage is supposed done (0 to 0.9), from the time it has gone and the minutes its
 * line is planned for: it goes on ever slower, and never says the run is over.
 */
export const supposedPart = (goneMs: number, minutes: number): number => Math.min(0.9, 1 - Math.exp(-Math.max(0, goneMs) / 60_000 / Math.max(minutes, 0.1)));

/** A line of the install for its clock: its estimates, how much of it is done (0 to 1; `supposed`: from the time alone, `supposedPart`), the share of it the run going does. */
export interface TimedRow { minutes: number; mb: number; gone: number; supposed?: boolean; now?: number }
export interface TimedNow { at: number; /** It waits for the person: that time says nothing of the network. */ waits: boolean; run?: { id: string; phase?: string; percent: number; startedAt?: string } }

/** What was downloaded, in MB, and the minutes it took. */
export interface NetworkSeen { mb: number; minutes: number }
export type InstallClock = ((rows: readonly TimedRow[], now: TimedNow) => number) & { seen(): NetworkSeen; /** The network's speed as it is known now, in MB a minute. */ speed(): number };

/** The network a guide's estimates suppose, in MB a minute: the rest of a line's minutes is its own work. */
const PLANNED_SPEED = 600;
/** What the estimates weigh at first against what is seen, in MB; how fast the figure shown follows a new one, in minutes (sooner when less is left: a line was there already). */
const TRUST_MB = 300, FOLLOW = 2, FOLLOW_DOWN = 0.5;

/**
 * The clock of an install: given its lines each time the page draws, the minutes left (0: less than one). The network's speed is learned from
 * the lines already gone, so a large download still to come counts at the speed seen, not at the one planned; the run
 * going counts at its own pace once it has one. The figure follows slowly, so one odd reading does not make it jump.
 * `was`: what a clock before this one saw of the network (its `seen`), when the page is opened again or the app opens.
 */
export function installClock(was: NetworkSeen = { mb: 0, minutes: 0 }): InstallClock {
  let first: { mb: number; work: number } | undefined, last: number | undefined, active = 0, shown: number | undefined, pace: Pace | undefined;
  const workOf = (r: TimedRow) => Math.max(0, r.minutes - r.mb / PLANNED_SPEED);
  let seen = was;
  const speed = () => (seen.mb + TRUST_MB) / (seen.minutes + TRUST_MB / PLANNED_SPEED);
  const clock = (rows: readonly TimedRow[], now: TimedNow) => {
    // What is only supposed done says nothing of the network, nor does its time.
    const mb = rows.reduce((n, r) => n + (r.supposed ? 0 : r.gone * r.mb), 0), work = rows.reduce((n, r) => n + (r.supposed ? 0 : r.gone * workOf(r)), 0);
    first ??= { mb, work };
    // A Mac that slept, a page the browser stopped: not a slow network.
    const dt = last === undefined || now.waits ? 0 : Math.min(1, Math.max(0, now.at - last) / 60_000);
    last = now.at; if (!rows.some(r => r.supposed)) active += dt;
    if (now.waits && shown !== undefined) return Math.max(1, Math.round(shown));
    const seenMb = Math.max(0, mb - first.mb), onNetwork = Math.max(seenMb / PLANNED_SPEED, active - Math.max(0, work - first.work));
    seen = { mb: was.mb + seenMb, minutes: was.minutes + onNetwork };
    const whole = (r: TimedRow) => workOf(r) + r.mb / speed();
    const { run } = now, part = Math.max(0, Math.min(1, (run?.percent ?? 0) / 100));
    let measured: number | undefined;
    if (run && run.percent) {
      const p: Pace = { run: run.id, phase: run.phase, at: now.at, percent: run.percent };
      if (pace?.run !== p.run || pace?.phase !== p.phase) {
        // A page opened while it goes: its pace since it started.
        const since = pace ? NaN : Date.parse(run.startedAt ?? "");
        pace = since < now.at ? { ...p, at: since, percent: 0 } : p;
      }
      measured = runMinutesLeft(pace, p);
    }
    const left = rows.reduce((n, r) => {
      const all = whole(r) * (1 - r.gone);
      if (!r.now || measured === undefined) return n + all;
      return n + Math.max(0, all - whole(r) * r.now * (1 - part)) + measured;
    }, 0);
    shown = shown === undefined ? left : left + (Math.max(0, shown - dt) - left) * Math.exp(-dt / (left < shown ? FOLLOW_DOWN : FOLLOW));
    return Math.round(shown);
  };
  return Object.assign(clock, { seen: () => seen, speed });
}
/** What an install has seen of the network, kept with it in the save (`answers.network.<chart>`: "<MB> <minutes>"). */
export const networkText = (s: NetworkSeen): string => `${Math.round(s.mb)} ${Math.round(s.minutes * 10) / 10}`;
export function networkSeen(text: string | undefined): NetworkSeen | undefined {
  const m = /^(\d{1,6}) (\d{1,5}(?:\.\d)?)$/.exec(text ?? "");
  return m ? { mb: Number(m[1]), minutes: Number(m[2]) } : undefined;
}

export interface MadeCard { icon?: string; name?: string | Text; kind?: Text; facts: { label: Text; values: (string | Text)[]; icon?: string }[] }
/** What is being made, as the screens before `until` answered it. */
export function cardOf(g: GuideScreens, v: JourneyView, answers: Readonly<Record<string, string>>, until = Infinity): MadeCard {
  const c = g.card;
  if (!c) return { facts: [] };
  const passed = new Set(g.questions.slice(0, until).flatMap(q => q.asks.map(a => a.step)));
  const said = (ref: string | undefined) => {
    if (!ref || !passed.has(ref) || answers[ref] === undefined) return undefined;
    // A switch says something once it is asked and on.
    const sw = questionOf(g, ref)?.asks.find(a => a.step === ref)?.switch;
    if (sw && !broughtBy(g, { step: ref, is: [sw.on] }, answers)) return undefined;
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
