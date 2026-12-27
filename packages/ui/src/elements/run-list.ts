// <alta-run-list>: the runs of a flow, or of every flow (docs/ui/COMPONENTS.md §20), newest first. One row per run:
// its state (a mark and a word), its title and id, when it started (the full date on hover), how long it took or has
// taken, its progress (a bar and done / total), how many steps wait for someone, its engine. A click opens the run
// (`alta-run-open`). While a run moves, the list reads again every 10 s.
//
//   el.source = flowsDemo(); flow="course-localization"     or el.runs = [...RunSummary]
import {
  durationWords, flowKeyOf, fullDate, runDuration, stateWord, whenWords, type FlowsEngine, type FlowsSource, type RunSummary,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { MARKS, engineTitle, paint } from "./flows-common";

export const RUN_LIST_STATES = ["loading", "ready", "empty", "error"] as const;
type State = (typeof RUN_LIST_STATES)[number];
const COLUMNS = ["state", "run", "started", "duration", "progress", "waiting", "engine"] as const;
const AGAIN = 10_000;
const moving = (runs: RunSummary[] | undefined) => !!runs?.some(r => r.state === "running" || r.state === "asking");

export class AltaRunList extends AltaElement {
  static component = "run-list";
  static get observedAttributes() { return ["lang", "flow", "selected"]; }
  private _source?: FlowsSource;
  private _runs?: RunSummary[];
  private engines?: FlowsEngine[];
  private state: State = "loading";
  private loads = 0;
  private timer?: ReturnType<typeof setTimeout>;
  /** The moment the list is drawn at (tests fix it; default: now). */
  now?: number;

  get source(): FlowsSource | undefined { return this._source; }
  set source(s: FlowsSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  get runs(): RunSummary[] | undefined { return this._runs; }
  set runs(r: RunSummary[] | undefined) { this._runs = r; this.state = !r ? "loading" : r.length ? "ready" : "empty"; this.requestRender(); }

  attributeChangedCallback(name?: string, was?: string | null, is?: string | null) {
    if (name === "flow" && was !== is && this.connected && this._source) void this.refresh();
    else this.requestRender();
  }

  async refresh() {
    if (!this._source) return;
    clearTimeout(this.timer);
    const n = ++this.loads;
    if (!this._runs) { this.state = "loading"; this.requestRender(); }
    try {
      const [runs, index] = await Promise.all([this._source.runs(this.getAttribute("flow") ?? undefined), this.engines ? null : this._source.index().catch(() => null)]);
      if (n !== this.loads) return;
      if (index) this.engines = index.engines;
      this._runs = runs;
      this.state = runs.length ? "ready" : "empty";
      if (this.connected && moving(runs)) this.timer = setTimeout(() => void this.refresh(), AGAIN);
    } catch {
      if (n !== this.loads) return;
      this.state = "error";
      if (this.connected && moving(this._runs)) this.timer = setTimeout(() => void this.refresh(), AGAIN);
    }
    this.requestRender();
  }
  protected onConnect() { if (this._source) void this.refresh(); }
  protected onDisconnect() { clearTimeout(this.timer); }

  protected render() {
    this.setState(this.state);
    const lang = this.langOf;
    const keep = new Set<string>();
    let body: HTMLElement[] = [];
    if (this.state === "loading") {
      const p = this.node("loading", "p", "loading", { role: "status" }); this.text(p, this.t("flows.loading")); body = [p];
    } else if (this.state === "error") {
      const p = this.node("error", "p", "error", { role: "alert" }); this.text(p, this.t("flows.error"));
      const retry = this.button("retry", "retry", () => void this.refresh());
      this.data("variant", "quiet", retry); this.text(retry, this.t("flows.retry"));
      body = [p, retry];
    } else if (this.state === "empty") {
      const p = this.node("empty", "p", "empty"); this.text(p, this.t("flows.runs.empty")); body = [p];
    } else if (this._runs) {
      const head = this.node("columns", "div", "columns", { "aria-hidden": "true" });
      this.kids(head, COLUMNS.map(c => { const n = this.node(`col:${c}`, "span", "column"); this.data("col", c, n); this.text(n, this.t(`flows.col.${c}`)); return n; }));
      const ul = this.node("rows", "ul", "rows");
      this.attr(ul, "aria-label", this.t("flows.col.runs"));
      this.kids(ul, this._runs.map(r => this.row(r, lang, keep)));
      body = [head, ul];
    }
    this.forget("r:", keep);
    this.root(body);
  }

  private row(r: RunSummary, lang: string, keep: Set<string>): HTMLElement {
    const k = (p: string) => { const key = `r:${p}:${r.id}`; keep.add(key); return key; };
    const now = this.now ?? Date.now();
    const li = this.node(k("li"), "li", "row-item");
    const b = this.button(k("b"), "row", () => this.emit("alta-run-open", { run: r.id, flow: flowKeyOf(r.flow.id, r.space) }));
    this.data("run", r.id, b);
    this.data("state", r.state, b);
    this.data("selected", this.getAttribute("selected") === r.id, b);
    const cell = (c: string, ...kids: (Node | null)[]) => { const n = this.node(k(`c:${c}`), "span", "cell"); this.data("col", c, n); this.kids(n, kids); return n; };

    const mark = this.node(k("mark"), "span", "mark", { "aria-hidden": "true" });
    this.data("state", r.state, mark);
    paint(mark, MARKS[r.state], r.state);
    const word = this.node(k("state"), "span", "state-word");
    this.text(word, stateWord(r.state, lang, "run"));

    const title = this.node(k("title"), "span", "run-title");
    this.text(title, r.title ?? r.id);
    const id = this.node(k("id"), "span", "run-id");
    this.text(id, r.id);

    const started = this.node(k("started"), "span", null);
    this.text(started, whenWords(r.startedAt, now, lang));
    this.attr(started, "title", fullDate(r.startedAt, lang));
    const took = this.node(k("took"), "span", null);
    this.text(took, durationWords(runDuration(r, now), lang));

    const bar = this.node(k("bar"), "span", "bar", { "aria-hidden": "true" });
    const fill = this.node(k("fill"), "span", "bar-fill");
    this.data("state", r.state, bar);
    const pct = r.progress.total ? Math.round((r.progress.done / r.progress.total) * 100) : 0;
    if (fill.style.width !== `${pct}%`) fill.style.width = `${pct}%`;
    this.kids(bar, [fill]);
    const count = this.node(k("count"), "span", "progress-count");
    this.text(count, this.t("flows.progress", r.progress));
    const said = this.node(k("progress-sr"), "span", null, { "data-sr": "" });
    this.text(said, this.t("flows.progress.label", r.progress));

    let waiting: HTMLElement;
    if (r.asking > 0 && (r.state === "running" || r.state === "asking")) {
      waiting = this.node(k("waiting"), "span", "waiting");
      const m = this.node(k("waiting-mark"), "span", "waiting-mark", { "aria-hidden": "true" });
      paint(m, MARKS.asking, "asking");
      const n = this.node(k("waiting-n"), "span", null);
      this.text(n, String(r.asking));
      const sr = this.node(k("waiting-sr"), "span", null, { "data-sr": "" });
      this.text(sr, this.t("flows.waiting.count", { n: r.asking }));
      this.attr(n, "aria-hidden", "true");
      this.kids(waiting, [m, n, sr]);
    } else { waiting = this.node(k("no-wait"), "span", "none"); this.text(waiting, "–"); }
    const engine = this.node(k("engine"), "span", null);
    this.text(engine, engineTitle(r.engine, this.engines, lang));

    this.kids(b, [
      cell("state", mark, word), cell("run", title, r.title ? id : null), cell("started", started), cell("duration", took),
      cell("progress", bar, count, said), cell("waiting", waiting), cell("engine", engine),
    ]);
    this.kids(li, [b]);
    return li;
  }
}
