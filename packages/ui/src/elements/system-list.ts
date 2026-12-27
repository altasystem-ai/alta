// <alta-system-list>: what runs on this machine (docs/ui/COMPONENTS.md §19, PROVISIONAL like the document it reads).
// Tabs by kind (charts, agents, skills, automations, connections, proofs), each with its count; under them the rows of
// the tab grouped "to do", "installed", "available", and "outside any chart" with the `outside` attribute (a company's
// console shows it, a game leaves it out). A row: the mark of its health, its name, a grey line ("role · from <chart>")
// and its two states in words, sync then health (RFC 0004 §2), "unknown" included. A click opens the one drawer on the right (<alta-system-drawer>, made here), the
// same for every kind; it opens only on a click. It runs nothing: an action in the drawer is an event for the page.
//
//   el.source = systemDemo()        reads the document and the catalog (a SystemSource)
//   el.view = systemView(doc, catalog)   or the page gives the view
//   tab="agent"                     the tab shown (default "chart"); open="<item key>" the drawer's item
//   outside                         also list what runs outside any chart
import {
  HEALTH_MARK, SYSTEM_TABS, alertText, hasKey, isStale, itemOf, loadSystem, statusWord, tabCounts, tabGroups, textOf,
  type HealthStatus, type StringKey, type SyncStatus, type SystemItem, type SystemSource, type SystemTab, type SystemView,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const SYSTEM_LIST_STATES = ["loading", "ready", "error"] as const;
type State = (typeof SYSTEM_LIST_STATES)[number];

interface DrawerLike extends HTMLElement { view?: SystemView }

export class AltaSystemList extends AltaElement {
  static component = "system-list";
  static get observedAttributes() { return ["lang", "tab", "open", "heading", "outside"]; }
  private _source?: SystemSource;
  private _view?: SystemView;
  private state: State = "loading";
  private loads = 0;
  private drawerEl?: DrawerLike;
  /** The row that opened the drawer: the focus goes back to it when the drawer closes. */
  private opener?: string;

  /** Where the view is read from. */
  get source(): SystemSource | undefined { return this._source; }
  set source(s: SystemSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** The view now (given by the page, or read from the source). */
  get view(): SystemView | undefined { return this._view; }
  set view(v: SystemView | undefined) { this._view = v; this.state = v ? "ready" : "loading"; this.requestRender(); }
  /** The tab shown. */
  get tab(): SystemTab {
    const t = this.getAttribute("tab");
    return (SYSTEM_TABS as readonly string[]).includes(t ?? "") ? (t as SystemTab) : "chart";
  }
  set tab(t: SystemTab) { this.setAttribute("tab", t); }
  /** Lists what runs outside any chart too. */
  get outside(): boolean { return this.hasAttribute("outside"); }
  set outside(on: boolean) { this.toggleAttribute("outside", on); }
  /** Opens the drawer on an item (its key), or closes it. */
  open(key: string | null) {
    if (key) this.setAttribute("open", key); else this.removeAttribute("open");
  }
  close() { this.open(null); }

  /** Reads the source again. */
  async refresh() {
    if (!this._source) return;
    const n = ++this.loads;
    this.state = "loading"; this.requestRender();
    try {
      const v = await loadSystem(this._source);
      if (n !== this.loads) return;
      this._view = v; this.state = "ready";
    } catch {
      if (n !== this.loads) return;
      this.state = "error";
    }
    this.requestRender();
  }

  protected onConnect() {
    if (this._source && !this._view) void this.refresh();
    else if (this._view) this.state = "ready";
  }

  private drawer(): DrawerLike {
    if (this.drawerEl) return this.drawerEl;
    const d = this.custom<DrawerLike>("drawer", "alta-system-drawer", "drawer");
    // The drawer's own links (its chart, its contents) open another item; its close closes it.
    d.addEventListener("alta-system-open", e => {
      if (e.target !== d) return;
      const key = (e as CustomEvent).detail?.key as string | undefined;
      if (key && this.getAttribute("open") !== key) this.setAttribute("open", key);
    });
    d.addEventListener("alta-system-close", e => {
      if (e.target !== d) return;
      const back = this.opener;
      this.close();
      queueMicrotask(() => (this.querySelector(`[data-part="row"][data-key="${CSS.escape(back ?? "")}"]`) as HTMLElement | null)?.focus());
    });
    this.drawerEl = d;
    return d;
  }

  protected render() {
    this.setState(this.state);
    const lang = this.langOf;
    const view = this._view;
    const tab = this.tab;
    const openKey = this.getAttribute("open");
    const item = view ? itemOf(view, openKey) : undefined;
    this.data("drawer", item ? "open" : "closed");

    // The tabs: a word and a count each; the arrows move between them.
    const tabs = this.node("tabs", "div", "tabs", { role: "tablist" });
    this.attr(tabs, "aria-label", this.getAttribute("heading") ?? this.t("system.filter"));
    const scope = { outside: this.outside };
    const counts = view ? tabCounts(view, scope) : undefined;
    const buttons = SYSTEM_TABS.map(t => {
      const fresh = !this.nodes.has(`tab:${t}`);
      const b = this.button(`tab:${t}`, "tab", () => this.pick(t));
      if (fresh) b.addEventListener("keydown", e => this.arrows(e, t));
      this.attr(b, "role", "tab");
      this.attr(b, "id", `${this.uid}-tab-${t}`);
      this.attr(b, "aria-controls", `${this.uid}-panel`);
      this.attr(b, "aria-selected", t === tab ? "true" : "false");
      this.attr(b, "tabindex", t === tab ? "0" : "-1");
      this.data("tab", t, b);
      this.data("selected", t === tab, b);
      const word = this.node(`tab-word:${t}`, "span", "tab-word");
      this.text(word, this.t(`system.tab.${t}` as StringKey));
      const count = this.node(`tab-count:${t}`, "span", "tab-count");
      this.text(count, counts ? String(counts[t]) : "");
      this.kids(b, [word, counts ? count : null]);
      return b;
    });
    this.kids(tabs, buttons);

    const panel = this.node("panel", "div", "panel", { role: "tabpanel" });
    this.attr(panel, "id", `${this.uid}-panel`);
    this.attr(panel, "aria-labelledby", `${this.uid}-tab-${tab}`);
    this.attr(panel, "aria-busy", this.state === "loading" ? "true" : null);
    const keep = new Set<string>();
    let content: HTMLElement[] = [];
    if (this.state === "loading" && !view) {
      const p = this.node("loading", "p", "loading", { role: "status" });
      this.text(p, this.t("system.loading"));
      content = [p];
    } else if (this.state === "error") {
      const p = this.node("error", "p", "error", { role: "alert" });
      this.text(p, this.t("system.error"));
      const retry = this.button("retry", "retry", () => void this.refresh());
      this.data("variant", "quiet", retry);
      this.text(retry, this.t("system.retry"));
      content = [p, retry];
    } else if (view) {
      const groups = tabGroups(view, tab, scope);
      if (!groups.length) {
        const p = this.node("empty", "p", "empty");
        this.text(p, this.t("system.empty"));
        content = [p];
      } else content = groups.map(g => {
        const k = (p: string) => { const key = `g:${p}:${g.group}`; keep.add(key); return key; };
        const sec = this.node(k("group"), "section", "group");
        this.data("group", g.group, sec);
        const h = this.node(k("title"), "h3", "group-title");
        this.attr(h, "id", `${this.uid}-g-${g.group}`);
        this.attr(sec, "aria-labelledby", `${this.uid}-g-${g.group}`);
        this.text(h, this.t("system.groupCount", { group: this.t(`system.group.${g.group}` as StringKey), n: g.items.length }));
        const ul = this.node(k("rows"), "ul", "rows");
        this.kids(ul, g.items.map(i => this.row(i, lang, i.key === openKey, keep)));
        this.kids(sec, [h, ul]);
        return sec;
      });
    }
    this.forget("g:", keep);
    this.forget("r:", keep);
    // The server has no document for this machine yet: say so above what is available.
    let unread: HTMLElement | null = null;
    if (view?.unread && this.state === "ready") { unread = this.node("unread", "p", "unread", { role: "note" }); this.text(unread, this.t("system.unread")); }
    // When the document was read, and whether it is the demo's or out of date (never an old document shown as fresh).
    let read: HTMLElement | null = null;
    if (view?.at && this.state === "ready") {
      read = this.node("read", "p", "read");
      const flag = view.demo ? "demo" : isStale(view.at) ? "stale" : null;
      this.data("flag", flag, read);
      const d = new Date(view.at);
      const time = isNaN(+d) ? view.at : d.toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" });
      this.text(read, [this.t("system.read", { time }), flag && this.t(`system.read.${flag}` as StringKey)].filter(Boolean).join(" · "));
    }
    // Where the guard tells the owner outside the game: nothing to say while it is ready; a line above the list when
    // there is no channel or it cannot be used (the standard's words; the channel is set elsewhere, so no button).
    let alert: HTMLElement | null = null;
    if (view?.alert && view.alert.status !== "ready" && this.state === "ready") {
      alert = this.node("alert", "p", "alert", { role: "note" });
      this.data("status", view.alert.status, alert);
      this.text(alert, alertText(view.alert, lang));
    }
    this.kids(panel, [read, unread, alert, ...content]);

    let drawer: DrawerLike | null = null;
    if (view) {
      drawer = this.drawer();
      drawer.view = view;
      this.attr(drawer, "id", `${this.uid}-drawer`);
      if (item) drawer.setAttribute("item", item.key); else drawer.removeAttribute("item");
    }
    this.root([tabs, panel, drawer]);
  }

  private row(i: SystemItem, lang: string, selected: boolean, keep: Set<string>): HTMLElement {
    const k = (p: string) => { const key = `r:${p}:${i.key}`; keep.add(key); return key; };
    const li = this.node(k("li"), "li", "row-item");
    const b = this.button(k("row"), "row", () => this.openRow(i.key));
    this.data("key", i.key, b);
    this.data("group", i.group, b);
    this.data("selected", selected, b);
    this.attr(b, "aria-expanded", selected ? "true" : "false");
    this.attr(b, "aria-controls", selected ? `${this.uid}-drawer` : null);

    // The mark: its health's (a dot); an outlined square for a chart only available or what is outside any chart.
    let mark: HTMLElement;
    if (i.health) {
      mark = this.custom(k("cond"), "alta-condition", "mark");
      this.attr(mark, "size", "dot");
      this.attr(mark, "state", HEALTH_MARK[i.health]);
      this.attr(mark, "reason", null);
      // The row's words say its state: the mark is seen, not read twice.
      this.attr(mark, "aria-hidden", "true");
    } else {
      mark = this.node(k("avail"), "span", "mark", { "aria-hidden": "true" });
      this.data("available", true, mark);
    }
    const words = this.node(k("words"), "span", "row-words");
    const name = this.node(k("name"), "span", "row-name");
    this.text(name, textOf(i.name, lang));
    const role = this.node(k("role"), "span", "row-role");
    const r = textOf(i.role, lang);
    // A chart: its kind, then its summary. An object: its role, then the chart it comes from.
    const line = i.kind === "chart" ? [chartKindWord(this, i.chartKind), r]
      : i.group === "outside" ? [this.t(`system.kind.${i.kind}` as StringKey)]
      : [r, this.t("system.from", { chart: textOf(i.chartName, lang) })];
    this.text(role, line.filter(Boolean).join(" · "));
    this.kids(words, [name, role.textContent ? role : null]);
    const word = this.node(k("word"), "span", "row-word");
    this.data("sync", i.sync ?? null, word);
    this.data("health", i.health ?? null, word);
    this.data("available", !!i.available, word);
    this.text(word, wordOf(this, i));
    this.kids(b, [mark, words, word.textContent ? word : null]);
    this.kids(li, [b]);
    return li;
  }

  private openRow(key: string) {
    this.opener = key;
    const was = this.getAttribute("open");
    this.setAttribute("open", key);
    if (was !== key) {
      const i = this._view ? itemOf(this._view, key) : undefined;
      this.emit("alta-system-open", { key, kind: i?.kind, chart: i?.chart });
    }
    // The drawer's heading takes the focus, so a screen reader hears what opened.
    queueMicrotask(() => queueMicrotask(() => (this.drawerEl?.querySelector('[data-part="title"]') as HTMLElement | null)?.focus()));
  }

  private pick(t: SystemTab) {
    if (t === this.tab) return;
    this.tab = t;
    this.emit("alta-system-tab", { tab: t });
  }
  private arrows(e: KeyboardEvent, t: SystemTab) {
    const i = SYSTEM_TABS.indexOf(t);
    const to = e.key === "ArrowRight" ? SYSTEM_TABS[(i + 1) % SYSTEM_TABS.length]
      : e.key === "ArrowLeft" ? SYSTEM_TABS[(i - 1 + SYSTEM_TABS.length) % SYSTEM_TABS.length]
      : e.key === "Home" ? SYSTEM_TABS[0] : e.key === "End" ? SYSTEM_TABS[SYSTEM_TABS.length - 1] : null;
    if (!to) return;
    e.preventDefault();
    this.pick(to);
    queueMicrotask(() => queueMicrotask(() => (this.nodes.get(`tab:${to}`) as HTMLElement | undefined)?.focus()));
  }
}

/** The words of a row: "available", or its sync then its health in the standard's words ("As wanted · Works"); once,
 *  the sync's ("Not checked yet"), when neither axis is known; none outside any chart. */
export function wordOf(el: { t(key: StringKey, vars?: Record<string, string | number>): string; langOf: string }, i: { available?: true; sync?: SyncStatus; health?: HealthStatus }): string {
  if (i.available) return el.t("system.word.available");
  // Not known on either axis: said once (the states compared, not their words).
  if (i.sync === "unknown" && i.health === "unknown") return statusWord("sync", "unknown", el.langOf);
  return [i.sync && statusWord("sync", i.sync, el.langOf), i.health && statusWord("health", i.health, el.langOf)].filter(Boolean).join(" · ");
}

/** The word of a chart's kind (alta-chart-extensions-0.2 §3), or "Chart" for a kind this library has no word for. */
export function chartKindWord(el: { t(key: StringKey): string }, kind: string | undefined): string {
  const key = `system.chartKind.${kind}`;
  return kind && hasKey(key) ? el.t(key) : el.t("system.kind.chart");
}
