// AltaElement: what every element of the library shares (docs/ui/DESIGN.md §3.4). Light DOM; the host carries
// `data-aui="<component>"` and `data-state`; inner nodes carry `data-part`. One render per microtask, patching kept
// nodes (focus and typing survive a redraw). The client, language, strings, classes and host machine are the
// element's own, else the nearest <alta-provider>'s, else the page's (`configure`). Events are bubbling, composed
// CustomEvents named `alta-<verb>`; their detail never holds a secret.
import { REGISTERS, WORD_SETS, baseLang, t as tr, type StringKey, type StringTables, type WordStyle } from "../../ui-core/src/index";
import type { AltaClient } from "../../ui-core/src/client";
import type { Store } from "../../ui-core/src/machine";
import type { Host } from "../../../core/platform/platform";
import { pageConfig, type ClassMap } from "./config";

/** What <alta-provider> gives its descendants (it implements this). */
export interface ProviderLike extends HTMLElement {
  client?: AltaClient; host?: Host; strings?: StringTables; classes?: ClassMap; readonly lang: string;
}

type Child = Node | null | undefined | false;
let uid = 0;

export abstract class AltaElement extends HTMLElement {
  /** The component's name, written on `data-aui` (`plan-card`). */
  static component = "";
  static get observedAttributes(): string[] { return ["lang"]; }

  /** Own overrides; else the provider's, else the page's. */
  client?: AltaClient;
  host?: Host;
  strings?: StringTables;
  /** Classes per part of this element: `{ root: "…", action: "…" }`. */
  classes?: Partial<Record<string, string>>;
  /** A machine the page created: the element only draws it (DESIGN.md §3.4, "controlled"). */
  store?: Store<any, any>;

  protected nodes = new Map<string, HTMLElement>();
  /** What a press of each kept button does, as the last render said it. */
  private presses = new WeakMap<HTMLButtonElement, (e: MouseEvent) => void>();
  protected slots = new Map<string, Node[]>();
  /** Children the page put in that are not slots: kept after the element's own tree. */
  protected extra: Node[] = [];
  private slotsTaken = false;
  private queued = false;
  private applied = new WeakMap<HTMLElement, string[]>();
  private unsub?: () => void;
  protected connected = false;
  /** A unique prefix for ids inside this element (aria-describedby, label for). */
  protected readonly uid = `aui${++uid}`;

  get component(): string { return (this.constructor as typeof AltaElement).component; }

  connectedCallback() {
    this.dataset.aui = this.component;
    // The page's children are taken once: moved elsewhere and connected again, what is inside is the element's own.
    if (!this.slotsTaken) { this.slotsTaken = true; this.takeSlots(); }
    this.connected = true;
    this.listen();
    this.onConnect();
    this.renderNow();
  }
  disconnectedCallback() {
    this.connected = false;
    this.unsub?.(); this.unsub = undefined;
    this.onDisconnect();
  }
  attributeChangedCallback(name?: string, was?: string | null, is?: string | null) {
    this.requestRender();
    // Another language: the elements inside, which read it from here, say it too.
    if (name === "lang" && was !== is) for (const e of this.querySelectorAll("[data-aui]")) if (e instanceof AltaElement) e.requestRender();
  }

  /** Re-listens to the store (called when `store` is set after connection). */
  protected listen() {
    this.unsub?.();
    this.unsub = this.storeOf?.subscribe(() => this.requestRender());
  }
  /**
   * The machine this element draws: its own, else the nearest library element above it that holds one (an
   * <alta-agreement> inside an <alta-plan-card> draws the card's run), so the pieces of one step share one store.
   */
  get storeOf(): Store<any, any> | undefined {
    if (this.store) return this.store;
    for (let p = this.parentElement; p; p = p.parentElement) {
      const st = (p as AltaElement).store;
      if (p instanceof AltaElement && st) return st;
    }
    return undefined;
  }
  /** Sets a store to draw, and redraws. */
  use(store: Store<any, any> | undefined) { this.store = store; if (this.connected) { this.listen(); this.requestRender(); } }

  protected onConnect() {}
  protected onDisconnect() {}
  protected abstract render(): void;

  requestRender() {
    if (this.queued || !this.connected) return;
    this.queued = true;
    queueMicrotask(() => { this.queued = false; if (this.connected) this.renderNow(); });
  }
  protected renderNow() { this.render(); this.paintClasses(); }

  // ------------------------------------------------------------------ what the element reads from around it

  protected provider(): ProviderLike | null { return this.closest("alta-provider") as ProviderLike | null; }
  get clientOf(): AltaClient | undefined { return this.client ?? this.provider()?.client ?? pageConfig().client; }
  get hostOf(): Host | undefined { return this.host ?? this.provider()?.host ?? pageConfig().host; }
  /** The language: own `lang`, nearest `[lang]` ancestor, the page's, the document's, else English. */
  get langOf(): string {
    const own = this.getAttribute("lang") || (this.closest("[lang]") as HTMLElement | null)?.lang;
    return baseLang(own || pageConfig().lang || document.documentElement.lang || "en");
  }
  protected tables(): StringTables | undefined {
    const p = this.provider()?.strings;
    if (!this.strings) return p;
    if (!p) return this.strings;
    const out: StringTables = { ...p };
    for (const [l, s] of Object.entries(this.strings)) out[l] = { ...(p[l] ?? {}), ...s };
    return out;
  }
  /**
   * How the words are said: the nearest <alta-provider>'s `register` and `words` attributes, else the page's
   * (`configure({ register, words })`).
   */
  get styleOf(): WordStyle {
    const p = this.closest("alta-provider");
    const r = p?.closest("[register]")?.getAttribute("register") ?? pageConfig().register;
    const w = p?.closest("[words]")?.getAttribute("words") ?? pageConfig().words;
    return {
      ...((REGISTERS as readonly string[]).includes(r ?? "") ? { register: r as WordStyle["register"] } : {}),
      ...((WORD_SETS as readonly string[]).includes(w ?? "") ? { words: w as WordStyle["words"] } : {}),
    };
  }
  /** A sentence of the library, in this element's language and style. */
  t(key: StringKey, vars?: Record<string, string | number>): string { return tr(key, vars, this.langOf, this.tables(), this.styleOf); }

  // ------------------------------------------------------------------ building and patching the tree

  /** The node of a key, made once: kept across renders. `part` defaults to the key. */
  protected node<K extends keyof HTMLElementTagNameMap>(key: string, tag: K, part: string | null = key, attrs?: Record<string, string>): HTMLElementTagNameMap[K] {
    let n = this.nodes.get(key) as HTMLElementTagNameMap[K] | undefined;
    if (!n || n.localName !== tag) {
      n = document.createElement(tag);
      if (part) n.dataset.part = part;
      if (attrs) for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      this.nodes.set(key, n);
    }
    return n;
  }
  /** A library element (or any custom element) kept by key, like `node`. */
  protected custom<T extends HTMLElement = HTMLElement>(key: string, tag: `${string}-${string}`, part: string | null = key): T {
    let n = this.nodes.get(key);
    if (!n || n.localName !== tag) {
      n = document.createElement(tag);
      if (part) n.dataset.part = part;
      this.nodes.set(key, n);
    }
    return n as T;
  }
  /** Forgets nodes whose key starts with a prefix (a list that was redrawn with fewer rows). */
  protected forget(prefix: string, keep: Set<string>) {
    for (const k of [...this.nodes.keys()]) if (k.startsWith(prefix) && !keep.has(k)) this.nodes.delete(k);
  }
  /** Puts exactly these children in `parent`, in this order, moving kept nodes rather than rebuilding them. */
  protected kids(parent: Element, list: Child[]) {
    const want = list.filter((c): c is Node => !!c);
    // What goes away is removed first, so the rest is not moved (a moved node loses the focus).
    const keep = new Set(want);
    for (const c of [...parent.childNodes]) if (!keep.has(c)) c.remove();
    want.forEach((c, i) => { if (parent.childNodes[i] !== c) parent.insertBefore(c, parent.childNodes[i] ?? null); });
    while (parent.childNodes.length > want.length) parent.lastChild!.remove();
  }
  /** The element's own tree, then the page's extra children. */
  protected root(list: Child[]) { this.kids(this, [...list, ...this.extra]); }

  protected text(n: Element, s: string) { if (n.textContent !== s) n.textContent = s; }
  protected attr(n: Element, name: string, v: string | boolean | number | null | undefined) {
    if (v === null || v === undefined || v === false) { if (n.hasAttribute(name)) n.removeAttribute(name); return; }
    const s = v === true ? "" : String(v);
    if (n.getAttribute(name) !== s) n.setAttribute(name, s);
  }
  /** `data-state` on the host, written before the paint. */
  protected setState(state: string) { if (this.dataset.state !== state) this.dataset.state = state; }
  protected data(name: string, v: string | boolean | null | undefined, on: HTMLElement = this) {
    const key = name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (v === null || v === undefined || v === false) { if (key in on.dataset) delete on.dataset[key]; return; }
    const s = v === true ? "" : v;
    if (on.dataset[key] !== s) on.dataset[key] = s;
  }
  /** A button kept by key: a press runs the handler of the last render, so it acts on what is shown now. */
  protected button(key: string, part: string, onClick: (e: MouseEvent) => void): HTMLButtonElement {
    const b = this.node(key, "button", part);
    if (!this.presses.has(b)) { b.type = "button"; b.addEventListener("click", e => this.presses.get(b)?.(e)); }
    this.presses.set(b, onClick);
    return b;
  }

  // ------------------------------------------------------------------ slots and classes

  /** Children with `data-slot` (or `<template data-slot>`) are kept aside, to be placed by the element. */
  private takeSlots() {
    for (const c of [...this.childNodes]) {
      if (c instanceof HTMLTemplateElement && c.dataset.slot) { this.slots.set(c.dataset.slot, [...c.content.cloneNode(true).childNodes]); c.remove(); }
      else if (c instanceof HTMLElement && c.dataset.slot) { this.slots.set(c.dataset.slot, [...(this.slots.get(c.dataset.slot) ?? []), c]); c.remove(); }
      else if (c.nodeType === Node.ELEMENT_NODE) this.extra.push(c);
      else c.remove();
    }
  }
  protected slotted(name: string): Node[] | undefined { return this.slots.get(name); }

  /** Classes per part, from the element (`classes`), the provider and the page (`configure({ classes })`). */
  private paintClasses() {
    const page = pageConfig().classes?.[this.component], prov = this.provider()?.classes?.[this.component];
    if (!page && !prov && !this.classes) return;
    const targets: [HTMLElement, string][] = [[this, "root"]];
    for (const n of this.nodes.values()) if (n.dataset.part) targets.push([n, n.dataset.part]);
    for (const [n, part] of targets) {
      const want = [page?.[part], prov?.[part], this.classes?.[part]].filter(Boolean).join(" ").split(/\s+/).filter(Boolean);
      const had = this.applied.get(n) ?? [];
      for (const c of had) if (!want.includes(c)) n.classList.remove(c);
      for (const c of want) n.classList.add(c);
      this.applied.set(n, want);
    }
  }

  // ------------------------------------------------------------------ events

  /** Sends `alta-<name>`; returns false when a listener cancelled it (only when `cancelable`). */
  emit<D>(name: string, detail?: D, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
  }
}

/** Defines an element once (a second definition of the same tag is left alone). */
export function define(tag: string, cls: CustomElementConstructor) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
}
