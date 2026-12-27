// <alta-journey>: the steps of a guide (alta.onboarding), for an interface that is not the game (docs/ui/COMPONENTS.md
// §17). A sober vertical list: each step with its state (done, now, to do, later, not needed here), the current one
// highlighted, "n of total" above. A locked step (its quest waits for another one, alta.onboarding/0.3) says what
// comes first; a step whose action the owner turned off on this server says so, in its own words; a step proven before
// the person did anything here (its `already`) says it is already in place. With `play`, the current beat's steps are drawn under the list in an
// <alta-step-chain>, which hosts each step's own element (plan card and run, sign-in, choice, values, proof); an
// answer picked there is kept in the save and the journey is read again. It runs nothing by itself.
// With `play panel`, the step is played in the panel on demand instead (an <alta-quest-rail mode="on-demand"> at the
// side of the page): it opens only when the step needs the person, in its brief view; `seal` is passed to it.
// `line="plain"` is passed to the chain (its line stays hidden here: the list row already says it).
// A done step whose answer can change (a chart's need or value, RFC 0003 §7) has a Change button on its row: with
// `play` (not `panel`: the panel's brief view holds the step to do now only), its beat is drawn in the chain with that step reopened; the new answer goes to the chart's release, then the
// journey is read again. `change="<step id>"` reopens that step the same way, once it is done (a page opened for it).
//
//   el.onboarding = guide            the element reads GET /api/game and GET /api/save through its client
//   el.shipped = ["my-chart"]       the charts the interface ships: their consent step is not shown
//   el.journey = createJourneyStore(…)   or the page gives its own store
import {
  createJourneyStore, journeyChainSteps, journeyClient, textOf,
  type JourneyE, type JourneyS, type JourneyStep, type JourneyView, type StringKey, type Store, type Text,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";

interface ChainLike extends HTMLElement {
  client?: unknown; host?: unknown; answers?: Record<string, unknown>;
  show(quest: { id: string; title?: Text }, steps: unknown[]): void;
  change(id: string): void;
}

export class AltaJourney extends AltaElement {
  static component = "journey";
  static get observedAttributes() { return ["lang", "play", "hide-skipped", "heading", "panel", "seal", "line"]; }
  private _onboarding?: unknown;
  private _shipped?: readonly string[];
  private _journey?: Store<JourneyS, JourneyE>;
  /** The store was made here (and is stopped here). */
  private own = false;
  private offJourney?: () => void;
  private lastKey = "";
  private completeSaid = false;
  private chainEl?: ChainLike;
  private railEl?: HTMLElement & { chainElement?: HTMLElement | null };
  /** A done step being changed (its Change button): its beat is played, that step reopened. */
  private changing?: { beat: string; quest: string; step: string; opened?: boolean };
  /** The step `change` names was reopened once. */
  private changeAsked = false;

  /** The guide to follow (an alta.onboarding file): the element makes its own store over its client. */
  get onboarding(): unknown { return this._onboarding; }
  set onboarding(o: unknown) { this._onboarding = o; this.drop(); if (this.connected) this.attach(); }
  /** The charts the interface itself ships: their consent step is not shown, each step keeps its own card. Set before `onboarding`, in code. */
  get shipped(): readonly string[] | undefined { return this._shipped; }
  set shipped(ids: readonly string[] | undefined) { this._shipped = ids; this.drop(); if (this.connected) this.attach(); }
  /** The steps whose account the person already kept (`accountsKept`): not asked about again. Set before `onboarding`, in code. */
  kept?: readonly string[];
  /** The journey's store (a page may give its own, or read it). */
  get journey(): Store<JourneyS, JourneyE> | undefined { return this._journey; }
  set journey(s: Store<JourneyS, JourneyE> | undefined) { this.drop(); this._journey = s; this.own = false; if (this.connected) this.attach(); }
  /** The view now: the steps, the current one, done and total. */
  get view(): JourneyView | undefined { return this._journey?.get().view; }
  /** Reads the server again (`fresh`: every check run again). */
  refresh(fresh = false) { this._journey?.send({ type: "refresh", fresh }); }

  protected onConnect() { this.attach(); }
  protected onDisconnect() { this.offJourney?.(); this.offJourney = undefined; }

  private drop() {
    this.offJourney?.(); this.offJourney = undefined;
    if (this.own) this._journey?.stop();
    this._journey = undefined; this.own = false; this.chainEl = undefined; this.railEl = undefined; this.lastKey = "";
  }
  private attach() {
    if (!this._journey && this._onboarding !== undefined) {
      const client = this.clientOf;
      if (client) { this._journey = createJourneyStore({ client, onboarding: this._onboarding, shipped: this._shipped, confirm: true, kept: this.kept }); this.own = true; }
    }
    this.offJourney?.();
    this.offJourney = this._journey?.subscribe(() => this.requestRender());
    this.requestRender();
  }

  private chain(): ChainLike {
    if (this.chainEl) return this.chainEl;
    const c = this.custom<ChainLike>("play", "alta-step-chain", "play");
    const client = this.clientOf;
    if (client) c.client = journeyClient(client, { shipped: this._shipped });
    c.host = this.hostOf;
    c.addEventListener("alta-step-done", e => {
      const d = (e as CustomEvent).detail as { step: string; answer?: { key: string; value: unknown } };
      // An account kept or connected here: nothing more is asked for it.
      const at = this.changing ?? this.view?.current;
      if (at) this._journey?.send({ type: "confirm", step: `${at.beat}/${d.step}` });
      if (d?.answer && typeof d.answer.value === "string") this._journey?.send({ type: "answer", key: d.answer.key, value: d.answer.value });
      else this._journey?.send({ type: "refresh", fresh: true });
    });
    // A chart's answer changed: the server renders the steps again (a sign-in may come or go).
    c.addEventListener("alta-step-change", () => { this.changing = undefined; this._journey?.send({ type: "refresh", fresh: true }); });
    this.chainEl = c;
    return c;
  }

  protected render() {
    const s = this._journey?.get();
    const state = s?.state ?? "loading";
    this.setState(state);
    const view = s?.view;
    const lang = this.langOf;

    const header = this.node("header", "div", "header");
    const title = this.node("title", "div", "title");
    const heading = this.getAttribute("heading");
    this.text(title, heading ?? "");
    const progress = this.node("progress", "div", "progress");
    const ptext = this.node("progress-text", "span", "progress-text");
    const bar = this.node("progress-bar", "span", "progress-bar", { "aria-hidden": "true" });
    const fill = this.node("progress-fill", "span", "progress-fill");
    this.kids(bar, [fill]);
    if (view) {
      this.text(ptext, this.t("journey.progress", { done: view.done, total: view.total }));
      this.attr(progress, "aria-label", this.t("journey.progressLong", { done: view.done, total: view.total }));
      fill.style.width = `${view.total ? Math.round((view.done / view.total) * 100) : 0}%`;
    }
    this.kids(progress, view ? [ptext, bar] : []);
    const hide = this.hasAttribute("hide-skipped");
    const shown = (view?.steps ?? []).filter(x => !(hide && x.state === "skipped"));
    // One step, played here: the chain under it is the step itself. A list of one and "0 of 1" say nothing more.
    const alone = shown.length === 1 && !!view?.current && this.hasAttribute("play") && !this.hasAttribute("panel");
    const counted = !!view && shown.length !== 1;
    this.kids(header, [heading ? title : null, counted ? progress : null]);

    let note: HTMLElement | null = null, retry: HTMLButtonElement | null = null;
    if (state === "loading" && !view) { note = this.node("loading", "p", "loading", { role: "status" }); this.text(note, this.t("journey.loading")); }
    if (state === "error") {
      note = this.node("error", "p", "error", { role: "alert" });
      this.text(note, this.t("journey.error"));
      retry = this.button("retry", "retry", () => this.refresh(true));
      this.text(retry, this.t("journey.retry"));
    }

    const list = this.node("list", "ol", "list");
    this.attr(list, "aria-label", this.t("journey.label"));
    const keep = new Set<string>();
    const rows = alone ? [] : shown.map(x => this.row(x, lang, keep));
    this.forget("j:", keep);
    this.kids(list, rows);

    let done: HTMLElement | null = null;
    if (view?.complete) { done = this.node("complete", "p", "complete"); this.text(done, this.t("journey.complete")); }

    // The polite region: the step that comes now, once.
    const status = this.node("status", "span", "status", { role: "status", "aria-live": "polite" });
    this.data("sr", true, status);
    const cur = view?.current;
    const key = cur ? `${cur.beat}/${cur.step}` : view?.complete ? "complete" : "";
    if (view && key !== this.lastKey) {
      this.lastKey = key;
      const n = cur ? view.steps.filter(x => x.state !== "skipped" && !x.optional).indexOf(cur) + 1 : 0;
      this.text(status, cur ? this.t("journey.announce", { title: textOf(cur.title, lang), n: Math.max(n, 1), total: view.total }) : view.complete ? this.t("journey.complete") : "");
      this.emit("alta-journey-change", { state, current: cur ? { beat: cur.beat, quest: cur.quest, step: cur.step } : null, done: view.done, total: view.total });
      if (view.complete && !this.completeSaid) { this.completeSaid = true; this.emit("alta-journey-complete", { done: view.done, total: view.total }); }
    }

    let play: HTMLElement | null = null;
    // `change="<step>"`: a page opened to change that step (a need's or a value's Change on the page of a chart): once
    // it is done, it is reopened as its Change button would, a single time.
    const asked = this.getAttribute("change");
    if (asked && !this.changeAsked) {
      const x = view?.steps.find(y => y.step === asked && y.state === "done" && y.change);
      if (x) { this.changeAsked = true; this.changing = { beat: x.beat, quest: x.quest, step: x.step }; }
    }
    const ch = this.changing && view?.steps.some(x => x.beat === this.changing!.beat && x.step === this.changing!.step && x.state === "done") ? this.changing : undefined;
    if (this.hasAttribute("play") && view && (cur || ch)) {
      const c = this.chain();
      // line="plain" goes to the chain.
      const line = this.getAttribute("line");
      if (line !== null) c.setAttribute("line", line); else c.removeAttribute("line");
      // The step to do now only: its title, its sentence and its button (the list above has the others). A done answer
      // reopened is a row of the whole chain. Alone, with no row to say its hint, the step says it. The panel sets its own density.
      if (!this.hasAttribute("panel")) this.attr(c, "density", ch ? null : "brief");
      c.answers = { ...(s?.save?.answers ?? {}) };
      const at = ch ?? { beat: cur!.beat, quest: cur!.quest };
      c.show({ id: at.quest }, journeyChainSteps(view, at.beat, lang).map(x => (alone && !x.why && x.hint && x.kind !== "consent" ? { ...x, why: x.hint } : x)));
      if (ch && !ch.opened) { ch.opened = true; queueMicrotask(() => c.change(ch.step)); }
      play = this.hasAttribute("panel") ? this.panel(c) : c;
    }
    this.root([heading || counted ? header : null, note, retry, alone ? null : list, done, play, status]);
  }

  /** The panel on demand that plays the chain (made once, with the chain inside). */
  /** Rows that already listen for the click that reopens the panel. */
  private wired = new WeakSet<HTMLElement>();

  private panel(c: ChainLike): HTMLElement {
    if (!this.railEl) {
      const r = this.custom<HTMLElement & { chainElement?: HTMLElement | null }>("panel", "alta-quest-rail", "panel");
      r.setAttribute("mode", "on-demand");
      r.setAttribute("persist", "alta-panel"); // its width, kept on this browser
      r.chainElement = c;
      this.railEl = r;
    }
    this.railEl.setAttribute("heading", this.getAttribute("heading") ?? this.t("journey.label"));
    const seal = this.getAttribute("seal");
    if (seal !== null) this.railEl.setAttribute("seal", seal); else this.railEl.removeAttribute("seal");
    return this.railEl;
  }

  private row(x: JourneyStep, lang: string, keep: Set<string>): HTMLElement {
    const id = `${x.beat}.${x.step}`;
    const k = (p: string) => { const key = `j:${p}:${id}`; keep.add(key); return key; };
    const li = this.node(k("step"), "li", "step");
    this.data("state", x.state, li);
    this.data("kind", x.kind, li);
    this.data("failing", x.failing ? true : null, li);
    this.data("off", x.off ? true : null, li);
    this.data("already", x.already ? true : null, li);
    this.data("step", x.step, li);
    this.data("quest", x.quest, li);
    this.attr(li, "aria-current", x.state === "current" ? "step" : null);
    // With the panel on demand, the current row opens the panel again (after the person closed it).
    const reopen = x.state === "current" && this.hasAttribute("panel") && this.hasAttribute("play");
    this.attr(li, "tabindex", reopen ? "0" : null);
    this.data("opens", reopen ? true : null, li);
    if (!this.wired.has(li)) {
      this.wired.add(li);
      const open = () => { if (li.dataset.opens !== undefined) (this.railEl as (HTMLElement & { open?: () => void }) | null)?.open?.(); };
      li.addEventListener("click", open);
      li.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    }
    const mark = this.node(k("mark"), "span", "mark", { "aria-hidden": "true" });
    const words = this.node(k("words"), "span", "step-words");
    const title = this.node(k("title"), "span", "step-title");
    this.text(title, textOf(x.title, lang));
    const word = this.node(k("state"), "span", "step-state");
    // Done before the person did anything here (its proof passed at the first read): already in place, taken as it is.
    this.text(word, x.off && x.state !== "skipped" ? this.t("journey.state.off") : x.already ? this.t("journey.state.already") : this.t(`journey.state.${x.state}` as StringKey));
    let hint: HTMLElement | null = null;
    // Locked: what comes first. Turned off: who can turn it on. Now: what is short, or its hint (a chart's consent: its
    // first paragraph). The step played under the list does not say it again.
    const after = x.after?.length ? this.t("journey.after", { list: x.after.map(a => textOf(a, lang)).join(", ") }) : this.t("journey.later");
    const note = x.state === "locked" ? after
      : x.off && x.state !== "skipped" ? this.t("journey.off")
      : x.state !== "current" ? ""
      : x.short ? textOf(x.short, lang)
      : !x.hint ? ""
      : x.kind === "consent" ? textOf(x.hint, lang).split("\n\n")[0]! : textOf(x.hint, lang);
    if (note) {
      hint = this.node(k("note"), "span", "step-note");
      this.text(hint, note);
    }
    this.kids(words, [title, hint]);
    // Done, an answer that can change (and a chain to play it in): its Change button.
    let change: HTMLButtonElement | null = null;
    if (x.state === "done" && x.change && this.hasAttribute("play") && !this.hasAttribute("panel")) {
      change = this.button(k("change"), "change", e => {
        e.stopPropagation();
        this.changing = { beat: x.beat, quest: x.quest, step: x.step };
        this.requestRender();
      });
      this.data("variant", "quiet", change);
      this.text(change, this.t("chain.change"));
      this.attr(change, "aria-label", this.t("chain.changeTitle", { title: textOf(x.title, lang) }));
    }
    this.kids(li, [mark, words, change, word]);
    return li;
  }
}
