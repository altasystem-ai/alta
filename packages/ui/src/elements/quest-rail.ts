// <alta-quest-rail>: the shell of the right-side panel (docs/ui/COMPONENTS.md §1). A header (eyebrow, progress, the
// quest's title, the size control), a step chain in its body, unlock tags at its foot; it manages its own size and
// knows nothing about runs. Sizes: normal (a width the person drags or moves by keys, 320 to 840 px), wide, full
// screen (a modal dialog: focus kept inside, Escape returns), folded to a tab (the rest inert). Under 720 px it is a
// bottom sheet whose grip cycles three heights.
//
// Mode `on-demand` (the panel on demand, docs/ui/COMPONENTS.md §1): closed while the guide talks; it opens only when
// the step to do needs the person (the chain's `alta-step-need`: an agreement, a choice, something to type or open, a
// failure), in the brief view (the quest's name, one mark per step, a close button; the step's own brief card; "Step
// x of n" and "All steps", which opens every step with the size control). While a run goes it closes and a chip keeps
// the progress in sight (title, percentage, the part now, the minutes left); the chip opens it again. A step proven
// shows the seal for a moment (what it unlocked, at the end of the quest), then the panel closes. `seal` sets that
// moment in ms (0: the seal stays until closed). It is 560 px wide at first and has the same handle.
import {
  PANEL, RAIL, RAIL_SIZES, panelMachine, railMachine, railRead, railSaved, railWidth, run as start, runGlance, textOf,
  type ChainS, type PanelE, type PanelNeed, type PanelS, type RailS, type RailSize, type RunS, type Store, type StringKey, type Text, type UnlockItem,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import type { ChainQuestInput } from "./step-chain";

interface ChainLike extends HTMLElement {
  quest?: ChainQuestInput; done?: string[]; answers?: Record<string, unknown>; client?: unknown; host?: unknown;
  readonly chainStore: Store<ChainS, unknown>; focusCurrent(): void;
  currentRun?(): RunS | undefined; watchRun?(fn: () => void): () => void; readonly need?: PanelNeed;
}
/** A quest as the rail shows it: the chain's input, and what its header says. */
export interface RailQuest extends ChainQuestInput { eyebrow?: Text }

/** What tells two quests apart: the id, else the object itself. */
const questId = (q: unknown) => (q && typeof q === "object" && "id" in q ? (q as { id?: unknown }).id : q);

const SIZE_BUTTONS: Exclude<RailSize, "collapsed">[] = ["normal", "wide", "full"];
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"]), alta-secret-field';

export class AltaQuestRail extends AltaElement {
  static component = "quest-rail";
  static get observedAttributes() { return ["lang", "eyebrow", "heading", "side", "placement", "mode"]; }
  private rail?: Store<RailS, Parameters<typeof railMachine.reduce>[1]>;
  private offRail?: () => void;
  private offChain?: () => void;
  private _quest?: RailQuest;
  /** Steps proven, the answers given, what finishing gives: handed to the chain and the tags. */
  done?: string[];
  answers?: Record<string, unknown>;
  private _unlocks?: UnlockItem[];
  private chainEl?: ChainLike;
  /** On demand, the chain was asked to say its need again (after a switch to on demand, or another quest). */
  private wasOnDemand = false;
  private opener?: HTMLElement | null;
  private mq?: MediaQueryList;
  private ro?: ResizeObserver;
  private last?: { size: RailSize; width: number; layout: string };
  private wired = false;
  /** The chain was given by the page (`chainElement`), not made from `quest`. */
  private ownChain = true;
  private panel?: Store<PanelS, PanelE>;
  private offPanel?: () => void;
  private lastPanel = "";
  /** When the run of the step in front was first seen going (the chip's minutes left). */
  private runSince?: { step: string; at: number };
  /** The run the chip follows (its step), while the panel is closed. */
  private chipWatch?: { step: string; off: () => void };

  /** The quest and the steps the panel showed before a seal began (kept until the seal ends). */
  private shown?: { quest: RailQuest | ChainQuestInput | undefined; cs: ChainS | undefined };
  get quest(): RailQuest | undefined { return this._quest; }
  set quest(q: RailQuest | undefined) { this._quest = q; this.wasOnDemand = false; if (this.ownChain) { this.chainEl = undefined; this.offChain?.(); } this.requestRender(); }
  get unlocks(): UnlockItem[] | undefined { return this._unlocks; }
  set unlocks(v: UnlockItem[] | undefined) { this._unlocks = v; this.requestRender(); }
  /** The chain inside (a page that proves its own steps draws them with its `show`). */
  get chainElement(): HTMLElement | null { return this.chain(); }
  /** A chain the page made (an <alta-journey> playing its steps): drawn in the body in place of the rail's own. */
  set chainElement(c: HTMLElement | null) {
    this.offChain?.();
    this.chainEl = (c ?? undefined) as ChainLike | undefined;
    this.ownChain = !c;
    if (this.chainEl) this.offChain = this.chainEl.chainStore.subscribe(() => this.requestRender());
    this.requestRender();
  }
  /** Whether the panel opens on demand. */
  get onDemand(): boolean { return this.getAttribute("mode") === "on-demand"; }
  /** The panel's store (on demand): closed, open or sealing, and why. */
  get panelStore(): Store<PanelS, PanelE> | undefined { return this.panel; }
  /** Opens the panel (on demand): the brief view, or every step. */
  open(view: "brief" | "chain" = "brief") { this.panel?.send({ type: "open", view }); }
  /** Closes the panel (on demand). */
  close() { this.panel?.send({ type: "close" }); }
  /** The rail's size store (a page may read it). */
  get railStore() { return this.rail; }
  get size(): RailSize { return this.rail?.get().state ?? "normal"; }
  set size(v: RailSize) { this.rail?.send({ type: "size", size: v }); }

  protected onConnect() {
    if (!this.rail) {
      const key = this.getAttribute("persist");
      let saved: ReturnType<typeof railRead> = {};
      try { saved = key ? railRead(localStorage.getItem(key)) : {}; } catch { /* storage refused: nothing kept */ }
      const attr = this.getAttribute("size") as RailSize | null;
      // The panel on demand has no folded size: it closes instead.
      if (this.onDemand && saved.size === "collapsed") delete saved.size;
      this.rail = start(railMachine, {
        home: this.onDemand ? RAIL.panel : RAIL.normal,
        size: saved.size ?? (attr && (RAIL_SIZES as readonly string[]).includes(attr) ? attr : undefined),
        width: saved.width ?? (Number(this.getAttribute("width")) || undefined),
      });
    }
    this.offRail?.();
    this.offRail = this.rail.subscribe(s => { this.saved(s); this.requestRender(); });
    // Taken out of the page and put back (moved): its chain is followed again.
    if (this.chainEl) { this.offChain?.(); this.offChain = this.chainEl.chainStore.subscribe(() => this.requestRender()); }
    // Sheet under 720 px: the viewport, or the parent's width when the rail sits inside a page (placement=inline).
    this.mq = matchMedia(`(max-width: ${RAIL.sheetBelow - 0.02}px)`);
    this.mq.addEventListener("change", this.onLayout);
    if (this.getAttribute("placement") === "inline" && this.parentElement && typeof ResizeObserver === "function") {
      this.ro = new ResizeObserver(this.onLayout); this.ro.observe(this.parentElement);
    }
    addEventListener("resize", this.onResize);
    this.onLayout();
    if (!this.panel) {
      const seal = Number(this.getAttribute("seal"));
      this.panel = start(panelMachine, { sealMs: this.hasAttribute("seal") && Number.isFinite(seal) ? seal : PANEL.sealMs }, (fx, ctx) => {
        const h = setTimeout(() => ctx.send(fx.type === "seal" ? { type: "sealed", id: fx.id } : { type: "reopen", id: fx.id }), fx.ms);
        ctx.onStop(() => clearTimeout(h));
      });
    }
    this.offPanel?.();
    this.offPanel = this.panel.subscribe(() => this.requestRender());
    if (!this.wired) {
      this.wired = true;
      this.addEventListener("keydown", e => this.onKey(e));
      // What the step in front needs of the person, and a step proven: the panel opens, closes, seals.
      this.addEventListener("alta-step-need", e => {
        const d = (e as CustomEvent).detail as { step: string; need: PanelNeed };
        if (this.onDemand && e.target === this.chainEl) this.panel?.send({ type: "need", step: d.step, need: d.need });
        this.requestRender();
      });
      this.addEventListener("alta-step-done", e => {
        if (this.onDemand && e.target === this.chainEl) this.panel?.send({ type: "need", step: (e as CustomEvent).detail.step, need: "done" });
      });
    }
  }
  protected onDisconnect() {
    this.offRail?.(); this.offChain?.(); this.offPanel?.();
    this.chipWatch?.off(); this.chipWatch = undefined;
    this.mq?.removeEventListener("change", this.onLayout);
    this.ro?.disconnect(); this.ro = undefined;
    removeEventListener("resize", this.onResize);
  }
  private onResize = () => { const s = this.rail?.get().state; if (s === "wide" || s === "normal") this.requestRender(); };
  private onLayout = () => {
    const narrow = this.getAttribute("placement") === "inline" && this.parentElement ? this.parentElement.clientWidth < RAIL.sheetBelow : !!this.mq?.matches;
    this.rail?.send({ type: "layout", sheet: narrow });
  };

  /** Folds or opens the rail (a shortcut the page binds, the library binds none). */
  toggle() { this.rail?.send({ type: "toggle" }); }
  /** The focus on the current step's primary action. */
  focusCurrent() { this.chainEl?.focusCurrent(); }

  private saved(s: RailS) {
    const key = this.getAttribute("persist");
    if (key) { try { localStorage.setItem(key, railSaved(s)); } catch { /* storage refused */ } }
  }

  // ------------------------------------------------------------------ keys: the handle, full screen, the sizes

  private onKey(e: KeyboardEvent) {
    const s = this.rail?.get();
    if (!s) return;
    const t = e.target as HTMLElement;
    if (e.key === "Escape" && this.onDemand && s.state !== "full" && this.panel?.get().state !== "closed") { e.preventDefault(); this.panel?.send({ type: "close" }); return; }
    if (e.key === "Escape" && s.state === "full" && s.layout === "side") {
      e.preventDefault();
      this.rail!.send({ type: "exit" });
      const back = this.opener; this.opener = null;
      queueMicrotask(() => (back && back.isConnected ? back : this.nodes.get(`size-${this.rail!.get().state}`))?.focus());
      return;
    }
    if (e.key === "Tab" && s.state === "full" && s.layout === "side") {
      // Focus kept inside the dialog.
      const list = [...this.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(x => x.getAttribute("tabindex") !== "-1" && !x.closest("[inert]") && x.offsetParent !== null && !x.hasAttribute("disabled"));
      if (!list.length) return;
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (t.dataset.part === "handle") {
      const towards = this.getAttribute("side") === "start" ? -1 : 1; // Left grows a rail on the right
      const step = e.shiftKey ? RAIL.bigStep : RAIL.step;
      const ev = e.key === "ArrowLeft" ? { type: "nudge" as const, by: towards * step } : e.key === "ArrowRight" ? { type: "nudge" as const, by: -towards * step }
        : e.key === "Home" ? { type: "edge" as const, to: "min" as const } : e.key === "End" ? { type: "edge" as const, to: "max" as const }
        : e.key === "Enter" ? { type: "reset" as const } : null;
      if (ev) { e.preventDefault(); this.rail!.send(ev); }
      return;
    }
    if (t.dataset.part === "size-button" && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const at = SIZE_BUTTONS.indexOf(t.dataset.size as never);
      const next = SIZE_BUTTONS[(at + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) + SIZE_BUTTONS.length) % SIZE_BUTTONS.length];
      this.pickSize(next, t);
      queueMicrotask(() => this.nodes.get(`size-${next}`)?.focus());
    }
  }
  private pickSize(size: Exclude<RailSize, "collapsed">, from: HTMLElement | null) {
    if (size === "full" && this.rail?.get().state !== "full") this.opener = from;
    this.rail?.send({ type: "size", size });
    // A dialog takes the focus: it stays on the size just picked, inside the rail.
    if (size === "full") requestAnimationFrame(() => { if (!this.contains(document.activeElement)) this.nodes.get("size-full")?.focus(); });
  }

  /** Dragging the handle: the width follows the pointer; the keys do the same without it. */
  private wireHandle(h: HTMLElement) {
    h.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      this.rail?.send({ type: "drag", on: true });
      const move = (ev: PointerEvent) => {
        const r = this.getBoundingClientRect();
        const px = this.getAttribute("side") === "start" ? ev.clientX - r.left : r.right - ev.clientX;
        this.rail?.send({ type: "width", px });
      };
      const up = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); this.rail?.send({ type: "drag", on: false }); };
      h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
    });
    h.addEventListener("dblclick", () => this.rail?.send({ type: "reset" }));
  }

  // ------------------------------------------------------------------ drawing

  private chain(): ChainLike | null {
    if (!this.ownChain) return this.chainEl ?? null;
    if (!this._quest) return null;
    if (!this.chainEl) {
      const c = this.custom<ChainLike>("chain", "alta-step-chain", "chain");
      // The rail's own client and host, if it was given them (else the chain finds the provider's).
      if (this.client) c.client = this.client;
      if (this.host) c.host = this.host;
      c.answers = this.answers ?? {};
      c.done = this.done ?? [];
      c.quest = this._quest;
      this.chainEl = c;
      this.offChain?.();
      this.offChain = c.chainStore.subscribe(() => this.requestRender());
    }
    return this.chainEl;
  }

  protected render() {
    const s = this.rail?.get();
    if (!s) return;
    if (this.onDemand) {
      // Turned on demand, or given another quest: the chain says again what the step in front needs (it said it
      // before, when the panel was not listening), and the panel hears it.
      if (!this.wasOnDemand) { this.wasOnDemand = true; queueMicrotask(() => (this.chainEl as { needAgain?: () => void } | undefined)?.needAgain?.()); }
      this.renderOnDemand(s);
      return;
    }
    this.wasOnDemand = false;
    this.data("mode", null); this.data("panel", null); this.data("view", null); this.data("need", null);
    if (this.chainEl) { this.chainEl.removeAttribute("density"); this.chainEl.removeAttribute("voice"); this.chainEl.hidden = false; }
    const lang = this.langOf;
    const side = s.layout === "side";
    this.setState(s.state);
    this.data("layout", s.layout);
    this.data("sheet", side ? null : s.sheet);
    this.data("dragging", s.dragging ? true : null);
    this.data("side", this.getAttribute("side") === "start" ? "start" : "end");
    this.data("placement", this.getAttribute("placement") === "inline" ? "inline" : "fixed");
    const width = railWidth(s, innerWidth);
    this.style.setProperty("--aui-rail-current", `${width}px`);

    const chain = this.chain();
    const cs = chain?.chainStore.get();
    const title = this._quest ? textOf(this._quest.title, lang) : this.getAttribute("heading") ?? "";
    const empty = !this._quest && !this.slotted("body");
    this.data("empty", empty ? true : null);
    const modal = s.state === "full" && side;
    this.attr(this, "role", modal ? "dialog" : "complementary");
    this.attr(this, "aria-modal", modal ? "true" : null);
    this.attr(this, "aria-label", title || this.t("rail.label"));

    // The event the game moves its camera with: after every change of size or width.
    const now = { size: s.state, width, layout: s.layout };
    if (!this.last || this.last.size !== now.size || this.last.width !== now.width || this.last.layout !== now.layout) {
      const wasCollapsed = this.last?.size === "collapsed";
      if (this.last) {
        this.emit("alta-rail-size", { size: s.state, width: side ? width : 0 });
        if (wasCollapsed !== (s.state === "collapsed")) this.emit("alta-rail-toggle", { collapsed: s.state === "collapsed" });
      }
      this.last = now;
    }

    // The handle: a separator that moves the width.
    const handle = side && (s.state === "normal" || s.state === "wide") ? this.handle(s, s.state, width) : null;

    // Header: eyebrow · progress, the title, the size control.
    const header = this.node("header", "header");
    const top = this.node("top", "div", "top");
    const eyebrow = this.node("eyebrow", "span");
    this.text(eyebrow, this._quest?.eyebrow ? textOf(this._quest.eyebrow, lang) : this.getAttribute("eyebrow") ?? this.t("rail.label"));
    let progress: HTMLElement | null = null;
    if (cs && cs.steps.length) {
      const done = cs.steps.filter(x => x.done).length, total = cs.steps.length;
      progress = this.node("progress", "div");
      const pt = this.node("progress-text", "span");
      this.text(pt, this.t("rail.progress", { done, total }));
      this.attr(pt, "aria-label", this.t("rail.progressLong", { done, total }));
      const bar = this.node("progress-bar", "span", "progress-bar", { "aria-hidden": "true" });
      const fill = this.node("progress-fill", "span");
      fill.style.setProperty("--aui-progress", `${Math.round((done / total) * 100)}%`);
      this.kids(bar, [fill]);
      this.kids(progress, [pt, bar]);
    }
    const controls = side ? this.controls(s) : null;
    this.kids(top, [eyebrow, progress, controls]);
    const h = this.node("title", "h2", "title", { id: `${this.uid}-t` });
    this.text(h, title);
    this.kids(header, [top, title ? h : null, ...(this.slotted("header-extra") ?? [])]);

    // Body: the chain (or the page's own), or the empty sentence.
    const body = this.node("body", "div", "body", { id: `${this.uid}-body` });
    const own = this.slotted("body");
    if (own) this.kids(body, own);
    else if (chain) this.kids(body, [chain]);
    else {
      const e = this.slotted("empty");
      const p = this.node("empty", "p", "empty");
      this.text(p, this.t("rail.empty"));
      this.kids(body, e ?? [p]);
    }

    // Footer: what finishing gives.
    let footer: HTMLElement | null = null;
    const ownFoot = this.slotted("footer");
    if (ownFoot || this._unlocks?.length) {
      footer = this.node("footer", "footer");
      if (ownFoot) this.kids(footer, ownFoot);
      else {
        const tags = this.custom<HTMLElement & { items?: UnlockItem[] }>("tags", "alta-unlock-tags", "tags");
        const complete = cs?.state === "complete";
        tags.items = (this._unlocks ?? []).map(u => ({ ...u, unlocked: u.unlocked || complete }));
        this.kids(footer, [tags]);
      }
    }

    // Folded: a tab with the progress and the title; the rest is inert.
    const collapsed = s.state === "collapsed" && side;
    let tab: HTMLElement | null = null;
    if (collapsed) {
      tab = this.button("tab", "tab", () => this.rail?.send({ type: "toggle" }));
      this.attr(tab, "aria-expanded", "false");
      this.attr(tab, "aria-controls", body.id);
      this.attr(tab, "aria-label", `${this.t("rail.expand")}: ${title}`);
      const ring = this.node("tab-ring", "span", "tab-ring", { "aria-hidden": "true" });
      const done = cs ? cs.steps.filter(x => x.done).length : 0, total = cs?.steps.length ?? 0;
      ring.style.setProperty("--aui-progress", `${total ? Math.round((done / total) * 100) : 0}%`);
      const tt = this.node("tab-title", "span", "tab-title", { "aria-hidden": "true" });
      this.text(tt, title);
      this.kids(tab, [ring, tt]);
    }
    for (const n of [header, body, footer]) if (n) this.attr(n, "inert", collapsed ? true : null);
    this.attr(this, "aria-hidden", null);

    // Sheet: the grip cycles peek → half → full (dragging is never the only way).
    let grip: HTMLElement | null = null;
    if (!side) {
      grip = this.button("grip", "sheet-grip", () => this.rail?.send({ type: "cycle" }));
      this.attr(grip, "aria-label", `${this.t("rail.grip")}: ${this.t(`rail.sheet.${s.sheet}` as StringKey)}`);
      this.kids(grip, [this.node("grip-bar", "span", null, { "aria-hidden": "true" })]);
    }
    this.root([handle, grip, tab, header, body, footer]);
  }

  /** The size control (normal · wide · full screen, a radiogroup) and the fold button. */
  private controls(s: RailS): HTMLElement {
    const box = this.node("controls", "div", "controls");
    const sizes = this.node("sizes", "div", "sizes", { role: "radiogroup" });
    this.attr(sizes, "aria-label", this.t("rail.sizes"));
    const current = s.state === "collapsed" ? s.prev : s.state;
    const btns = SIZE_BUTTONS.map(size => {
      const b = this.button(`size-${size}`, "size-button", e => this.pickSize(size, e.currentTarget as HTMLElement));
      b.setAttribute("role", "radio");
      b.dataset.size = size;
      const on = size === current;
      this.attr(b, "aria-checked", on ? "true" : "false");
      this.attr(b, "tabindex", on ? "0" : "-1");
      const label = this.t(`rail.size.${size}` as StringKey);
      this.attr(b, "aria-label", label);
      this.attr(b, "title", label);
      this.kids(b, [this.node(`size-${size}-glyph`, "span", null, { "aria-hidden": "true" })]);
      return b;
    });
    this.kids(sizes, btns);
    const fold = this.button("collapse", "collapse", () => this.rail?.send({ type: "toggle" }));
    this.attr(fold, "aria-expanded", "true");
    this.attr(fold, "aria-controls", `${this.uid}-body`);
    this.attr(fold, "aria-label", this.t("rail.collapse"));
    this.attr(fold, "title", this.t("rail.collapse"));
    this.kids(fold, [this.node("collapse-glyph", "span", null, { "aria-hidden": "true" })]);
    this.kids(box, [sizes, fold]);
    return box;
  }

  /** The handle on the rail's edge: a separator dragged or moved by keys. */
  private handle(s: RailS, size: RailSize, width: number): HTMLElement {
    const fresh = !this.nodes.has("handle");
    const h = this.node("handle", "div", "handle", { role: "separator", "aria-orientation": "vertical", tabindex: "0" });
    if (fresh) this.wireHandle(h);
    this.attr(h, "aria-label", this.t("rail.handle"));
    this.attr(h, "aria-valuemin", String(RAIL.min));
    this.attr(h, "aria-valuemax", String(RAIL.max));
    this.attr(h, "aria-valuenow", String(s.width));
    this.attr(h, "aria-valuetext", this.t("rail.handleValue", { size: this.t(`rail.size.${size}` as StringKey), px: width }));
    return h;
  }

  // ------------------------------------------------------------------ on demand

  private renderOnDemand(s: RailS) {
    const p = this.panel!.get();
    const lang = this.langOf;
    const side = s.layout === "side";
    const chain = this.chain();
    const sealing = p.state === "sealing";
    // A seal belongs to the quest whose step was just proven. A page that moves on to the next quest while the seal
    // counts down would put that quest's name and marks over "It is done": until the seal ends, the panel keeps the
    // quest and the steps it showed last.
    const questNow = this._quest ?? chain?.quest;
    const csNow = chain?.chainStore.get();
    if (!sealing) this.shown = { quest: questNow, cs: csNow };
    const kept = sealing && this.shown && questId(this.shown.quest) !== questId(questNow) ? this.shown : undefined;
    const quest = kept ? kept.quest : questNow;
    const cs = kept ? kept.cs : csNow;
    const steps = cs?.steps ?? [];
    const view = sealing ? "brief" : p.view;
    const open = p.state !== "closed";
    this.setState(s.state);
    this.data("mode", "on-demand");
    this.data("panel", p.state);
    this.data("view", view);
    this.data("need", p.need);
    this.data("layout", s.layout);
    this.data("sheet", side ? null : s.sheet);
    this.data("dragging", s.dragging ? true : null);
    this.data("side", this.getAttribute("side") === "start" ? "start" : "end");
    this.data("placement", this.getAttribute("placement") === "inline" ? "inline" : "fixed");
    this.data("empty", null);
    const width = view === "chain" ? railWidth(s, innerWidth) : railWidth({ state: "normal", width: s.width }, innerWidth);
    this.style.setProperty("--aui-rail-current", `${width}px`);
    if (chain) { chain.setAttribute("voice", "outside"); if (view === "brief") chain.setAttribute("density", "brief"); else chain.removeAttribute("density"); }

    const questTitle = quest?.title ? textOf(quest.title, lang) : this.getAttribute("heading") ?? "";
    const modal = open && view === "chain" && s.state === "full" && side;
    this.attr(this, "role", modal ? "dialog" : "complementary");
    this.attr(this, "aria-modal", modal ? "true" : null);
    this.attr(this, "aria-label", questTitle || this.t("rail.label"));

    // The page's camera moves with what the panel takes (nothing while it is closed).
    const now = { size: s.state, width: open ? width : 0, layout: s.layout };
    if (!this.last || this.last.size !== now.size || this.last.width !== now.width || this.last.layout !== now.layout) {
      if (this.last) this.emit("alta-rail-size", { size: s.state, width: side ? now.width : 0 });
      this.last = now;
    }
    // The panel's own event: its state, what the step needs, and the guide's line for it (the step's hint).
    const key = `${p.state}|${p.need}|${p.step ?? ""}|${view}`;
    if (key !== this.lastPanel) {
      this.lastPanel = key;
      const st = steps.find(x => x.id === p.step);
      this.emit("alta-panel", { state: p.state, need: p.need, step: p.step ?? null, view, ...(st?.hint ? { hint: textOf(st.hint, lang) } : {}) });
      if (p.state === "open" && this.contains(document.activeElement) === false && document.activeElement === document.body) { /* the focus is left where it is */ }
    }

    // Where the step in front is: its number among the steps, and one mark per step.
    // With no step current (only steps set aside are left), the first one not done yet is the one in front.
    const front = sealing ? p.step : cs?.current ?? steps.find(x => !x.done && !x.skipped)?.id;
    const at = Math.max(0, steps.findIndex(x => x.id === front));
    const n = cs?.state === "complete" && !sealing ? steps.length : at + 1;
    const total = steps.length;

    // Header: the quest's name, the marks, close (brief); every step with the size control (all steps).
    const header = this.node("header", "header");
    const top = this.node("top", "div", "top");
    const eyebrow = this.node("eyebrow", "span");
    this.text(eyebrow, (quest as RailQuest | undefined)?.eyebrow && view === "chain" ? textOf((quest as RailQuest).eyebrow, lang) : questTitle || this.getAttribute("eyebrow") || this.t("rail.label"));
    const marks = this.node("marks", "span", "marks", { role: "img" });
    this.attr(marks, "aria-label", this.t("panel.marks", { n, total }));
    const keep = new Set<string>();
    this.kids(marks, steps.map((x, i) => {
      const k = `pm${i}`; keep.add(k);
      const m = this.node(k, "i", "mark");
      const sealed = sealing && x.id === p.step;
      m.dataset.state = x.done || sealed ? "done" : x.skipped ? "skipped" : x.id === cs?.current && !sealing ? "current" : "next";
      return m;
    }));
    this.forget("pm", keep);
    const close = this.button("close", "close", () => this.panel?.send({ type: "close" }));
    this.attr(close, "aria-label", this.t("panel.close"));
    this.attr(close, "title", this.t("panel.close"));
    this.kids(close, [this.node("close-glyph", "span", null, { "aria-hidden": "true" })]);
    const controls = view === "chain" && side ? this.controls(s) : null;
    this.kids(top, [eyebrow, total ? marks : null, controls, close]);
    let h: HTMLElement | null = null;
    if (view === "chain" && questTitle) { h = this.node("title", "h2", "title", { id: `${this.uid}-t` }); this.text(h, questTitle); }
    this.kids(header, [top, h]);

    // Body: the seal, or the chain (brief: the step in front only).
    const body = this.node("body", "div", "body", { id: `${this.uid}-body` });
    // The chain stays in the page while the seal shows (its flows go on): hidden, never removed.
    if (chain) chain.hidden = sealing;
    this.kids(body, [sealing ? this.seal(p, steps, cs, lang) : null, chain]);

    // Footer: where it is, and every step (or back to the step).
    const footer = this.node("footer", "footer");
    const count = this.node("step-count", "span", "step-count");
    this.text(count, total ? this.t("panel.step", { n, total }) : "");
    const all = this.button("all-steps", "all-steps", () => this.panel?.send({ type: "view", view: this.panel.get().view === "chain" ? "brief" : "chain" }));
    this.data("variant", "link", all);
    this.text(all, view === "chain" ? this.t("panel.back") : this.t("panel.all"));
    this.attr(all, "aria-expanded", String(view === "chain"));
    this.kids(footer, [total ? count : null, sealing || !chain ? null : all]);

    for (const node of [header, body, footer]) this.attr(node, "inert", open ? null : true);
    this.attr(this, "aria-hidden", null);

    // The chip: a run going while the panel is closed. Never a wait without visible progress.
    let chip: HTMLElement | null = null;
    const run = chain?.currentRun?.();
    const going = !open && (p.need === "running") && !!run;
    if (run && cs?.current) {
      if (this.runSince?.step !== cs.current) this.runSince = { step: cs.current, at: Date.now() };
    }
    // While the chip shows, each change of the run draws it again (its percentage, its part, its minutes left).
    const follow = going ? cs?.current : undefined;
    if (this.chipWatch?.step !== follow) {
      this.chipWatch?.off();
      this.chipWatch = follow && chain?.watchRun ? { step: follow, off: chain.watchRun(() => this.requestRender()) } : undefined;
    }
    if (going && run) {
      const g = runGlance(run, Date.now() - (this.runSince?.at ?? Date.now()), lang);
      const stepTitle = textOf(steps.find(x => x.id === cs?.current)?.title, lang);
      chip = this.button("run-chip", "run-chip", () => this.panel?.send({ type: "open", view: "brief" }));
      const pct = typeof g.percent === "number" ? Math.round(g.percent) : undefined;
      this.attr(chip, "aria-label", pct === undefined ? this.t("panel.chipNoPct", { title: stepTitle }) : this.t("panel.chip", { title: stepTitle, n: pct }));
      const head = this.node("chip-head", "span", "chip-head");
      const ct = this.node("chip-title", "span", "chip-title"); this.text(ct, stepTitle);
      const cp = pct === undefined ? null : this.node("chip-percent", "span", "chip-percent");
      if (cp) this.text(cp, this.t("run.percent", { n: pct! }));
      this.kids(head, [ct, cp]);
      const bar = this.node("chip-bar", "span", "chip-bar", { "aria-hidden": "true" });
      this.data("progress", pct === undefined ? "unknown" : "known", bar);
      const fill = this.node("chip-fill", "span", "chip-fill");
      fill.style.setProperty("--aui-progress", `${pct ?? 0}%`);
      this.kids(bar, [fill]);
      const line = this.node("chip-line", "span", "chip-line");
      const left = g.minutes === undefined ? "" : g.minutes < 1 ? this.t("run.leftSoon") : g.minutes === 1 ? this.t("run.leftOne") : this.t("run.left", { n: g.minutes });
      // The run ended: its proof is read now, the chip no longer says it works.
      this.text(line, g.ended ? this.t("run.proving") : [g.now ?? (run.state === "waiting" ? this.t("run.waiting") : ""), left].filter(Boolean).join(" · ") || this.t("run.running"));
      this.kids(chip, [head, bar, line]);
    }
    let grip: HTMLElement | null = null;
    if (!side && open) {
      grip = this.button("grip", "sheet-grip", () => this.rail?.send({ type: "cycle" }));
      this.attr(grip, "aria-label", `${this.t("rail.grip")}: ${this.t(`rail.sheet.${s.sheet}` as StringKey)}`);
      this.kids(grip, [this.node("grip-bar", "span", null, { "aria-hidden": "true" })]);
    }
    // The handle, as on the rail: while the panel is open, beside the page (not in full screen).
    const size = view === "chain" ? s.state : "normal";
    const handle = side && open && (size === "normal" || size === "wide") ? this.handle(s, size, width) : null;
    this.root([handle, grip, header, body, footer, chip]);
  }

  /** The seal of a step just proven: its mark, its title, a word; what the quest unlocked when it is the last; then closing. */
  private seal(p: PanelS, steps: ChainS["steps"], cs: ChainS | undefined, lang: string): HTMLElement {
    const box = this.node("seal", "div", "seal");
    const step = steps.find(x => x.id === p.step);
    const head = this.node("seal-head", "div", "seal-head");
    const mark = this.node("seal-mark", "span", "seal-mark", { "aria-hidden": "true" });
    const title = this.node("seal-title", "h2", "seal-title");
    this.text(title, textOf(step?.title, lang));
    this.kids(head, [mark, title]);
    const word = this.node("seal-text", "p", "seal-text", { role: "status" });
    this.text(word, step?.value ? `${this.t("panel.sealed")} ${textOf(step.value, lang)}` : this.t("panel.sealed"));
    let label: HTMLElement | null = null, tags: HTMLElement | null = null;
    // What finishing gives: only at the end, when it is won.
    if (cs?.state === "complete" && this._unlocks?.length) {
      label = this.node("seal-label", "span", "seal-label");
      this.text(label, this.t("panel.unlocked"));
      const t = this.custom<HTMLElement & { items?: UnlockItem[] }>("seal-tags", "alta-unlock-tags", "seal-tags");
      t.setAttribute("label", this.t("panel.unlocked"));
      t.items = this._unlocks.map(u => ({ ...u, unlocked: true }));
      tags = t;
    }
    let bar: HTMLElement | null = null, note: HTMLElement | null = null;
    if (p.sealMs > 0) {
      bar = this.node("seal-bar", "span", "seal-bar", { "aria-hidden": "true" });
      bar.style.setProperty("--aui-seal-ms", `${p.sealMs}ms`);
      // A new seal restarts the countdown.
      if (bar.dataset.seal !== String(p.seal)) { bar.dataset.seal = String(p.seal); bar.replaceChildren(this.node(`seal-fill-${p.seal}`, "span", "seal-fill")); }
      note = this.node("seal-note", "span", "seal-note");
      this.text(note, this.t("panel.closing"));
    }
    this.kids(box, [head, word, label, tags, bar, note]);
    return box;
  }
}
