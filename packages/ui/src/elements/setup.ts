// <alta-setup>: a guide played as a few screens (alta-onboarding 0.3, `screens`; docs/ui/COMPONENTS.md §24), for the
// setup of an interface that ships its own charts. The questions come first, one screen each; then one list of
// everything that is installed, agreed to once; then the install, which goes on by itself, step after step. A sign-in or a
// key that an answer brings is asked right after that answer, so the install has nothing left to ask but a system window. What is being made is drawn on the left and fills up;
// the drawer on the right holds one screen at a time and can be resized.
//
//   el.shipped = ["my-chart"]     the charts the interface ships (their one agreement is the Install button)
//   el.onboarding = guide         the guide, with `screens`
//   el.begin()                    from `start` (the page shows its own welcome) to the first question
//   el.uses = setupUses(chart)    what the chart uses, said before the agreement (a need asked: "Change" goes back to it)
//   <div data-slot="made">        the page's own view on the left, in place of what is being made (given `answers`)
//
// It draws nothing in the phases `start` and `done`: the page has its own words there. `alta-setup-change` tells the
// phase, `alta-setup-rest` how far the lines in the background are once every other one is done (`background`: the page opens
// the app then, and leaves the element where it is: the rest goes on), `alta-setup-need` that the person is needed now (the page may send a notification).
//
// The agreement: every plan is still asked and still says what it does (the details), and it is agreed to by the
// Install button, only for the charts in `shipped`: a step of another chart waits for its own card. A plan that asks
// for a secret is never agreed to here. A sign-in asked after its question is agreed to by that question's Continue
// button: the choice says what it downloads (`asks[].downloads`). A step that fails is tried again by itself, later each time.
import { cardText } from "../../../../core/runs/card";
import { signinTool, splitHosts } from "../../../../core/runs/signin";
import type { Choice } from "../../../../core/quests/standard";
import { NO_PROVIDER } from "../../../../core/charts/needs";
import { checkKey } from "../../../../core/steps/checks";
import {
  aheadOf, answersOf, broughtBy, cardOf, planOf, supposedPart, readyOf, createJourneyStore, createRunStore, createSigninStore, failLines, followAhead, runPrinted, stopReason, todoLeft, fieldOf, fieldProblem, givenAnswer, heldAccount, journeyChainSteps, journeyClient, nextOf, proposed,
  providerTitle, leftOut, notAgreed, questionsOf, refOfStep, releaseOf, rowsOf, onMachine, runNow, screensOf, shortOf, textOf, weightOf, installClock, networkSeen, networkText, type SetupUse,
  type AheadS, type AltaClient, type Asked, type AskedScreen, type GuideScreens, type JourneyE, type JourneyS, type JourneyStep, type RowView, type RunE, type RunS, type RunView, type SigninTried,
  type Settle, type SetupPhase, type SigninFlow, type SigninS, type SigninStores, type Store, type StringKey, type Text,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconTile } from "../icons";
import { timePicker, type TimePicker } from "../time-picker";

interface Trouble {
  ref: string; title: string; why?: string;
  /** Only a person can settle it (a need the run cannot answer): no try by itself. */ person?: boolean;
  /** The tool whose other account settles it. */ signin?: string;
  /** What the person can choose instead. */ settle?: Settle[];
  /** When the next try starts by itself; absent: it waits for the person. */ at?: number;
  /** What the step's last run printed (its command, then its last lines), kept once the run is stopped. */ log?: string[];
}

/** Minutes between two tries of a step that failed, in milliseconds; after the last one it waits for the person. */
const RETRY_MS = [8_000, 30_000, 120_000];
/** How many more times a step just done here is read before it is done again. */
const REREADS = 2;
const DRAWER = { key: "alta.setup.drawer", min: 460, max: 900, normal: 620, step: 24 } as const;
/**
 * An install agreed to and not over, kept in the server's save under the chart it is for (its last one), so that it goes
 * on by itself when the app is opened again, quit in between included: `<when> <charts>`, then `<when> behind <charts>`
 * once only the lines in the background are left. Empty when it ends; too
 * old, it is agreed to again (docs/standards/alta-onboarding-0.3.md, "Screens").
 */
const GOING_MS = 7 * 86_400_000, DAY_MS = 86_400_000;
const goes = (kept: string | undefined): boolean => { if (/ behind /.test(kept ?? "")) return true; const at = Date.parse((kept ?? "").split(" ")[0]); return !Number.isNaN(at) && Date.now() - at < GOING_MS; };
/**
 * The accounts kept or connected here for an install that is not over, so that the screen opened again does not ask
 * twice. Forgotten when the install ends, and after a day: an answer kept from an earlier install (a chart removed, then
 * added again) says nothing of the account.
 */
const KEPT = "alta.setup.kept";
const keptRefs = (): Record<string, number> => {
  try {
    const all = JSON.parse(localStorage.getItem(KEPT) ?? "{}") as Record<string, number>;
    return Object.fromEntries(Object.entries(all).filter(([, at]) => typeof at === "number" && Date.now() - at < DAY_MS));
  } catch { return {}; }
};
const writeKept = (refs: Record<string, number>) => { try { localStorage.setItem(KEPT, JSON.stringify(refs)); } catch { /* no storage: asked again when opened again */ } };

/** The questions already passed of an add that is not over: opened again, it goes on at the first one never seen. */
const SEEN = "alta.setup.seen";
const seenRefs = (): Record<string, number> => {
  try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(SEEN) ?? "{}") as Record<string, number>).filter(([, at]) => typeof at === "number" && Date.now() - at < DAY_MS)); } catch { return {}; }
};
const writeSeen = (refs: Record<string, number>) => { try { localStorage.setItem(SEEN, JSON.stringify(refs)); } catch { /* no storage: asked from the first one again */ } };

/**
 * What the install showed last, by its chart, so that the screen opened again starts from there: its percentage, and the
 * step that stopped on a choice (`settle`) with what it said. That step takes minutes to stop again: it is asked at
 * once, never run again to ask the same. `run`: the step's run then; another one (another AI chosen) is run.
 */
interface Shown { chart: string; at: number; percent: number; open: boolean; stop?: Trouble & { run: string } }
const SHOWN = "alta.setup.shown";
const shownOf = (chart: string): Shown | undefined => {
  try { const s = JSON.parse(localStorage.getItem(SHOWN) ?? "null") as Shown | null; return s?.chart === chart && typeof s.percent === "number" && Date.now() - s.at < DAY_MS ? s : undefined; } catch { return undefined; }
};
const writeShown = (s?: Shown) => { try { if (s) localStorage.setItem(SHOWN, JSON.stringify(s)); else localStorage.removeItem(SHOWN); } catch { /* no storage: the step is run again */ } };

/** A step that asks yes or no (a boolean value of a chart): the two choices `true` and `false`. */
const yesNo = (s: JourneyStep) => { const c = (s.def.choices ?? []) as Choice[]; return c.length === 2 && c.every(x => x.id === "true" || x.id === "false"); };

/** Shows the steps that connect a channel in an element, until it is connected and its owner answered. */
export type ChannelSteps = (at: HTMLElement, o: { channel: string; client: AltaClient; lang: string; again?: boolean; onDone(): void }) => { lang(l: string): void; remove(): void };
/** The channel a step connects or pairs, if it does. */
const channelOf = (s: JourneyStep): string | undefined => (/^channel\.(connect|pair-approve)$/.test(s.def.run?.do ?? "") && typeof s.def.run?.args?.channel === "string" ? s.def.run.args.channel : undefined);

export class AltaSetup extends AltaElement {
  static component = "setup";
  static get observedAttributes() { return ["lang", "heading"]; }
  private _onboarding?: unknown;
  private _shipped?: readonly string[];
  private _adding = false;
  private _talks?: string;
  private _uses?: readonly SetupUse[];
  private _journey?: Store<JourneyS, JourneyE>;
  private offJourney?: () => void;
  private api?: AltaClient;
  private base?: object;
  private phase: SetupPhase = "loading";
  private lastPhase?: SetupPhase;
  /** The question screen in front. */
  private at = 0;
  private picks: Record<string, string> = {};
  private on: Record<string, boolean> = {};
  /** The choices of each question as first shown. */
  private offered = new Map<string, Choice[]>();
  private problem?: { ref: string; text: string };
  /** The answers on their way to the server, one after the other; `sendFailed`: one was refused. */
  private queue: Promise<void> = Promise.resolve();
  private sending = 0;
  private sendFailed = false;
  // ---- the sign-in an answer brought, asked before the next question
  /** The answers are on their way and the guide is read again, before the next screen. */
  private settling = false;
  private connecting?: JourneyStep;
  /** The sign-ins already made here, or that cannot be made yet: the install meets those when it reaches them. */
  private passed = new Set<string>();
  /** The account in front, found signed in on the machine (`fresh`: signed in to here): `tried` once it was read. */
  private held?: { fresh: boolean; tried?: SigninTried };
  /** During the install: the account the screen shows, found connected or just connected. */
  private holding?: JourneyStep;
  /** A sign-in with fields or a page of its own (a bot, Google, a site), played by the step chain. */
  private play?: HTMLElement;
  // ---- the install
  private reading = false;
  private seenGame?: unknown;
  private step?: JourneyStep;
  private run?: Store<RunS, RunE>;
  private signin?: SigninStores;
  private offStep?: () => void;
  private tries = new Map<string, number>();
  /** The steps done here that the last reading does not prove yet: how many times it was read since. */
  private unproven = new Map<string, number>();
  private trouble?: Trouble;
  private timer?: ReturnType<typeof setTimeout>;
  private clock?: ReturnType<typeof setInterval>;
  private asking?: Asked;
  private details = false;
  /** What the last run of a step printed, once it ended: shown if that step then stops (proof still failing). */
  private printed?: { ref: string; log: string[] };
  private top = 0;
  /** What the lines download before their turn (`ahead`, RFC 0072), by line; `leave` stops following, never the downloads. */
  private ahead = new Map<string, AheadS>();
  private leave = new AbortController();
  private focusTitle = false;
  private width = DRAWER.normal as number;
  private sizes?: ResizeObserver;

  get onboarding(): unknown { return this._onboarding; }
  set onboarding(o: unknown) { this._onboarding = o; this.drop(); if (this.connected) this.attach(); }
  get shipped(): readonly string[] | undefined { return this._shipped; }
  set shipped(ids: readonly string[] | undefined) { this._shipped = ids; this.drop(); if (this.connected) this.attach(); }
  /** Charts are being added: the answers are kept as they are given, and nothing is installed or listed before the agreement on the list. */
  get adding(): boolean { return this._adding; }
  set adding(on: boolean) { this._adding = on; this.drop(); if (this.connected) this.attach(); }
  /** The agent that asks what is wanted once it is installed (a chart that is personalised): said on the list. Empty: its name is not known. */
  get talks(): string | undefined { return this._talks; }
  set talks(name: string | undefined) { this._talks = name; this.requestRender(); }
  /** What the charts added use (RFC 0031 §7), said on the list before the agreement; none: not said. */
  get uses(): readonly SetupUse[] | undefined { return this._uses; }
  set uses(u: readonly SetupUse[] | undefined) { this._uses = u; this.requestRender(); }
  /** The journey's store (the page may read it). */
  get journey(): Store<JourneyS, JourneyE> | undefined { return this._journey; }
  get setupPhase(): SetupPhase { return this.phase; }
  /** What was made, in words: the page's last screen says it. */
  get made(): { name?: string; kind?: string; icon?: string; facts: { label: string; value: string }[] } {
    const g = this.guide, v = this.view;
    if (!g || !v) return { facts: [] };
    const c = cardOf(g, v, this.answers), say = (t: string | Text | undefined) => (t === undefined ? undefined : typeof t === "string" ? t : textOf(t, this.langOf));
    return { name: say(c.name), kind: say(c.kind), icon: c.icon, facts: c.facts.map(f => ({ label: textOf(f.label, this.langOf), value: f.values.map(x => say(x)).join(", ") })) };
  }
  /** From the page's welcome to the first question. */
  begin() { if (this.phase === "start") this.go("questions"); }

  /** Every line but those in the background was done once: the app is open, and stays so. */
  private open = false;
  /** The lines the screen counts: those the app waits for, then those in the background. */
  private get counted(): RowView[] { return this.rows.filter(r => r.on && !!r.row.background === this.open); }
  /**
   * Once only lines in the background are left (`background`): the one going (what it does, how far it is), the minutes
   * left, and whether it waits for the person.
   */
  get rest(): { now?: string; doing?: string; percent?: number; minutes?: number; waits: boolean; stopped?: string } | undefined {
    const g = this.guide, v = this.view;
    if (this.phase !== "install" || !g || !v || !this.open) return undefined;
    const rows = this.counted, row = this.step && this.rowOf(refOfStep(this.step));
    const waits = this.asks || (!!this.trouble && !this.trouble.at);
    return { ...(row ? { now: textOf(row.row.title, this.langOf) } : {}),
      ...(row && !waits && !this.trouble ? { ...this.goingNow(), minutes: this.meter(rows).left } : {}), ...(this.trouble ? { stopped: this.trouble.why ?? this.trouble.title } : {}), waits };
  }
  /** What the run going does, in words, and its percentage once it has one. */
  private goingNow(): { doing?: string; percent?: number } {
    const n = runNow(this.run?.get(), this.langOf);
    return { ...(n.title ? { doing: n.title } : {}), ...(n.percent ? { percent: Math.floor(n.percent) } : {}) };
  }
  private time = installClock();
  /** What the machine had when this screen opened: what the install adds since is not saved from its lines. */
  private had?: readonly string[];
  private get holds(): readonly string[] { return (this.had ??= this._journey?.get().game?.host?.holds) ?? []; }
  /** Something is asked of the person. */
  private get asks(): boolean {
    const sg = this.signin?.signin.get(), run = this.run?.get();
    return !!this.asking || !!this.held?.tried || !!this.play || sg?.state === "waiting" || (sg?.state === "ready" && sg.flow === "secret") || (run?.state === "waiting" && !!run.wait);
  }
  /** Since when the step going (looked at, then run) says no percentage, while it waits for no one; undefined otherwise. */
  private get silent(): number | undefined {
    const s = this.run?.get(), ref = this.step && refOfStep(this.step);
    if (!ref || !this.rowOf(ref) || !["planning", "running"].includes(s?.state ?? "") || s!.percent || this.asks || this.trouble) return undefined;
    if (this.quiet?.ref !== ref) this.quiet = { ref, at: Date.now() };
    return this.quiet.at;
  }
  private quiet?: { ref: string; at: number };
  /** The share of the install already done (0 to 1), by the lines' estimates, and the minutes left. */
  private meter(rows: RowView[]): { gone: number; left: number } {
    const s = this.run?.get(), now = this.step ? this.rowOf(refOfStep(this.step)) : undefined, { percent, phase } = runNow(s, this.langOf);
    // A run that says no percentage (a program that installs in silence): the time it has gone stands for it.
    const since = this.silent, steps = now?.steps.length || 1;
    const part = since === undefined ? Math.max(0, Math.min(1, (percent ?? 0) / 100)) : supposedPart(Date.now() - since, planOf(now!.row, this.holds).minutes / steps);
    const share = (r: RowView) => (r.state === "done" ? 1 : !r.steps.length ? 0 : (r.steps.filter(x => x.state === "done").length + (r.row.id === now?.row.id ? part : 0)) / r.steps.length);
    const timed = rows.filter(r => r.on).map(r => ({ ...planOf(r.row, this.holds, (this.ahead.get(r.row.id)?.percent ?? 0) / 100), gone: Math.min(1, share(r)), ...(r.row.id === now?.row.id && r.state !== "done" ? { now: 1 / (r.steps.length || 1), ...(since === undefined ? {} : { supposed: true }) } : {}) }));
    const total = timed.reduce((n, r) => n + r.minutes, 0), run = s?.run;
    return { gone: timed.reduce((n, r) => n + r.gone * r.minutes, 0) / (total || 1),
      left: this.time(timed, { at: Date.now(), waits: this.asks || !!this.trouble, ...(run?.id ? { run: { id: run.id, phase, percent: percent ?? 0, startedAt: run.startedAt } } : {}) }) };
  }
  /** Where the save keeps that this install goes on, and what it says now. */
  private get goingKey(): string { return `answers.going.${this._shipped?.at(-1) ?? "guide"}`; }
  private get going(): string | undefined { return this._journey?.get().save?.answers?.[this.goingKey]; }
  /** The charts of the lines in the background, as the served quests name them. */
  private behindCharts(): string[] {
    const quests = ((this._journey?.get().game as { game?: { branches?: { quests?: { uid?: string; from?: { chart?: string } }[] }[] } } | undefined)?.game?.branches ?? []).flatMap(b => b.quests ?? []);
    const of = this.counted.flatMap(r => r.steps).map(s => quests.find(q => q.uid === s.quest)?.from?.chart).filter((x): x is string => !!x);
    return of.length ? [...new Set(of)] : [...(this._shipped ?? [])];
  }
  private setGoing(how: "on" | "behind" | "over") {
    const was = this.going ?? "";
    if (how === "over" ? !was : how === "behind" && / behind /.test(was)) return;
    this._journey?.send({ type: "answer", key: this.goingKey, value: how === "over" ? "" : [new Date().toISOString(), ...(how === "behind" ? ["behind", ...this.behindCharts()] : this._shipped ?? [])].join(" ") });
  }
  /** The network's speed seen so far, kept with the install: opened again, its minutes left start from it. */
  private get networkKey(): string { return `answers.network.${this._shipped?.at(-1) ?? "guide"}`; }
  private keepNetwork(value = networkText(this.time.seen())) {
    if (value === "0 0" || value === (this._journey?.get().save?.answers?.[this.networkKey] ?? "")) return;
    this._journey?.send({ type: "answer", key: this.networkKey, value });
  }
  /** Kept as it is shown: the percentage, and the stop that waits for a choice. */
  private keepShown() {
    const t = this.trouble, step = this.step, stop = t?.settle && step && t.ref === refOfStep(step) ? { ...t, run: JSON.stringify(step.def.run ?? null) } : undefined;
    const now = `${this.top} ${this.open} ${stop ? stop.ref : ""}`;
    if (now === this.lastShown) return;
    this.lastShown = now;
    writeShown({ chart: this.shownKey, at: Date.now(), percent: this.top, open: this.open, ...(stop ? { stop } : {}) });
  }
  private get shownKey(): string { return this._shipped?.at(-1) ?? "guide"; }
  private lastShown = "";
  private lastRest = "";
  /** Said when it changes, after the drawing that showed it. */
  private sayRest() {
    const rest = this.rest, k = JSON.stringify(rest ?? null);
    if (k === this.lastRest || (!rest && !this.lastRest)) return;
    this.lastRest = rest ? k : "";
    queueMicrotask(() => this.emit("alta-setup-rest", { rest }));
  }

  private get guide(): GuideScreens | undefined { return screensOf(this._onboarding); }
  private get view() { return this._journey?.get().view; }
  private get answers() { return this.view ? answersOf(this.guide!, this.view, this.picks) : {}; }
  private get screens(): AskedScreen[] { return this.guide && this.view ? questionsOf(this.guide, this.view, this.hostNow, this.answers) : []; }
  /** How many questions in all, those the proposed answers would bring counted from the first screen. */
  private toCome(): number {
    const answers = { ...this.answers };
    let screens = this.screens;
    for (let more = true; more && this.guide && this.view;) {
      more = false;
      for (const s of screens) for (const a of s.asks) { const ref = refOfStep(a.step), v = answers[ref] === undefined ? this.pickOf(a) : undefined; if (v !== undefined) { answers[ref] = v; more = true; } }
      screens = questionsOf(this.guide, this.view, this.hostNow, answers);
    }
    return screens.length;
  }
  private get hostNow() { return this._journey?.get().game?.host ?? this.hostOf; }
  private get rows(): RowView[] { return this.guide && this.view ? onMachine(rowsOf(this.guide, this.view, this.answers, this.on), this._journey?.get().game?.host?.machine?.memory, this.holds) : []; }

  /** The window closed or reloaded during the install: the server carries on, as when the element is taken away. */
  private readonly onLeave = () => { this.carryOn(); this.leaveSignin(); };
  /** The install was agreed to and the page says the computer stays usable: leaving it does not stop the install, the
   * server carries on with its steps left that ask nothing (POST /api/charts/drive, sent so that it outlives the page). */
  private carryOn() {
    if (this.phase === "install") for (const id of this._shipped ?? []) void (this.base as { chartDrive?(id: string): Promise<unknown> } | undefined)?.chartDrive?.(id)?.catch(() => {});
  }

  /** The sign-in this page holds open, dropped by it: stopped on the server too, where it would refuse every other action. */
  private leaveSignin() {
    const r = this.signin?.run.get();
    if (r?.run && r.active === "main" && (r.state === "running" || r.state === "waiting")) void this.api?.cancel(r.run.id).catch(() => {});
  }

  protected onConnect() {
    addEventListener("pagehide", this.onLeave);
    try { const w = Number(localStorage.getItem(DRAWER.key)); if (w) this.width = Math.max(DRAWER.min, Math.min(DRAWER.max, w)); } catch {}
    this.sizes = new ResizeObserver(() => { if (this.clientWidth) this.style.setProperty("--aui-setup-drawer", `${this.clamp(this.width)}px`); });
    this.sizes.observe(this);
    this.attach();
  }
  protected onDisconnect() {
    this.sizes?.disconnect();
    removeEventListener("pagehide", this.onLeave);
    this.carryOn(); this.leaveSignin();
    this.drop();
  }

  private drop() {
    this.leave.abort(); this.leave = new AbortController(); this.ahead.clear();
    this.offJourney?.(); this.offJourney = undefined;
    this._journey?.stop(); this._journey = undefined;
    this.stopStep(); clearTimeout(this.timer); clearInterval(this.clock); this.clock = undefined;
    this.phase = "loading"; this.lastPhase = undefined; this.trouble = undefined; this.asking = undefined; this.tries.clear(); this.unproven.clear(); this.top = 0; this.lastShown = ""; this.open = false; this.time = installClock(); this.reading = false;
    this.settling = false; this.connecting = undefined; this.held = undefined; this.holding = undefined; this.passed.clear();
  }
  /** Added, and not confirmed yet. */
  private unconfirmed = () => this._adding && this.phase !== "install" && this.phase !== "done";
  /** The charts these answers add whose agreement the machine does not have yet, the ones the last requires first. */
  private unagreed(): string[] {
    const g = this.guide;
    return this._adding && g ? notAgreed(this._onboarding, this._journey?.get().game, this._shipped).filter(id => !leftOut(g, id, this.answers)) : [];
  }
  private attach() {
    const client = this.clientOf;
    if (this._journey || !client || !this.guide) return;
    this.base = client;
    this.api = journeyClient(client, { shipped: this._shipped, adding: this.unconfirmed });
    this._journey = createJourneyStore({ client, onboarding: this._onboarding, shipped: this._shipped, adding: this.unconfirmed });
    this.offJourney = this._journey.subscribe(() => this.read());
    this.requestRender();
  }

  // ------------------------------------------------------------------ the phases

  /** The journey was read again. */
  private read() {
    const s = this._journey?.get();
    if (!s) return;
    if (this.phase === "loading" && s.view) this.enter();
    else if (this.phase === "loading" && s.state === "error") this.phase = "error";
    else if (this.phase === "error" && s.state !== "error" && s.view) { this.phase = "loading"; this.enter(); }
    if (this.reading && (s.game !== this.seenGame || s.state === "error")) {
      this.reading = false;
      if (this.phase === "questions") { if (this.settling) this.connect(); }
      else if (s.state === "error") this.fail(this.step ? refOfStep(this.step) : "", this.t("setup.trouble.server"));
      else this.drive();
    }
    this.requestRender();
  }
  /** Where this machine stands when the screen opens. */
  private enter() {
    const g = this.guide!, v = this.view!, save = this._journey!.get().save?.answers ?? {};
    for (const r of g.install) if (r.optional && !r.optional.answer) { const k = save[`answers.setup.${r.id}`]; if (k !== undefined) this.on[r.id] = k === "yes"; }
    const screens = this.screens;
    const agreed = !this.unagreed().length;
    if (agreed && !nextOf(g, v, this.rows, this.answers)) { this.go("done"); return; }
    const first = screens[0];
    if (first && (this._adding && !agreed ? first.asks.some(a => a.shown && !(refOfStep(a.step) in seenRefs())) : !first.asks.every(a => a.step.state === "done"))) { this.at = 0; this.go("start"); return; }
    // Opened again: the accounts confirmed here for this install, or used by one that goes on, are not asked about twice.
    const goesOn = agreed && goes(this.going), kept = keptRefs();
    for (const r of this.rows) if (r.on) for (const x of r.steps) if (x.state === "done" && (goesOn || refOfStep(x) in kept)) this.passed.add(refOfStep(x));
    // Being added, an answer may be a default nobody has seen: what counts is the questions passed.
    const seen = seenRefs(), unseen = (a: Asked) => (this._adding ? !(refOfStep(a.step) in seen) : a.step.state !== "done" && a.step.answer === undefined);
    const open = screens.findIndex(x => x.asks.some(a => a.shown && unseen(a)));
    if (open >= 0) { this.at = open; this.go("questions"); return; }
    if (goesOn) { this.time = installClock(networkSeen(save[this.networkKey])); this.go("install"); this.drive(true); return; }
    // Back in the middle: a sign-in still to make comes before the list.
    if (screens.length && this.pending()) { this.at = screens.length - 1; this.go("questions"); this.connect(); return; }
    this.go("review");
  }
  /** This account is the one to use, for this install. */
  private keep(ref: string) { this.passed.add(ref); writeKept({ ...keptRefs(), [ref]: Date.now() }); }
  private go(p: SetupPhase) {
    if (p === "done") { this.setGoing("over"); writeShown(); this.keepNetwork(""); const left = keptRefs(); for (const r of this.rows) for (const x of r.steps) delete left[refOfStep(x)]; writeKept(left);
      const seen = seenRefs(); for (const s of this.screens) for (const a of s.asks) delete seen[refOfStep(a.step)]; writeSeen(seen); }
    this.phase = p; this.problem = undefined; if (p === "questions") this.machineIdeas = undefined; this.focusTitle = p !== "start" && p !== "done" && this.lastPhase !== undefined;
    // The seconds before the next try are said as they pass.
    if (p === "install" && !this.clock) this.clock = setInterval(() => { if (this.trouble?.at || this.silent !== undefined) this.requestRender(); }, 1000);
    if (p !== "install") { clearInterval(this.clock); this.clock = undefined; }
    if (p !== this.lastPhase) { this.lastPhase = p; queueMicrotask(() => this.emit("alta-setup-change", { phase: p })); }
    this.requestRender();
  }

  // ------------------------------------------------------------------ the answers

  private pickOf(a: Asked): string | undefined {
    const picked = this.picks[refOfStep(a.step)];
    return picked !== undefined && !a.off?.[picked] ? picked : proposed(a, this.hostNow);
  }

  /** Sends an answer after the ones before it: to the chart's release, else into the save. */
  private send(step: JourneyStep, value: string) {
    if (step.state === "done" && step.answer === value) return;
    const r = releaseOf(step.def), api = this.api!;
    this.sending++;
    this.queue = this.queue.then(async () => {
      if (r && "need" in r) await api.chartAnswer({ id: r.chart, need: r.need, provider: value });
      else if (r && "value" in r) await api.chartAnswer({ id: r.chart, value: r.value, answer: value });
      else if (step.def.saves) this._journey?.send({ type: "answer", key: step.def.saves, value });
    }).catch(() => { this.sendFailed = true; }).finally(() => {
      this.sending--;
      if (!this.sending) this._journey?.send({ type: "refresh", fresh: true });
      this.requestRender();
    });
  }

  private next = () => {
    const s = this.screens[this.at];
    if (!s || this.settling) return;
    if (!this.settle(s.asks)) return;
    this.changeSent = this.revising;
    // Nothing to sign in to after these answers: the next screen comes at once, the answers leave behind it.
    if (!this.pending() && !this.guide!.install.some(r => r.when && s.asks.some(a => refOfStep(a.step) === r.when!.step) && broughtBy(this.guide!, r.when, this.answers) && r.steps.some(x => /\/signin-/.test(x)))) { this.forward(); return; }
    this.settling = true; this.requestRender();
    void this.queue.then(() => this.reread());
  };
  private forward() {
    this.settling = false; this.connecting = undefined; this.held = undefined; this.changing = false;
    // An answer changed from the list: back to it, through the questions the new answer brings, if any.
    if (this.revising) {
      const seen = seenRefs(), left = this.screens.findIndex(s => s.asks.some(a => a.shown && (this._adding ? !(refOfStep(a.step) in seen) : a.step.state !== "done" && this.answers[refOfStep(a.step)] === undefined)));
      if (left < 0) this.revising = false;
      if (left < 0) this.go("review"); else { this.at = left; this.go("questions"); }
      return;
    }
    if (this.at + 1 < this.screens.length) { this.at++; this.go("questions"); } else this.go("review");
  }
  /** An account of a person found signed in on the machine: shown, tried and confirmed before it is used. */
  private keeps(step: JourneyStep): boolean { return !!this.api?.trySignin && !!heldAccount(step.def); }
  /** A sign-in the answers brought, not made yet, or found already made and not confirmed. */
  private pending(): JourneyStep | undefined {
    // Each comes right after the question that brings it; one no question brings, after the last.
    const asked = this.phase === "questions" ? this.screens.slice(0, this.at + 1) : [], early = this.phase === "questions" && this.at + 1 < this.screens.length;
    const on = this.rows.filter(r => r.on && (!early || asked.some(s => s.asks.some(a => refOfStep(a.step) === r.row.when?.step))));
    return this.view?.steps.find(x => {
      const ref = refOfStep(x);
      // While a chart is added, a channel is connected here too (its bot, then the phone): the machine has what it takes.
      const connects = x.kind === "signin" || this._adding && x.state !== "locked" && /^signin-/.test(x.step);
      return (x.state === "done" ? this.keeps(x) : connects) && x.state !== "skipped" && !x.off && !!x.def.run && !this.passed.has(ref) && on.some(r => r.row.steps.includes(ref));
    });
  }
  /** Asks the next of these sign-ins, or goes on to the next screen. */
  private connect() {
    const step = this.sendFailed ? undefined : this.pending();
    // What was read may be from just before the answer: its sign-in is not there yet, so it is read again, not passed over.
    if (!step && !this.sendFailed && this.awaited() && this.rereads++ < 3) { this.settling = true; this.reread(); return; }
    this.rereads = 0;
    if (!step) { this.forward(); return; }
    if (this._adding && step.state === "done") { this.settling = true; this.tryQuiet(step); this.requestRender(); return; }
    this.settling = false; this.held = undefined; this.connecting = step; this.step = step;
    if (step.state === "done") this.tryHeld(step, false); else this.connectStep(step);
    this.requestRender();
  }
  private rereads = 0;
  /** An answer brings a sign-in the machine does not list yet. */
  private awaited(): boolean {
    const listed = new Set(this.view?.steps.map(refOfStep));
    return this.phase === "questions" && this.guide!.install.some(r => r.when && broughtBy(this.guide!, r.when, this.answers) && r.steps.some(x => /\/signin-/.test(x) && !listed.has(x)));
  }
  /** Whose account each step signs in to, as the machine names it. */
  private readonly accounts = new Map<string, string>();
  private trying?: string;
  /**
   * A chart being added uses an account already connected: tried in silence, it asks nothing when it answers (the list
   * before the agreement names it, with a way to use another one). One that is refused is shown.
   */
  private tryQuiet(step: JourneyStep) {
    const ref = refOfStep(step);
    if (this.trying === ref) return;
    this.trying = ref;
    this.api!.trySignin!(heldAccount(step.def)!.proof).catch((): SigninTried => ({ signedIn: true })).then(tried => {
      if (this.trying !== ref) return;
      this.trying = undefined;
      const asking = this.phase === "questions";
      if (!asking && this.phase !== "install") return;
      if (tried.signedIn && tried.answers !== false) {
        this.accounts.set(ref, tried.account ?? ""); this.keep(ref);
        if (asking) this.connect(); else this.drive();
        return;
      }
      this.settling = false; this.step = step; this.focusTitle = true;
      if (asking) this.connecting = step; else { this.holding = step; this.need("question", step); }
      if (tried.signedIn) this.held = { fresh: false, tried }; else this.otherAccount(step);
      this.requestRender();
    });
  }
  /** The name of the account of a step already signed in to, read once when it is not known yet. */
  private accountOf(step: JourneyStep): string {
    const ref = refOfStep(step), held = heldAccount(step.def), known = this.accounts.get(ref);
    if (known !== undefined || !held || !this.api?.trySignin) return known ?? "";
    this.accounts.set(ref, "");
    this.api.trySignin(held.proof).then(t => { if (t.account) { this.accounts.set(ref, t.account); this.requestRender(); } }, () => {});
    return "";
  }
  private changing = false;
  /** One answer is being changed from the list before the agreement. */
  private revising = false;
  /** The answers before the one being changed from the list: Back gives them back. */
  private picksBefore: Record<string, string> = {};
  /** The change was sent already (it brought a sign-in or another question): Back sends the answers before it again. */
  private changeSent = false;
  private revise(at: number) {
    this.revising = true; this.changeSent = false; this.picksBefore = { ...this.answers, ...this.picks };
    this.at = at; this.go("questions");
  }
  /** Back on the list with the answers it had when "Change" was pressed. */
  private unrevise() {
    const changed = this.picks, sent = this.changeSent;
    this.revising = this.changeSent = false; this.picks = { ...this.picksBefore };
    // The cards mark what they were given when they were made: made again, on the answers given back.
    this.forget("c:", new Set());
    if (sent) for (const a of this.screens.flatMap(s => s.asks)) {
      const ref = refOfStep(a.step), v = this.picks[ref];
      if (v !== undefined && v !== changed[ref]) this.send({ ...a.step, state: "todo" }, v);
    }
    this.go("review");
  }
  /** From the list before the agreement: another account for this step, then back to the list. */
  private changeAccount(step: JourneyStep) {
    this.changing = true; this.at = Math.max(0, this.screens.length - 1); this.accounts.delete(refOfStep(step));
    this.go("questions"); this.connecting = step; this.step = step; this.otherAccount(step);
  }
  /** Reads whose account it is and whether it answers; one just signed in to here that answers goes on by itself. */
  private tryHeld(step: JourneyStep, fresh: boolean) {
    const held: { fresh: boolean; tried?: SigninTried } = { fresh };
    this.stopStep(); this.held = held; this.focusTitle = true; this.requestRender();
    this.api!.trySignin!(heldAccount(step.def)!.proof).catch((): SigninTried => ({ signedIn: true })).then(tried => {
      if (this.held !== held) return;
      if (!tried.signedIn) { this.otherAccount(step); return; }
      this.accounts.set(refOfStep(step), tried.account ?? "");
      if (fresh && tried.answers !== false) { this.pass(step); return; }
      held.tried = tried; this.focusTitle = true; this.requestRender();
    });
  }
  /** The account in front is the one to use: on to the next screen. */
  private pass(step: JourneyStep) {
    // Between two questions, the account kept stays in front until the next screen is known: a slow machine takes seconds.
    this.settling = this.phase === "questions"; if (!this.settling) this.held = undefined;
    this.holding = undefined; this.keep(refOfStep(step)); this.reread(); this.requestRender();
  }
  private otherAccount(step: JourneyStep) { this.held = undefined; this.connectStep(step); this.requestRender(); }
  /** Connects the account of a step: a tool's own sign-in here, any other one with its fields and its card. */
  private connectStep(step: JourneyStep) { if (step.kind === "signin") this.startSignin(step); else this.startPlay(step); }
  /** The app's own steps to connect a channel, given by the page: the same ones as the channel's page shows. */
  channelSteps?: ChannelSteps;
  private channelLang?: string;
  private channelPlay?: { lang(l: string): void; remove(): void };
  private startPlay(step: JourneyStep) {
    const ref = refOfStep(step), channel = channelOf(step);
    if (channel && this.channelSteps) {
      const at = document.createElement("div");
      at.dataset.part = "channel-play";
      this.play = at; this.focusTitle = true;
      this.channelPlay = this.channelSteps(at, { channel, client: this.api as AltaClient, lang: this.channelLang = this.langOf, again: step.state === "done", onDone: () => {
        if (this.play !== at) return;
        // Connected, and its owner answered: every step of this channel is made.
        for (const s of this.view?.steps ?? []) if (channelOf(s) === channel) this.keep(refOfStep(s));
        this.ended(ref);
      } });
      return;
    }
    const [x] = journeyChainSteps({ ...this.view!, steps: [step] }, step.beat, this.langOf);
    const c = document.createElement("alta-step-chain") as HTMLElement & { client?: unknown; host?: unknown; show(q: { id: string }, steps: unknown[]): void };
    c.dataset.part = "signin-play"; c.setAttribute("density", "brief"); c.setAttribute("no-title", "");
    c.client = this.api; c.host = this.hostNow;
    c.addEventListener("alta-step-done", () => { if (this.play === c) this.ended(ref); });
    this.play = c; this.focusTitle = true;
    c.show({ id: step.quest }, [{ ...x, done: false, ...(step.hint ? { lead: step.hint } : {}) }]);
  }
  /** Keeps and sends the answers of these questions; false when one is not right yet. */
  private settle(asks: Asked[]): boolean {
    for (const a of asks) if (a.shown) {
      const f = fieldOf(a.step), v = this.pickOf(a)?.trim();
      const p = f ? fieldProblem(f, v) : v ? null : { key: "values.problem.required" as StringKey };
      if (p) {
        const ref = refOfStep(a.step);
        this.problem = { ref, text: "text" in p && p.text ? textOf(p.text, this.langOf) : this.t(p.key, "vars" in p ? p.vars : undefined) };
        this.requestRender();
        queueMicrotask(() => this.nodes.get(`f:${ref}`)?.focus());
        return false;
      }
    }
    if (this._adding) writeSeen({ ...seenRefs(), ...Object.fromEntries(asks.map(a => [refOfStep(a.step), Date.now()])) });
    for (const a of asks) {
      const v = this.pickOf(a)?.trim();
      // Emptied: an answer kept before is taken away; one never given is not sent.
      if (v === undefined || (v === "" && !a.step.answer)) continue;
      this.picks[refOfStep(a.step)] = v;
      this.send(a.step, v);
    }
    // An answer given before that these rule out (`off`): the one proposed instead takes its place.
    for (const a of this.screens.flatMap(s => s.asks)) {
      const ref = refOfStep(a.step), kept = this.answers[ref], v = this.pickOf(a);
      if (kept !== undefined && a.off?.[kept] && v !== undefined) { this.picks[ref] = v; this.send(a.step, v); }
    }
    return true;
  }
  private back = () => {
    if (this.settling) return;
    if (this.connecting) {
      // Back to the question that brought it: another answer may be given.
      this.signin?.run.send({ type: "stop" });
      this.stopStep(); this.connecting = undefined; this.held = undefined; this.step = undefined;
      const list = this.changing; this.changing = false;
      this.go(list ? "review" : "questions"); return;
    }
    if (this.revising) { this.unrevise(); return; }
    if (this.phase === "review" && this.screens.length) { this.at = this.screens.length - 1; this.go("questions"); }
    else if (this.at > 0) { this.at--; this.go("questions"); }
    else this.go("start");
  };
  /** An answer was refused: every one is sent again. */
  private resend = () => {
    this.sendFailed = false;
    for (const s of this.screens) for (const a of s.asks) { const v = this.pickOf(a); if (v) this.send({ ...a.step, state: "todo" }, v); }
  };

  // ------------------------------------------------------------------ the install

  private install = () => {
    if (this.sending || this.sendFailed) return;
    for (const r of this.rows) if (r.row.optional) {
      this.on[r.row.id] = r.on;
      const ref = r.row.optional.answer, s = ref && this.view?.steps.find(x => refOfStep(x) === ref);
      if (s) { this.picks[ref] = String(r.on); this.send(s, String(r.on)); }
      else this._journey?.send({ type: "answer", key: `answers.setup.${r.row.id}`, value: r.on ? "yes" : "no" });
    }
    this.setGoing("on");
    this.go("install");
    void this.queue.then(() => this.agree()).then(() => this.reread(), () => {
      // Not recorded: nothing is installed. Back on the list, said there, and the answers are sent again.
      this.setGoing("over"); this.sendFailed = true; this.go("review");
    });
  };
  /** The agreement: each chart being added is recorded as installed now, with the answers kept. */
  private async agree() {
    for (const id of this.unagreed()) await (this.base as AltaClient).chartConsent(id);
  }
  private reread() {
    if (!this._journey) return;
    this.reading = true; this.seenGame = this._journey.get().game;
    this._journey.send({ type: "refresh", fresh: true });
  }
  private stopStep() {
    this.offStep?.(); this.offStep = undefined;
    this.run?.stop(); this.run = undefined;
    this.signin?.stop(); this.signin = undefined;
    this.play = undefined;
    this.channelPlay?.remove(); this.channelPlay = undefined;
  }

  /** Starts the downloads whose time has come, each followed on its line. */
  private startAhead() {
    const v = this.view, api = this.api, { signal } = this.leave;
    if (!v || !api) return;
    const row = this.step ? this.rowOf(refOfStep(this.step))?.row.id : undefined;
    for (const { row: { id, ahead } } of aheadOf(v, this.rows, { speed: this.time.speed(), row, holds: this.holds })) {
      if (this.ahead.has(id)) continue;
      this.ahead.set(id, { state: "going", percent: 0 });
      void followAhead(api, ahead!, s => { if (!signal.aborted) { this.ahead.set(id, s); this.requestRender(); } }, { signal });
    }
  }

  /**
   * Does the next step of the guide: nothing while one goes, waits for its next try, or the journey is being read.
   * `again`: the screen was opened again on an install going, which starts from what it showed last.
   */
  private drive(again = false) {
    const g = this.guide, v = this.view;
    if (this.phase !== "install" || !g || !v || this.reading || this.run || this.signin || this.play || this.held || this.trouble || this.asking) return;
    // An account found connected that no question brought: shown before anything uses it.
    const found = this.pending();
    if (this.trying) return;
    if (found?.state === "done" && this._adding) { this.tryQuiet(found); return; }
    if (found?.state === "done") { this.step = this.holding = found; this.need("question", found); this.tryHeld(found, false); return; }
    if (!this.open && readyOf(g, v, this.rows, this.answers)) { this.open = true; this.top = 0; this.time = installClock(this.time.seen()); this.setGoing("behind"); }
    const step = nextOf(g, v, this.rows, this.answers);
    this.step = step ?? undefined;
    if (!step) { this.go("done"); return; }
    const shown = again ? shownOf(this.shownKey) : undefined;
    if (shown?.open === this.open) this.top = shown.percent;
    if (shown?.stop?.settle && shown.stop.ref === refOfStep(step) && shown.stop.run === JSON.stringify(step.def.run ?? null)) {
      const { run: _run, ...stop } = shown.stop;
      this.trouble = stop; this.need("question", step); this.requestRender(); return;
    }
    this.keepNetwork(); this.startAhead();
    const ref = refOfStep(step);
    if (step.off) { this.fail(ref, this.t("setup.trouble.off"), false); return; }
    if (step.kind === "value") {
      const given = givenAnswer(g, step, this.answers, this.hostNow);
      if (given === undefined) { this.asking = { ask: { step: ref }, step, shown: true }; this.focusTitle = true; this.need("question", step); this.requestRender(); return; }
      if (this.tries.has(ref)) { this.fail(ref); return; }
      this.tries.set(ref, 1);
      this.sendFailed = false;
      this.send(step, given);
      void this.queue.then(() => { if (this.sendFailed) { this.sendFailed = false; this.fail(ref, this.t("setup.trouble.server")); } else this.reread(); });
      return;
    }
    // A proof, or a step whose turn has not come on the server: read again, a little later each time.
    if (step.state === "locked" || !step.def.run) { this.fail(ref, undefined, true, true); return; }
    // Just done here, its own proof passed: a machine still busy with it may not say so at once. Read again before it is
    // done a second time.
    const read = this.unproven.get(ref);
    if (read !== undefined && read < REREADS) {
      this.unproven.set(ref, read + 1); clearTimeout(this.timer);
      this.timer = setTimeout(() => this.reread(), 2_000 * (read + 1)); return;
    }
    this.unproven.delete(ref);
    if (step.kind === "signin") this.startSignin(step);
    // A password or key to type is asked here, as an account is: the Install button never answers for it.
    else if (step.def.inputs?.some(i => (i as { kind?: string }).kind === "secret") || heldAccount(step.def) && step.def.inputs?.length) { this.need("signin", step); this.startPlay(step); }
    else this.startRun(step);
    this.requestRender();
  }

  private ended(ref: string) {
    // Done here but maybe not proven when read again: what it printed is kept for the details of a trouble to come.
    if (this.run) this.printed = { ref, log: runPrinted(this.run.get(), this.langOf) };
    this.stopStep();
    const front = this.connecting ?? this.holding;
    if (front) { if (this.keeps(front)) this.tryHeld(front, true); else this.pass(front); return; }
    // Connected here: it is not asked about again.
    this.keep(ref);
    this.unproven.set(ref, 0);
    // Done here and not proven when read again: the same step comes back, counted as a try.
    if (this.tries.has(ref)) this.tries.set(ref, (this.tries.get(ref) ?? 0) + 1); else this.tries.set(ref, 1);
    if ((this.tries.get(ref) ?? 0) > 2) { this.fail(ref); return; }
    this.reread();
  }

  /** `settle`: what the person chose to settle what stopped the step; the run stays the step's. */
  private startRun(step: JourneyStep, settle?: Record<string, unknown>) {
    const ref = refOfStep(step);
    const target = { quest: step.quest, step: step.step, ...(settle ? { settle } : {}) };
    const store = createRunStore({ client: this.api!, target, auto: true });
    this.run = store;
    let agreed = 0;
    const on = (s: RunS) => {
      if (this.run !== store) return;
      switch (s.state) {
        case "planned": case "already":
          // Agreed to by the Install button; a plan that asks for a secret, or that keeps coming back, waits for the person.
          if (s.plan?.secretIds?.length || s.secretsComing || ++agreed > 4) { this.fail(ref, undefined, false); return; }
          store.send({ type: "agree" }); break;
        case "missing": store.send({ type: "install-first" }); break;
        case "stale": store.send({ type: "plan" }); break;
        case "blocked":
          // Something to do in the service itself first (a group to create): its card, each thing ticked by itself.
          if (todoLeft(s.plan?.card).length) { this.stopStep(); this.need("question", step); this.startPlay(step); this.requestRender(); return; }
          this.fail(ref, cardText(s.plan?.card.blocked as never, this.langOf) || undefined); return;
        case "off": this.fail(ref, this.t("setup.trouble.off"), false); return;
        case "unavailable": this.fail(ref, this.t("setup.trouble.version"), false); return;
        case "failed": case "cancelled": { const { why, person, signin, settle } = stopReason(s.run, this.langOf); this.fail(ref, why, !person, false, person, signin, settle); return; }
        case "queued":
          // Another run holds the machine, often this same step carried on by the server while the page was closed: no
          // stop, the step is read again a little later and followed.
          this.fail(ref, undefined, true, true); return;
        case "refused": this.fail(ref, s.problems?.[0]); return;
        case "plan-error": this.fail(ref, s.problems?.[0]); return;
        case "done": this.ended(ref); return;
        case "waiting": if (s.wait) this.need(s.wait, step); break;
      }
      if (s.state === "proving" && (s.proof === "late" || s.proof === "unverifiable") && !s.wait) { this.fail(ref, this.t("setup.trouble.proof")); return; }
      this.requestRender();
    };
    this.offStep = store.subscribe(on);
    on(store.get());
  }

  private startSignin(step: JourneyStep) {
    const ref = refOfStep(step), a = step.def.run?.args ?? {};
    const stores = createSigninStore({
      client: this.api!, tool: String(a.tool), flow: a.flow as SigninFlow | undefined, hosts: splitHosts(a.hosts as string | undefined),
      target: { quest: step.quest, step: step.step }, host: this.hostNow, auto: true,
    });
    this.signin = stores; this.focusTitle = true;
    let last = "", installed = false;
    // Its program was missing, so nobody could know yet whether an account is there: read once it is installed.
    const look = (tries = 3) => {
      const held = heldAccount(step.def), agree = () => stores.run.send({ type: "agree" });
      if (!held || !this.api?.trySignin) { agree(); return; }
      this.api.trySignin(held.proof).catch(() => undefined).then(tried => {
        if (this.signin !== stores) return;
        // Not read: that says nothing of the account. Read again before one is asked for.
        if (!tried && tries > 1) { setTimeout(() => { if (this.signin === stores) look(tries - 1); }, 2000); return; }
        if (!tried) { agree(); return; }
        if (!tried.signedIn) { agree(); return; }
        // Shown and confirmed before it is used, as one found before.
        this.stopStep(); this.held = { fresh: false, tried }; this.focusTitle = true;
        if (!this.connecting) { this.holding = step; this.need("question", step); }
        this.requestRender();
      });
    };
    const on = (s: SigninS) => {
      if (this.signin !== stores) return;
      if (s.state === "done") { this.ended(ref); return; }
      // Its program is missing: it is installed first, then the sign-in opens by itself.
      if (s.run.state === "missing") { installed = true; queueMicrotask(() => stores.run.send({ type: "install-first" })); return; }
      // Cannot be made now (its program comes with the install): the install asks it when it gets there.
      if (this.connecting && (s.state === "blocked" || s.state === "unavailable")) { this.stopStep(); this.pass(step); return; }
      // The page is prepared without a click; a key has its own field and its own button.
      if (s.state === "ready" && last !== "ready" && (s.flow !== "secret" || s.run.active === "install")) {
        if (installed && s.run.active === "main") { installed = false; look(); } else queueMicrotask(() => stores.run.send({ type: "agree" }));
      }
      if (s.state !== last && !this.connecting && (s.state === "waiting" || s.state === "ready" && s.flow === "secret")) this.need("signin", step);
      last = s.state;
      this.requestRender();
    };
    this.offStep = stores.signin.subscribe(on);
    on(stores.signin.get());
  }

  private needed = "";
  private need(kind: "signin" | "question" | "dialog" | "window", step: JourneyStep) {
    const k = `${kind}:${refOfStep(step)}`;
    if (this.needed === k) return;
    this.needed = k;
    this.emit("alta-setup-need", { kind, title: kind === "dialog" ? this.t("setup.wait.dialog") : kind === "window" ? this.t("setup.wait.window") : textOf(step.title, this.langOf) });
  }

  /** The step stopped: tried again by itself after a moment (`auto`), else it waits for the person. `quiet`: it is only read again. */
  private fail(ref: string, why?: string, auto = true, quiet = false, person = false, signin?: string, settle?: Settle[]) {
    // What the run printed goes with the trouble: the run is stopped here, and its details must still show why.
    const log = this.run ? runPrinted(this.run.get(), this.langOf) : this.printed?.ref === ref ? this.printed.log : [];
    this.stopStep();
    const n = this.tries.get(ref) ?? 0;
    this.tries.set(ref, n + 1);
    const wait = quiet && n < 3 ? 2_000 * (n + 1) : RETRY_MS[quiet ? n - 3 : n];
    const row = this.rowOf(ref);
    const timed = auto && wait !== undefined;
    if (quiet && n < 3) { clearTimeout(this.timer); this.timer = setTimeout(() => this.reread(), wait); return; }
    this.trouble = { ref, title: row ? textOf(row.row.title, this.langOf) : this.step ? textOf(this.step.title, this.langOf) : "", ...(why ? { why } : {}), ...(person ? { person } : {}), ...(signin ? { signin } : {}), ...(settle ? { settle } : {}), ...(timed ? { at: Date.now() + wait } : {}), ...(log.length ? { log } : {}) };
    clearTimeout(this.timer);
    if (timed) this.timer = setTimeout(() => this.again(), wait);
    else if (this.step) this.need("question", this.step);
    this.requestRender();
  }
  private again() { clearTimeout(this.timer); this.trouble = undefined; this.requestRender(); this.reread(); }
  private tryNow = () => { if (this.trouble) this.tries.delete(this.trouble.ref); this.again(); };
  /** The sign-in step of a tool, on this machine's install. */
  private signinOf(tool?: string): JourneyStep | undefined { return tool ? this.view?.steps.find(x => x.kind === "signin" && !x.off && x.def.run?.args?.tool === tool) : undefined; }
  /** The stop is settled with another account: signed in to here, then the install goes on. */
  private reconnect(step: JourneyStep) {
    if (this.trouble) this.tries.delete(this.trouble.ref);
    clearTimeout(this.timer); this.trouble = undefined; this.tries.delete(refOfStep(step)); this.step = step;
    this.startSignin(step); this.requestRender();
  }
  private rowOf(ref: string): RowView | undefined { return this.rows.filter(r => r.on && r.row.steps.includes(ref)).find(r => r.steps.length === 0 || r.state !== "done") ?? this.rows.find(r => r.on && r.row.steps.includes(ref)); }

  /** The screen that asks a need of the charts, or -1. */
  private asksNeed(need: string): number { return this.screens.findIndex(x => x.asks.some(a => a.shown && a.step.step === `need-${need}`)); }
  /** The stop is settled by a choice of the person: the question asked again, or the same step run with more arguments. */
  private choose(x: Settle) {
    const step = this.step, at = x.need ? this.asksNeed(x.need) : -1;
    if (this.trouble) this.tries.delete(this.trouble.ref);
    clearTimeout(this.timer); this.trouble = undefined;
    if (at >= 0) this.revise(at);
    else if (x.args && step) { this.startRun(step, x.args); this.requestRender(); }
  }

  // ------------------------------------------------------------------ drawing

  protected render() {
    const g = this.guide, v = this.view;
    this.setState(this.phase); this.sayRest();
    if (this.channelPlay && this.channelLang !== this.langOf) this.channelPlay.lang(this.channelLang = this.langOf);
    if (this.phase === "loading" || this.phase === "error" || !g || !v) {
      const bad = this.phase === "error";
      const note = this.node("note", "p", "note", { role: "status" });
      this.text(note, this.t(bad ? "journey.error" : "journey.loading"));
      const retry = bad ? this.button("retry", "retry", () => this._journey?.send({ type: "refresh", fresh: true })) : null;
      if (retry) this.text(retry, this.t("journey.retry"));
      this.root([note, retry]);
      return;
    }
    if (this.phase === "start" || this.phase === "done") { this.root([]); return; }
    this.style.setProperty("--aui-setup-drawer", `${this.clamp(this.width)}px`);
    // The page may put its own view in place of what is being made (`data-slot="made"`, a chart's preview): it is
    // given the answers so far and the machine, and follows them.
    const aside = this.slotted("made")?.find((n): n is HTMLElement & { answers?: Record<string, string> } => n instanceof HTMLElement);
    if (aside) { aside.answers = this.answers; if (this.hostNow && "host" in aside) (aside as { host?: unknown }).host = this.hostNow; }
    this.root([aside ?? this.madeCard(g), this.sizer(), this.drawer(g)]);
    if (this.focusTitle) { this.focusTitle = false; const h = this.nodes.get("title"); queueMicrotask(() => h?.focus({ preventScroll: true })); const b = this.nodes.get("body"); if (b) b.scrollTop = 0; }
  }

  /** On the left: what is being made, filled by the answers already given, and the machine it goes on. */
  private madeCard(g: GuideScreens): HTMLElement {
    const lang = this.langOf, until = this.phase === "questions" ? g.questions.indexOf(this.screens[this.at]?.screen) + (this.connecting ? 1 : 0) : Infinity;
    const c = cardOf(g, this.view!, this.answers, until);
    const say = (t: string | Text) => (typeof t === "string" ? t : textOf(t, lang));
    const box = this.node("made", "section", "made");
    const heading = this.getAttribute("heading");
    const h = heading ? this.node("heading", "h1", "heading") : null;
    if (h) this.text(h, heading!);
    const card = this.node("card", "div", "card");
    const icon = this.node("card-icon", "span", "card-icon", { "aria-hidden": "true" });
    const name = c.name === undefined ? this.t("setup.card.agent") : say(c.name);
    this.data("empty", c.name === undefined, icon);
    if (c.name === undefined) { icon.replaceChildren(); delete icon.dataset.icon; } else iconTile(icon, c.icon, name);
    const title = this.node("card-name", "p", "card-name"); this.text(title, name); this.data("empty", c.name === undefined, title);
    const kind = this.node("card-kind", "p", "card-kind"); this.text(kind, c.kind ? say(c.kind) : "");
    const facts = this.node("facts", "dl", "facts");
    this.kids(facts, c.facts.map((f, i) => {
      const row = this.node(`fact${i}`, "div", "fact"), dt = this.node(`fact${i}t`, "dt", "fact-label"), dd = this.node(`fact${i}d`, "dd", "fact-value");
      this.text(dt, textOf(f.label, lang));
      const words = f.values.map((x, k) => { const w = say(x); return k && typeof x !== "string" ? w.charAt(0).toLocaleLowerCase(lang) + w.slice(1) : w; }).join(", ");
      const w = this.node(`fact${i}w`, "span", "fact-words"); this.text(w, words || this.t("setup.card.later")); this.data("empty", !words, w);
      const mark = f.icon ? iconTile(this.node(`fact${i}i`, "span", "fact-icon", { "aria-hidden": "true" }), f.icon, words) : null;
      this.kids(dd, [w, mark]); this.kids(row, [dt, dd]);
      return row;
    }));
    this.kids(card, [icon, title, kind, facts]);
    const host = this.hostNow, m = host?.machine;
    const mac = this.node("machine", "p", "machine"), GB = 2 ** 30;
    const size = [m?.memory ? this.t("setup.machine.memory", { n: Math.round(m.memory / GB) }) : "", m?.disk ? this.t("setup.machine.disk", { n: Math.round(m.disk / GB) }) : ""].filter(Boolean).join(", ");
    const mt = this.node("machine-name", "span", "machine-name"), ms = this.node("machine-size", "span", "machine-size");
    this.text(mt, this.t(host?.os === "macos" ? "setup.machine.mac" : "setup.machine")); this.text(ms, size);
    this.kids(mac, [mt, size ? ms : null]);
    this.kids(box, [h, card, mac]);
    return box;
  }

  private clamp(w: number) { return Math.max(DRAWER.min, Math.min(DRAWER.max, Math.round(w), Math.max(DRAWER.min, (this.clientWidth || 1200) - 400))); }
  private resize(w: number, keep = true) { this.width = this.clamp(w); if (keep) try { localStorage.setItem(DRAWER.key, String(this.width)); } catch {} this.requestRender(); }
  /** The drawer's edge: dragged, or moved with the arrows; a double click puts its size back. */
  private sizer(): HTMLElement {
    const fresh = !this.nodes.has("sizer");
    const s = this.node("sizer", "div", "sizer", { role: "separator", "aria-orientation": "vertical", tabindex: "0" });
    if (fresh) {
      s.addEventListener("pointerdown", e => {
        e.preventDefault(); s.setPointerCapture(e.pointerId);
        const x = e.clientX, w = this.width;
        const move = (m: PointerEvent) => this.resize(w + (x - m.clientX), false);
        const up = () => { s.removeEventListener("pointermove", move); s.removeEventListener("pointerup", up); s.removeEventListener("pointercancel", up); this.resize(this.width); };
        s.addEventListener("pointermove", move); s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up);
      });
      s.addEventListener("dblclick", () => this.resize(DRAWER.normal));
      s.addEventListener("keydown", e => {
        const d = e.key === "ArrowLeft" ? DRAWER.step : e.key === "ArrowRight" ? -DRAWER.step : 0;
        if (d) { e.preventDefault(); this.resize(this.width + d); }
      });
    }
    this.attr(s, "aria-label", this.t("setup.resize"));
    this.attr(s, "aria-valuenow", this.width); this.attr(s, "aria-valuemin", DRAWER.min); this.attr(s, "aria-valuemax", DRAWER.max);
    return s;
  }

  private drawer(g: GuideScreens): HTMLElement {
    const d = this.node("drawer", "section", "drawer");
    const screens = this.screens, total = this.toCome() + 2, at = this.phase === "questions" ? this.at : this.phase === "review" ? total - 2 : total - 1;
    const bar = this.node("segments", "div", "segments", { "aria-hidden": "true" });
    this.forget("seg", new Set(Array.from({ length: total }, (_, i) => `seg${i}`)));
    this.kids(bar, Array.from({ length: total }, (_, i) => { const s = this.node(`seg${i}`, "span", "segment"); this.data("on", i <= at, s); return s; }));
    const count = this.node("count", "p", "count"); this.text(count, this.t("setup.step", { n: at + 1, total }));
    const title = this.node("title", "h2", "title", { tabindex: "-1", id: `${this.uid}-t` });
    const lead = this.node("lead", "p", "lead");
    this.attr(d, "aria-labelledby", title.id);
    const body = this.node("body", "div", "body"), foot = this.node("foot", "div", "foot");
    const x = this.phase === "questions" ? this.drawQuestions(screens[this.at]) : this.phase === "review" ? this.drawReview(g) : this.drawInstall(g);
    // "?" and ":" stay with the word before them (French puts a space there).
    this.text(title, x.title.replace(/ ([?!:;])/g, "\u00a0$1")); this.text(lead, x.lead ?? "");
    this.kids(body, x.body); this.kids(foot, x.foot);
    this.data("screen", x.screen, d);
    this.kids(d, [bar, count, title, x.lead ? lead : null, body, x.foot.some(Boolean) ? foot : null]);
    return d;
  }

  private drawQuestions(s: AskedScreen | undefined): Drawn {
    const lang = this.langOf;
    if (this.connecting && this.held) return this.drawHeld(this.connecting, this.held);
    if (this.connecting) return { ...this.drawConnect(this.connecting), foot: [this.withoutButton(this.connecting), this.backButton()] };
    if (!s) return { screen: "question", title: "", body: [], foot: [] };
    const go = this.button("next", "next", () => this.advance()); this.text(go, this.t(this.settling ? "setup.preparing" : "setup.continue")); this.data("variant", "primary", go);
    this.attr(go, "aria-disabled", this.settling ? "true" : null);
    return { screen: "question", title: textOf(s.screen.title, lang), lead: s.screen.lead ? textOf(s.screen.lead, lang) : undefined, body: s.asks.filter(a => a.shown).flatMap((a, i) => this.question(a, i, textOf(s.screen.title, lang))), foot: [go, this.backButton()] };
  }
  // Each button has its own key: a button keeps the action it was made with.
  /** The account found on this machine: who it is, whether it answers, then kept or changed. */
  private drawHeld(step: JourneyStep, held: { fresh: boolean; tried?: SigninTried }): Drawn {
    const what = textOf(heldAccount(step.def)!.what, this.langOf), back = this.connecting ? this.backButton() : null, without = held.tried?.answers === false && this.connecting ? this.withoutButton(step) : null, { tried } = held, bad = tried?.answers === false;
    // A key kept for a service (its page makes them) is said as a key, never as an account.
    const key = bad && step.def.run?.do === "signin.cli" && !!signinTool(step.def.run.args?.tool)?.page;
    const title = this.t(key ? "setup.held.badKey" : bad ? "setup.held.bad" : "setup.held.title", { what });
    const lead = tried?.account ? this.t("setup.held.account", { account: tried.account }) : undefined;
    const other = this.button("held-other", "other", () => { const x = this.connecting ?? this.holding; if (x) this.otherAccount(x); }); this.text(other, this.t(key ? "signin.key.again" : "setup.other")); this.data("variant", bad ? "primary" : "quiet", other);
    if (!tried) {
      const p = this.node("getting", "p", "getting", { role: "status" }), bar = this.node("getting-bar", "div", "getting-bar", { "aria-hidden": "true" });
      this.text(p, this.t("setup.held.checking", { what })); this.kids(bar, [this.node("getting-fill", "span", "getting-fill")]);
      return { screen: "signin", title, lead, body: [p, bar], foot: [back] };
    }
    if (!bad) {
      const p = this.node("held", "p", "after"); this.text(p, this.t(tried.answers ? "setup.held.ok" : "setup.held.unknown"));
      const keep = this.button("held-keep", "keep", () => { const x = this.connecting ?? this.holding; if (x && !this.settling) this.pass(x); }); this.text(keep, this.t(this.settling ? "setup.preparing" : "setup.held.keep")); this.data("variant", "primary", keep);
      this.attr(keep, "aria-disabled", this.settling ? "true" : null);
      return { screen: "signin", title, lead, body: [p], foot: this.settling ? [keep, back] : [keep, other, back] };
    }
    if (key) { const p = this.node("held", "p", "after"); this.text(p, this.t("signin.key.fix")); return { screen: "signin", title, body: [p], foot: [other, without, back] }; }
    const box = this.node("trouble", "div", "trouble", { role: "alert" }), h = this.node("trouble-title", "h3", "trouble-title"), why = this.node("trouble-why", "p", "trouble-why"), fix = this.node("trouble-text", "p", "trouble-text");
    this.text(h, this.t("setup.held.refused")); this.text(why, tried.why ?? ""); this.text(fix, this.t("setup.held.fix", { what }));
    this.kids(box, [h, tried.why ? why : null, fix]);
    const again = this.button("held-try", "try", () => { const x = this.connecting ?? this.holding; if (x) this.tryHeld(x, !!this.held?.fresh); }); this.text(again, this.t("setup.again")); this.data("variant", "quiet", again);
    return { screen: "signin", title, lead, body: [box], foot: [other, again, without, back] };
  }
  private drawConnect(step: JourneyStep): Drawn {
    return this.play ? { screen: "signin", title: textOf(step.title, this.langOf), body: [this.play], foot: [] } : this.drawSignin(step);
  }
  /** The sign-in in front: its program being downloaded, then the link, the code or the key. */
  private drawSignin(step: JourneyStep): Drawn {
    const lang = this.langOf, stores = this.signin, sg = stores?.signin.get(), title = textOf(step.title, lang);
    const lead = step.hint ? textOf(step.hint, lang) : undefined, tool = signinTool(step.def.run?.args?.tool);
    const what = tool?.product ?? title;
    if (sg?.run.active === "install" && ["failed", "cancelled", "refused", "plan-error", "blocked", "unavailable", "off"].includes(sg.run.state)) {
      const box = this.node("trouble", "div", "trouble", { role: "alert" }), h = this.node("trouble-title", "h3", "trouble-title"), why = failLines(sg.run.run)[0] ?? (sg.run.plan?.card.blocked ? cardText(sg.run.plan.card.blocked as never, lang) : "");
      this.text(h, this.t("setup.signin.failed", { what }));
      const w = why ? this.node("trouble-why", "p", "trouble-why") : null; if (w) this.text(w, why);
      this.kids(box, [h, w]);
      const b = this.button("signin-try", "try", () => { this.stopStep(); if (this.step) this.startSignin(this.step); this.requestRender(); }); this.text(b, this.t("setup.trouble.now")); this.data("variant", "quiet", b);
      return { screen: "signin", title, lead, body: [box, b], foot: [] };
    }
    if (!stores || !sg || sg.run.active === "install" || ["idle", "planning", "blocked"].includes(sg.state) && sg.run.state !== "blocked") {
      const getting = sg?.run.active === "install";
      const p = this.node("getting", "p", "getting", { role: "status" }), bar = this.node("getting-bar", "div", "getting-bar", { "aria-hidden": "true" }), fill = this.node("getting-fill", "span", "getting-fill");
      this.text(p, getting ? this.t("setup.signin.getting", { what }) : this.t("setup.preparing")); this.kids(bar, [fill]);
      return { screen: "signin", title, lead, body: [p, bar], foot: [] };
    }
    let el = this.custom<HTMLElement & { stores?: unknown }>("signin", "alta-signin", "signin");
    if (el.stores !== stores) {
      // A new flow: a new element, which wires itself to it once.
      this.nodes.delete("signin");
      el = this.custom<HTMLElement & { stores?: unknown }>("signin", "alta-signin", "signin");
      el.setAttribute("tool", String(step.def.run?.args?.tool)); el.setAttribute("signin", step.step); el.setAttribute("density", "brief");
      el.stores = stores;
    }
    const after = this.connecting ? null : this.node("signin-after", "p", "after"); if (after) this.text(after, this.t("setup.signin.after"));
    return { screen: "signin", title, lead, body: [el, after], foot: [] };
  }
  private advance() {
    if (!this.asking) { this.next(); return; }
    // A question that turned up during the install.
    const a = this.asking;
    if (!this.settle([a])) return;
    this.asking = undefined;
    this.tries.set(refOfStep(a.step), 1);
    void this.queue.then(() => this.reread());
  }
  /** The sign-in a switch brought (`switch`): the switch turned off, and on without it. */
  private withoutButton(step: JourneyStep): HTMLElement | null {
    const g = this.guide!, ref = refOfStep(step);
    const ask = this.screens.flatMap(s => s.asks).find(a => a.ask.switch && g.install.some(r => r.steps.includes(ref) && r.when?.step === a.ask.step && r.when.is.includes(a.ask.switch!.on)) && broughtBy(g, { step: a.ask.step, is: [a.ask.switch.on] }, this.answers));
    if (!ask) return null;
    const b = this.button("without", "without", () => {
      this.signin?.run.send({ type: "stop" });
      this.stopStep(); this.held = undefined; this.step = undefined;
      this.picks[ask.ask.step] = ask.ask.switch!.off;
      this.send({ ...ask.step, state: "todo" }, ask.ask.switch!.off);
      this.connecting = undefined; this.settling = true; this.requestRender();
      void this.queue.then(() => this.reread());
    });
    this.text(b, this.t("setup.signin.without")); this.data("variant", "quiet", b);
    return b;
  }
  private backButton() { const b = this.button("back", "back", this.back); this.text(b, this.t("setup.back")); this.data("variant", "link", b); return b; }

  /** What a choice downloads, under its own words: how much, or that it is on this machine already. */
  private withDownloads(a: Asked, choices: Choice[]): Choice[] {
    if (!a.ask.downloads?.length) return choices;
    return choices.map(c => {
      const d = a.ask.downloads!.find(x => x.choice === c.id);
      if (!d) return c;
      const said = d.here ? this.t(this.hostNow?.os === "macos" ? "setup.download.here.mac" : "setup.download.here")
        : d.mb >= 950 ? this.t("setup.download.gb", { n: Math.round(d.mb / 1000) }) : this.t("setup.download.mb", { n: Math.max(1, Math.round(d.mb / 50)) * 50 });
      const hint = [c.hint ? textOf(c.hint as Text, this.langOf) : "", said].filter(Boolean).join(" ");
      return { ...c, hint: { en: hint, fr: hint } };
    });
  }
  /** The help under a question. Once answered, a step says its answer there ("Name: Nova"): the field shows it already. */
  private helpOf(step: JourneyStep): string | undefined {
    const hint = step.hint ? textOf(step.hint, this.langOf) : "", title = textOf(step.title, this.langOf);
    return !hint || hint.startsWith(title) && /^\s?:/.test(hint.slice(title.length)) ? undefined : hint;
  }
  /** The names a person knows for the ideas of a question, kept for the review once another question was read. */
  private ideaTitles = new Map<string, Record<string, Text>>();
  /** The names a chart's value proposes, read on the machine each time its question comes in front. */
  private machineIdeas?: { ref: string; names: string[] };
  private titleOf(ref: string, name: string): string { const t = this.ideaTitles.get(ref)?.[name]; return t ? textOf(t, this.langOf) : name; }
  private ideasOf(step: JourneyStep): string[] {
    const ref = refOfStep(step), r = releaseOf(step.def);
    if (this.machineIdeas?.ref !== ref) {
      const mine: { ref: string; names: string[] } = this.machineIdeas = { ref, names: [] };
      // The answers before it are sent first: they say which tablet it is.
      if (r && "value" in r) void this.queue.then(() => this.api!.chartIdeas?.({ id: r.chart, value: r.value! })).then(x => { if (this.machineIdeas === mine && x?.ideas.length) { mine.names = x.ideas; if (x.titles) this.ideaTitles.set(ref, x.titles); this.requestRender(); } }, () => {});
    }
    return this.machineIdeas!.names;
  }
  private readonly times = new Map<string, TimePicker>();
  private question(a: Asked, i: number, title = ""): HTMLElement[] {
    const ref = refOfStep(a.step), lang = this.langOf, out: HTMLElement[] = [];
    if (a.ask.heading) { const h = this.node(`h:${ref}`, "h3", "subhead"); this.text(h, textOf(a.ask.heading, lang)); out.push(h); }
    const f = fieldOf(a.step);
    // A yes or no, or two choices the guide draws as one: its words and a switch, on one line.
    const two = a.ask.switch ?? (yesNo(a.step) ? { on: "true", off: "false" } : undefined);
    if (two) {
      const on = this.pickOf(a) === two.on, line = this.node(`w:${ref}`, "div", "field-switch");
      const sw = this.button(`f:${ref}`, "switch", () => { this.picks[ref] = (this.answers[ref] ?? this.pickOf(a)) === two.on ? two.off : two.on; this.requestRender(); });
      this.attr(sw, "role", "switch"); this.attr(sw, "aria-checked", String(on)); this.attr(sw, "aria-label", textOf(a.step.title, lang));
      const label = this.node(`l:${ref}`, "span", "field-label"); this.text(label, textOf(a.step.title, lang));
      const words = this.node(`t:${ref}`, "div", "field-words"), help = this.helpOf(a.step), hint = help ? this.node(`n:${ref}`, "p", "field-hint") : null;
      if (hint) this.text(hint, help!);
      this.kids(words, [label, hint]); this.kids(line, [words, sw]);
      return [...out, line];
    }
    if (!f) {
      const key = `c:${ref}`, fresh = !this.nodes.has(key);
      const c = this.custom<HTMLElement & { choices?: Choice[]; host?: unknown; current?: string }>(key, "alta-choice-group", "choices");
      if (fresh) {
        c.setAttribute("density", "brief"); c.setAttribute("held", "");
        const v = this.pickOf(a); if (v) c.setAttribute("value", v);
        c.addEventListener("alta-choice-mark", e => { this.picks[ref] = (e as CustomEvent).detail.id; this.requestRender(); });
      }
      this.attr(c, "even", i > 0);
      this.attr(c, "label", textOf(a.ask.heading ?? a.step.title, lang));
      // Once answered, the server puts the answer first and recommends nothing: the cards stay where they were.
      const now = a.step.def.choices as Choice[], same = (x?: Choice[]) => x?.length === now.length && now.every(y => x.some(z => z.id === y.id));
      if (now.some(x => x.recommended) || !same(this.offered.get(ref))) this.offered.set(ref, now);
      const drawn = this.withDownloads(a, this.offered.get(ref)!).map(x => (a.off?.[x.id] ? { ...x, ruled: a.off[x.id] } : x));
      if (JSON.stringify(c.choices) !== JSON.stringify(drawn)) c.choices = drawn;
      c.host = this.hostNow;
      out.push(c);
      return out;
    }
    const box = this.node(`q:${ref}`, "div", "field"), id = `${this.uid}-f${i}`;
    const label = this.node(`l:${ref}`, "label", "field-label", { for: id }); this.text(label, textOf(a.step.title, lang));
    // Alone under a title that says the same words: read by a screen reader, not drawn twice.
    this.data("said", textOf(a.step.title, lang) === title, label);
    if (f.kind === "time") {
      let p = this.times.get(ref);
      if (!p) { p = timePicker(document, { hour: this.t("values.time.hour"), minutes: this.t("values.time.minutes") }, v => { this.picks[ref] = v; if (this.problem?.ref === ref) this.problem = undefined; this.requestRender(); }); this.times.set(ref, p); }
      this.attr(p.el, "aria-label", textOf(a.step.title, lang)); p.set(this.pickOf(a));
      const wrong = this.problem?.ref === ref ? this.node(`e:${ref}`, "p", "field-hint", { role: "alert" }) : null;
      if (wrong) { this.text(wrong, this.problem!.text); this.data("bad", true, wrong); }
      this.kids(box, [label, p.el, wrong]);
      return [...out, box];
    }
    const fresh = !this.nodes.has(`f:${ref}`);
    const input = this.node(`f:${ref}`, "input", "field-input", { type: "text", autocomplete: "off", spellcheck: "false", maxlength: String((f as { max?: number }).max ?? 80) });
    const value = this.pickOf(a) ?? "";
    if (fresh) {
      input.addEventListener("input", () => { this.picks[ref] = input.value; if (this.problem?.ref === ref) this.problem = undefined; this.requestRender(); });
      input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); this.advance(); } });
    }
    input.id = id;
    if (input.value !== value) input.value = value;
    const bad = this.problem?.ref === ref ? this.problem.text : undefined;
    // What is wrong comes under the hint: how to answer stays in sight.
    const help = this.helpOf(a.step), hint = help ? this.node(`n:${ref}`, "p", "field-hint", { id: `${id}-h` }) : null;
    if (hint) this.text(hint, help!);
    const wrong = bad ? this.node(`w:${ref}`, "p", "field-hint", { id: `${id}-w`, role: "alert" }) : null;
    if (wrong) { this.text(wrong, bad!); this.data("bad", true, wrong); }
    this.attr(input, "aria-describedby", [hint?.id, wrong?.id].filter(Boolean).join(" ") || null); this.attr(input, "aria-invalid", bad ? "true" : null);
    const names = a.ask.ideas ?? (a.ask.machineIdeas ? this.ideasOf(a.step) : undefined);
    const ideas = names?.length ? this.node(`i:${ref}`, "div", "ideas") : null;
    if (ideas) this.kids(ideas, names!.map(x => { const b = this.button(`i:${ref}:${x}`, "idea", () => { this.picks[ref] = x; this.problem = undefined; this.requestRender(); }); this.text(b, this.titleOf(ref, x)); this.attr(b, "aria-pressed", String(value === x)); return b; }));
    this.kids(box, [label, input, hint, wrong, ideas]);
    return [...out, box];
  }

  /** One line of the install: its tile, its name, what it is for, and on the right its switch or its state. */
  private line(r: RowView, key: string, right: HTMLElement | null, under: (HTMLElement | null)[] = []): HTMLElement {
    const lang = this.langOf, k = `${key}:${r.row.id}`;
    const li = this.node(k, "li", "row");
    li.dataset.row = r.row.id;
    const tile = iconTile(this.node(`${k}i`, "span", "row-icon", { "aria-hidden": "true" }), r.row.icon, textOf(r.row.title, lang));
    const words = this.node(`${k}w`, "span", "row-words"), title = this.node(`${k}t`, "span", "row-title");
    this.text(title, textOf(r.row.title, lang));
    this.kids(words, [title, ...under]);
    this.kids(li, [tile, words, right]);
    return li;
  }

  /** An account already signed in to: only its wiring is left, nothing is asked for it any more. */
  private signed(r: RowView): boolean { const x = r.steps.filter(y => y.kind === "signin" || !!heldAccount(y.def)); return r.account && x.length > 0 && x.every(y => y.state === "done"); }
  /** An account found connected that no screen has shown yet: it will be, at the start of the install. */
  private toConfirm(r: RowView): boolean { return !this._adding && r.steps.some(x => x.state === "done" && !x.off && this.keeps(x) && !this.passed.has(refOfStep(x))); }
  /** The steps that sign in to the account of a connector the charts use. */
  private accountSteps(u: SetupUse): JourneyStep[] {
    const id = u.key.startsWith("chart:") ? u.key.slice(6) : undefined;
    return id === undefined ? [] : (this.view?.steps ?? []).filter(x => (x.beat === id || x.step === `signin-${id}`) && !x.def.optional && (x.kind === "signin" || !!heldAccount(x.def)));
  }
  /** A connector not installed yet whose account is already signed in to: connected, its line below only installs it. */
  private accountThere(u: SetupUse): boolean { const x = this.accountSteps(u); return x.length > 0 && x.every(y => y.state === "done"); }
  /** What the charts use with these answers. */
  private get usesNow(): SetupUse[] { return (this._uses ?? []).filter(u => broughtBy(this.guide!, u.when, this.answers)); }
  /** A size in words, from megabytes; empty when there is none. */
  private sizeOf(mb: number): string { return mb >= 950 ? this.t("setup.size.gb", { n: Math.round(mb / 1000) }) : mb ? this.t("setup.size.mb", { n: Math.round(mb / 50) * 50 }) : ""; }
  /** An account said connected, with the way to use another one. */
  private withChange(k: string, state: HTMLElement, steps: JourneyStep[]): HTMLElement {
    const step = this._adding ? steps.find(x => x.state === "done" && this.keeps(x)) : undefined;
    if (!step) return state;
    const side = this.node(`${k}z`, "span", "use-side"), b = this.button(`${k}o`, "change", () => this.changeAccount(step));
    this.text(b, this.t("setup.account.change")); this.data("variant", "link", b); this.attr(b, "aria-label", `${this.t("setup.account.change")} · ${textOf(heldAccount(step.def)!.what, this.langOf)}`);
    this.kids(side, [state, b]);
    return side;
  }
  private drawReview(_g: GuideScreens): Drawn {
    const lang = this.langOf, rows = this.rows;
    const why = (r: RowView) => { if (!r.row.why) return null; const w = this.node(`r:${r.row.id}y`, "span", "row-why"); this.text(w, textOf(r.row.why, lang)); return w; };
    const there = (r: RowView) => { const ok = this.signed(r); if (r.state !== "done" && !ok) return null; const s = this.node(`r:${r.row.id}s`, "span", "row-state"); this.text(s, this.t(ok ? "setup.row.connected" : "setup.row.done")); return ok ? this.withChange(`r:${r.row.id}`, s, r.steps) : s; };
    // An account said connected above, with what the charts use, is not said a second time among what is installed.
    const said = new Set(this.usesNow.filter(u => u.connected || this.accountThere(u)).flatMap(u => this.accountSteps(u)).flatMap(x => (x.def.check ? [checkKey(x.def.check as never)] : [])));
    const above = (r: RowView) => this.signed(r) && r.steps.every(x => !!x.def.check && said.has(checkKey(x.def.check as never)));
    const list = this.node("list", "ul", "rows");
    // Being added: an account connected is one of the things used, never one that is installed.
    const accounts = this._adding ? rows.filter(r => !r.optional && this.signed(r) && !above(r)) : [];
    this.kids(list, rows.filter(r => !r.optional && (!r.account || this.signed(r)) && !above(r) && !accounts.includes(r)).map(r => this.line(r, "r", there(r), [why(r)])));
    const options = rows.filter(r => r.optional);
    const oh = options.length ? this.node("optional", "h3", "subhead") : null; if (oh) this.text(oh, this.t("setup.optional"));
    const ol = options.length ? this.node("options", "ul", "rows") : null;
    if (ol) this.kids(ol, options.map(r => {
      const sw = this.button(`r:${r.row.id}x`, "switch", () => { const now = this.rows.find(x => x.row.id === r.row.id); this.on[r.row.id] = !now?.on; this.requestRender(); });
      this.attr(sw, "role", "switch"); this.attr(sw, "aria-checked", String(r.on)); this.attr(sw, "aria-label", textOf(r.row.title, lang));
      return this.line(r, "r", there(r) && !r.account && !r.row.optional?.answer ? there(r) : sw, [why(r)]);
    }));
    const asks = rows.filter(r => r.on && r.row.asks && ((r.state !== "done" && !this.signed(r)) || this.toConfirm(r)));
    const box = this.node("asked", "div", "asked"), ah = this.node("asked-title", "h3", "asked-title"); this.text(ah, this.t(asks.length || this._talks !== undefined ? "setup.asked" : "setup.asked.none"));
    // Nothing asked: the box says so, never "the rest" under a title that announces questions.
    const rest = this.node("asked-rest", "p", "asked-line"); this.text(rest, this.t(asks.length ? "setup.asked.rest" : "setup.asked.alone"));
    const talks = this._talks !== undefined ? this.node("asked-talks", "p", "asked-line") : null; if (talks) this.text(talks, this.t("setup.asked.talks", { agent: this._talks || this.t("setup.card.agent") }));
    this.kids(box, [ah, ...asks.map(r => { const p = this.node(`a:${r.row.id}`, "p", "asked-line"); this.text(p, textOf(r.row.asks, lang)); return p; }), rest, talks]);
    // What the machine lacks is said here, before the install starts and stops on it; read again on demand.
    const short = this.sendFailed ? [] : shortOf(rows);
    const bad = this.sendFailed || short.length ? this.node("refused", "p", "refused", { role: "alert" }) : null;
    if (bad) this.text(bad, this.sendFailed ? this.t("setup.refused") : [...short.map(x => textOf(x, lang)), this.t("setup.short")].join(" "));
    const some = rows.some(r => r.on && r.state === "done" && !r.account && r.row.id !== rows[0]?.row.id);
    const go = this.button("install", "install", () => (this.sendFailed ? this.resend() : shortOf(this.rows).length ? this.reread() : this.install()));
    this.text(go, this.t(this.sendFailed ? "setup.again" : short.length ? "setup.check" : this.sending ? "setup.preparing" : some ? "setup.resume" : "setup.install"));
    this.data("variant", "primary", go); this.attr(go, "aria-disabled", this.sending ? "true" : null);
    const note = this.node("weight", "p", "weight"), w = weightOf(rows, this.holds), time = this.guide?.time;
    const size = this.sizeOf(w.mb), disk = this.sizeOf(w.disk);
    this.text(note, [size && this.t("setup.size.download", { size }), size && disk && this.t("setup.size.disk", { size: disk }), time ? textOf(time, lang) : ""].filter(Boolean).join(", "));
    const uses = this.usesBox(accounts), chosen = this.answersBox(), ih = uses || chosen ? this.node("installs", "h3", "subhead") : null; if (ih) this.text(ih, this.t("setup.installs"));
    return { screen: "review", title: this.t("setup.review.title"), lead: this.t(uses ? asks.length || !this._adding ? "setup.uses.lead" : "setup.uses.all" : "setup.review.lead"), body: [chosen, uses, ih, list, oh, ol, box, bad], foot: [go, note, this.backButton()] };
  }

  /** The answers given, before the agreement: one line per question, each with the way back to it. */
  private answersBox(): HTMLElement | null {
    const lang = this.langOf, screens = this.screens;
    if (!this._adding || !screens.length) return null;
    const words = (a: Asked): string => {
      const v = this.pickOf(a) ?? "", choices = (a.step.def.choices ?? []) as Choice[];
      return choices.length ? textOf((choices.find(c => c.id === v)?.label ?? v) as Text, lang) : this.titleOf(refOfStep(a.step), v);
    };
    const box = this.node("answers", "div", "uses"), h = this.node("answers-title", "h3", "subhead"), list = this.node("answers-list", "ul", "rows");
    this.text(h, this.t("setup.answers"));
    this.forget("v:", new Set(screens.flatMap(s => ["", "w", "t", "p", "c"].map(x => `v:${s.screen.id}${x}`))));
    this.kids(list, screens.map((s, i) => {
      const k = `v:${s.screen.id}`, li = this.node(k, "li", "row"), w = this.node(`${k}w`, "span", "row-words"), q = this.node(`${k}t`, "span", "row-why"), said = this.node(`${k}p`, "span", "row-title");
      const asks = s.asks.filter(a => a.shown), title = textOf(s.screen.title, lang);
      this.text(q, title.replace(/ ([?!:;])/g, "\u00a0$1"));
      // Several under one title: each with its name; a yes whose own question follows is said by that one.
      const brings = (a: Asked) => asks.some(b => b.ask.when?.step === refOfStep(a.step));
      this.text(said, asks.length === 1 ? words(asks[0]) : asks.filter(a => !(yesNo(a.step) && brings(a))).map(a => `${textOf(a.step.title, lang)}\u00a0: ${words(a)}`.replace("\u00a0:", lang === "fr" ? "\u00a0:" : ":")).join(" · "));
      const change = this.button(`${k}c`, "change", () => this.revise(i));
      this.text(change, this.t("setup.uses.change")); this.data("variant", "link", change); this.attr(change, "aria-label", `${this.t("setup.uses.change")} · ${title}`);
      this.kids(w, [q, said]); this.kids(li, [w, change]);
      return li;
    }));
    this.kids(box, [h, list]);
    return box;
  }

  /** What the charts use, before the agreement: each with its provider (the answer given, for a need asked), connected or connected while adding; a need asked can be changed. */
  private usesBox(accounts: RowView[] = []): HTMLElement | null {
    // A chart that comes with this one and connects nothing is said once, among what is installed.
    const uses = this.usesNow.filter(u => !(this._adding && u.key.startsWith("chart:") && !this.accountSteps(u).length && this.rows.some(r => r.row.id === u.key.slice(6))));
    if (!uses.length && !accounts.length) return null;
    const lang = this.langOf, screens = this.screens;
    const box = this.node("uses", "div", "uses");
    const h = this.node("uses-title", "h3", "subhead"); this.text(h, this.t("setup.uses"));
    const list = this.node("uses-list", "ul", "rows");
    this.forget("u:", new Set([...uses, ...accounts.map(r => ({ key: r.row.id }))].flatMap(u => ["", "t", "w", "p", "s", "c", "o", "x", "z"].map(x => `u:${u.key}${x}`))));
    this.kids(list, [...uses.map(u => {
      const k = `u:${u.key}`;
      const at = u.ask ? screens.findIndex(x => x.asks.some(a => a.shown && refOfStep(a.step) === u.ask)) : -1;
      const asked = at >= 0 ? screens[at].asks.find(a => refOfStep(a.step) === u.ask) : undefined;
      const pick = asked ? this.pickOf(asked) : undefined;
      const provider = pick ?? u.provider;
      // An optional need left out: nothing goes with it, and nothing is connected for it.
      const left = !!u.optional && u.key.startsWith("need:") && (!provider || provider === NO_PROVIDER);
      const connected = left ? false : pick && pick !== u.provider ? (u.connectedWith ?? []).includes(pick) : u.connected || this.accountThere(u);
      const li = this.node(k, "li", "row");
      li.dataset.use = u.key;
      this.data("connected", connected, li);
      const words = this.node(`${k}w`, "span", "row-words"), title = this.node(`${k}t`, "span", "row-title");
      this.text(title, textOf(u.title, lang));
      const account = this.accountThere(u) ? this.accountSteps(u) : [];
      const named = u.named ?? (left ? this.t("setup.uses.none") : provider ? textOf(providerTitle(provider) ?? provider, lang) : account.map(x => this.accountOf(x)).find(Boolean) ?? "");
      const sub = named || u.optional ? this.node(`${k}p`, "span", "row-why") : null;
      if (sub) this.text(sub, [named, u.optional ? this.t("setup.uses.optional") : ""].filter(Boolean).join(" · "));
      this.kids(words, [title, sub]);
      const right = this.node(`${k}s`, "span", "row-state");
      // Nothing to connect for what the main agent does itself.
      this.text(right, u.named || left ? "" : this.t(connected ? "setup.row.connected" : "setup.uses.toConnect"));
      const change = asked ? this.button(`${k}c`, "change", () => this.revise(at)) : null;
      if (change) { this.text(change, this.t("setup.uses.change")); this.data("variant", "link", change); this.attr(change, "aria-label", `${this.t("setup.uses.change")} · ${textOf(u.title, lang)}`); }
      const side = this.node(`${k}x`, "span", "use-side");
      const other = !change && account.length ? account.find(x => x.state === "done" && this.keeps(x)) : undefined;
      const swap = other && this._adding ? this.button(`${k}o`, "change", () => { const x = this.accountSteps(u).find(y => y.state === "done" && this.keeps(y)); if (x) this.changeAccount(x); }) : null;
      if (swap) { this.text(swap, this.t("setup.account.change")); this.data("variant", "link", swap); this.attr(swap, "aria-label", `${this.t("setup.account.change")} · ${textOf(u.title, lang)}`); }
      this.kids(side, [right, change, swap]);
      this.kids(li, [words, side]);
      return li;
    }), ...accounts.map(r => {
      const k = `u:${r.row.id}`, li = this.node(k, "li", "row"), words = this.node(`${k}w`, "span", "row-words"), title = this.node(`${k}t`, "span", "row-title"), state = this.node(`${k}s`, "span", "row-state");
      li.dataset.use = r.row.id; this.data("connected", true, li);
      const held = r.steps.map(x => heldAccount(x.def)).find(Boolean), named = r.steps.map(x => this.accountOf(x)).find(Boolean);
      this.text(title, textOf(held?.what ?? r.row.title, lang)); this.text(state, this.t("setup.row.connected"));
      const sub = named ? this.node(`${k}p`, "span", "row-why") : null; if (sub) this.text(sub, named!);
      this.kids(words, [title, sub]); this.kids(li, [words, this.withChange(k, state, r.steps)]);
      return li;
    })]);
    this.kids(box, [h, list]);
    return box;
  }

  private drawInstall(g: GuideScreens): Drawn {
    const lang = this.langOf;
    if (this.asking) {
      const go = this.button("next", "next", () => this.advance()); this.text(go, this.t("setup.continue")); this.data("variant", "primary", go);
      const s = this.asking.step;
      return { screen: "question", title: textOf(s.title, lang), lead: s.hint && !fieldOf(s) ? textOf(s.hint, lang) : undefined, body: this.question(this.asking, 0, textOf(s.title, lang)), foot: [go] };
    }
    if (this.holding && this.held) return this.drawHeld(this.holding, this.held);
    if (this.play && this.step) return this.drawConnect(this.step);
    const sg = this.signin?.signin.get();
    if (this.signin && this.step && sg && (sg.run.active === "install" || !["idle", "planning"].includes(sg.state))) return this.drawSignin(this.step);
    const rows = this.rows.filter(r => r.on);
    const s = this.run?.get(), now = this.step ? this.rowOf(refOfStep(this.step)) : undefined;
    const { gone, left } = this.meter(this.counted);
    this.top = Math.max(this.top, Math.min(99, Math.round(gone * 100)));
    this.keepShown();
    const head = this.node("meter", "div", "meter"), pct = this.node("percent", "span", "percent"), rest = this.node("left", "span", "left");
    this.text(pct, this.t("run.percent", { n: this.top })); this.text(rest, this.trouble ? "" : this.t(left > 1 ? "setup.left" : left ? "setup.leftOne" : "setup.leftSoon", { n: left }));
    this.kids(head, [pct, rest]);
    const bar = this.node("bar", "div", "bar", { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100" }), fill = this.node("fill", "span", "fill");
    this.attr(bar, "aria-valuenow", this.top); this.attr(bar, "aria-label", this.t("setup.install.title")); fill.style.width = `${this.top}%`; this.kids(bar, [fill]);

    const wait = s?.state === "waiting" && s.wait ? this.node("wait", "p", "wait", { role: "status" }) : null;
    if (wait) this.text(wait, this.t(s!.wait === "dialog" ? "setup.wait.dialog" : "setup.wait.window"));
    const list = this.node("going", "ul", "rows");
    this.kids(list, rows.map(r => {
      const current = r.row.id === now?.row.id, bad = current && !!this.trouble, k = `g:${r.row.id}`;
      // Downloaded before its turn, beside the line going.
      const got = r.state === "done" || current ? undefined : this.ahead.get(r.row.id), ahead = got?.state === "off" ? undefined : got;
      const state = this.node(`${k}s`, "span", "row-state");
      this.text(state, r.state === "done" ? this.t(r.account ? "setup.row.connected" : "setup.row.done") : bad ? this.t("setup.row.stopped") : current ? this.t("setup.row.now") : this.signed(r) ? this.t("setup.row.connected") : ahead?.state === "done" ? this.t("setup.row.downloaded") : r.row.background && !this.open && !ahead ? this.t("setup.row.after") : "");
      // What it does now, in words, and how far it is; a sign-in still to come says when.
      const { doing, percent } = current && !bad ? this.goingNow() : ahead?.state === "going" ? { doing: this.t("setup.row.downloading"), percent: ahead.percent } : {};
      const sub = doing ? this.node(`${k}d`, "span", "row-why") : null; if (sub) this.text(sub, percent ? `${doing} · ${this.t("run.percent", { n: percent })}` : doing!);
      const far = percent ? this.node(`${k}b`, "span", "row-bar", { "aria-hidden": "true" }) : null;
      if (far) { const f = this.node(`${k}f`, "span", "row-fill"); f.style.width = `${percent}%`; this.kids(far, [f]); }
      const li = this.line(r, "g", state, [sub, far]);
      this.data("state", r.state === "done" ? "done" : bad ? "bad" : current ? "now" : ahead?.state === "going" ? "ahead" : "todo", li);
      this.attr(li, "aria-current", current ? "step" : null);
      return li;
    }));

    let trouble: HTMLElement | null = null, now_: HTMLElement | null = null, other: HTMLElement | null = null, ways: HTMLElement[] = [];
    if (this.trouble) {
      const tr = this.trouble;
      trouble = this.node("trouble", "div", "trouble", { role: "status" });
      const h = this.node("trouble-title", "h3", "trouble-title"); this.text(h, this.t("setup.trouble.title", { what: tr.title }));
      const why = tr.why ? this.node("trouble-why", "p", "trouble-why") : null; if (why) this.text(why, tr.why!);
      const p = this.node("trouble-text", "p", "trouble-text"), secs = tr.at ? Math.max(1, Math.ceil((tr.at - Date.now()) / 1000)) : 0;
      this.text(p, tr.at ? this.t("setup.trouble.auto", { n: secs }) : this.t(tr.person ? "setup.trouble.person" : "setup.trouble.wait"));
      this.kids(trouble, [h, why, p]);
      const b = this.button("try", "try", this.tryNow); this.text(b, this.t("setup.trouble.now")); this.data("variant", "quiet", b); now_ = b;
      // What the person can choose stands in place of a new try, which would end the same.
      ways = (tr.settle ?? []).filter(x => !x.need || this.asksNeed(x.need) >= 0).map((x, i) => {
        const w = this.button(`settle${i}`, "settle", () => this.choose(x)); this.text(w, textOf(x.label, lang)); this.data("variant", i ? "quiet" : "primary", w); return w;
      });
      if (ways.length) now_ = null;
      const si = this.signinOf(tr.signin);
      if (si) { const o = this.button("other", "other", () => { const x = this.signinOf(this.trouble?.signin); if (x) this.reconnect(x); }); this.text(o, this.t("setup.other")); this.data("variant", "primary", o); other = o; }
    }

    const more = this.button("details", "details", () => { this.details = !this.details; this.requestRender(); });
    this.text(more, this.t(this.details ? "setup.details.hide" : "setup.details")); this.data("variant", "link", more); this.attr(more, "aria-expanded", String(this.details));
    const log = this.details ? this.node("log", "pre", "log", { tabindex: "0" }) : null;
    // The run going now; else, for a step that stopped, what its last run printed and why it stopped: a failure never
    // shows an empty log.
    const tr = this.trouble, going = s ? runPrinted(s, lang) : [];
    const printed = going.length ? going : tr ? [...(tr.log ?? []), ...(tr.why && !(tr.log ?? []).includes(tr.why) ? [tr.why] : [])] : [];
    if (log) this.text(log, printed.join("\n") || this.t(tr ? "setup.details.silent" : "terminal.empty"));
    void g;
    return { screen: "install", title: this.t("setup.install.title"), lead: this.t(this.trouble && !this.trouble.at ? "setup.install.stopped" : "setup.install.lead"), body: [wait, head, bar, trouble, list, log], foot: [other, ...ways, now_, more] };
  }
}

interface Drawn { screen: "question" | "review" | "install" | "signin"; title: string; lead?: string; body: (HTMLElement | null)[]; foot: (HTMLElement | null)[] }
