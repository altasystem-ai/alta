// <alta-chart-preview>: what a chart makes, beside the questions that add it (docs/ui/COMPONENTS.md §28). It shows the
// chart's `previews` (RFC 0019: an image or a sound of its folder, each with a caption) whose `when` holds for the
// answers given so far, so the preview follows the choice in front. A chart without previews shows what it takes of
// this machine (its `resources` against the machine's, as bars), what goes online (`external.services`) and what comes
// with it (`requires.charts`). Read only: it runs nothing and sends nothing.
//
//   el.chart = row        the chart's row of GET /api/charts (a ListedChart)
//   el.source = source    reads the preview files (SystemSource.file)
//   el.answers = { "briefing/value-delivery-target": "ipad" }   the answers by step, as <alta-setup> gives them
//   el.catalog = rows     the other charts, for the names of what comes with it
import { holds, withDefaults, type When } from "../../../../core/charts/values";
import { parseBytes } from "../../../../core/platform/resources";
import { sizeWords, textOf, type ListedChart, type SystemSource } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { chartFileUrl } from "./charts-common";

export const CHART_PREVIEW_STATES = ["previews", "takes", "empty"] as const;

export class AltaChartPreview extends AltaElement {
  static component = "chart-preview";
  private _chart?: ListedChart;
  private _answers: Record<string, string> = {};
  private _catalog: readonly ListedChart[] = [];
  /** The preview picked among those that hold (by its file). */
  private picked?: string;
  source?: SystemSource;

  get chart(): ListedChart | undefined { return this._chart; }
  set chart(c: ListedChart | undefined) { this._chart = c; this.picked = undefined; this.requestRender(); }
  get answers(): Record<string, string> { return this._answers; }
  set answers(a: Record<string, string>) {
    if (JSON.stringify(a) === JSON.stringify(this._answers)) return;
    this._answers = { ...a }; this.requestRender();
  }
  get catalog(): readonly ListedChart[] { return this._catalog; }
  set catalog(c: readonly ListedChart[]) { this._catalog = c; this.requestRender(); }

  /** The chart's values as chosen so far: the answers of its steps, else each value's default; needs as `need:<id>`. */
  get chosen(): Record<string, unknown> {
    const c = this._chart;
    if (!c) return {};
    const own: Record<string, unknown> = {};
    for (const [ref, v] of Object.entries(this._answers)) {
      const [chart, step] = ref.split("/");
      if (chart !== c.id || !step) continue;
      if (step.startsWith("value-")) own[step.slice(6)] = v;
      else if (step.startsWith("need-")) own[`need:${step.slice(5)}`] = v;
    }
    for (const [id, b] of Object.entries(c.needs ?? {})) if (own[`need:${id}`] === undefined && b.provider) own[`need:${id}`] = b.provider;
    return withDefaults(c.values as never, own);
  }

  protected render() {
    const c = this._chart;
    const heading = this.node("heading", "h2", "preview-title");
    this.text(heading, this.t("charts.preview"));
    if (!c) { this.setState("empty"); this.root([heading]); return; }
    // The pane names the chart: the drawer beside it asks and installs, and never says which one.
    const name = textOf(c.title as never, this.langOf);
    this.text(heading, this.t("charts.preview.of", { name }));
    const chosen = this.chosen;
    const shown = (c.previews ?? []).filter(p => holds(p.when as When | undefined, chosen));
    if (shown.length) { this.setState("previews"); this.root([heading, this.previews(c, shown)]); return; }
    // No preview to show: the pane says what the chart adds, under a title that says so.
    this.setState("takes");
    this.text(heading, this.t("charts.preview.contents", { name }));
    this.root([heading, this.takes(c)]);
  }

  private previews(c: ListedChart, shown: NonNullable<ListedChart["previews"]>): HTMLElement {
    const box = this.node("stage", "figure", "stage");
    const fileOf = (x: (typeof shown)[number]) => textOf(x.file as never, this.langOf);
    const p = shown.find(x => textOf(x.file as never, "en") === this.picked) ?? shown[0], file = fileOf(p);
    const media = this.node(`media:${p.kind}`, p.kind === "audio" ? "audio" : "img", "media") as HTMLImageElement | HTMLAudioElement;
    if (media instanceof HTMLAudioElement) media.controls = true;
    else { media.alt = textOf(p.caption as never, this.langOf); media.decoding = "async"; }
    if (media.dataset.file !== `${c.id}/${file}`) {
      media.dataset.file = `${c.id}/${file}`;
      media.removeAttribute("src");
      void chartFileUrl(this.source, c.id, file).then(url => { if (url && media.dataset.file === `${c.id}/${file}`) media.src = url; });
    }
    const cap = this.node("caption", "figcaption", "caption");
    const words = this.node("caption-words", "span", "caption-words");
    this.text(words, textOf(p.caption as never, this.langOf).replace(/ ([?!:;])/g, "\u00a0$1"));
    const pick = shown.length > 1 ? this.node("pick", "div", "pick", { role: "group" }) : null;
    if (pick) {
      this.attr(pick, "aria-label", this.t("charts.preview.pick"));
      this.kids(pick, shown.map((x, i) => {
        const b = this.button(`pick:${textOf(x.file as never, "en")}`, "pick-one", () => { this.picked = textOf(x.file as never, "en"); this.requestRender(); });
        this.text(b, String(i + 1));
        this.attr(b, "aria-label", textOf(x.caption as never, this.langOf));
        this.attr(b, "aria-pressed", x === p ? "true" : "false");
        return b;
      }));
    }
    this.kids(cap, [words, pick]);
    this.kids(box, [media, cap]);
    return box;
  }

  /** Without previews: what it takes of this machine, what goes online, what comes with it. */
  private takes(c: ListedChart): HTMLElement {
    const lang = this.langOf, box = this.node("takes", "div", "takes");
    const m = this.hostOf?.machine;
    const bars = (["disk", "memory"] as const).flatMap(k => {
      const need = c.resources?.[k] !== undefined ? parseBytes(c.resources[k]!) : null;
      if (!need) return [];
      const have = m?.[k];
      const row = this.node(`gauge:${k}`, "div", "gauge");
      this.data("resource", k, row);
      this.data("short", typeof have === "number" && have < need, row);
      const label = this.node(`gauge-label:${k}`, "span", "gauge-label"); this.text(label, this.t(k === "disk" ? "charts.preview.disk" : "charts.preview.memory"));
      const amount = this.node(`gauge-amount:${k}`, "span", "gauge-amount"); this.text(amount, this.t("charts.preview.amount", { need: sizeWords(need, lang) }));
      const track = this.node(`gauge-track:${k}`, "span", "gauge-track", { "aria-hidden": "true" });
      const fill = this.node(`gauge-fill:${k}`, "span", "gauge-fill");
      fill.style.inlineSize = `${typeof have === "number" && have > 0 ? Math.max(2, Math.min(100, Math.round((need / have) * 100))) : 100}%`;
      this.kids(track, [fill]);
      const of = typeof have === "number" ? this.node(`gauge-have:${k}`, "span", "gauge-have") : null;
      if (of) this.text(of, this.t("charts.preview.have", { have: sizeWords(have!, lang) }));
      this.kids(row, [label, amount, track, of]);
      return [row];
    });
    // Its agents, each with its one line: what the chart brings first.
    const agents = (c.agents ?? []).filter(a => a.id !== "main");
    const agentsTitle = agents.length ? this.node("agents-title", "h3", "takes-title") : null;
    if (agentsTitle) this.text(agentsTitle, this.t("charts.preview.agents"));
    const agentsList = agents.length ? this.node("agents", "ul", "online") : null;
    if (agentsList) this.kids(agentsList, agents.map(a => {
      const li = this.node(`agent:${a.id}`, "li", "online-item");
      const name = this.node(`agent-name:${a.id}`, "b", "agent-name"); this.text(name, textOf(a.name as never, lang));
      const said = a.summary ? this.node(`agent-said:${a.id}`, "span", "agent-said") : null;
      if (said) this.text(said, textOf(a.summary as never, lang));
      this.kids(li, [name, said]);
      return li;
    }));
    const takes = bars.length ? this.node("takes-title", "h3", "takes-title") : null;
    if (takes) this.text(takes, this.t("charts.preview.takes"));
    const online = this.node("online-title", "h3", "takes-title"); this.text(online, this.t("charts.preview.online"));
    const services = (c.services ?? []).filter(s => holds(s.when as When | undefined, this.chosen));
    const list = this.node("online", "ul", "online");
    this.kids(list, services.length ? services.map(s => { const li = this.node(`online:${s.id}`, "li", "online-item"); this.text(li, s.name); return li; })
      : [(() => { const li = this.node("offline", "li", "online-item"); this.text(li, this.t("charts.preview.offline")); return li; })()]);
    const chosen = this.chosen;
    const withIt = (c.comesWith ?? []).filter(r => r.id !== "alta-os" && holds(r.when as When | undefined, chosen));
    const comes = withIt.length ? this.node("comes-title", "h3", "takes-title") : null;
    if (comes) this.text(comes, c.pack ? this.t("charts.preview.inPack", { n: String(c.pack) }) : this.t("charts.preview.comesWith"));
    const comesList = withIt.length ? this.node("comes", "ul", "online") : null;
    if (comesList) this.kids(comesList, withIt.map(r => {
      const li = this.node(`comes:${r.id}`, "li", "online-item");
      const row = this._catalog.find(x => x.id === r.id);
      this.text(li, `${row?.title ? textOf(row.title as never, lang) : r.id}${r.optional ? ` (${this.t("charts.preview.optional")})` : ""}`);
      return li;
    }));
    this.kids(box, [agentsTitle, agentsList, takes, ...bars, online, list, comes, comesList]);
    return box;
  }
}
