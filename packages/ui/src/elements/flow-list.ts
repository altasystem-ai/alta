// <alta-flow-list>: the flows on this machine (docs/ui/COMPONENTS.md §20). Above the list, when any, "Waiting for an
// answer": every step of every run that waits for a person (its title and item, the run, what is asked, since when),
// each opening that run on that step. Then one row per flow: its title and summary, "16 steps · 7 agents, 5 scripts,
// 4 people", its last run (state and when), its runs now (running, waiting for someone, failed) and Start. Under it,
// how to add a flow. It runs nothing: a click is an event for the page.
//
//   el.source = flowsDemo()        or flowsSource({ token }), or flowsLiveOrDemo(…)
//   heading="Flows"                the title (default "Flows"); `noheading` leaves the title and lead out
import {
  flowKeyOf, stateWord, stepsWords, textIn, whenWords, durationWords, itemLabel,
  type FlowDetail, type FlowsIndex, type FlowsSource, type FlowSummary, type AskingRow,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { MARKS, paint } from "./flows-common";

export const FLOW_LIST_STATES = ["loading", "ready", "empty", "error"] as const;
type State = (typeof FLOW_LIST_STATES)[number];

export class AltaFlowList extends AltaElement {
  static component = "flow-list";
  static get observedAttributes() { return ["lang", "heading", "noheading"]; }
  private _source?: FlowsSource;
  private _index?: FlowsIndex;
  private details = new Map<string, FlowDetail>();
  private state: State = "loading";
  private loads = 0;
  /** The moment the list is drawn at (tests fix it; default: now). */
  now?: number;
  private _spaces: Record<string, string> = {};
  /** The titles of the workspaces, by id: a flow of a workspace says which one (the same flow may be in two). */
  get spaces(): Record<string, string> { return this._spaces; }
  set spaces(s: Record<string, string> | undefined) { this._spaces = s ?? {}; this.requestRender(); }

  get source(): FlowsSource | undefined { return this._source; }
  set source(s: FlowsSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** What the list shows (read from the source, or given by the page). */
  get index(): FlowsIndex | undefined { return this._index; }
  set index(i: FlowsIndex | undefined) { this._index = i; this.state = !i ? "loading" : i.flows.length ? "ready" : "empty"; this.requestRender(); }

  async refresh() {
    if (!this._source) return;
    const n = ++this.loads;
    if (!this._index) { this.state = "loading"; this.requestRender(); }
    try {
      const i = await this._source.index();
      if (n !== this.loads) return;
      this._index = i;
      this.state = i.flows.length ? "ready" : "empty";
      this.requestRender();
      // The item of a waiting step is said by its choice's label ("Flemish"): read from its flow.
      for (const id of new Set(i.asking.map(a => flowKeyOf(a.flow, a.space)))) {
        if (this.details.has(id)) continue;
        this._source.flow(id).then(d => { this.details.set(id, d); this.requestRender(); }, () => {});
      }
    } catch {
      if (n !== this.loads) return;
      this.state = "error";
      this.requestRender();
    }
  }
  protected onConnect() { if (this._source && !this._index) void this.refresh(); }

  protected render() {
    this.setState(this.state);
    const lang = this.langOf;
    const i = this._index;
    this.data("readonly", !!i && !i.can.write);
    const head = this.hasAttribute("noheading") ? [] : [
      this.node("title", "h1", "title"), this.node("lead", "p", "lead"),
    ];
    if (head.length) { this.text(head[0], this.getAttribute("heading") ?? this.t("flows.title")); this.text(head[1], this.t("flows.lead")); }

    const notes: HTMLElement[] = [];
    if (i?.demo) { const p = this.node("demo", "p", "note", { role: "note" }); this.data("note", "demo", p); this.text(p, this.t("flows.demo")); notes.push(p); }
    if (i && !i.can.write) { const p = this.node("readonly", "p", "note", { role: "note" }); this.data("note", "readonly", p); this.text(p, this.t("flows.readonly")); notes.push(p); }

    let body: (HTMLElement | null)[] = [];
    const keep = new Set<string>();
    if (this.state === "loading") {
      const p = this.node("loading", "p", "loading", { role: "status" }); this.text(p, this.t("flows.loading")); body = [p];
    } else if (this.state === "error") {
      const p = this.node("error", "p", "error", { role: "alert" }); this.text(p, this.t("flows.error"));
      const retry = this.button("retry", "retry", () => void this.refresh());
      this.data("variant", "quiet", retry); this.text(retry, this.t("flows.retry"));
      body = [p, retry];
    } else if (i) {
      body = [this.asking(i, lang, keep), i.flows.length ? this.table(i, lang, keep) : this.emptyNote()];
    }
    this.forget("a:", keep); this.forget("f:", keep);
    const add = this.node("add", "p", "add");
    const cmd = this.node("add-command", "code", "add-command");
    this.text(cmd, this.t("flows.add.command"));
    const addWords = this.node("add-words", "span", null);
    this.text(addWords, `${this.t("flows.add")} `);
    this.kids(add, [addWords, cmd]);
    this.root([...head, ...notes, ...body, this.state === "ready" || this.state === "empty" ? add : null]);
  }

  private emptyNote(): HTMLElement {
    const p = this.node("empty", "p", "empty"); this.text(p, this.t("flows.empty")); return p;
  }

  /** "Waiting for an answer": one row per step waiting for a person, the oldest first. */
  private asking(i: FlowsIndex, lang: string, keep: Set<string>): HTMLElement | null {
    if (!i.asking.length) return null;
    const sec = this.node("asking", "section", "asking");
    const h = this.node("asking-title", "h2", "asking-title");
    this.attr(h, "id", `${this.uid}-asking`);
    this.attr(sec, "aria-labelledby", `${this.uid}-asking`);
    const word = this.node("asking-word", "span", null);
    this.text(word, this.t("flows.asking.title"));
    const count = this.node("asking-count", "span", "asking-count");
    this.text(count, String(i.asking.length));
    this.kids(h, [word, count]);
    const ul = this.node("asking-rows", "ul", "asking-rows");
    this.kids(ul, i.asking.map(a => this.askingRow(a, lang, keep)));
    this.kids(sec, [h, ul]);
    return sec;
  }
  private askingRow(a: AskingRow, lang: string, keep: Set<string>): HTMLElement {
    const k = (p: string) => { const key = `a:${p}:${a.run}:${a.key}`; keep.add(key); return key; };
    const li = this.node(k("li"), "li", "asking-item");
    const b = this.button(k("b"), "asking-row", () => this.emit("alta-run-open", { run: a.run, key: a.key, flow: flowKeyOf(a.flow, a.space) }));
    this.data("run", a.run, b); this.data("key", a.key, b);
    const icon = this.node(k("icon"), "span", "asking-mark", { "aria-hidden": "true" });
    paint(icon, MARKS.asking, "asking");
    const title = this.node(k("title"), "span", "asking-step");
    const d = this.details.get(flowKeyOf(a.flow, a.space));
    const step = d?.flow.steps.find(s => s.id === a.step);
    const item = a.item !== undefined ? (step ? itemLabel(d!.flow, step, a.item, lang) : a.item) : "";
    this.text(title, [textIn(a.title, lang), item].filter(Boolean).join(" · "));
    const run = this.node(k("run"), "span", "asking-run");
    this.text(run, a.runTitle ?? a.run);
    const ask = this.node(k("ask"), "span", "asking-ask");
    this.text(ask, [this.t(`flows.ask.${a.ask}`), a.to ? textIn(a.to, lang) : ""].filter(Boolean).join(" · "));
    const since = this.node(k("since"), "span", "asking-since");
    this.text(since, this.t("flows.since", { d: durationWords((this.now ?? Date.now()) - Date.parse(a.since), lang) }));
    const act = this.node(k("act"), "span", "asking-answer", { "aria-hidden": "true" });
    this.text(act, this.t("flows.answer"));
    this.kids(b, [icon, title, run, ask, since, this._index?.can.write ? act : null]);
    this.kids(li, [b]);
    return li;
  }

  /** The flows: a header row, then one row each. */
  private table(i: FlowsIndex, lang: string, keep: Set<string>): HTMLElement {
    const sec = this.node("flows", "section", "flows");
    this.attr(sec, "aria-label", this.t("flows.title"));
    const head = this.node("columns", "div", "columns", { "aria-hidden": "true" });
    const cols = (["flow", "steps", "last", "runs"] as const).map(c => {
      const n = this.node(`col:${c}`, "span", "column"); this.text(n, this.t(`flows.col.${c}`)); return n;
    });
    this.kids(head, cols);
    const ul = this.node("rows", "ul", "rows");
    this.kids(ul, i.flows.map(f => this.row(f, i, lang, keep)));
    this.kids(sec, [head, ul]);
    return sec;
  }
  private row(f: FlowSummary, i: FlowsIndex, lang: string, keep: Set<string>): HTMLElement {
    // A flow of a space is named by its key in the routes (`<space>--<id>`, alta-flow-0.1 §12): two spaces may hold the same id.
    const id = f.key ?? f.id;
    const k = (p: string) => { const key = `f:${p}:${id}`; keep.add(key); return key; };
    const li = this.node(k("li"), "li", "row-item");
    this.data("flow", id, li);
    const open = this.button(k("open"), "row", () => this.emit("alta-flow-open", { flow: id }));
    this.data("flow", id, open);
    const name = this.node(k("name"), "span", "row-name");
    const title = this.node(k("title"), "span", "row-title");
    this.text(title, textIn(f.title, lang));
    const summary = this.node(k("summary"), "span", "row-summary");
    this.text(summary, textIn(f.summary, lang));
    // A flow of a workspace other than this machine's own: which workspace, by its title (its id when unknown).
    const where = f.space && f.space !== "default" ? this.node(k("space"), "span", "row-space") : null;
    if (where) this.text(where, this.t("flows.row.space", { space: this._spaces[f.space!] ?? f.space! }));
    this.kids(name, [title, where, f.summary ? summary : null]);
    const steps = this.node(k("steps"), "span", "row-steps");
    this.text(steps, stepsWords(f, lang));
    const last = this.node(k("last"), "span", "row-last");
    if (f.last) {
      const top = this.node(k("last-top"), "span", "row-last-state");
      const mark = this.node(k("last-mark"), "span", "mark", { "aria-hidden": "true" });
      this.data("state", f.last.state, mark);
      paint(mark, MARKS[f.last.state], f.last.state);
      const w = this.node(k("last-word"), "span", null);
      this.text(w, stateWord(f.last.state, lang, "run"));
      this.kids(top, [mark, w]);
      const when = this.node(k("last-when"), "span", "row-last-when");
      this.text(when, [f.last.title ?? f.last.id, whenWords(f.last.startedAt, this.now ?? Date.now(), lang).toLowerCase()].join(" · "));
      this.kids(last, [top, when]);
    } else {
      const none = this.node(k("last-none"), "span", "row-last-when"); this.text(none, this.t("flows.runs.none"));
      this.kids(last, [none]);
    }
    const runs = this.node(k("runs"), "span", "row-runs");
    const r = f.runs;
    const said = [r.running && this.t("flows.runs.running", { n: r.running }), r.asking && this.t("flows.runs.asking", { n: r.asking }), r.failed && this.t("flows.runs.failed", { n: r.failed })].filter(Boolean);
    this.text(runs, said.length ? said.join(" · ") : r.total ? this.t("flows.runs.idle") : this.t("flows.runs.none"));
    this.kids(open, [name, steps, last, runs]);
    const start = this.button(k("start"), "start", () => this.emit("alta-flow-start", { flow: id }));
    this.data("variant", "quiet", start);
    this.text(start, this.t("flows.start"));
    this.attr(start, "aria-label", `${this.t("flows.start")} · ${textIn(f.title, lang)}`);
    // A flow with problems cannot start; the scripts to approve are approved from the start form.
    this.attr(start, "disabled", f.problems.length > 0);
    this.kids(li, [open, i.can.write ? start : null]);
    return li;
  }
}
