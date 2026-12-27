// <alta-chart-detail>: the page of a chart added on this machine (docs/ui/COMPONENTS.md §29). Its state in a word (the
// system document's, alta.system/1), its settings as its release keeps them (a need's provider or a value can be
// changed: the page asks, then plays it), what came with it and how each one is, what happened lately (its
// revisions, the repairs the guard made), its version and whether it updates itself, and the way to remove it. It runs nothing: changing a
// provider, updating it, turning its updates on or off, removing the chart or opening another one are events for the page.
//
//   el.detail = chartDetailOf(row, doc, history, catalog)
//   el.source = source       reads the chart's icon
import { statusWord, textOf, type ChartDetail, type DetailLately, type StringKey, type SystemSource } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconSvg } from "../icons";
import { chartTile } from "./charts-common";

export const CHART_DETAIL_STATES = ["empty", "ready"] as const;

const LATELY_ICON: Record<DetailLately["kind"], string> = { install: "apps", upgrade: "loop", change: "flow", rollback: "loop", repair: "pulse" };

export class AltaChartDetail extends AltaElement {
  static component = "chart-detail";
  static get observedAttributes() { return ["lang"]; }
  private _detail?: ChartDetail;
  source?: SystemSource;

  get detail(): ChartDetail | undefined { return this._detail; }
  set detail(d: ChartDetail | undefined) { this._detail = d; this.requestRender(); }

  private say(t: unknown): string { return typeof t === "string" ? t : textOf(t as never, this.langOf); }
  private when(at: string): string {
    const d = new Date(at);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(this.langOf, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  protected render() {
    const d = this._detail;
    this.setState(d ? "ready" : "empty");
    if (!d) { this.root([]); return; }
    const name = this.say(d.title);
    const head = this.node("head", "header", "head");
    const tile = this.node("tile", "span", "tile", { "aria-hidden": "true" });
    chartTile(tile, this.source, d.id, d.icon, name);
    const words = this.node("head-words", "div", "head-words");
    const h = this.node("title", "h1", "title"); this.text(h, name);
    const state = this.node("state", "p", "state");
    this.data("health", d.driven ? "progressing" : d.health ?? null, state);
    this.text(state, d.driven ? this.t("charts.detail.driven") : d.health ? statusWord("health", d.health, this.langOf) : this.t("charts.detail.unread"));
    const sum = d.summary ? this.node("summary", "p", "summary") : null;
    if (sum) this.text(sum, this.say(d.summary));
    this.kids(words, [h, state, sum]);
    this.kids(head, [tile, words]);

    const left = this.node("col-main", "div", "column");
    const right = this.node("col-side", "div", "column");
    this.kids(left, [this.settings(d), d.comesWith.length ? this.comesWith(d) : null]);
    this.kids(right, [this.lately(d), this.version(d)]);
    const cols = this.node("columns", "div", "columns");
    this.kids(cols, [left, right]);
    this.root([head, cols]);
  }

  private section(key: string, title: StringKey, rows: HTMLElement[]): HTMLElement {
    const s = this.node(`s:${key}`, "section", "section");
    this.data("section", key, s);
    const h = this.node(`s-title:${key}`, "h2", "section-title"); this.text(h, this.t(title));
    const list = this.node(`s-rows:${key}`, "dl", "rows");
    this.kids(list, rows);
    this.kids(s, [h, list]);
    return s;
  }
  private row(key: string, label: string, value: string, extra?: HTMLElement | null, health?: string): HTMLElement {
    const r = this.node(`row:${key}`, "div", "row");
    const dt = this.node(`row-l:${key}`, "dt", "row-label"); this.text(dt, label);
    const dd = this.node(`row-v:${key}`, "dd", "row-value");
    const w = this.node(`row-w:${key}`, "span", "row-words"); this.text(w, value);
    this.data("health", health ?? null, w);
    this.kids(dd, [w, extra]);
    this.kids(r, [dt, dd]);
    return r;
  }

  private settings(d: ChartDetail): HTMLElement {
    const row = (s: ChartDetail["settings"][number]) => {
      const change = s.need ? this.button(`change:${s.need}`, "change", () => this.emit("alta-chart-change", { chart: d.id, need: s.need }))
        : s.valueId ? this.button(`change:${s.valueId}`, "change", () => this.emit("alta-chart-change", { chart: d.id, value: s.valueId }))
        : null;
      if (change) this.text(change, this.t("charts.detail.change"));
      return this.row(`set:${s.id}`, this.say(s.label), this.say(s.value), change);
    };
    if (!d.settings.length) {
      const none = this.node("set-none", "p", "none"); this.text(none, this.t("charts.detail.none"));
      const s = this.section("settings", "charts.detail.settings", []);
      s.append(none);
      return s;
    }
    // The settings of no group first, then each group under its title, the advanced ones last and closed.
    const s = this.section("settings", "charts.detail.settings", d.settings.filter(x => !x.group).map(row));
    const groups = [...new Map(d.settings.flatMap(x => (x.group ? [[x.group.id, x.group] as const] : []))).values()]
      .sort((a, b) => Number(!!a.advanced) - Number(!!b.advanced));
    const boxes = groups.map(g => {
      const box = this.node(`group:${g.id}`, g.advanced ? "details" : "div", "group");
      const title = this.node(`group-t:${g.id}`, g.advanced ? "summary" : "h3", "group-title"); this.text(title, this.say(g.title));
      const list = this.node(`group-r:${g.id}`, "dl", "rows");
      const mine = d.settings.filter(x => x.group?.id === g.id);
      this.kids(list, mine.map(row));
      // A group of one setting named as it is: said once.
      this.kids(box, [!g.advanced && mine.length === 1 && this.say(mine[0].label) === this.say(g.title) ? null : title, list]);
      return box;
    });
    const alone = this.node("s-rows:settings", "dl", "rows");
    this.kids(s, [this.node("s-title:settings", "h2", "section-title"), alone.childElementCount ? alone : null, ...boxes]);
    return s;
  }

  private comesWith(d: ChartDetail): HTMLElement {
    return this.section("comes-with", "charts.detail.comesWith", d.comesWith.map(c =>
      this.row(`with:${c.id}`, this.say(c.title), c.health ? statusWord("health", c.health, this.langOf) : this.t("charts.detail.unread"), null, c.health)));
  }

  private lately(d: ChartDetail): HTMLElement {
    const s = this.node("s:lately", "section", "section");
    this.data("section", "lately", s);
    const h = this.node("s-title:lately", "h2", "section-title"); this.text(h, this.t("charts.detail.lately"));
    const list = this.node("lately", "ol", "lately");
    if (!d.lately.length) {
      const li = this.node("lately-none", "li", "none"); this.text(li, this.t("charts.lately.empty"));
      this.kids(list, [li]);
    } else this.kids(list, d.lately.map((l, i) => {
      const li = this.node(`late:${i}`, "li", "late");
      this.data("kind", l.kind, li);
      const icon = this.node(`late-i:${i}`, "span", "late-icon", { "aria-hidden": "true" });
      if (icon.dataset.icon !== l.kind) { icon.dataset.icon = l.kind; const svg = iconSvg(LATELY_ICON[l.kind]); icon.replaceChildren(...(svg ? [svg] : [])); }
      const words = this.node(`late-w:${i}`, "span", "late-words");
      const what = this.node(`late-what:${i}`, "span", "late-what");
      this.text(what, this.t(`charts.lately.${l.kind}${l.auto ? "Auto" : ""}` as StringKey, { version: l.version ?? "" }));
      const at = this.node(`late-at:${i}`, "time", "late-at");
      this.attr(at, "datetime", l.at);
      this.text(at, this.when(l.at));
      this.kids(words, [what, at]);
      this.kids(li, [icon, words]);
      return li;
    }));
    this.kids(s, [h, list]);
    return s;
  }

  /** A newer version of the catalog: how it comes, and the button that updates now (not while its updates are off). */
  private newer(chart: string, u: NonNullable<ChartDetail["update"]>): HTMLElement {
    const go = u.how === "pinned" ? null : this.button("update", "update-now", () => this.emit("alta-chart-update", { chart }));
    if (go) this.text(go, this.t("charts.detail.update"));
    const r = this.row("newer", this.t("charts.detail.newer"), this.t(`charts.detail.newer.${u.how}`, { to: u.version }), go);
    this.data("update", u.how, r);
    return r;
  }

  private version(d: ChartDetail): HTMLElement {
    // Automatic updates: on unless the release is pinned; the switch asks the page to turn them on or off.
    const on = !d.pinned;
    const sw = this.button("updates-switch", "switch", () => this.emit("alta-chart-updates", { chart: d.id, on: !on }));
    this.attr(sw, "role", "switch"); this.attr(sw, "aria-checked", String(on)); this.attr(sw, "aria-label", this.t("charts.detail.updates"));
    const rows = [
      this.row("updates", this.t("charts.detail.updates"), this.t(on ? "charts.detail.updatesOn" : "charts.detail.updatesOff"), sw),
      ...(d.update ? [this.newer(d.id, d.update)] : []),
      ...(d.version ? [this.row("version", this.t("charts.detail.installed"), d.version)] : []),
    ];
    const s = this.section("version", "charts.detail.version", rows);
    const remove = this.button("remove", "remove", () => this.emit("alta-chart-remove", { chart: d.id }));
    this.text(remove, this.t("charts.detail.remove"));
    s.append(remove);
    return s;
  }
}
