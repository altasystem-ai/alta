// <alta-plan-card>: what a run would do before anything is written (docs/ui/COMPONENTS.md §3). The title, the short
// list of what is installed or changed, the cost, the details folded away, and the owner's action under it (an
// <alta-agreement> drawing the same store, unless the page gives its own `actions` slot).
//
// Density `brief` (the panel on demand): one sentence (what it brings, from the card's short list), the one action
// with the size and the duration beside it, the card's `notice` under it; everything else (the list, the other way,
// what it changes, undo, the command and its output as a terminal) folded under "Details".
//
// A card with a `todo` (what a person does in the service itself, core/runs/card.ts) draws it in place of the sentence
// that blocks: a numbered list, the first thing not done open with its link, the ones done ticked. The store reads the
// card again by itself, so a thing done shows without a press.
//
// Its store: the page's (`store`), else one it makes itself from `quest` + `step` (or `executor` + `args`) and the
// client of the page, planning at once.
import { cardItems, cardKept, cardText, type PlanCard } from "../../../../core/runs/card";
import { createRunStore, planCardState, planProblems, textOf, type RunS, type Target, type Text } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { removes, verbOf } from "./agreement";

/** Names as a sentence's list, in the reader's language ("A, B and C"). */
function listOf(names: string[], lang: string): string {
  try { return new Intl.ListFormat(lang, { style: "long", type: "conjunction" }).format(names); } catch { return names.join(", "); }
}

export class AltaPlanCard extends AltaElement {
  static component = "plan-card";
  static get observedAttributes() { return ["lang", "quest", "step", "executor", "details", "max-items", "no-title", "density"]; }
  args?: Record<string, unknown>;
  values?: Record<string, unknown>;
  /** The secret fields of the step's form (a <alta-values-form>'s `secrets`), handed to the agreement. */
  secrets?: Record<string, object>;
  /**
   * The step's form (an <alta-values-form>): its fields and this card's action are one button. With one, the action is
   * drawn before the first plan and while the plan follows the fields, saying what to fill; "Something changed" and
   * its own button are not drawn (the plan is made again from the fields by itself).
   */
  form?: HTMLElement & { readonly problems: number; check(): boolean; submit(): void };
  /** The step's own words (a quest step's `cta`, `lead`), before the card's; and the title above it (a brief view). */
  cta?: Text;
  /** The executor of the step, for the button's verb before any plan. */
  executor?: string;
  lead?: Text;
  heading?: Text;
  private open = false;
  /** The todo's things the person says are done and that the service only shows with the next one (`unseen`). */
  private passed = new Set<string>();
  private own = false;

  protected onConnect() {
    this.open = this.getAttribute("details") === "open";
    if (this.store) return;
    const client = this.clientOf;
    const quest = this.getAttribute("quest"), step = this.getAttribute("step"), executor = this.getAttribute("executor");
    const target: Target | null = quest && step ? { quest, step, ...(this.values ? { values: this.values } : {}) } : executor ? { executor, args: this.args ?? {} } : null;
    if (client && target) { this.own = true; this.use(createRunStore({ client, target, auto: true })); }
  }
  protected onDisconnect() { if (this.own) { this.store?.stop(); this.store = undefined; this.own = false; } }

  private get run(): RunS | undefined { return this.storeOf?.get() as RunS | undefined; }

  get brief(): boolean { return this.getAttribute("density") === "brief"; }

  protected render() {
    if (this.brief) { this.renderBrief(); return; }
    const s = this.run;
    const state = s ? planCardState(s) : "idle";
    this.setState(state);
    const card: PlanCard | undefined = s?.plan?.card;
    const lang = this.langOf;
    const L = (x: Parameters<typeof cardText>[0]) => cardText(x, lang);

    this.attr(this, "role", "group");
    const title = this.node("title", "h3", "title", { id: `${this.uid}-title` });
    // Without a card (an error, an older server) there is no title to show: the sentence says it all.
    const titled = !!card || state === "planning" || state === "idle";
    this.attr(this, "aria-labelledby", titled ? title.id : null);
    this.attr(this, "aria-busy", state === "planning" ? "true" : null);
    const showTitle = !this.hasAttribute("no-title");
    this.text(title, card ? L(card.title) : state === "planning" ? this.t("plan.planning") : this.t("plan.idle"));
    // A step's form waiting for its plan: the one button under it says the rest.
    this.data("sr", !showTitle && (!!card || !!this.form) ? true : null, title);

    // What it installs or changes: a name and a few words each; "already there" said in words.
    const max = Math.max(1, Number(this.getAttribute("max-items")) || 12);
    const items = card ? cardItems(card).slice(0, max) : [];
    const rows = this.node("rows", "ul", "rows", { "aria-label": this.t("plan.items") });
    const keep = new Set<string>();
    const lis = items.map((it, i) => {
      const k = `row${i}`; keep.add(k);
      const li = this.node(k, "li", "row");
      this.data("done", it.done ? true : null, li);
      const name = this.node(`${k}n`, "span", "row-name"), what = this.node(`${k}w`, "span", "row-what");
      keep.add(`${k}n`); keep.add(`${k}w`);
      this.text(name, L(it.name));
      this.text(what, it.done ? this.t("plan.rowDone") : L(it.what));
      const mark = it.done ? this.node(`${k}m`, "span", "row-mark", { "aria-hidden": "true" }) : null;
      if (mark) keep.add(`${k}m`);
      this.kids(li, [mark, name, what]);
      return li;
    });
    this.forget("row", keep);
    this.kids(rows, lis);
    // What stays as it is: listed like the items, under its own heading.
    const kept = card ? this.keptBlock(card, L) : null;

    // The planning placeholder: three quiet lines where the rows will be.
    let skeleton: HTMLElement | null = null;
    if (state === "planning") {
      skeleton = this.node("skeleton", "div", "skeleton", { "aria-hidden": "true" });
      if (!skeleton.childElementCount) for (let i = 0; i < 3; i++) skeleton.append(document.createElement("i"));
    }

    // Cost: what it downloads, how long it takes. Plain facts in a line; the sentence is the accessible name.
    const cost = this.node("cost", "span");
    const chips: HTMLElement[] = [];
    if (card?.size) { const c = this.node("chip-size", "span", "chip", { "data-chip": "size" }); this.text(c, L(card.size)); this.attr(c, "aria-label", this.t("plan.chip.size", { s: L(card.size) })); chips.push(c); }
    if (card?.duration) { const c = this.node("chip-duration", "span", "chip", { "data-chip": "duration" }); this.text(c, L(card.duration)); this.attr(c, "aria-label", this.t("plan.chip.duration", { d: L(card.duration) })); chips.push(c); }
    this.kids(cost, chips);

    // A sentence for the states that are not "planned".
    let note: HTMLElement | null = null;
    const say = (part: string, text: string, alert = false) => {
      note = this.node(`note-${part}`, "p", part, alert ? { role: "alert" } : {});
      this.text(note, text);
    };
    let extra: HTMLElement | null = null, cause: HTMLElement | null = null;
    // Blocked now, maybe not in a minute (a program installed since, another run ended): never a dead end.
    const todo = state === "blocked" && card ? this.todoBlock(card, L) : null;
    if (state === "blocked" && card && !todo) { say("blocked", L(card.blocked), true); extra = this.retry("plan.recheck"); }
    else if (state === "already") say("already", card && typeof card.already !== "boolean" && card.already ? L(card.already) : this.t("plan.already"));
    else if (state === "stale" && !this.form) {
      say("stale", this.t("plan.stale"), true);
      extra = this.retry();
    }
    else if (state === "missing" && card?.missing) {
      const m = card.missing;
      say("missing", m.text ? L(m.text) : m.pkg ? this.t("plan.missing", { name: m.pkg }) : this.t("plan.missingSome"));
      extra = this.button("install-first", "install-first", () => {
        const mm = this.run?.plan?.card.missing;
        if (this.emit("alta-install-first", { executor: mm?.executor, args: mm?.args }, true)) this.storeOf?.send({ type: "install-first" });
      });
      this.data("variant", "primary", extra);
      this.text(extra, this.t("plan.installFirst"));
    } else if (state === "unavailable") say("unavailable", this.t("plan.unavailable"));
    else if (state === "off") say("off", this.t("plan.off"));
    else if (state === "error") {
      say("error", this.t("plan.error"), true);
      cause = s ? this.problems(s) : null;
      extra = this.retry();
    }
    if (state === "error" || state === "unavailable" || state === "off") this.emitOnce("alta-plan-error", { code: s?.error ?? "" }, `${state}:${s?.error}`);
    if (state === "planned" && s?.plan) this.emitOnce("alta-plan", { planId: s.plan.planId, executor: s.plan.executor }, s.plan.planId);
    let lead: HTMLElement | null = null;
    if (s?.note && (state === "planned" || state === "planning")) { lead = this.node("lead", "p", "note"); this.text(lead, this.t(s.note)); }

    const final = this.noWayBack(card);

    // Details: the body, the exact command, what it writes, how to undo it.
    let toggle: HTMLButtonElement | null = null, details: HTMLElement | null = null;
    const hasDetails = !!card && !!(card.body || card.command || card.writes?.length || (card.undo && !final));
    if (hasDetails && card) {
      toggle = this.button("details-toggle", "details-toggle", () => {
        this.open = !this.open;
        this.emit("alta-details-toggle", { open: this.open });
        this.requestRender();
      });
      this.text(toggle, this.t("ui.details"));
      details = this.node("details", "div", "details", { id: `${this.uid}-details` });
      this.attr(toggle, "aria-expanded", String(this.open));
      this.attr(toggle, "aria-controls", details.id);
      details.hidden = !this.open;
      const parts: (HTMLElement | null)[] = [];
      if (card.body) { const b = this.node("body", "p"); this.text(b, L(card.body)); parts.push(b); }
      if (card.writes?.length) {
        const w = this.node("writes", "div");
        const h = this.node("writes-h", "p", null, { "data-eyebrow": "" }); this.text(h, this.t("plan.writes"));
        const ul = this.node("writes-l", "ul", null);
        this.kids(ul, card.writes.map((x, i) => { const li = this.node(`wr${i}`, "li", null); this.text(li, L(x)); return li; }));
        this.kids(w, [h, ul]); parts.push(w);
      }
      if (card.command) {
        const wrap = this.node("command-w", "div", null, { "data-wrap": "command" });
        const h = this.node("command-h", "p", null, { "data-eyebrow": "" }); this.text(h, this.t("plan.command"));
        const code = this.node("command", "code", "command", { tabindex: "0" }); this.text(code, card.command);
        const copy = this.button("copy", "copy", () => {
          navigator.clipboard?.writeText(this.run?.plan?.card.command ?? "").catch(() => {});
          this.text(copy, this.t("ui.copied"));
          setTimeout(() => this.text(copy, this.t("ui.copy")), 1600);
        });
        this.data("variant", "link", copy);
        if (!copy.textContent) this.text(copy, this.t("ui.copy"));
        this.kids(wrap, [h, code, copy]); parts.push(wrap);
      }
      if (card.undo && !final) parts.push(this.undoLine(card, L));
      this.kids(details, parts);
    }

    // The foot: the owner's action, the cost beside it.
    const foot = this.node("foot", "div");
    const actions = this.slotted("actions") ?? (state === "planned" || state === "already" || state === "stale" || (s && !["idle", "planning"].includes(state)) ? [this.agreement()] : []);
    // Once the owner agreed, the run is drawn below the card (an <alta-run-progress>): the foot goes.
    const going = !!s && ["running", "waiting", "stopping", "proving", "done", "failed", "cancelled", "lost", "undoing", "undone"].includes(s.state);
    this.data("going", going ? true : null);
    const showFoot = !going && ((!!card && (state === "planned" || state === "already")) || this.formWaits(state));
    if (!showFoot) this.leaving();
    this.kids(foot, showFoot ? [...(this.formWaits(state) ? [this.agreement()] : actions), cost] : []);

    this.root([
      ...(this.slotted("before-rows") ?? []),
      titled ? title : null, lead, skeleton, items.length ? rows : null, kept, ...(this.slotted("after-cost") ?? []),
      todo, note, cause, extra, showFoot && final ? this.undoLine(card, L) : null, showFoot ? foot : null, toggle, details,
    ]);
  }

  /** A removal with no way back: said above the action, never only under "Details". */
  private noWayBack(card: PlanCard | undefined): card is PlanCard {
    return card?.undo?.how === "none" && removes(this.run?.plan?.executor ?? this.executor);
  }

  /** How to undo it, in the card's words or the general ones. */
  private undoLine(card: PlanCard, L: (x: Parameters<typeof cardText>[0]) => string): HTMLElement {
    const u = this.node("undo", "p", "undo"), how = card.undo?.how;
    this.text(u, card.undo?.text ? L(card.undo.text) : how === "auto" ? this.t("plan.undo.auto") : how === "command" ? `${this.t("plan.undo.command")} ${card.undo?.command ?? ""}` : this.t("plan.undo.none"));
    return u;
  }

  /** What the run leaves as it is (`kept`): a heading, then a row each, like the items; null when the card has none. */
  private keptBlock(card: PlanCard, L: (x: Parameters<typeof cardText>[0]) => string): HTMLElement | null {
    const kept = cardKept(card);
    if (!kept.length) return null;
    const box = this.node("kept", "div", "kept");
    const h = this.node("kept-h", "p", "kept-title", { "data-eyebrow": "" }); this.text(h, this.t("plan.kept"));
    const ul = this.node("kept-l", "ul", "rows", { "aria-labelledby": `${this.uid}-kept-h` });
    h.id = `${this.uid}-kept-h`;
    const keep = new Set<string>();
    this.kids(ul, kept.map((it, i) => {
      const k = `kp${i}`; keep.add(k); keep.add(`${k}n`); keep.add(`${k}w`);
      const li = this.node(k, "li", "row", { "data-kept": "" });
      const name = this.node(`${k}n`, "span", "row-name"), what = this.node(`${k}w`, "span", "row-what");
      this.text(name, L(it.name)); this.text(what, L(it.what));
      this.kids(li, [name, it.what ? what : null]);
      return li;
    }));
    this.forget("kp", keep);
    this.kids(box, [h, ul]);
    return box;
  }

  /** What a person does in the service first (`todo`): null when the card has none left, so its own sentence is said. */
  private todoBlock(card: PlanCard, L: (x: Parameters<typeof cardText>[0]) => string): HTMLElement | null {
    const todo = card.todo ?? [];
    const now = todo.findIndex(t => !t.done && !(t.unseen && this.passed.has(t.id)));
    if (now < 0) return null;
    const list = this.node("todo", "ol", "todo", { "aria-label": this.t("plan.todo") });
    const keep = new Set<string>();
    const n = <K extends keyof HTMLElementTagNameMap>(key: string, tag: K, part: string, attrs: Record<string, string> = {}) => { keep.add(key); return this.node(key, tag, part, attrs); };
    this.kids(list, todo.map((t, i) => {
      const k = `td${i}`, state = t.done || i < now ? "done" : i === now ? "now" : "later";
      const li = n(k, "li", "todo-item", { "data-id": t.id });
      this.data("state", state, li);
      this.attr(li, "aria-current", state === "now" ? "step" : null);
      const title = n(`${k}t`, "span", "todo-title");
      this.text(title, L(t.title));
      if (state !== "now") { this.kids(li, [title]); return li; }
      const text = t.text ? n(`${k}x`, "p", "todo-text") : null;
      if (text) this.text(text, L(t.text));
      const acts = n(`${k}a`, "div", "todo-acts");
      let link: HTMLElement | null = null;
      if (t.link && /^(https:\/\/|tg:\/\/)/.test(t.link.url)) {
        link = n(`${k}l`, "a", "todo-link", { target: "_blank", rel: "noreferrer", "data-variant": "primary" });
        this.attr(link, "href", t.link.url);
        this.text(link, L(t.link.label));
      }
      const go = (part: "todo-next" | "todo-back", press: () => void) => {
        keep.add(`${k}${part}`);
        const b = this.button(`${k}${part}`, part, () => { press(); this.requestRender(); });
        this.data("variant", "quiet", b);
        this.text(b, this.t(part === "todo-next" ? "plan.todo.next" : "plan.todo.back"));
        return b;
      };
      const before = todo[i - 1];
      this.kids(acts, [link,
        t.unseen ? go("todo-next", () => this.passed.add(t.id)) : null,
        before?.unseen && !before.done ? go("todo-back", () => this.passed.delete(before.id)) : null]);
      const look = t.unseen ? null : n(`${k}k`, "p", "todo-look", { role: "status" });
      if (look) this.text(look, this.t("plan.todo.looking"));
      this.kids(li, [title, text, acts, look]);
      return li;
    }));
    this.forget("td", keep);
    return list;
  }

  /** The brief card: a sentence, one action with its facts, the notice; the rest under "Details". */
  private renderBrief() {
    const s = this.run;
    const state = s ? planCardState(s) : "idle";
    this.setState(state);
    this.data("density", "brief");
    const card: PlanCard | undefined = s?.plan?.card;
    const lang = this.langOf;
    const L = (x: Parameters<typeof cardText>[0]) => cardText(x, lang);
    this.attr(this, "role", "group");
    // Brief: the title names the card for a screen reader, it is not one more heading (the step's title is the heading).
    const title = this.node("brief-name", "span", "title", { id: `${this.uid}-title` });
    this.text(title, card ? L(card.title) : state === "planning" ? this.t("plan.planning") : this.t("plan.idle"));
    this.data("sr", true, title);
    this.attr(this, "aria-labelledby", title.id);
    this.attr(this, "aria-busy", state === "planning" ? "true" : null);
    const going = !!s && ["running", "waiting", "stopping", "proving", "done", "failed", "cancelled", "lost", "undoing", "undone"].includes(s.state);
    this.data("going", going ? true : null);

    // One sentence: the step's own `lead` is said above it (by the chain), so only the card's then: its `lead`, else
    // its title when it says more than the step's title above it, else what it brings (the items still to install).
    const items = card ? cardItems(card) : [];
    const names = items.filter(i => !i.done).map(i => L(i.name)).filter(Boolean);
    let lead: HTMLElement | null = null;
    if (card && !going) {
      const title = L(card.title), above = this.heading ? textOf(this.heading, lang) : "";
      const sentence = this.lead ? "" : card.lead ? L(card.lead)
        : title && title !== above ? (/[.!?…]$/.test(title) ? title : `${title}.`) : names.length ? `${listOf(names, lang)}.` : title;
      const text = s?.note && state === "planned" ? `${this.t(s.note)} ${sentence}`.trim() : sentence;
      if (text) { lead = this.node("lead", "p", "lead"); this.text(lead, text); }
    }
    // The plan is being read: said in words (the title is for a screen reader only here), over the quiet lines.
    if (state === "planning" && !card) { lead = this.node("reading", "p", "lead", { role: "status" }); this.text(lead, this.t("plan.planning")); }
    let skeleton: HTMLElement | null = null;
    if (state === "planning") {
      skeleton = this.node("skeleton", "div", "skeleton", { "aria-hidden": "true" });
      if (!skeleton.childElementCount) for (let i = 0; i < 2; i++) skeleton.append(document.createElement("i"));
    }

    // The states that are not "planned": their sentence, as in the full card.
    let note: HTMLElement | null = null, extra: HTMLElement | null = null, cause: HTMLElement | null = null;
    const say = (part: string, text: string, alert = false) => { note = this.node(`note-${part}`, "p", part, alert ? { role: "alert" } : {}); this.text(note, text); };
    const todo = state === "blocked" && card ? this.todoBlock(card, L) : null;
    if (state === "blocked" && card && !todo && !this.formWaits(state)) say("blocked", L(card.blocked), true);
    else if (state === "already") say("already", card && typeof card.already !== "boolean" && card.already ? L(card.already) : this.t("plan.already"));
    else if (state === "stale" && !this.form) { say("stale", this.t("plan.stale"), true); extra = this.retry(); }
    else if (state === "missing" && card?.missing) {
      const m = card.missing, alone = this.getAttribute("details") === "none";
      // Alone on a screen, one press does both: the program is installed, then the step goes on (the chain agrees to it).
      say("missing", alone ? this.t("plan.missingAlone") : m.text ? L(m.text) : m.pkg ? this.t("plan.missing", { name: m.pkg }) : this.t("plan.missingSome"));
      extra = this.button("install-first", "install-first", () => {
        const mm = this.run?.plan?.card.missing;
        if (this.emit("alta-install-first", { executor: mm?.executor, args: mm?.args }, true)) this.storeOf?.send({ type: "install-first" });
      });
      this.data("variant", "primary", extra);
      this.text(extra, alone ? (this.cta ? textOf(this.cta, lang) : this.t(verbOf(this.executor))) : this.t("plan.installFirst"));
    } else if (state === "unavailable") say("unavailable", this.t("plan.unavailable"));
    else if (state === "off") say("off", this.t("plan.off"));
    else if (state === "error") { say("error", this.t("plan.error"), true); cause = s ? this.problems(s) : null; extra = this.retry(); }
    if (state === "error" || state === "unavailable" || state === "off") this.emitOnce("alta-plan-error", { code: s?.error ?? "" }, `${state}:${s?.error}`);
    if (state === "planned" && s?.plan) this.emitOnce("alta-plan", { planId: s.plan.planId, executor: s.plan.executor }, s.plan.planId);

    // The action, the size and the duration beside it; the notice under it.
    const foot = this.node("foot", "div");
    const facts = this.node("facts", "span", "facts");
    const fx = [card?.size ? L(card.size) : "", card?.duration ? L(card.duration) : ""].filter(Boolean);
    this.text(facts, fx.length === 2 ? this.t("plan.facts", { a: fx[0], b: fx[1] }) : fx[0] ?? "");
    const actions = this.slotted("actions") ?? [this.agreement()];
    const showFoot = !going && ((!!card && (state === "planned" || state === "already")) || this.formWaits(state));
    if (!showFoot) this.leaving();
    this.kids(foot, showFoot ? [...(this.formWaits(state) ? [this.agreement()] : actions), fx.length && this.getAttribute("details") !== "none" ? facts : null] : []);
    let notice: HTMLElement | null = null;
    if (showFoot && card?.notice) { notice = this.node("notice", "p", "notice"); this.text(notice, L(card.notice)); }

    const final = this.noWayBack(card);

    // `details="none"`: the card is alone on a screen of its own, with one thing to do.
    // Details: the list, the other way, what it changes, undo, then the command and its output as a terminal.
    let toggle: HTMLButtonElement | null = null, details: HTMLElement | null = null;
    if (card && !going && this.getAttribute("details") !== "none") {
      toggle = this.button("details-toggle", "details-toggle", () => {
        this.open = !this.open;
        this.emit("alta-details-toggle", { open: this.open });
        this.requestRender();
      });
      this.text(toggle, this.t("ui.details"));
      details = this.node("details", "div", "details", { id: `${this.uid}-details` });
      this.attr(toggle, "aria-expanded", String(this.open));
      this.attr(toggle, "aria-controls", details.id);
      details.hidden = !this.open;
      const parts: (HTMLElement | null)[] = [];
      if (items.length) {
        const rows = this.node("rows", "ul", "rows", { "aria-label": this.t("plan.items") });
        const keep = new Set<string>();
        this.kids(rows, items.map((it, i) => {
          const k = `row${i}`; keep.add(k); keep.add(`${k}n`); keep.add(`${k}w`); keep.add(`${k}m`);
          const li = this.node(k, "li", "row");
          this.data("done", it.done ? true : null, li);
          const name = this.node(`${k}n`, "span", "row-name"), what = this.node(`${k}w`, "span", "row-what");
          this.text(name, L(it.name));
          this.text(what, it.done ? this.t("plan.rowDone") : L(it.what));
          const mark = it.done ? this.node(`${k}m`, "span", "row-mark", { "aria-hidden": "true" }) : null;
          this.kids(li, [mark, name, what]);
          return li;
        }));
        this.forget("row", keep);
        parts.push(rows);
      }
      parts.push(this.keptBlock(card, L));
      const ways = card.ways ?? [];
      if (ways.includes("terminal") && ways[0] !== "terminal" && (state === "planned" || state === "already")) {
        const other = this.button("other-way", "other-way", () => (this.nodes.get("agreement") as unknown as { agree(way?: string): void } | undefined)?.agree("terminal"));
        this.data("variant", "link", other);
        this.text(other, this.t("plan.otherWay"));
        parts.push(other);
      }
      if (card.body) { const b = this.node("body", "p"); this.text(b, L(card.body)); parts.push(b); }
      if (card.writes?.length) {
        const w = this.node("writes", "div");
        const h = this.node("writes-h", "p", null, { "data-eyebrow": "" }); this.text(h, this.t("plan.writes"));
        const ul = this.node("writes-l", "ul", null);
        this.kids(ul, card.writes.map((x, i) => { const li = this.node(`wr${i}`, "li", null); this.text(li, L(x)); return li; }));
        this.kids(w, [h, ul]); parts.push(w);
      }
      if (card.undo && !final) parts.push(this.undoLine(card, L));
      if (card.command || card.terminalCommand) parts.push(this.custom("terminal", "alta-terminal", "terminal"));
      this.kids(details, parts);
    }
    this.root([title, lead, skeleton, todo, note, cause, extra, showFoot && final ? this.undoLine(card, L) : null, showFoot ? foot : null, notice, toggle, details]);
  }

  /** Why the plan could not be prepared: the first line of each problem the server listed, or null when it listed none. */
  private problems(s: RunS): HTMLElement | null {
    const lines = planProblems(s);
    if (!lines.length) return null;
    const ul = this.node("problems", "ul", "problems", { "aria-label": this.t("plan.problems") });
    const keep = new Set<string>();
    this.kids(ul, lines.map((line, i) => { const k = `pb${i}`; keep.add(k); const li = this.node(k, "li", "problem"); this.text(li, line); return li; }));
    this.forget("pb", keep);
    return ul;
  }

  /** A step's form not planned yet, or whose plan follows its fields: its one button is drawn all the same. */
  private formWaits(state: string): boolean { return !!this.form && (state === "idle" || state === "planning" || state === "stale" || (state === "blocked" && !!this.run?.plan?.card.fill?.length)); }

  private retry(label: "plan.retry" | "plan.recheck" = "plan.retry"): HTMLButtonElement {
    const b = this.button("retry", "retry", () => this.storeOf?.send({ type: "plan" }));
    this.data("variant", "quiet", b);
    this.text(b, this.t(label));
    return b;
  }

  /** The foot goes with the agreement in it: what it became is said first (alta-agreed). */
  private leaving() { (this.nodes.get("agreement") as unknown as { leave?(): void } | undefined)?.leave?.(); }

  private agreement(): HTMLElement {
    const a = (this.nodes.get("agreement") ?? document.createElement("alta-agreement")) as HTMLElement & { secrets?: unknown };
    this.nodes.set("agreement", a);
    if (this.brief) a.setAttribute("density", "brief"); else a.removeAttribute("density");
    // The button's verb: the step's own, else the card's, else the agreement's (from the executor's kind).
    const card = this.run?.plan?.card;
    const cta = this.cta ? textOf(this.cta, this.langOf) : card?.cta ? cardText(card.cta, this.langOf) : "";
    if (cta) a.setAttribute("cta", cta); else a.removeAttribute("cta");
    if (this.secrets && Object.keys(this.secrets).length) a.secrets = this.secrets;
    (a as HTMLElement & { form?: unknown }).form = this.form;
    // Of the step while its own card is not read, or alone on a screen; else the card says its own (a missing program: Install).
    (a as HTMLElement & { executor?: string }).executor = this.getAttribute("details") === "none" || !this.run?.plan ? this.executor : undefined;
    return a;
  }

  private emitted = new Set<string>();
  private emitOnce(name: string, detail: unknown, key: string) {
    if (this.emitted.has(`${name}:${key}`)) return;
    this.emitted.add(`${name}:${key}`);
    this.emit(name, detail);
  }
}
