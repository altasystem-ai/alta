// <alta-flow-header>: the top of a flow's page (docs/ui/COMPONENTS.md §20): where it is (Flows / the flow), its
// title and version, its summary, Start on the right; under it, when it has some, why it cannot start (its problems)
// or the scripts to approve before the next run, with "Read and approve" (the start form shows each file and the
// approval). The page puts its own tabs under it (the runs, the graph).
//
//   el.source = flowsDemo(); flow="course-localization"        or el.detail = FlowDetail (and el.canWrite)
import type { AltaError } from "../../../ui-core/src/client";
import { flowKeyIn, textIn, type FlowDetail, type FlowsSource } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { canWrite } from "./flows-common";

export const FLOW_HEADER_STATES = ["loading", "ready", "error"] as const;
type State = (typeof FLOW_HEADER_STATES)[number];

export class AltaFlowHeader extends AltaElement {
  static component = "flow-header";
  static get observedAttributes() { return ["lang", "flow"]; }
  private _source?: FlowsSource;
  private _detail?: FlowDetail;
  private state: State = "loading";
  private loads = 0;
  /** Whether the actions are shown (the server's `can.write`; read from the source when there is one). */
  canWrite = true;

  get source(): FlowsSource | undefined { return this._source; }
  set source(s: FlowsSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  get detail(): FlowDetail | undefined { return this._detail; }
  set detail(d: FlowDetail | undefined) { this._detail = d; this.state = d ? "ready" : "loading"; this.requestRender(); }

  attributeChangedCallback(name?: string, was?: string | null, is?: string | null) {
    if (name === "flow" && was !== is && this.connected && this._source) void this.refresh();
    else this.requestRender();
  }
  /** Not on this machine (404), rather than a server that did not answer: nothing to try again. */
  private gone = false;
  async refresh() {
    const id = this.getAttribute("flow");
    if (!this._source || !id) return;
    const n = ++this.loads;
    try {
      const [d, w] = await Promise.all([this._source.flow(id), canWrite(this._source)]);
      if (n !== this.loads) return;
      this._detail = d; this.canWrite = w; this.state = "ready";
    } catch (e) {
      if (n !== this.loads) return;
      this.gone = (e as AltaError).status === 404;
      this.state = "error";
    }
    this.requestRender();
  }
  protected onConnect() { if (this._source && !this._detail) void this.refresh(); }

  protected render() {
    this.setState(this.state);
    const lang = this.langOf;
    const d = this._detail;
    const flowId = (d && flowKeyIn(d)) ?? this.getAttribute("flow") ?? "";
    this.data("readonly", !this.canWrite);

    const crumbs = this.node("crumbs", "nav", "crumbs");
    this.attr(crumbs, "aria-label", this.t("flows.title"));
    const home = this.button("home", "crumb", () => this.emit("alta-flows-home", {}));
    this.data("variant", "link", home);
    this.text(home, this.t("flows.title"));
    const sep = this.node("sep", "span", "crumb-sep", { "aria-hidden": "true" });
    this.text(sep, "/");
    const here = this.node("here", "span", "crumb-here", { "aria-current": "page" });
    this.text(here, d ? textIn(d.flow.title, lang) : flowId);
    this.kids(crumbs, [home, sep, here]);

    if (this.state === "error") {
      const p = this.node("error", "p", "error", { role: "alert" }); this.text(p, this.t(this.gone ? "flows.missing" : "flows.error"));
      const retry = this.button("retry", "retry", () => void this.refresh());
      this.data("variant", "quiet", retry); this.text(retry, this.t("flows.retry"));
      this.root([crumbs, p, this.gone ? null : retry]);
      return;
    }
    const top = this.node("top", "div", "top");
    const words = this.node("words", "div", "words");
    const title = this.node("title", "h1", "title");
    const name = this.node("name", "span", null);
    this.text(name, d ? textIn(d.flow.title, lang) : "");
    const version = this.node("version", "span", "version");
    this.text(version, d ? this.t("flows.version", { version: d.flow.version }) : "");
    this.kids(title, [name, d ? version : null]);
    const summary = this.node("summary", "p", "summary");
    this.text(summary, d ? textIn(d.flow.summary, lang) : "");
    this.kids(words, [title, d?.flow.summary ? summary : null]);
    // The clicks read the flow when clicked: a button is wired once, at its first render (maybe before the flow is read).
    const flowNow = () => (this._detail && flowKeyIn(this._detail)) ?? this.getAttribute("flow") ?? "";
    const start = this.button("start", "action", () => this.emit("alta-flow-start", { flow: flowNow() }));
    this.text(start, this.t("flows.startRun"));
    this.attr(start, "disabled", !d || d.problems.length > 0);
    this.kids(top, [words, this.canWrite ? start : null]);

    // Why it cannot start, or what to approve first.
    let notice: HTMLElement | null = null;
    if (d && d.problems.length) {
      notice = this.node("problems", "div", "problems", { role: "note" });
      const lead = this.node("problems-lead", "p", "notice-lead");
      this.text(lead, this.t("flows.problems"));
      const ul = this.node("problem-list", "ul", "problem-list");
      const keep = new Set<string>();
      this.kids(ul, d.problems.map((p, i) => { const key = `p:${i}`; keep.add(key); const li = this.node(key, "li", "problem"); this.text(li, p); return li; }));
      this.forget("p:", keep);
      this.kids(notice, [lead, ul]);
    } else if (d && d.unapproved.length) {
      notice = this.node("unapproved", "div", "unapproved", { role: "note" });
      const lead = this.node("unapproved-lead", "p", "notice-lead");
      this.text(lead, d.unapproved.length === 1 ? this.t("flows.unapproved.one") : this.t("flows.unapproved", { n: d.unapproved.length }));
      const read = this.button("approve", "approve", () => this.emit("alta-flow-start", { flow: flowNow(), approve: true }));
      this.data("variant", "link", read);
      this.text(read, this.t("flows.approveRead"));
      this.kids(notice, [lead, this.canWrite ? read : null]);
    }
    this.root([crumbs, top, notice]);
  }
}
