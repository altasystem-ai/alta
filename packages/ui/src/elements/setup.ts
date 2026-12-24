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
// button: the screen says first what it downloads and opens (the line's `asks`). A step that fails is tried again by itself, later each time.
import { cardText } from "../../../../core/runs/card";
import { signinTool, splitHosts } from "../../../../core/runs/signin";
import type { Choice } from "../../../../core/quests/standard";
import {
  answersOf, cardOf, planOf, readyOf, createJourneyStore, createRunStore, createSigninStore, failLines, runPrinted, stopReason, fieldOf, fieldProblem, givenAnswer, heldAccount, journeyChainSteps, journeyClient, nextOf, proposed,
  providerTitle, questionsOf, refOfStep, releaseOf, rowsOf, runNow, screensOf, textOf, weightOf, installClock, networkSeen, networkText, type SetupUse,
  type AltaClient, type Asked, type AskedScreen, type GuideScreens, type JourneyE, type JourneyS, type JourneyStep, type RowView, type RunE, type RunS, type RunView, type SigninTried,
  type SetupPhase, type SigninFlow, type SigninS, type SigninStores, type Store, type StringKey, type Text,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconTile } from "../icons";

interface Trouble {
  ref: string; title: string; why?: string;
  /** Only a person can settle it (a need the run cannot answer): no try by itself. */ person?: boolean;
  /** The tool whose other account settles it. */ signin?: string;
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

export class AltaSetup extends AltaElement {
  static component = "setup";
  static get observedAttributes() { return ["lang", "heading"]; }
  private _onboarding?: unknown;
  private _shipped?: readonly string[];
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
  private focusTitle = false;
  private width = DRAWER.normal as number;
  private sizes?: ResizeObserver;

  get onboarding(): unknown { return this._onboarding; }
  set onboarding(o: unknown) { this._onboarding = o; this.drop(); if (this.connected) this.attach(); }
  get shipped(): readonly string[] | undefined { return this._shipped; }
  set shipped(ids: readonly string[] | undefined) { this._shipped = ids; this.drop(); if (this.connected) this.attach(); }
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
  /** The share of the install already done (0 to 1), by the lines' estimates, and the minutes left. */
  private meter(rows: RowView[]): { gone: number; left: number } {
    const s = this.run?.get(), now = this.step ? this.rowOf(refOfStep(this.step)) : undefined, { percent, phase } = runNow(s, this.langOf);
    const part = Math.max(0, Math.min(1, (percent ?? 0) / 100));
    const share = (r: RowView) => (r.state === "done" ? 1 : !r.steps.length ? 0 : (r.steps.filter(x => x.state === "done").length + (r.row.id === now?.row.id ? part : 0)) / r.steps.length);
    const timed = rows.filter(r => r.on).map(r => ({ ...planOf(r.row, this.holds), gone: Math.min(1, share(r)), ...(r.row.id === now?.row.id && r.state !== "done" ? { now: 1 / (r.steps.length || 1) } : {}) }));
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
  private get answers() { return this.view ? answersOf(this.view, this.picks) : {}; }
  private get screens(): AskedScreen[] { return this.guide && this.view ? questionsOf(this.guide, this.view, this.hostNow, this.answers) : []; }
  private get hostNow() { return this._journey?.get().game?.host ?? this.hostOf; }
  private get rows(): RowView[] { return this.guide && this.view ? rowsOf(this.guide, this.view, this.answers, this.on) : []; }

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
    this.offJourney?.(); this.offJourney = undefined;
    this._journey?.stop(); this._journey = undefined;
    this.stopStep(); clearTimeout(this.timer); clearInterval(this.clock); this.clock = undefined;
    this.phase = "loading"; this.lastPhase = undefined; this.trouble = undefined; this.asking = undefined; this.tries.clear(); this.unproven.clear(); this.top = 0; this.open = false; this.time = installClock(); this.reading = false;
    this.settling = false; this.connecting = undefined; this.held = undefined; this.holding = undefined; this.passed.clear();
  }
  private attach() {
    const client = this.clientOf;
    if (this._journey || !client || !this.guide) return;
    this.base = client;
    this.api = journeyClient(client, { shipped: this._shipped });
    this._journey = createJourneyStore({ client, onboarding: this._onboarding, shipped: this._shipped });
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
    if (!nextOf(g, v, this.rows, this.answers)) { this.go("done"); return; }
    const first = screens[0];
    if (first && !first.asks.every(a => a.step.state === "done")) { this.at = 0; this.go("start"); return; }
    // Opened again: the accounts confirmed here for this install, or used by one that goes on, are not asked about twice.
    const goesOn = goes(this.going), kept = keptRefs();
    for (const r of this.rows) if (r.on) for (const x of r.steps) if (x.state === "done" && (goesOn || refOfStep(x) in kept)) this.passed.add(refOfStep(x));
    const open = screens.findIndex(x => x.asks.some(a => a.shown && a.step.state !== "done" && a.step.answer === undefined));
    if (open >= 0) { this.at = open; this.go("questions"); return; }
    if (goesOn) { this.time = installClock(networkSeen(save[this.networkKey])); this.go("install"); this.drive(); return; }
    // Back in the middle: a sign-in still to make comes before the list.
    if (screens.length && this.pending()) { this.at = screens.length - 1; this.go("questions"); this.connect(); return; }
    this.go("review");
  }
  /** This account is the one to use, for this install. */
  private keep(ref: string) { this.passed.add(ref); writeKept({ ...keptRefs(), [ref]: Date.now() }); }
  private go(p: SetupPhase) {
    if (p === "done") { this.setGoing("over"); this.keepNetwork(""); const left = keptRefs(); for (const r of this.rows) for (const x of r.steps) delete left[refOfStep(x)]; writeKept(left); }
    this.phase = p; this.problem = undefined; this.focusTitle = p !== "start" && p !== "done" && this.lastPhase !== undefined;
    // The seconds before the next try are said as they pass.
    if (p === "install" && !this.clock) this.clock = setInterval(() => { if (this.trouble?.at) this.requestRender(); }, 1000);
    if (p !== "install") { clearInterval(this.clock); this.clock = undefined; }
    if (p !== this.lastPhase) { this.lastPhase = p; queueMicrotask(() => this.emit("alta-setup-change", { phase: p })); }
    this.requestRender();
  }

  // ------------------------------------------------------------------ the answers

  private pickOf(a: Asked): string | undefined { return this.picks[refOfStep(a.step)] ?? proposed(a, this.hostNow); }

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
    // Nothing to sign in to after these answers: the next screen comes at once, the answers leave behind it.
    if (!this.pending() && !this.guide!.install.some(r => r.when && s.asks.some(a => refOfStep(a.step) === r.when!.step) && r.when.is.includes(this.answers[r.when.step] ?? "") && r.steps.some(x => /\/signin-/.test(x)))) { this.forward(); return; }
    this.settling = true; this.requestRender();
    void this.queue.then(() => this.reread());
  };
  private forward() {
    this.settling = false; this.connecting = undefined; this.held = undefined;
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
      return (x.state === "done" ? this.keeps(x) : x.kind === "signin") && x.state !== "skipped" && !x.off && !!x.def.run && !this.passed.has(ref) && on.some(r => r.row.steps.includes(ref));
    });
  }
  /** Asks the next of these sign-ins, or goes on to the next screen. */
  private connect() {
    const step = this.sendFailed ? undefined : this.pending();
    if (!step) { this.forward(); return; }
    this.settling = false; this.held = undefined; this.connecting = step; this.step = step;
    if (step.state === "done") this.tryHeld(step, false); else this.startSignin(step);
    this.requestRender();
  }
  /** Reads whose account it is and whether it answers; one just signed in to here that answers goes on by itself. */
  private tryHeld(step: JourneyStep, fresh: boolean) {
    const held: { fresh: boolean; tried?: SigninTried } = { fresh };
    this.stopStep(); this.held = held; this.focusTitle = true; this.requestRender();
    this.api!.trySignin!(heldAccount(step.def)!.proof).catch((): SigninTried => ({ signedIn: true })).then(tried => {
      if (this.held !== held) return;
      if (!tried.signedIn) { this.otherAccount(step); return; }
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
  private startPlay(step: JourneyStep) {
    const ref = refOfStep(step), [x] = journeyChainSteps({ ...this.view!, steps: [step] }, step.beat, this.langOf);
    const c = document.createElement("alta-step-chain") as HTMLElement & { client?: unknown; host?: unknown; show(q: { id: string }, steps: unknown[]): void };
    c.dataset.part = "signin-play"; c.setAttribute("density", "brief"); c.setAttribute("lang", this.langOf);
    c.client = this.api; c.host = this.hostNow;
    c.addEventListener("alta-step-done", () => { if (this.play === c) this.ended(ref); });
    this.play = c; this.focusTitle = true;
    c.show({ id: step.quest }, [{ ...x, done: false }]);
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
    for (const a of asks) {
      const v = this.pickOf(a)?.trim();
      if (v === undefined || v === "") continue;
      this.picks[refOfStep(a.step)] = v;
      this.send(a.step, v);
    }
    return true;
  }
  private back = () => {
    if (this.settling) return;
    if (this.connecting) {
      // Back to the question that brought it: another answer may be given.
      this.signin?.run.send({ type: "stop" });
      this.stopStep(); this.connecting = undefined; this.held = undefined; this.step = undefined;
      this.go("questions"); return;
    }
    if (this.phase === "review") { this.at = this.screens.length - 1; this.go("questions"); }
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
    void this.queue.then(() => this.reread());
  };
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
  }

  /** Does the next step of the guide: nothing while one goes, waits for its next try, or the journey is being read. */
  private drive() {
    const g = this.guide, v = this.view;
    if (this.phase !== "install" || !g || !v || this.reading || this.run || this.signin || this.play || this.held || this.trouble || this.asking) return;
    // An account found connected that no question brought: shown before anything uses it.
    const found = this.pending();
    if (found?.state === "done") { this.step = this.holding = found; this.need("question", found); this.tryHeld(found, false); return; }
    if (!this.open && readyOf(g, v, this.rows, this.answers)) { this.open = true; this.top = 0; this.time = installClock(this.time.seen()); this.setGoing("behind"); }
    this.keepNetwork();
    const step = nextOf(g, v, this.rows, this.answers);
    this.step = step ?? undefined;
    if (!step) { this.go("done"); return; }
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
    else if (heldAccount(step.def) && step.def.inputs?.length) { this.need("signin", step); this.startPlay(step); }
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

  private startRun(step: JourneyStep) {
    const ref = refOfStep(step);
    const store = createRunStore({ client: this.api!, target: { quest: step.quest, step: step.step }, auto: true });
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
        case "blocked": this.fail(ref, cardText(s.plan?.card.blocked as never, this.langOf) || undefined); return;
        case "off": this.fail(ref, this.t("setup.trouble.off"), false); return;
        case "unavailable": this.fail(ref, this.t("setup.trouble.version"), false); return;
        case "failed": case "cancelled": { const { why, person, signin } = stopReason(s.run, this.langOf); this.fail(ref, why, !person, false, person, signin); return; }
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
  private fail(ref: string, why?: string, auto = true, quiet = false, person = false, signin?: string) {
    // What the run printed goes with the trouble: the run is stopped here, and its details must still show why.
    const log = this.run ? runPrinted(this.run.get(), this.langOf) : this.printed?.ref === ref ? this.printed.log : [];
    this.stopStep();
    const n = this.tries.get(ref) ?? 0;
    this.tries.set(ref, n + 1);
    const wait = quiet && n < 3 ? 2_000 * (n + 1) : RETRY_MS[quiet ? n - 3 : n];
    const row = this.rowOf(ref);
    const timed = auto && wait !== undefined;
    if (quiet && n < 3) { clearTimeout(this.timer); this.timer = setTimeout(() => this.reread(), wait); return; }
    this.trouble = { ref, title: row ? textOf(row.row.title, this.langOf) : this.step ? textOf(this.step.title, this.langOf) : "", ...(why ? { why } : {}), ...(person ? { person } : {}), ...(signin ? { signin } : {}), ...(timed ? { at: Date.now() + wait } : {}), ...(log.length ? { log } : {}) };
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

  // ------------------------------------------------------------------ drawing

  protected render() {
    const g = this.guide, v = this.view;
    this.setState(this.phase); this.sayRest();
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
    const screens = this.screens, total = screens.length + 2, at = this.phase === "questions" ? this.at : this.phase === "review" ? screens.length : total - 1;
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
    if (!s) return { screen: "question", title: "", body: [], foot: [] };
    if (this.connecting && this.held) return this.drawHeld(this.connecting, this.held);
    if (this.connecting) return { ...this.drawConnect(this.connecting), foot: [this.backButton()] };
    const go = this.button("next", "next", () => this.advance()); this.text(go, this.t(this.settling ? "setup.preparing" : "setup.continue")); this.data("variant", "primary", go);
    this.attr(go, "aria-disabled", this.settling ? "true" : null);
    return { screen: "question", title: textOf(s.screen.title, lang), lead: s.screen.lead ? textOf(s.screen.lead, lang) : undefined, body: [...s.asks.filter(a => a.shown).flatMap((a, i) => this.question(a, i)), this.drawAfter(s)], foot: [go, this.backButton()] };
  }
  /** What comes right after the answer in front: a sign-in, what it downloads. Said before Continue, which agrees to it. */
  private drawAfter(s: AskedScreen): HTMLElement | null {
    const said = this.guide!.install.filter(r => r.asks && r.when && r.steps.some(x => /\/signin-/.test(x)) && s.asks.some(a => refOfStep(a.step) === r.when!.step && r.when!.is.includes(this.pickOf(a) ?? ""))
      && !this.rows.some(x => x.row.id === r.id && x.steps.some(y => y.state === "done" && /^signin-/.test(y.step))));
    if (!said.length) return null;
    const box = this.node("next-up", "div", "asked"), h = this.node("next-up-title", "h3", "asked-title"); this.text(h, this.t("setup.next"));
    this.kids(box, [h, ...said.map(r => { const p = this.node(`u:${r.id}`, "p", "asked-line"); this.text(p, textOf(r.asks!, this.langOf)); return p; })]);
    return box;
  }
  // Each button has its own key: a button keeps the action it was made with.
  /** The account found on this machine: who it is, whether it answers, then kept or changed. */
  private drawHeld(step: JourneyStep, held: { fresh: boolean; tried?: SigninTried }): Drawn {
    const what = textOf(heldAccount(step.def)!.what, this.langOf), back = this.connecting ? this.backButton() : null, { tried } = held, bad = tried?.answers === false;
    const title = this.t(bad ? "setup.held.bad" : "setup.held.title", { what });
    const lead = tried?.account ? this.t("setup.held.account", { account: tried.account }) : undefined;
    const other = this.button("held-other", "other", () => { const x = this.connecting ?? this.holding; if (x) this.otherAccount(x); }); this.text(other, this.t("setup.other")); this.data("variant", bad ? "primary" : "quiet", other);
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
    const box = this.node("trouble", "div", "trouble", { role: "alert" }), h = this.node("trouble-title", "h3", "trouble-title"), why = this.node("trouble-why", "p", "trouble-why"), fix = this.node("trouble-text", "p", "trouble-text");
    this.text(h, this.t("setup.held.refused")); this.text(why, tried.why ?? ""); this.text(fix, this.t("setup.held.fix", { what }));
    this.kids(box, [h, tried.why ? why : null, fix]);
    const again = this.button("held-try", "try", () => { const x = this.connecting ?? this.holding; if (x) this.tryHeld(x, !!this.held?.fresh); }); this.text(again, this.t("setup.again")); this.data("variant", "quiet", again);
    return { screen: "signin", title, lead, body: [box], foot: [other, again, back] };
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
  private backButton() { const b = this.button("back", "back", this.back); this.text(b, this.t("setup.back")); this.data("variant", "link", b); return b; }

  private question(a: Asked, i: number): HTMLElement[] {
    const ref = refOfStep(a.step), lang = this.langOf, out: HTMLElement[] = [];
    if (a.ask.heading) { const h = this.node(`h:${ref}`, "h3", "subhead"); this.text(h, textOf(a.ask.heading, lang)); out.push(h); }
    const f = fieldOf(a.step);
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
      c.choices = this.offered.get(ref); c.host = this.hostNow;
      out.push(c);
      return out;
    }
    const box = this.node(`q:${ref}`, "div", "field"), id = `${this.uid}-f${i}`;
    const label = this.node(`l:${ref}`, "label", "field-label", { for: id }); this.text(label, textOf(a.step.title, lang));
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
    const hint = this.node(`n:${ref}`, "p", "field-hint", { id: `${id}-h` });
    this.text(hint, bad ?? (a.step.hint ? textOf(a.step.hint, lang) : "")); this.data("bad", !!bad, hint); this.attr(hint, "role", bad ? "alert" : null);
    this.attr(input, "aria-describedby", hint.id); this.attr(input, "aria-invalid", bad ? "true" : null);
    const ideas = a.ask.ideas?.length ? this.node(`i:${ref}`, "div", "ideas") : null;
    if (ideas) this.kids(ideas, a.ask.ideas!.map(x => { const b = this.button(`i:${ref}:${x}`, "idea", () => { this.picks[ref] = x; this.problem = undefined; this.requestRender(); }); this.text(b, x); this.attr(b, "aria-pressed", String(value === x)); return b; }));
    this.kids(box, [label, input, hint, ideas]);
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
  private toConfirm(r: RowView): boolean { return r.steps.some(x => x.state === "done" && !x.off && this.keeps(x) && !this.passed.has(refOfStep(x))); }
  private drawReview(_g: GuideScreens): Drawn {
    const lang = this.langOf, rows = this.rows;
    const why = (r: RowView) => { if (!r.row.why) return null; const w = this.node(`r:${r.row.id}y`, "span", "row-why"); this.text(w, textOf(r.row.why, lang)); return w; };
    const there = (r: RowView) => { const ok = this.signed(r); if (r.state !== "done" && !ok) return null; const s = this.node(`r:${r.row.id}s`, "span", "row-state"); this.text(s, this.t(ok ? "setup.row.connected" : "setup.row.done")); return s; };
    const list = this.node("list", "ul", "rows");
    this.kids(list, rows.filter(r => !r.optional && (!r.account || this.signed(r))).map(r => this.line(r, "r", there(r), [why(r)])));
    const options = rows.filter(r => r.optional);
    const oh = options.length ? this.node("optional", "h3", "subhead") : null; if (oh) this.text(oh, this.t("setup.optional"));
    const ol = options.length ? this.node("options", "ul", "rows") : null;
    if (ol) this.kids(ol, options.map(r => {
      const sw = this.button(`r:${r.row.id}x`, "switch", () => { const now = this.rows.find(x => x.row.id === r.row.id); this.on[r.row.id] = !now?.on; this.requestRender(); });
      this.attr(sw, "role", "switch"); this.attr(sw, "aria-checked", String(r.on)); this.attr(sw, "aria-label", textOf(r.row.title, lang));
      return this.line(r, "r", there(r) && !r.account && !r.row.optional?.answer ? there(r) : sw, [why(r)]);
    }));
    const asks = rows.filter(r => r.on && r.row.asks && ((r.state !== "done" && !this.signed(r)) || this.toConfirm(r)));
    const box = this.node("asked", "div", "asked"), ah = this.node("asked-title", "h3", "asked-title"); this.text(ah, this.t(asks.length ? "setup.asked" : "setup.asked.none"));
    // Nothing asked: the box says so, never "the rest" under a title that announces questions.
    const rest = this.node("asked-rest", "p", "asked-line"); this.text(rest, this.t(asks.length ? "setup.asked.rest" : "setup.asked.alone"));
    this.kids(box, [ah, ...asks.map(r => { const p = this.node(`a:${r.row.id}`, "p", "asked-line"); this.text(p, textOf(r.row.asks, lang)); return p; }), rest]);
    const bad = this.sendFailed ? this.node("refused", "p", "refused", { role: "alert" }) : null;
    if (bad) this.text(bad, this.t("setup.refused"));
    const some = rows.some(r => r.on && r.state === "done" && !r.account && r.row.id !== rows[0]?.row.id);
    const go = this.button("install", "install", () => (this.sendFailed ? this.resend() : this.install()));
    this.text(go, this.t(this.sendFailed ? "setup.again" : this.sending ? "setup.preparing" : some ? "setup.resume" : "setup.install"));
    this.data("variant", "primary", go); this.attr(go, "aria-disabled", this.sending ? "true" : null);
    const note = this.node("weight", "p", "weight"), w = weightOf(rows, this.holds), time = this.guide?.time;
    const size = w.mb >= 950 ? this.t("setup.size.gb", { n: Math.round(w.mb / 1000) }) : w.mb ? this.t("setup.size.mb", { n: Math.round(w.mb / 50) * 50 }) : "";
    this.text(note, [size, time ? textOf(time, lang) : ""].filter(Boolean).join(", "));
    const uses = this.usesBox();
    return { screen: "review", title: this.t("setup.review.title"), lead: this.t(uses ? "setup.uses.lead" : "setup.review.lead"), body: [uses, list, oh, ol, box, bad], foot: [go, note, this.backButton()] };
  }

  /** What the charts use, before the agreement: each with its provider (the answer given, for a need asked), connected or connected while adding; a need asked can be changed. */
  private usesBox(): HTMLElement | null {
    const uses = (this._uses ?? []).filter(u => !u.when || u.when.is.includes(this.answers[u.when.step] ?? ""));
    if (!uses.length) return null;
    const lang = this.langOf, screens = this.screens;
    const box = this.node("uses", "div", "uses");
    const h = this.node("uses-title", "h3", "subhead"); this.text(h, this.t("setup.uses"));
    const list = this.node("uses-list", "ul", "rows");
    this.forget("u:", new Set(uses.flatMap(u => ["", "t", "w", "p", "s", "c", "x"].map(x => `u:${u.key}${x}`))));
    this.kids(list, uses.map(u => {
      const k = `u:${u.key}`;
      const at = u.ask ? screens.findIndex(x => x.asks.some(a => a.shown && refOfStep(a.step) === u.ask)) : -1;
      const asked = at >= 0 ? screens[at].asks.find(a => refOfStep(a.step) === u.ask) : undefined;
      const pick = asked ? this.pickOf(asked) : undefined;
      const provider = pick ?? u.provider;
      const connected = pick && pick !== u.provider ? (u.connectedWith ?? []).includes(pick) : u.connected;
      const li = this.node(k, "li", "row");
      li.dataset.use = u.key;
      this.data("connected", connected, li);
      const words = this.node(`${k}w`, "span", "row-words"), title = this.node(`${k}t`, "span", "row-title");
      this.text(title, textOf(u.title, lang));
      const named = provider ? textOf(providerTitle(provider) ?? provider, lang) : "";
      const sub = named || u.optional ? this.node(`${k}p`, "span", "row-why") : null;
      if (sub) this.text(sub, [named, u.optional ? this.t("setup.uses.optional") : ""].filter(Boolean).join(" · "));
      this.kids(words, [title, sub]);
      const right = this.node(`${k}s`, "span", "row-state");
      this.text(right, this.t(connected ? "setup.row.connected" : "setup.uses.toConnect"));
      const change = asked ? this.button(`${k}c`, "change", () => { this.at = at; this.go("questions"); }) : null;
      if (change) { this.text(change, this.t("setup.uses.change")); this.data("variant", "link", change); this.attr(change, "aria-label", `${this.t("setup.uses.change")} · ${textOf(u.title, lang)}`); }
      const side = this.node(`${k}x`, "span", "use-side");
      this.kids(side, [right, change]);
      this.kids(li, [words, side]);
      return li;
    }));
    this.kids(box, [h, list]);
    return box;
  }

  private drawInstall(g: GuideScreens): Drawn {
    const lang = this.langOf;
    if (this.asking) {
      const go = this.button("next", "next", () => this.advance()); this.text(go, this.t("setup.continue")); this.data("variant", "primary", go);
      const s = this.asking.step;
      return { screen: "question", title: textOf(s.title, lang), lead: s.hint && !fieldOf(s) ? textOf(s.hint, lang) : undefined, body: this.question(this.asking, 0), foot: [go] };
    }
    if (this.holding && this.held) return this.drawHeld(this.holding, this.held);
    if (this.play && this.step) return this.drawConnect(this.step);
    const sg = this.signin?.signin.get();
    if (this.signin && this.step && sg && (sg.run.active === "install" || !["idle", "planning"].includes(sg.state))) return this.drawSignin(this.step);
    const rows = this.rows.filter(r => r.on);
    const s = this.run?.get(), now = this.step ? this.rowOf(refOfStep(this.step)) : undefined;
    const { gone, left } = this.meter(this.counted);
    this.top = Math.max(this.top, Math.min(99, Math.round(gone * 100)));
    const head = this.node("meter", "div", "meter"), pct = this.node("percent", "span", "percent"), rest = this.node("left", "span", "left");
    this.text(pct, this.t("run.percent", { n: this.top })); this.text(rest, this.trouble ? "" : this.t(left > 1 ? "setup.left" : "setup.leftOne", { n: left }));
    this.kids(head, [pct, rest]);
    const bar = this.node("bar", "div", "bar", { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100" }), fill = this.node("fill", "span", "fill");
    this.attr(bar, "aria-valuenow", this.top); this.attr(bar, "aria-label", this.t("setup.install.title")); fill.style.width = `${this.top}%`; this.kids(bar, [fill]);

    const wait = s?.state === "waiting" && s.wait ? this.node("wait", "p", "wait", { role: "status" }) : null;
    if (wait) this.text(wait, this.t(s!.wait === "dialog" ? "setup.wait.dialog" : "setup.wait.window"));
    const list = this.node("going", "ul", "rows");
    this.kids(list, rows.map(r => {
      const current = r.row.id === now?.row.id, bad = current && !!this.trouble, k = `g:${r.row.id}`;
      const state = this.node(`${k}s`, "span", "row-state");
      this.text(state, r.state === "done" ? this.t(r.account ? "setup.row.connected" : "setup.row.done") : bad ? this.t("setup.row.stopped") : current ? this.t("setup.row.now") : this.signed(r) ? this.t("setup.row.connected") : r.row.background && !this.open ? this.t("setup.row.after") : "");
      // What it does now, in words; a sign-in still to come says when.
      const doing = current && !bad ? runNow(s, lang).title : undefined;
      const sub = doing ? this.node(`${k}d`, "span", "row-why") : null; if (sub) this.text(sub, doing!);
      const li = this.line(r, "g", state, [sub]);
      this.data("state", r.state === "done" ? "done" : bad ? "bad" : current ? "now" : "todo", li);
      this.attr(li, "aria-current", current ? "step" : null);
      return li;
    }));

    let trouble: HTMLElement | null = null, now_: HTMLElement | null = null, other: HTMLElement | null = null;
    if (this.trouble) {
      const tr = this.trouble;
      trouble = this.node("trouble", "div", "trouble", { role: "status" });
      const h = this.node("trouble-title", "h3", "trouble-title"); this.text(h, this.t("setup.trouble.title", { what: tr.title }));
      const why = tr.why ? this.node("trouble-why", "p", "trouble-why") : null; if (why) this.text(why, tr.why!);
      const p = this.node("trouble-text", "p", "trouble-text"), secs = tr.at ? Math.max(1, Math.ceil((tr.at - Date.now()) / 1000)) : 0;
      this.text(p, tr.at ? this.t("setup.trouble.auto", { n: secs }) : this.t(tr.person ? "setup.trouble.person" : "setup.trouble.wait"));
      this.kids(trouble, [h, why, p]);
      const b = this.button("try", "try", this.tryNow); this.text(b, this.t("setup.trouble.now")); this.data("variant", "quiet", b); now_ = b;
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
    return { screen: "install", title: this.t("setup.install.title"), lead: this.t(this.trouble && !this.trouble.at ? "setup.install.stopped" : "setup.install.lead"), body: [wait, head, bar, trouble, list, log], foot: [other, now_, more] };
  }
}

interface Drawn { screen: "question" | "review" | "install" | "signin"; title: string; lead?: string; body: (HTMLElement | null)[]; foot: (HTMLElement | null)[] }
