// <alta-chart-catalog>: what the agent can do next (docs/ui/COMPONENTS.md §27). Three tabs and a search: Discover (the
// one chart put forward, in a large card with its sentence on why, then one card per chart of the catalog not added,
// RFC 0019), Added (the charts added on this machine, each with its state in a word, the system document's,
// alta.system/1) and Updates (those with a newer version in the catalog, RFC 0031 §7); the filters by category under
// them. A card says what the chart uses (its "Uses" line: ticked when already connected, dashed when connected while
// adding it), and a legend under the cards says so. A chart this machine cannot take is greyed with the server's
// reason; a chart announced (`status: "soon"`) is drawn dashed and cannot be added. It runs nothing: adding a chart,
// opening one, a tab or going to System are events for the page.
//
//   el.source = systemSource({ token })   reads the document, the catalog and the charts' files (a SystemSource)
//   agent="Nova"                          the main agent's name ("Add to Nova")
//   tab="added"                           the tab shown (discover, added, updates; default: discover)
//   category="assistant"                  the filter shown (default: all)
import {
  CATALOG_TABS, CHART_CATEGORIES, addable, cardLine, catalogView, sizeWords, statusWord, textOf, useChips,
  type CatalogTab, type CatalogView, type ListedChart, type StringKey, type SystemDocument, type SystemSource,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconSvg } from "../icons";
import { chartTile } from "./charts-common";

export const CHART_CATALOG_STATES = ["loading", "ready", "error"] as const;
type State = (typeof CHART_CATALOG_STATES)[number];

export class AltaChartCatalog extends AltaElement {
  static component = "chart-catalog";
  static get observedAttributes() { return ["lang", "agent", "category", "tab"]; }
  private _source?: SystemSource;
  private doc: SystemDocument | null = null;
  private charts: ListedChart[] = [];
  private state: State = "loading";
  private loads = 0;
  private query = "";

  get source(): SystemSource | undefined { return this._source; }
  set source(s: SystemSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** The view now, as drawn. */
  get view(): CatalogView { return catalogView(this.charts, this.doc, { tab: this.tab, category: this.category, query: this.query, lang: this.langOf }); }
  /** The tab shown. */
  get tab(): CatalogTab {
    const t = this.getAttribute("tab") ?? "";
    return (CATALOG_TABS as readonly string[]).includes(t) ? (t as CatalogTab) : "discover";
  }
  get category(): string | undefined {
    const c = this.getAttribute("category") ?? "";
    return (CHART_CATEGORIES as readonly string[]).includes(c) ? c : undefined;
  }

  /** Reads the source again. */
  async refresh() {
    if (!this._source) return;
    const n = ++this.loads;
    this.state = "loading"; this.requestRender();
    try {
      const [doc, charts] = await Promise.all([this._source.system().catch(() => null), this._source.charts()]);
      if (n !== this.loads) return;
      this.doc = doc; this.charts = charts; this.state = "ready";
    } catch {
      if (n !== this.loads) return;
      this.state = "error";
    }
    this.requestRender();
  }

  protected onConnect() { if (this._source && !this.charts.length) void this.refresh(); }

  private get agent(): string { return this.getAttribute("agent") ?? ""; }
  private nameOf(c: { title?: unknown; id: string }): string { return c.title ? textOf(c.title as never, this.langOf) : c.id; }

  protected render() {
    this.setState(this.state);
    if (this.state === "loading" && !this.charts.length) {
      const p = this.node("loading", "p", "loading", { role: "status" });
      this.text(p, this.t("charts.loading"));
      this.root([p]);
      return;
    }
    if (this.state === "error") {
      const p = this.node("error", "p", "error", { role: "alert" });
      this.text(p, this.t("charts.error"));
      const retry = this.button("retry", "retry", () => void this.refresh());
      this.text(retry, this.t("charts.retry"));
      this.root([p, retry]);
      return;
    }
    const v = this.view;
    this.data("tab", v.tab);
    const legend = v.cards.some(c => c.uses?.length) || !!v.suggested?.uses?.length ? this.legend() : null;
    this.root([this.tabs(v), v.suggested && !this.category && !this.query ? this.suggested(v.suggested) : null, v.categories.length > 1 ? this.filters(v) : null, this.grid(v), legend,
      v.tab === "added" && v.onMac.length ? this.seeSystem() : null]);
  }

  private section(key: string, title: string): HTMLElement {
    const s = this.node(key, "section", "section");
    this.data("section", key, s);
    const h = this.node(`${key}-title`, "h2", "section-title");
    this.text(h, title);
    return s;
  }

  /** The tabs (Discover, Added n, Updates n) and the search, on one line. */
  private tabs(v: CatalogView): HTMLElement {
    const bar = this.node("tabs-bar", "div", "tabs-bar");
    const list = this.node("tabs", "div", "tabs", { role: "tablist" });
    this.attr(list, "aria-label", this.t("charts.tabs"));
    const buttons = CATALOG_TABS.map(id => {
      const b = this.button(`tab:${id}`, "tab", () => this.pickTab(id));
      this.data("tab", id, b);
      this.attr(b, "role", "tab");
      this.attr(b, "aria-selected", v.tab === id ? "true" : "false");
      this.attr(b, "tabindex", v.tab === id ? "0" : "-1");
      const n = id === "discover" ? undefined : v.counts[id];
      const word = this.node(`tab-word:${id}`, "span", "tab-word"); this.text(word, this.t(`charts.tab.${id}` as StringKey));
      const count = n ? this.node(`tab-n:${id}`, "span", "tab-n") : null;
      if (count) this.text(count, String(n));
      this.kids(b, [word, count]);
      return b;
    });
    if (!list.dataset.keyed) {
      list.dataset.keyed = "1";
      list.addEventListener("keydown", e => {
        const i = CATALOG_TABS.indexOf(this.tab), d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const next = CATALOG_TABS[(i + d + CATALOG_TABS.length) % CATALOG_TABS.length];
        this.pickTab(next);
        queueMicrotask(() => (this.nodes.get(`tab:${next}`) as HTMLElement | undefined)?.focus());
      });
    }
    this.kids(list, buttons);
    this.kids(bar, [list, this.search()]);
    return bar;
  }
  private pickTab(id: CatalogTab) {
    if (id === "discover") this.removeAttribute("tab"); else this.setAttribute("tab", id);
    this.removeAttribute("category");
    this.emit("alta-chart-tab", { tab: id });
  }

  /** Under the charts added: the way to System, where each one's state is told in full. */
  private seeSystem(): HTMLElement {
    const link = this.button("see-system", "see-system", () => this.emit("alta-chart-system", {}));
    this.text(link, this.t("charts.seeSystem"));
    return link;
  }

  /** What the chips of the "Uses" lines mean. */
  private legend(): HTMLElement {
    const p = this.node("legend", "p", "legend");
    const on = this.node("legend-on", "span", "legend-on");
    const tick = this.node("legend-tick", "span", "chip-tick", { "aria-hidden": "true" }); this.text(tick, "✓");
    const onWords = this.node("legend-on-words", "span", "legend-words"); this.text(onWords, this.t("charts.uses.legendOn"));
    this.kids(on, [tick, onWords]);
    const off = this.node("legend-off", "span", "legend-words"); this.text(off, this.t("charts.uses.legendOff"));
    const dot = this.node("legend-dot", "span", "legend-dot", { "aria-hidden": "true" }); this.text(dot, "·");
    this.kids(p, [on, dot, off]);
    return p;
  }

  /** A "Uses" line: one chip per thing the chart uses (ticked when connected, dashed otherwise); `all` adds a word when every one is connected. */
  private usesLine(c: ListedChart, key: string, label: boolean): HTMLElement | null {
    const chips = useChips(c, this.charts);
    if (!chips.length) return null;
    const line = this.node(key, "span", "uses");
    const kids: (HTMLElement | null)[] = [];
    if (label) { const l = this.node(`${key}-label`, "span", "uses-label"); this.text(l, this.t("charts.uses")); kids.push(l); }
    for (const u of chips) {
      const chip = this.node(`${key}-chip:${u.key}`, "span", "chip");
      this.data("connected", u.connected, chip);
      const name = textOf(u.name as never, this.langOf);
      this.attr(chip, "title", this.t(u.connected ? "charts.uses.connected" : "charts.uses.toConnect", { name }));
      const tick = u.connected ? this.node(`${key}-tick:${u.key}`, "span", "chip-tick", { "aria-hidden": "true" }) : null;
      if (tick) this.text(tick, "✓");
      const words = this.node(`${key}-name:${u.key}`, "span", "chip-name"); this.text(words, name);
      this.kids(chip, [tick, words]);
      kids.push(chip);
    }
    if (label && chips.every(u => u.connected)) { const all = this.node(`${key}-all`, "span", "uses-all"); this.text(all, this.t("charts.uses.all")); kids.push(all); }
    this.kids(line, kids);
    return line;
  }

  /** The chart put forward: its tile, its name, its sentence on why, and the one button that adds it. */
  private suggested(c: ListedChart): HTMLElement {
    const s = this.section("suggested", this.t("charts.suggested"));
    const card = this.node("hero", "article", "hero");
    this.data("chart", c.id, card);
    const name = this.nameOf(c);
    const tile = this.node("hero-tile", "span", "tile", { "aria-hidden": "true" });
    this.data("size", "large", tile);
    chartTile(tile, this._source, c.id, c.icon, name);
    const body = this.node("hero-body", "div", "hero-body");
    const badge = this.node("hero-badge", "span", "badge"); this.text(badge, this.agent ? this.t("charts.suggestedFor", { agent: this.agent }) : this.t("charts.suggested"));
    const h = this.node("hero-name", "h3", "hero-name"); this.text(h, name);
    const why = this.node("hero-why", "p", "hero-why"); this.text(why, textOf((c.why ?? c.summary) as never, this.langOf));
    const line = this.usesLine(c, "hero-uses", true) ?? this.line(c, "hero-line");
    this.kids(body, [badge, h, why, line]);
    const act = this.node("hero-act", "div", "hero-act");
    const add = this.button("hero-add", "add", () => this.emit("alta-chart-add", { chart: c.id }));
    this.text(add, this.agent ? this.t("charts.add", { agent: this.agent }) : this.t("charts.addPlain"));
    this.kids(act, [add]);
    this.kids(card, [tile, body, act]);
    this.kids(s, [this.nodes.get("suggested-title")!, card]);
    return s;
  }

  /** The search: it filters the cards of the tab shown. */
  private search(): HTMLElement {
    const fresh = !this.nodes.has("search");
    const label = this.node("search-box", "label", "search");
    const glass = this.node("search-icon", "span", "search-icon", { "aria-hidden": "true" });
    if (!glass.firstChild) { const svg = iconSvg("search"); if (svg) glass.append(svg); }
    const input = this.node("search", "input", "search-input", { type: "search" }) as HTMLInputElement;
    if (fresh) input.addEventListener("input", () => { this.query = input.value; this.requestRender(); });
    this.attr(input, "placeholder", this.t("charts.search"));
    this.attr(input, "aria-label", this.t("charts.search"));
    this.kids(label, [glass, input]);
    return label;
  }

  /** The filters: one per category some card of the tab has, "All" first. */
  private filters(v: CatalogView): HTMLElement {
    const bar = this.node("bar", "div", "bar");
    const group = this.node("filters", "div", "filters", { role: "group" });
    this.attr(group, "aria-label", this.t("charts.filter"));
    const cat = this.category;
    const pick = (id: string | null) => { if (id) this.setAttribute("category", id); else this.removeAttribute("category"); this.emit("alta-chart-filter", { category: id }); };
    const all = this.button("filter:all", "filter", () => pick(null));
    this.text(all, this.t("charts.all", { n: v.total }));
    this.attr(all, "aria-pressed", cat ? "false" : "true");
    const buttons = v.categories.map(x => {
      const b = this.button(`filter:${x.id}`, "filter", () => pick(x.id));
      this.data("category", x.id, b);
      this.text(b, this.t(`charts.category.${x.id}` as StringKey));
      this.attr(b, "aria-pressed", cat === x.id ? "true" : "false");
      return b;
    });
    this.kids(group, [all, ...buttons]);
    this.kids(bar, [group]);
    return bar;
  }

  /** One card per chart: addable, greyed with the reason, or announced. */
  private grid(v: CatalogView): HTMLElement | null {
    const list = this.node("cards", "ul", "cards");
    const shown = v.cards.filter(c => c.id !== v.suggested?.id || !!this.category || !!this.query);
    // The one chart left is the one put forward, above: nothing more to say.
    if (!shown.length && v.suggested && !this.category && !this.query) return null;
    if (!shown.length) {
      const p = this.node("empty", "p", "empty");
      this.text(p, this.query || this.category || v.tab === "discover" ? this.t("charts.empty") : this.t(v.tab === "added" ? "charts.emptyAdded" : "charts.emptyUpdates"));
      return p;
    }
    const keep = new Set<string>();
    const here = v.tab !== "discover";
    const state = new Map(v.onMac.map(m => [m.id, m]));
    this.kids(list, shown.map(c => {
      for (const k of ["card", "card-b", "card-tile", "card-name", "card-summary", "card-line", "card-soon", "card-words", "card-state", "card-update", "card-pack"]) keep.add(`${k}:${c.id}`);
      const li = this.node(`card:${c.id}`, "li", "card-item");
      // Added here (the Added and Updates tabs): the card opens its page. Else it adds it, when this machine can take it.
      const can = here || addable(c), soon = !here && c.status === "soon";
      const b = this.button(`card-b:${c.id}`, "card", () => {
        if (here) this.emit("alta-chart-open", { chart: c.id });
        else if (addable(c)) this.emit("alta-chart-add", { chart: c.id });
      });
      this.data("chart", c.id, b);
      this.data("soon", soon, b);
      this.data("off", !can && !soon, b);
      this.attr(b, "aria-disabled", can ? null : "true");
      const name = this.nameOf(c);
      const tile = this.node(`card-tile:${c.id}`, "span", "tile", { "aria-hidden": "true" });
      chartTile(tile, this._source, c.id, c.icon, name);
      const words = this.node(`card-words:${c.id}`, "span", "card-words");
      const n = this.node(`card-name:${c.id}`, "span", "card-name"); this.text(n, name);
      const sum = this.node(`card-summary:${c.id}`, "span", "card-summary"); this.text(sum, c.summary ? textOf(c.summary as never, this.langOf) : "");
      let foot: HTMLElement | null;
      if (soon) { foot = this.node(`card-soon:${c.id}`, "span", "soon"); this.text(foot, this.t("charts.soon")); }
      else if (v.tab === "updates") {
        foot = this.node(`card-update:${c.id}`, "span", "update");
        this.data("update", c.update ?? "due", foot);
        this.text(foot, this.t(c.update === "pinned" ? "charts.update.pinned" : "charts.update.due", { from: c.installed ?? "", to: c.version ?? "" }));
      } else if (v.tab === "added") {
        const m = state.get(c.id);
        foot = this.node(`card-state:${c.id}`, "span", "mac-word");
        this.data("health", m?.health ?? "unknown", foot);
        this.text(foot, m ? (m.repairedAt && m.health === "healthy" ? this.t("charts.repaired") : statusWord("health", m.health, this.langOf)) : statusWord("health", "unknown", this.langOf));
      } else if (c.pack && !c.off) {
        // A bundle (RFC 0037): a whole service in one install, said by the number of charts it brings.
        foot = this.node(`card-pack:${c.id}`, "span", "line");
        this.data("pack", String(c.pack), foot);
        this.text(foot, this.t("charts.pack", { n: String(c.pack) }));
      } else foot = c.off ? this.line(c, `card-line:${c.id}`) : this.usesLine(c, `card-uses:${c.id}`, false) ?? this.line(c, `card-line:${c.id}`);
      this.kids(words, [n, sum, foot]);
      this.kids(b, [tile, words]);
      this.kids(li, [b]);
      return li;
    }));
    this.forget("card", keep);
    return list;
  }

  /** The grey line under a sentence. */
  private line(c: ListedChart, key: string): HTMLElement {
    const p = this.node(key, "span", "line");
    const l = cardLine(c), lang = this.langOf;
    this.data("line", l.key, p);
    // A sign-in is named by the service it opens (the listing's `service`), else by its tool or its id.
    const named = c.signins?.[0]?.service;
    const name = named ?? (l.name ? l.name.charAt(0).toUpperCase() + l.name.slice(1) : "");
    this.text(p, l.key === "off" ? textOf(l.text as never, lang)
      : l.key === "signins" ? (l.n === 1 ? this.t("charts.line.signin", { name }) : this.t("charts.line.signins", { n: l.n ?? 0 }))
      : l.key === "size" ? this.t("charts.line.size", { size: sizeWords(l.bytes ?? 0, lang) })
      : l.key === "service" ? this.t("charts.line.service", { name })
      : this.t("charts.line.local"));
    return p;
  }
}
