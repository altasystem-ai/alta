// <alta-flow-step>: one step of a flow, as a panel the page places (on the right of its graph, docs/ui/COMPONENTS.md
// §20). Without a run: who does it, what it reads and writes, after which steps, when, its retry, time limit and
// loop back, its service and tools; then its code (the script) or its brief, read only, with line numbers, and
// whether it is approved. The start node (`step="@start"`) shows what is given at start. With a run: one tab per item
// for a step with `each`; the instance as alta.run/0.1 has it (state, round, failed tries, started, ended, verdict,
// note, error), the comments it received, the files it wrote (a click shows one), and, while it waits for a person,
// the answer form (review: yes / no with a comment for a no; text; files: sent to the machine first). Each attempt
// and its log are on the engine's page (`dashboard`), not here. The step's facts and code fold under the run's.
//
//   el.source = flowsDemo(); flow="course-localization"; step="avatar"                (a flow's step)
//   el.source = …; run="rn-cours-incendie-0412"; step="avatar"; item="en"            (in a run)
//   or the page gives el.detail (FlowDetail) / el.runDetail (RunDetail) it already read
import {
  START_NODE, byWord, durationWords, fullDate, instancesOf, itemLabel, eachWords, pollEvery, shownState, stateWord, textIn, triesAllowed, whoWords,
  type FileView, type Flow, type FlowDetail, type FlowStepView, type FlowsSource, type RunDetail, type FlowStepRun, type FlowRunState, type PickView,
} from "../../../ui-core/src/index";
import { AltaError } from "../../../ui-core/src/client";
import { durationMs } from "../../../../core/flows/flow";
import { AltaElement } from "../base";
import { MARKS, canWrite, fillCode, paint, sizeWords } from "./flows-common";

export const FLOW_STEP_STATES = ["closed", "loading", "ready", "error"] as const;
type State = (typeof FLOW_STEP_STATES)[number];
type Fact = [key: string, label: string, value: string | Node];

export class AltaFlowStep extends AltaElement {
  static component = "flow-step";
  static get observedAttributes() { return ["lang", "flow", "step", "run", "item"]; }
  private _source?: FlowsSource;
  private _detail?: FlowDetail;
  private _run?: RunDetail;
  private given = false;
  private state: State = "closed";
  private loads = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private files = new Map<string, FileView | "loading" | "error">();
  private preview?: string;
  private showStep = false;
  private keyed = false;
  private answer: { decision?: "yes" | "no"; busy?: string; error?: string; sent?: boolean; tried?: boolean; picked?: Set<string> } = {};
  /** What the pick instances shown offer, by `<run>:<key>:<attempt>`: asked again, a step may offer something else. */
  private offers = new Map<string, PickView | "loading" | "error">();
  /** Whether the actions are shown (the server's `can.write`; read from the source when there is one). */
  canWrite = true;

  get source(): FlowsSource | undefined { return this._source; }
  set source(s: FlowsSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** The flow, as GET /api/flows/<id> answers (its approval included). */
  get detail(): FlowDetail | undefined { return this._detail; }
  set detail(d: FlowDetail | undefined) { this._detail = d; this.requestRender(); }
  /** The run, as GET /api/flows/runs/<id> answers: given by the page (it polls), or read here. */
  get runDetail(): RunDetail | undefined { return this._run; }
  set runDetail(r: RunDetail | undefined) { this._run = r; this.given = !!r; this.requestRender(); }

  attributeChangedCallback(name?: string, was?: string | null, is?: string | null) {
    if (was === is) return;
    if (name === "step" || name === "item") { this.answer = {}; this.preview = undefined; }
    if ((name === "flow" || name === "run") && this.connected && this._source) void this.refresh();
    this.requestRender();
  }
  protected onConnect() {
    if (!this.keyed) {
      this.keyed = true;
      this.addEventListener("keydown", e => { if (e.key === "Escape" && this.getAttribute("step")) { e.preventDefault(); this.close(); } });
    }
    if (this._source) void this.refresh();
  }
  protected onDisconnect() { clearTimeout(this.timer); }
  /** Closes the panel (`alta-flow-step-close`). */
  close() { this.removeAttribute("step"); this.emit("alta-flow-step-close", {}); }

  async refresh() {
    const src = this._source;
    if (!src) return;
    clearTimeout(this.timer);
    const n = ++this.loads;
    const runId = this.getAttribute("run"), flowId = this.getAttribute("flow");
    try {
      const w = await canWrite(src);
      if (runId && !this.given) {
        const r = await src.run(runId);
        if (n !== this.loads) return;
        this._run = r;
        const every = pollEvery(r.run.state);
        if (every && this.connected) this.timer = setTimeout(() => void this.refresh(), every);
      }
      const id = flowId ?? this._run?.flow.id;
      if (id && this._detail?.flow.id !== id) {
        const d = await src.flow(id).catch(() => undefined);
        if (n !== this.loads) return;
        this._detail = d;
      }
      this.canWrite = w;
      if (this.state === "error") this.state = "loading";
    } catch {
      if (n !== this.loads) return;
      this.state = "error";
    }
    this.requestRender();
  }

  /** The flow this panel shows: the run's own copy, else the flow's. */
  private flowOf(): Flow | undefined { return this._run?.flow ?? this._detail?.flow; }

  private file(kind: "flow" | "run", owner: string, path: string): FileView | "loading" | "error" {
    const key = `${kind}:${owner}:${path}`;
    const had = this.files.get(key);
    if (had) return had;
    this.files.set(key, "loading");
    const src = this._source;
    if (!src) { this.files.set(key, "error"); return "error"; }
    (kind === "flow" ? src.flowFile(owner, path) : src.runFile(owner, path))
      .then(f => this.files.set(key, f), () => this.files.set(key, "error"))
      .finally(() => this.requestRender());
    return "loading";
  }

  protected render() {
    const stepId = this.getAttribute("step");
    const flow = this.flowOf();
    const lang = this.langOf;
    const st: State = !stepId ? "closed" : this.state === "error" ? "error" : !flow ? "loading" : "ready";
    this.setState(st);
    this.hidden = st === "closed";
    this.attr(this, "role", "complementary");
    if (st === "closed") { this.root([]); return; }

    const head = this.node("head", "div", "head");
    const eyebrow = this.node("eyebrow", "p", "eyebrow");
    this.attr(eyebrow, "data-eyebrow", "");
    const title = this.node("title", "h2", "title", { tabindex: "-1" });
    this.attr(this, "aria-labelledby", `${this.uid}-title`);
    this.attr(title, "id", `${this.uid}-title`);
    const close = this.button("close", "close", () => this.close());
    this.attr(close, "aria-label", this.t("flows.close"));
    this.text(close, "×");

    if (st !== "ready" || !flow) {
      this.text(eyebrow, this.t("flows.step.eyebrow"));
      this.text(title, "");
      this.kids(head, [eyebrow, close, title]);
      const p = st === "error" ? this.node("error", "p", "error", { role: "alert" }) : this.node("loading", "p", "loading", { role: "status" });
      this.text(p, st === "error" ? this.t("flows.error") : this.t("flows.loading"));
      this.root([head, p]);
      return;
    }

    if (stepId === START_NODE) {
      this.text(eyebrow, this.t("flows.step.eyebrow"));
      this.text(title, byWord("start", lang));
      this.kids(head, [eyebrow, close, title]);
      this.root([head, this.inputs(flow, lang)]);
      return;
    }
    const step = flow.steps.find(s => s.id === stepId) as FlowStepView | undefined;
    if (!step) { this.text(title, stepId ?? ""); this.kids(head, [eyebrow, close, title]); this.root([head]); return; }
    const service = flow.services?.find(s => s.id === step.service);
    this.text(eyebrow, [this.t("flows.step.eyebrow"), byWord(step.by, lang), service ? textIn(service.title, lang).split(" (")[0] : ""].filter(Boolean).join(" · "));
    this.text(title, textIn(step.title, lang));
    this.kids(head, [eyebrow, close, title]);

    const run = this._run;
    if (!run) { this.root([head, this.facts(flow, step, lang), this.code(flow, step, lang)]); return; }

    // In a run: the item tabs, the instance, the comments, the answer, the files, then the step folded.
    const list = instancesOf(run.run, step);
    const want = this.getAttribute("item");
    const inst = list.find(i => i.item === want) ?? list.find(i => i.run.state === "asking" || i.run.state === "running" || i.run.state === "failed") ?? list[0];
    const tabs = step.each && list.length ? this.tabs(flow, step, list.map(i => ({ item: i.item ?? "", r: i.run })), inst?.item, run.run.state, lang, run.run.lists) : null;
    const toggle = this.button("step-toggle", "step-toggle", () => { this.showStep = !this.showStep; this.requestRender(); });
    this.data("variant", "link", toggle);
    this.attr(toggle, "aria-expanded", this.showStep ? "true" : "false");
    this.text(toggle, this.t("flows.stepAndCode"));
    this.root([
      head, tabs,
      inst ? this.instance(flow, step, inst.key, inst.run, run.run.state, lang) : null,
      inst ? this.comments(inst.run, flow, lang, run.run.lists) : null,
      inst && shownState(inst.run.state, run.run.state) === "asking" && this.canWrite ? this.form(step, inst.key, run, lang) : this.answer.sent ? this.sentLine() : null,
      inst ? this.filesOf("read", step.reads ?? [], step, inst.item, run, lang) : null,
      inst ? this.filesOf("written", step.writes ?? [], step, inst.item, run, lang) : null,
      this.engineNote(run),
      toggle,
      this.showStep ? this.facts(flow, step, lang) : null,
      this.showStep ? this.code(flow, step, lang) : null,
    ]);
  }

  // ------------------------------------------------------------------ the step

  private facts(flow: Flow, step: FlowStepView, lang: string): HTMLElement {
    const title = (id: string) => textIn(flow.steps.find(s => s.id === id)?.title, lang) || id;
    const input = (id: string) => textIn(flow.inputs[id]?.label, lang) || id;
    const service = flow.services?.find(s => s.id === step.service);
    const retry = step.retry && step.retry.times > 0 ? (() => {
      const wait = durationMs(step.retry!.wait);
      const n = step.retry!.times;
      return wait ? this.t(n === 1 ? "flows.retry.one" : "flows.retry.many", { n, wait: durationWords(wait, lang) }) : this.t(n === 1 ? "flows.retry.oneNow" : "flows.retry.manyNow", { n });
    })() : "";
    const rows: Fact[] = [
      ["by", this.t("flows.fact.by"), whoWords(step, lang)],
      ...(step.ask ? [["ask", this.t("flows.fact.ask"), this.t(`flows.ask.${step.ask}`)] as Fact] : []),
      ...(step.each ? [["each", this.t("flows.fact.each"), this.t("flows.fact.eachValue", { input: eachWords(flow, step.each, lang) })] as Fact] : []),
      ...(step.after?.length ? [["after", this.t("flows.fact.after"), step.after.map(title).join(", ")] as Fact] : []),
      ...(step.when ? [["when", this.t("flows.fact.when"), this.t(`flows.when.${step.when.is}`, { input: input(step.when.input) })] as Fact] : []),
      ...(step.reads?.length ? [["reads", this.t("flows.fact.reads"), step.reads.join(", ")] as Fact] : []),
      ...(step.writes?.length ? [["writes", this.t("flows.fact.writes"), step.writes.join(", ")] as Fact] : []),
      ...(retry ? [["retry", this.t("flows.fact.retry"), retry] as Fact] : []),
      ...(step.timeout ? [["timeout", this.t("flows.fact.timeout"), durationWords(durationMs(step.timeout) ?? 0, lang)] as Fact] : []),
      ...(step.verdict ? [["verdict", this.t("flows.fact.verdict"), this.t("flows.verdict.value", { step: title(step.verdict.back), max: step.verdict.max ?? 3 })] as Fact] : []),
      ...(service ? [["service", this.t("flows.fact.service"), `${textIn(service.title, lang)} · ${service.hosts.join(", ")}`] as Fact] : []),
      ...(step.tools?.length ? [["tools", this.t("flows.fact.tools"), step.tools.join(", ")] as Fact] : []),
      ...(step.spends && step.spends !== "none" ? [["spends", this.t("flows.fact.spends"), this.t(`flows.spends.${step.spends}`)] as Fact] : []),
    ];
    return this.dl("facts", rows);
  }

  private dl(key: string, rows: Fact[]): HTMLElement {
    const dl = this.node(key, "dl", "facts");
    this.data("facts", key, dl);
    const keep = new Set<string>();
    const kids: HTMLElement[] = [];
    for (const [k, label, value] of rows) {
      const dk = `${key}:dt:${k}`, vk = `${key}:dd:${k}`;
      keep.add(dk); keep.add(vk);
      const dt = this.node(dk, "dt", "fact-label");
      this.text(dt, label);
      const dd = this.node(vk, "dd", "fact-value");
      this.data("fact", k, dd);
      if (typeof value === "string") this.text(dd, value); else this.kids(dd, [value]);
      kids.push(dt, dd);
    }
    this.forget(`${key}:`, keep);
    this.kids(dl, kids);
    return dl;
  }

  /** The script or the brief, read only, with its approval. */
  private code(flow: Flow, step: FlowStepView, lang: string): HTMLElement | null {
    const path = step.run ?? step.brief;
    if (!path) return null;
    const sec = this.node("code", "section", "code");
    const head = this.node("code-head", "p", "code-head");
    const label = this.node("code-label", "span", "code-label");
    this.text(label, step.run ? this.t("flows.code") : this.t("flows.brief"));
    const p = this.node("code-path", "code", "code-path");
    this.text(p, path);
    let approval: HTMLElement | null = null;
    if (step.run && this._detail && !this._run) {
      approval = this.node("approval", "span", "approval");
      const left = this._detail.unapproved.includes(path);
      this.data("approved", !left, approval);
      this.text(approval, left ? this.t("flows.file.unapproved") : this.t("flows.file.approved"));
    }
    this.kids(head, [label, p, approval]);
    const f = this.file("flow", flow.id, path);
    this.kids(sec, [head, this.fileView("code", f, lang)]);
    return sec;
  }

  /** A file's text in the code view, or why it is not shown. */
  private fileView(key: string, f: FileView | "loading" | "error", lang: string): HTMLElement {
    if (f === "loading" || f === "error" || f.binary || f.text === undefined) {
      const p = this.node(`${key}-note`, "p", "file-note");
      this.text(p, f === "loading" ? this.t("flows.file.loading") : f === "error" ? this.t("flows.file.error") : this.t("flows.file.binary", { size: sizeWords(f.size, lang) }));
      return p;
    }
    const wrap = this.node(`${key}-wrap`, "div", "code-view");
    const pre = this.node(`${key}-pre`, "pre", "code-text-block", { tabindex: "0" });
    this.attr(pre, "aria-label", f.path);
    fillCode(pre, f.text);
    let cut: HTMLElement | null = null;
    if (f.truncated) { cut = this.node(`${key}-cut`, "p", "file-note"); this.text(cut, this.t("flows.file.truncated")); }
    this.kids(wrap, [pre, cut]);
    return wrap;
  }

  /** What is given at start: each input, its kind, and with a run what was given. */
  private inputs(flow: Flow, lang: string): HTMLElement {
    const run = this._run?.run;
    const rows: Fact[] = Object.entries(flow.inputs).map(([id, i]) => {
      const given = run?.inputs[id];
      const value = given === undefined ? "–"
        : i.kind === "choice" || i.kind === "choices" ? (Array.isArray(given) ? given : [given]).map(x => itemLabel(flow, { each: id }, x, lang)).join(", ")
        : (Array.isArray(given) ? given : [given]).map(x => x.split("/").pop()).join(", ");
      const kind = [this.t(`flows.input.${i.kind}`), i.accept?.length ? i.accept.join(", ") : "", i.required === false ? this.t("flows.optional") : ""].filter(Boolean).join(" · ");
      return [id, textIn(i.label, lang), run ? value : kind];
    });
    const sec = this.node("inputs", "section", "inputs");
    const h = this.node("inputs-title", "h3", "section-title");
    this.text(h, this.t("flows.inputs"));
    this.kids(sec, [h, this.dl("inputs-facts", rows)]);
    return sec;
  }

  // ------------------------------------------------------------------ in a run

  private tabs(flow: Flow, step: FlowStepView, list: { item: string; r: FlowStepRun }[], current: string | undefined, runState: FlowRunState, lang: string, lists?: RunDetail["run"]["lists"]): HTMLElement {
    const bar = this.node("tabs", "div", "tabs", { role: "tablist" });
    const keep = new Set<string>();
    this.kids(bar, list.map(({ item, r }) => {
      const key = `tab:${item}`; keep.add(key); keep.add(`tab-w:${item}`); keep.add(`tab-s:${item}`);
      const b = this.button(key, "tab", () => { this.setAttribute("item", item); this.emit("alta-flow-step-item", { item }); });
      this.attr(b, "role", "tab");
      this.attr(b, "aria-selected", item === current ? "true" : "false");
      this.data("selected", item === current, b);
      const shown = shownState(r.state, runState);
      this.data("state", shown, b);
      const w = this.node(`tab-w:${item}`, "span", "tab-word");
      this.text(w, itemLabel(flow, step, item, lang, lists));
      const s = this.node(`tab-s:${item}`, "span", "tab-state");
      this.text(s, stateWord(shown, lang));
      this.kids(b, [w, s]);
      return b;
    }));
    this.forget("tab", keep);
    return bar;
  }

  private instance(flow: Flow, step: FlowStepView, key: string, r: FlowStepRun, runState: FlowRunState, lang: string): HTMLElement {
    // An instance still running or asking in a run that ended is shown stopped (alta-flow-0.1.md §6).
    const shown = shownState(r.state, runState);
    const sec = this.node("instance", "section", "instance");
    this.data("key", key, sec);
    this.data("state", shown, sec);
    const state = this.node("i-state", "span", "instance-state");
    const mark = this.node("i-mark", "span", "mark", { "aria-hidden": "true" });
    this.data("state", shown, mark);
    paint(mark, MARKS[shown], shown);
    const word = this.node("i-word", "span", null);
    this.text(word, stateWord(shown, lang));
    this.kids(state, [mark, word]);
    const ended = r.state === "done" || r.state === "failed" ? r.endedAt : undefined;
    const when = (iso?: string) => (iso ? new Date(iso).toLocaleString(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "");
    const rows: Fact[] = [
      ["state", this.t("flows.fact.state"), state],
      ...(r.attempt ? [["attempt", this.t("flows.fact.attempt"), String(r.attempt)] as Fact] : []),
      ["round", this.t("flows.fact.round"), String(r.round)],
      ...(step.retry || r.tries ? [["tries", this.t("flows.fact.tries"), this.t("flows.tries.value", { n: r.tries, max: triesAllowed(step) })] as Fact] : []),
      ...(r.startedAt && r.state !== "waiting" ? [["started", this.t("flows.fact.started"), when(r.startedAt)] as Fact] : []),
      ...(ended ? [["ended", this.t("flows.fact.ended"), when(ended)] as Fact] : []),
      ...(ended && r.startedAt ? [["took", this.t("flows.fact.took"), durationWords(Date.parse(ended) - Date.parse(r.startedAt), lang)] as Fact] : []),
      ...(r.verdict ? [["said", this.t("flows.fact.said"), this.t(`flows.verdict.${r.verdict}`)] as Fact] : []),
      ...(r.note ? [["note", this.t("flows.fact.note"), r.note] as Fact] : []),
      ...(r.error ? [["error", this.t("flows.fact.error"), errorWords(this, r.error)] as Fact] : []),
    ];
    const dl = this.dl("i-facts", rows);
    const started = dl.querySelector('[data-fact="started"]');
    if (started && r.startedAt) this.attr(started, "title", fullDate(r.startedAt, lang));
    void flow;
    this.kids(sec, [dl]);
    return sec;
  }

  private comments(r: FlowStepRun, flow: Flow, lang: string, lists?: RunDetail["run"]["lists"]): HTMLElement | null {
    if (!r.comments.length) return null;
    const sec = this.node("comments", "section", "comments");
    const h = this.node("comments-title", "h3", "section-title");
    this.text(h, this.t("flows.comments"));
    const ul = this.node("comment-list", "ul", "comment-list");
    const keep = new Set<string>();
    this.kids(ul, r.comments.map((c, i) => {
      const k = (p: string) => { const key = `c:${p}:${i}`; keep.add(key); return key; };
      const li = this.node(k("li"), "li", "comment");
      const from = this.node(k("from"), "span", "comment-from");
      const [stepId, item] = c.from.split("@");
      const s = flow.steps.find(x => x.id === stepId);
      const who = s ? [textIn(s.title, lang), item ? itemLabel(flow, s, item, lang, lists) : ""].filter(Boolean).join(" · ") : c.from;
      this.text(from, this.t("flows.comment.from", { round: c.round, from: who }));
      const text = this.node(k("text"), "p", "comment-text");
      this.text(text, c.text);
      this.kids(li, [from, text]);
      return li;
    }));
    this.forget("c:", keep);
    this.kids(sec, [h, ul]);
    return sec;
  }

  /** After an answer the step moves on: the panel still says the answer went. */
  private sentLine(): HTMLElement {
    const p = this.node("answer-sent", "p", "answer-sent", { role: "status" });
    this.text(p, this.t("flows.answer.sent"));
    return p;
  }

  private offer(run: string, key: string, attempt: number): PickView | "loading" | "error" {
    const id = `${run}:${key}:${attempt}`;
    const had = this.offers.get(id);
    if (had) return had;
    const src = this._source;
    this.offers.set(id, src ? "loading" : "error");
    src?.pick(run, key).then(v => this.offers.set(id, v), () => this.offers.set(id, "error")).finally(() => this.requestRender());
    return this.offers.get(id)!;
  }

  /** The items of a pick, each with its box, then a comment (needed when none is kept and the work goes back). */
  private pickKids(view: PickView | "loading" | "error"): (HTMLElement | null)[] {
    if (typeof view === "string") {
      const p = view === "error" ? this.node("pick-error", "p", "error", { role: "alert" }) : this.node("pick-loading", "p", "loading", { role: "status" });
      this.text(p, this.t(view === "error" ? "flows.pick.failed" : "flows.loading"));
      return [p];
    }
    const a = this.answer, picked = (a.picked ??= new Set<string>());
    const need = this.node("pick-lead", "p", "hint");
    this.text(need, this.t(view.min > 0 ? "flows.pick.range" : view.verdict ? "flows.pick.orBack" : "flows.pick.most", { min: view.min, max: view.max }));
    const ul = this.node("pick-items", "ul", "pick-items");
    const keep = new Set<string>();
    this.kids(ul, view.items.map(it => {
      const k = (p: string) => { const key = `p:${p}:${it.id}`; keep.add(key); return key; };
      const li = this.node(k("li"), "li", "pick-item");
      const label = this.node(k("label"), "label", "option");
      const box = this.node(k("box"), "input", "pick-box");
      if (box.type !== "checkbox") {
        box.type = "checkbox"; box.value = it.id;
        box.addEventListener("change", () => { const now = (this.answer.picked ??= new Set()); if (box.checked) now.add(it.id); else now.delete(it.id); this.requestRender(); });
      }
      box.checked = picked.has(it.id);
      this.attr(box, "disabled", !box.checked && picked.size >= view.max);
      const word = this.node(k("word"), "span", null);
      this.text(word, it.title);
      this.kids(label, [box, word]);
      this.kids(li, [label]);
      return li;
    }));
    this.forget("p:", keep);
    const kept = this.node("pick-kept", "p", "hint", { "aria-live": "polite" });
    this.text(kept, this.t("flows.pick.kept", { n: picked.size, total: view.items.length }));
    const back = view.verdict && !picked.size;
    const label = this.node("comment-label", "label", "field-label");
    this.attr(label, "for", `${this.uid}-comment`);
    this.text(label, this.t(back ? "flows.answer.comment" : "flows.pick.comment"));
    const area = this.node("comment", "textarea", "field");
    this.attr(area, "id", `${this.uid}-comment`);
    this.attr(area, "rows", "2");
    return [need, ul, kept, label, area];
  }

  /** The answer of a person: review (yes / no + comment), a pick among items, text, or files. */
  private form(step: FlowStepView, key: string, run: RunDetail, lang: string): HTMLElement {
    const form = this.node("form", "form", "answer");
    this.attr(form, "novalidate", true);
    if (!form.dataset.wired) {
      form.dataset.wired = "1";
      form.addEventListener("submit", e => { e.preventDefault(); void this.send(); });
    }
    this.data("ask", step.ask ?? "review", form);
    this.data("key", key, form);
    const h = this.node("answer-title", "h3", "section-title");
    this.text(h, this.t("flows.answer.title"));
    const lead = this.node("answer-lead", "p", "answer-lead");
    this.text(lead, [this.t(`flows.ask.${step.ask ?? "review"}`), step.to ? textIn(step.to, lang) : ""].filter(Boolean).join(" · "));
    const a = this.answer;
    const kids: (HTMLElement | null)[] = [h, lead];
    if ((step.ask ?? "review") === "review") {
      const choice = this.node("decision", "div", "decision", { role: "radiogroup" });
      this.attr(choice, "aria-label", this.t("flows.answer.title"));
      const yes = this.button("yes", "decide", () => { this.answer.decision = "yes"; this.requestRender(); });
      const no = this.button("no", "decide", () => { this.answer.decision = "no"; this.requestRender(); queueMicrotask(() => (this.nodes.get("comment") as HTMLElement | undefined)?.focus()); });
      for (const [b, v] of [[yes, "yes"], [no, "no"]] as const) {
        this.attr(b, "role", "radio");
        this.attr(b, "aria-checked", a.decision === v ? "true" : "false");
        this.data("value", v, b);
        this.data("selected", a.decision === v, b);
        this.text(b, this.t(`flows.answer.${v}`));
      }
      this.kids(choice, [yes, no]);
      kids.push(choice);
      if (a.decision === "no") {
        const label = this.node("comment-label", "label", "field-label");
        this.attr(label, "for", `${this.uid}-comment`);
        this.text(label, this.t("flows.answer.comment"));
        const area = this.node("comment", "textarea", "field");
        this.attr(area, "id", `${this.uid}-comment`);
        this.attr(area, "rows", "3");
        const missing = a.tried && !area.value.trim();
        this.attr(area, "aria-invalid", missing ? "true" : null);
        let need: HTMLElement | null = null;
        if (missing) { need = this.node("comment-need", "p", "field-error"); this.text(need, this.t("flows.answer.commentNeeded")); }
        kids.push(label, area, need);
      }
    } else if (step.ask === "pick") {
      kids.push(...this.pickKids(this.offer(run.run.id, key, run.run.steps[key]?.attempt ?? 0)));
    } else if (step.ask === "text") {
      const label = this.node("text-label", "label", "field-label");
      this.attr(label, "for", `${this.uid}-text`);
      this.text(label, this.t("flows.answer.text"));
      const area = this.node("text", "textarea", "field");
      this.attr(area, "id", `${this.uid}-text`);
      this.attr(area, "rows", "4");
      kids.push(label, area);
    } else {
      const label = this.node("files-label", "label", "field-label");
      this.attr(label, "for", `${this.uid}-files`);
      this.text(label, this.t("flows.answer.files"));
      const input = this.node("files", "input", "file-input");
      if (input.type !== "file") { input.type = "file"; input.multiple = true; input.addEventListener("change", () => this.requestRender()); }
      this.attr(input, "id", `${this.uid}-files`);
      this.attr(input, "data-sr", "");
      const row = this.node("file-row", "div", "file-row");
      const pick = this.node("file-pick", "label", "file-pick");
      this.attr(pick, "for", `${this.uid}-files`);
      this.text(pick, this.t("flows.start.chooseFiles"));
      const chosen = this.node("file-chosen", "span", "file-chosen");
      const names = [...(input.files ?? [])].map(f => f.name);
      this.data("empty", !names.length, chosen);
      this.text(chosen, names.length ? names.join(", ") : this.t("flows.start.noFile"));
      this.kids(row, [input, pick, chosen]);
      kids.push(label, row);
    }
    const send = this.node("send", "button", "submit");
    send.type = "submit";
    this.text(send, a.busy ?? this.t("flows.answer.send"));
    this.attr(send, "aria-busy", a.busy ? "true" : null);
    this.attr(send, "disabled", !!a.busy);
    let said: HTMLElement | null = null;
    if (a.error || a.sent) {
      said = a.error ? this.node("answer-error", "p", "error", { role: "alert" }) : this.node("answer-sent", "p", "answer-sent", { role: "status" });
      this.text(said, a.error ? this.t("flows.answer.failed", { why: a.error }) : this.t("flows.answer.sent"));
    }
    kids.push(send, said);
    this.kids(form, kids);
    return form;
  }

  private async send() {
    const src = this._source, run = this._run, form = this.nodes.get("form");
    if (!src || !run || !form || this.answer.busy) return;
    const key = form.dataset.key!;
    const ask = form.dataset.ask;
    const a = this.answer;
    a.tried = true; a.error = undefined; a.sent = false;
    const body: { key: string; decision?: "yes" | "no"; comment?: string; text?: string; files?: string[]; picked?: string[] } = { key };
    if (ask === "review") {
      if (!a.decision) { a.error = this.t("flows.answer.empty"); this.requestRender(); return; }
      body.decision = a.decision;
      const comment = (this.nodes.get("comment") as HTMLTextAreaElement | undefined)?.value.trim() ?? "";
      if (a.decision === "no" && !comment) { this.requestRender(); return; }
      if (a.decision === "no") body.comment = comment;
    } else if (ask === "pick") {
      const view = this.offer(run.run.id, key, run.run.steps[key]?.attempt ?? 0);
      if (typeof view === "string") { this.requestRender(); return; }
      const comment = (this.nodes.get("comment") as HTMLTextAreaElement | undefined)?.value.trim() ?? "";
      body.picked = view.items.filter(x => a.picked?.has(x.id)).map(x => x.id);
      const none = view.verdict && !body.picked.length;
      if (body.picked.length < view.min || (none && !comment)) {
        a.error = this.t(none ? "flows.pick.commentNeeded" : "flows.pick.least", { min: view.min }); this.requestRender(); return;
      }
      if (comment) body.comment = comment;
    } else if (ask === "text") {
      const text = (this.nodes.get("text") as HTMLTextAreaElement | undefined)?.value.trim() ?? "";
      if (!text) { a.error = this.t("flows.answer.empty"); this.requestRender(); return; }
      body.text = text;
    } else {
      const list = [...((this.nodes.get("files") as HTMLInputElement | undefined)?.files ?? [])];
      if (!list.length) { a.error = this.t("flows.answer.empty"); this.requestRender(); return; }
      body.files = [];
      for (const f of list) {
        a.busy = this.t("flows.answer.uploading", { name: f.name }); this.requestRender();
        try { body.files.push(await src.upload(f)); } catch (e) { a.busy = undefined; a.error = (e as AltaError).code ?? "error"; this.requestRender(); return; }
      }
    }
    a.busy = this.t("flows.answer.sending"); this.requestRender();
    try {
      const summary = await src.answer(run.run.id, body);
      this.answer = { sent: true };
      this.emit("alta-flow-answer", { run: run.run.id, key, summary });
      this.given = false;
      await this.refresh();
    } catch (e) {
      a.busy = undefined;
      const err = e as AltaError;
      a.error = err.problems?.length ? err.problems.join("; ") : err.code ?? "error";
    }
    this.requestRender();
  }

  /** The files the instance reads (what an earlier step wrote) or wrote: a click shows one. */
  private filesOf(which: "read" | "written", names: string[], step: FlowStepView, item: string | undefined, run: RunDetail, lang: string): HTMLElement | null {
    const flow = run.flow;
    // A name written per item is read per item by a step of the same `each`, and every item's by a join.
    const writer = (name: string) => flow.steps.find(s => s.writes?.includes(name));
    const mine = run.files.filter(f => names.some(n => {
      const w = which === "written" ? step : writer(n);
      if (!w) return false;
      const per = w.each ? (which === "written" || w.each === step.each ? `@${item}` : "@") : "";
      return per === "@" ? f.startsWith(`work/${n}@`) : f.startsWith(`work/${n}${per}/`);
    }));
    if (!mine.length) return null;
    const p = `${which}:`;
    const sec = this.node(`${p}sec`, "section", "files");
    this.data("files", which, sec);
    const h = this.node(`${p}title`, "h3", "section-title");
    this.text(h, this.t(which === "read" ? "flows.filesRead" : "flows.files"));
    const ul = this.node(`${p}list`, "ul", "file-list");
    const keep = new Set<string>([`${p}sec`, `${p}title`, `${p}list`]);
    this.kids(ul, mine.map(f => {
      const key = `${p}b:${f}`; keep.add(key); keep.add(`${p}li:${f}`);
      const li = this.node(`${p}li:${f}`, "li", null);
      const b = this.button(key, "file", () => { this.preview = this.preview === f ? undefined : f; this.requestRender(); });
      this.data("variant", "link", b);
      this.attr(b, "aria-expanded", this.preview === f ? "true" : "false");
      this.text(b, f.replace(/^work\//, ""));
      this.kids(li, [b]);
      return li;
    }));
    this.forget(p, keep);
    const shown = this.preview && mine.includes(this.preview) ? this.fileView(`${which}-preview`, this.file("run", run.run.id, this.preview), lang) : null;
    this.kids(sec, [h, ul, shown]);
    return sec;
  }

  /** Where each attempt and its log are: the engine's page, when it has one for this run (the local engine has none:
   *  then nothing is said, rather than point to a page that does not exist). */
  private engineNote(run: RunDetail): HTMLElement | null {
    if (!run.dashboard) return null;
    const p = this.node("engine-note", "p", "engine-note");
    const w = this.node("engine-words", "span", null);
    this.text(w, `${this.t("flows.engineNote")} `);
    const a = this.node("engine-link", "a", "engine-link");
    this.attr(a, "href", run.dashboard); this.attr(a, "target", "_blank"); this.attr(a, "rel", "noopener noreferrer");
    this.text(a, this.t("flows.openEngine", { engine: run.run.engine ? run.run.engine[0].toUpperCase() + run.run.engine.slice(1) : "" }));
    this.kids(p, [w, a]);
    return p;
  }
}

/** The core's own error words, said in the page's language when this library knows them ("3 rounds without a yes"). */
export function errorWords(el: AltaElement, error: string): string {
  const m = /^(\d+) rounds without a yes$/.exec(error);
  return m ? el.t("flows.error.rounds", { n: Number(m[1]) }) : error;
}
