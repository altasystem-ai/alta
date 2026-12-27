// <alta-run-header>: the top of a run's page (docs/ui/COMPONENTS.md §20): where it is (Flows / the flow / the run),
// its title (or id) and state, one line of facts (when it started, how long, the run's choices, its engine, its id),
// "Open in <engine>" when the engine has its own page for it (the attempts and logs are there) and Cancel while it
// moves; under them its progress (steps done of all) and how many wait for someone; the error when it failed. It reads
// the run again every 2 s while it moves and every 10 s while it waits only for people, and says each read
// (`alta-run-update`): the page redraws its graph and its panel with `detail`.
//
//   el.source = flowsDemo(); run="rn-cours-incendie-0412"      or el.detail = RunDetail (and el.canWrite)
import {
  RUN_POLL, durationWords, flowKeyOf, fullDate, itemLabel, pollEvery, runDuration, stateWord, textIn,
  type FlowsEngine, type FlowsSource, type RunDetail,
} from "../../../ui-core/src/index";
import { AltaError } from "../../../ui-core/src/client";
import { AltaElement } from "../base";
import { MARKS, canWrite, engineTitle, paint } from "./flows-common";
import { errorWords } from "./flow-step";

export const RUN_HEADER_STATES = ["loading", "ready", "error"] as const;
type State = (typeof RUN_HEADER_STATES)[number];

export class AltaRunHeader extends AltaElement {
  static component = "run-header";
  static get observedAttributes() { return ["lang", "run"]; }
  private _source?: FlowsSource;
  private _detail?: RunDetail;
  private engines?: FlowsEngine[];
  private state: State = "loading";
  private loads = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private busy = false;
  private failed?: string;
  /** Whether the actions are shown (the server's `can.write`; read from the source when there is one). */
  canWrite = true;
  /** The moment the header is drawn at (tests fix it; default: now). */
  now?: number;

  get source(): FlowsSource | undefined { return this._source; }
  set source(s: FlowsSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** The run as last read: the page draws its graph and panel from it. */
  get detail(): RunDetail | undefined { return this._detail; }
  set detail(d: RunDetail | undefined) { this._detail = d; this.state = d ? "ready" : "loading"; this.requestRender(); }
  /** The engine's own page for this run (its attempts and logs), for the page to embed; none when it has no page. */
  get dashboard(): string | undefined { return this._detail?.dashboard; }

  attributeChangedCallback(name?: string, was?: string | null, is?: string | null) {
    if (name === "run" && was !== is && this.connected && this._source) { this._detail = undefined; void this.refresh(); }
    else this.requestRender();
  }
  /** Not on this machine (404), rather than a server that did not answer: nothing to try again. */
  private gone = false;
  async refresh() {
    const id = this.getAttribute("run");
    if (!this._source || !id) return;
    clearTimeout(this.timer);
    const n = ++this.loads;
    if (!this._detail) { this.state = "loading"; this.requestRender(); }
    try {
      const [d, w, idx] = await Promise.all([this._source.run(id), canWrite(this._source), this.engines ? null : this._source.index().catch(() => null)]);
      if (n !== this.loads) return;
      if (idx) this.engines = idx.engines;
      this._detail = d; this.canWrite = w; this.state = "ready";
      this.emit("alta-run-update", { run: d.summary });
      const every = pollEvery(d.run.state);
      if (every && this.connected) this.timer = setTimeout(() => void this.refresh(), every);
    } catch (e) {
      if (n !== this.loads) return;
      this.gone = (e as AltaError).status === 404;
      this.state = "error";
      // A run that moves is read again by itself once the server answers.
      if (!this.gone && this.connected && this._detail && pollEvery(this._detail.run.state)) this.timer = setTimeout(() => void this.refresh(), RUN_POLL.asking);
    }
    this.requestRender();
  }
  protected onConnect() { if (this._source && !this._detail) void this.refresh(); }
  protected onDisconnect() { clearTimeout(this.timer); }

  private async cancel() {
    const d = this._detail;
    if (!this._source || !d || this.busy) return;
    this.busy = true; this.failed = undefined; this.requestRender();
    try {
      await this._source.cancel(d.run.id);
      await this.refresh();
    } catch (e) {
      this.failed = (e as AltaError).code ?? "error";
    }
    this.busy = false; this.requestRender();
  }

  protected render() {
    this.setState(this.state);
    const lang = this.langOf;
    const d = this._detail;
    const now = this.now ?? Date.now();
    this.data("run-state", d?.run.state ?? null);
    this.data("readonly", !this.canWrite);

    const crumbs = this.node("crumbs", "nav", "crumbs");
    this.attr(crumbs, "aria-label", this.t("flows.title"));
    const home = this.button("home", "crumb", () => this.emit("alta-flows-home", {}));
    this.data("variant", "link", home);
    this.text(home, this.t("flows.title"));
    const sep1 = this.node("sep1", "span", "crumb-sep", { "aria-hidden": "true" });
    const sep2 = this.node("sep2", "span", "crumb-sep", { "aria-hidden": "true" });
    this.text(sep1, "/"); this.text(sep2, "/");
    // A button's click is wired once, at its first render (maybe before the run is read): it reads the run when clicked.
    const flow = this.button("flow", "crumb", () => { const now = this._detail; if (now) this.emit("alta-flow-open", { flow: flowKeyOf(now.flow.id, now.summary.space) }); });
    this.data("variant", "link", flow);
    this.text(flow, d ? textIn(d.flow.title, lang) : "");
    const here = this.node("here", "span", "crumb-here", { "aria-current": "page" });
    this.text(here, d ? d.run.title ?? d.run.id : this.getAttribute("run") ?? "");
    this.kids(crumbs, [home, sep1, d ? flow : null, d ? sep2 : null, here]);

    if (this.state === "error" || !d) {
      const list: (HTMLElement | null)[] = [crumbs];
      if (this.state === "error") {
        const p = this.node("error", "p", "error", { role: "alert" }); this.text(p, this.t(this.gone ? "flows.run.missing" : "flows.error"));
        const retry = this.button("retry", "retry", () => void this.refresh());
        this.data("variant", "quiet", retry); this.text(retry, this.t("flows.retry"));
        list.push(p, this.gone ? null : retry);
      } else { const p = this.node("loading", "p", "loading", { role: "status" }); this.text(p, this.t("flows.loading")); list.push(p); }
      this.root(list);
      return;
    }
    const run = d.run;
    const top = this.node("top", "div", "top");
    const words = this.node("words", "div", "words");
    const title = this.node("title", "h1", "title");
    const name = this.node("name", "span", null);
    this.text(name, run.title ?? run.id);
    const chip = this.node("state", "span", "state");
    this.data("state", run.state, chip);
    const mark = this.node("mark", "span", "mark", { "aria-hidden": "true" });
    this.data("state", run.state, mark);
    paint(mark, MARKS[run.state], run.state);
    const word = this.node("state-word", "span", null);
    this.text(word, stateWord(run.state, lang, "run"));
    this.kids(chip, [mark, word]);
    this.kids(title, [name, chip]);

    // One line of facts: started, how long, the choices, the engine, the id.
    const facts = this.node("facts", "p", "facts");
    const started = this.node("started", "span", null);
    this.text(started, startedWords(this, run.startedAt, now, lang));
    this.attr(started, "title", fullDate(run.startedAt, lang));
    const choices = Object.entries(run.inputs).filter(([k]) => ["choice", "choices"].includes(d.flow.inputs[k]?.kind))
      .map(([k, v]) => (Array.isArray(v) ? v : [v]).map(x => itemLabel(d.flow, { each: k }, x, lang)).join(", "));
    const id = this.node("id", "code", "run-id");
    this.text(id, run.id);
    const bits = [started.textContent, durationWords(runDuration(run, now), lang), ...choices, run.engine ? this.t("flows.engine", { engine: engineTitle(run.engine, this.engines, lang) }) : ""].filter(Boolean);
    const rest = this.node("facts-rest", "span", null);
    // A "·" only between two facts: none after the last.
    this.text(rest, ["", ...bits.slice(1), ...(run.title ? [""] : [])].join(" · "));
    this.kids(facts, [started, rest, run.title ? id : null]);
    this.kids(words, [title, facts]);

    const acts = this.node("acts", "div", "acts");
    let open: HTMLAnchorElement | null = null;
    if (d.dashboard) {
      open = this.node("open", "a", "open-engine");
      this.data("variant", "quiet", open);
      this.attr(open, "href", d.dashboard);
      this.attr(open, "target", "_blank");
      this.attr(open, "rel", "noopener noreferrer");
      this.text(open, this.t("flows.openEngine", { engine: engineTitle(run.engine, this.engines, lang) }));
    }
    const moving = run.state === "running" || run.state === "asking";
    const cancel = this.button("cancel", "cancel", () => void this.cancel());
    this.data("variant", "quiet", cancel);
    this.text(cancel, this.busy ? this.t("flows.cancelling") : this.t("flows.cancel"));
    this.attr(cancel, "aria-busy", this.busy ? "true" : null);
    this.kids(acts, [open, moving && this.canWrite ? cancel : null]);
    this.kids(top, [words, acts]);

    // Progress and who is waited for.
    const meta = this.node("meta", "div", "meta");
    const progress = this.node("progress", "span", "progress");
    this.text(progress, this.t("flows.progress.label", d.summary.progress));
    let waiting: HTMLElement | null = null;
    if (d.summary.asking > 0) {
      waiting = this.node("waiting", "span", "waiting");
      const m = this.node("waiting-mark", "span", "waiting-mark", { "aria-hidden": "true" });
      paint(m, MARKS.asking, "asking");
      const w = this.node("waiting-word", "span", null);
      this.text(w, this.t("flows.waiting.count", { n: d.summary.asking }));
      this.kids(waiting, [m, w]);
    }
    this.kids(meta, [progress, waiting]);

    // The error: "Stopped at <step> (<item>): <why>".
    let error: HTMLElement | null = null;
    if (run.error) {
      error = this.node("run-error", "p", "run-error", { role: "note" });
      const [key, ...why] = run.error.split(": ");
      const r = run.steps[key];
      const s = r ? d.flow.steps.find(x => x.id === r.step) : undefined;
      const at = s ? [textIn(s.title, lang), r!.item !== undefined ? itemLabel(d.flow, s, r!.item, lang, run.lists) : ""].filter(Boolean).join(" · ") : key;
      this.text(error, this.t("flows.run.error", { error: s ? `${at}: ${errorWords(this, why.join(": "))}` : run.error }));
    }
    let failed: HTMLElement | null = null;
    if (this.failed) { failed = this.node("failed", "p", "error", { role: "alert" }); this.text(failed, this.t("flows.cancelFailed", { why: this.failed })); }
    this.root([crumbs, top, meta, error, failed]);
  }
}

/** "Started today at 09:12", "Started 7 Dec at 14:30". */
function startedWords(el: AltaElement, iso: string, now: number, lang: string): string {
  const d = new Date(iso);
  if (isNaN(+d)) return iso;
  const time = d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date(now)) - day(d)) / 86_400_000);
  if (diff === 0) return el.t("flows.started.today", { time });
  if (diff === 1) return el.t("flows.started.yesterday", { time });
  return el.t("flows.started.date", { date: d.toLocaleDateString(lang, { day: "numeric", month: "short" }), time });
}
