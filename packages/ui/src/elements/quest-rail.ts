// <alta-quest-rail>: the shell of the right-side panel (docs/ui/COMPONENTS.md §1). A header (eyebrow, progress, the
// quest's title, the size control), a step chain in its body, unlock tags at its foot; it manages its own size and
// knows nothing about runs. Sizes: normal (a width the person drags or moves by keys, 320 to 560 px), wide, full
// screen (a modal dialog: focus kept inside, Escape returns), folded to a tab (the rest inert). Under 720 px it is a
// bottom sheet whose grip cycles three heights.
import {
  RAIL, RAIL_SIZES, railMachine, railRead, railSaved, railWidth, run as start, textOf,
  type ChainS, type RailS, type RailSize, type Store, type StringKey, type Text, type UnlockItem,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import type { ChainQuestInput } from "./step-chain";

interface ChainLike extends HTMLElement {
  quest?: ChainQuestInput; done?: string[]; answers?: Record<string, unknown>; client?: unknown; host?: unknown;
  readonly chainStore: Store<ChainS, unknown>; focusCurrent(): void;
}
/** A quest as the rail shows it: the chain's input, and what its header says. */
export interface RailQuest extends ChainQuestInput { eyebrow?: Text }

const SIZE_BUTTONS: Exclude<RailSize, "collapsed">[] = ["normal", "wide", "full"];
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"]), alta-secret-field';

export class AltaQuestRail extends AltaElement {
  static component = "quest-rail";
  static get observedAttributes() { return ["lang", "eyebrow", "heading", "side", "placement"]; }
  private rail?: Store<RailS, Parameters<typeof railMachine.reduce>[1]>;
  private offRail?: () => void;
  private offChain?: () => void;
  private _quest?: RailQuest;
  /** Steps proven, the answers given, what finishing gives: handed to the chain and the tags. */
  done?: string[];
  answers?: Record<string, unknown>;
  private _unlocks?: UnlockItem[];
  private chainEl?: ChainLike;
  private opener?: HTMLElement | null;
  private mq?: MediaQueryList;
  private ro?: ResizeObserver;
  private last?: { size: RailSize; width: number; layout: string };
  private wired = false;

  get quest(): RailQuest | undefined { return this._quest; }
  set quest(q: RailQuest | undefined) { this._quest = q; this.chainEl = undefined; this.offChain?.(); this.requestRender(); }
  get unlocks(): UnlockItem[] | undefined { return this._unlocks; }
  set unlocks(v: UnlockItem[] | undefined) { this._unlocks = v; this.requestRender(); }
  /** The chain inside (a page that proves its own steps draws them with its `show`). */
  get chainElement(): HTMLElement | null { return this.chain(); }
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
      this.rail = start(railMachine, {
        size: saved.size ?? (attr && (RAIL_SIZES as readonly string[]).includes(attr) ? attr : undefined),
        width: saved.width ?? (Number(this.getAttribute("width")) || undefined),
      });
    }
    this.offRail?.();
    this.offRail = this.rail.subscribe(s => { this.saved(s); this.requestRender(); });
    // Sheet under 720 px: the viewport, or the parent's width when the rail sits inside a page (placement=inline).
    this.mq = matchMedia(`(max-width: ${RAIL.sheetBelow - 0.02}px)`);
    this.mq.addEventListener("change", this.onLayout);
    if (this.getAttribute("placement") === "inline" && this.parentElement && typeof ResizeObserver === "function") {
      this.ro = new ResizeObserver(this.onLayout); this.ro.observe(this.parentElement);
    }
    addEventListener("resize", this.onResize);
    this.onLayout();
    if (!this.wired) {
      this.wired = true;
      this.addEventListener("keydown", e => this.onKey(e));
    }
  }
  protected onDisconnect() {
    this.offRail?.(); this.offChain?.();
    this.mq?.removeEventListener("change", this.onLayout);
    this.ro?.disconnect(); this.ro = undefined;
    removeEventListener("resize", this.onResize);
  }
  private onResize = () => { if (this.rail?.get().state === "wide") this.requestRender(); };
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
    let handle: HTMLElement | null = null;
    if (side && (s.state === "normal" || s.state === "wide")) {
      const fresh = !this.nodes.has("handle");
      handle = this.node("handle", "div", "handle", { role: "separator", "aria-orientation": "vertical", tabindex: "0" });
      if (fresh) this.wireHandle(handle);
      this.attr(handle, "aria-label", this.t("rail.handle"));
      this.attr(handle, "aria-valuemin", String(RAIL.min));
      this.attr(handle, "aria-valuemax", String(RAIL.max));
      this.attr(handle, "aria-valuenow", String(s.width));
      this.attr(handle, "aria-valuetext", this.t("rail.handleValue", { size: this.t(`rail.size.${s.state}` as StringKey), px: width }));
    }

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
}
