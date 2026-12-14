// <alta-chart-catalog>: what the agent can do next (docs/ui/COMPONENTS.md §27). On top, the charts added on this machine
// with their state in a word (the system document's, alta.system/1); then the one chart put forward, in a large card
// with its sentence on why; then the filters by category, a search, and one card per chart of the catalog (RFC 0019).
// A chart this machine cannot take is greyed with the server's reason; a chart announced (`status: "soon"`) is drawn
// dashed and cannot be added. It runs nothing: adding a chart, opening one or going to System are events for the page.
//
//   el.source = systemSource({ token })   reads the document, the catalog and the charts' files (a SystemSource)
//   agent="Nova"                          the main agent's name ("Add to Nova")
//   category="assistant"                  the filter shown (default: all)
import {
  CHART_CATEGORIES, addable, cardLine, catalogView, sizeWords, statusWord, textOf,
  type CatalogView, type ListedChart, type StringKey, type SystemDocument, type SystemSource,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconSvg } from "../icons";
import { chartTile } from "./charts-common";

export const CHART_CATALOG_STATES = ["loading", "ready", "error"] as const;
type State = (typeof CHART_CATALOG_STATES)[number];

export class AltaChartCatalog extends AltaElement {
  static component = "chart-catalog";
  static get observedAttributes() { return ["lang", "agent", "category"]; }
  private _source?: SystemSource;
  private doc: SystemDocument | null = null;
  private charts: ListedChart[] = [];
  private state: State = "loading";
  private loads = 0;
  private query = "";

  get source(): SystemSource | undefined { return this._source; }
  set source(s: SystemSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** The view now, as drawn. */
  get view(): CatalogView { return catalogView(this.charts, this.doc, { category: this.category, query: this.query, lang: this.langOf }); }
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
    this.root([this.onMac(v), v.suggested ? this.suggested(v.suggested) : null, this.filters(v), this.grid(v)]);
  }

  private section(key: string, title: string): HTMLElement {
    const s = this.node(key, "section", "section");
    this.data("section", key, s);
    const h = this.node(`${key}-title`, "h2", "section-title");
    this.text(h, title);
    return s;
  }

  /** The charts added here, each with its state in a word; then the way to System. */
  private onMac(v: CatalogView): HTMLElement | null {
    if (!v.onMac.length) return null;
    const s = this.section("on-mac", this.t("charts.onMac", { n: v.onMac.length }));
    const list = this.node("on-mac-list", "ul", "mac-list");
    const items = v.onMac.map(m => {
      const li = this.node(`mac:${m.id}`, "li", "mac-item");
      const b = this.button(`mac-b:${m.id}`, "mac", () => this.emit("alta-chart-open", { chart: m.id }));
      this.data("chart", m.id, b);
      const name = this.nameOf(m);
      const tile = this.node(`mac-tile:${m.id}`, "span", "tile", { "aria-hidden": "true" });
      chartTile(tile, this._source, m.id, m.icon, name);
      const words = this.node(`mac-words:${m.id}`, "span", "mac-words");
      const n = this.node(`mac-name:${m.id}`, "span", "mac-name"); this.text(n, name);
      const w = this.node(`mac-word:${m.id}`, "span", "mac-word");
      this.data("health", m.health, w);
      this.text(w, m.repairedAt && m.health === "healthy" ? this.t("charts.repaired") : statusWord("health", m.health, this.langOf));
      this.kids(words, [n, w]);
      this.kids(b, [tile, words]);
      this.kids(li, [b]);
      return li;
    });
    const more = this.node("mac:system", "li", "mac-item");
    const link = this.button("see-system", "see-system", () => this.emit("alta-chart-system", {}));
    this.text(link, this.t("charts.seeSystem"));
    this.kids(more, [link]);
    this.kids(list, [...items, more]);
    this.kids(s, [this.nodes.get("on-mac-title")!, list]);
    return s;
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
    const line = this.line(c, "hero-line");
    this.kids(body, [badge, h, why, line]);
    const act = this.node("hero-act", "div", "hero-act");
    const add = this.button("hero-add", "add", () => this.emit("alta-chart-add", { chart: c.id }));
    this.text(add, this.agent ? this.t("charts.add", { agent: this.agent }) : this.t("charts.addPlain"));
    this.kids(act, [add]);
    this.kids(card, [tile, body, act]);
    this.kids(s, [this.nodes.get("suggested-title")!, card]);
    return s;
  }

  /** The filters (one per category some card has, "All" first) and the search. */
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
    const fresh = !this.nodes.has("search");
    const label = this.node("search-box", "label", "search");
    const glass = this.node("search-icon", "span", "search-icon", { "aria-hidden": "true" });
    if (!glass.firstChild) { const svg = iconSvg("search"); if (svg) glass.append(svg); }
    const input = this.node("search", "input", "search-input", { type: "search" });
    if (fresh) input.addEventListener("input", () => { this.query = input.value; this.requestRender(); });
    this.attr(input, "placeholder", this.t("charts.search"));
    this.attr(input, "aria-label", this.t("charts.search"));
    this.kids(label, [glass, input]);
    this.kids(bar, [group, label]);
    return bar;
  }

  /** One card per chart: addable, greyed with the reason, or announced. */
  private grid(v: CatalogView): HTMLElement {
    const list = this.node("cards", "ul", "cards");
    const shown = v.cards.filter(c => c.id !== v.suggested?.id || !!this.category || !!this.query);
    if (!shown.length) {
      const p = this.node("empty", "p", "empty"); this.text(p, this.t("charts.empty"));
      return p;
    }
    const keep = new Set<string>();
    this.kids(list, shown.map(c => {
      for (const k of ["card", "card-b", "card-tile", "card-name", "card-summary", "card-line", "card-soon", "card-words"]) keep.add(`${k}:${c.id}`);
      const li = this.node(`card:${c.id}`, "li", "card-item");
      const can = addable(c), soon = c.status === "soon";
      const b = this.button(`card-b:${c.id}`, "card", () => { if (addable(c)) this.emit("alta-chart-add", { chart: c.id }); });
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
      const tag = soon ? this.node(`card-soon:${c.id}`, "span", "soon") : null;
      if (tag) this.text(tag, this.t("charts.soon"));
      this.kids(words, [n, sum, tag ?? this.line(c, `card-line:${c.id}`)]);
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
    const signin = c.signins?.[0];
    // A sign-in is named by the service it opens (its id, else its tool), else by its id.
    const named = signin && (c.services?.find(s => s.id === signin.id) ?? c.services?.find(s => s.id === signin.tool))?.name;
    const name = named ?? (l.name ? l.name.charAt(0).toUpperCase() + l.name.slice(1) : "");
    this.text(p, l.key === "off" ? textOf(l.text as never, lang)
      : l.key === "signins" ? (l.n === 1 ? this.t("charts.line.signin", { name }) : this.t("charts.line.signins", { n: l.n ?? 0 }))
      : l.key === "size" ? this.t("charts.line.size", { size: sizeWords(l.bytes ?? 0, lang) })
      : l.key === "service" ? this.t("charts.line.service", { name })
      : this.t("charts.line.local"));
    return p;
  }
}
