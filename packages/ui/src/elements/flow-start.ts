// <alta-flow-start>: the form that starts a run of a flow (docs/ui/COMPONENTS.md §20), inline or in the page's
// dialog. The flow's inputs as fields (a choice: radio buttons; choices: check boxes; a text: a field; a file or
// files: a file picker with the extensions it accepts), a title for the run, the engine when more than one is
// available. When the flow's scripts are not approved yet, the files are listed, each one can be read here, and the
// button says "Approve and start": it approves the folder as it is shown, then starts. The server's refusal is shown
// as it gives it (its problems), a 409 in words: not approved yet, the folder changed since it was shown (the new list
// shows, to read and approve again), the engine not available. Files are sent to the machine first; their paths are the inputs. On success:
// `alta-run-open` { run, flow }. "Cancel": `alta-flow-start-cancel`.
//
//   el.source = flowsDemo(); flow="course-localization"
import {
  flowKeyIn, isFolderChanged, textIn, type FileView, type FlowDetail, type FlowsEngine, type FlowsRefusal, type FlowsSource,
} from "../../../ui-core/src/index";
import type { FlowInput } from "../../../../core/flows/flow";
import { AltaElement } from "../base";
import { engineTitle, fillCode, forgetCan } from "./flows-common";

export const FLOW_START_STATES = ["loading", "ready", "starting", "blocked", "readonly", "error"] as const;
type State = (typeof FLOW_START_STATES)[number];

export class AltaFlowStart extends AltaElement {
  static component = "flow-start";
  static get observedAttributes() { return ["lang", "flow"]; }
  private _source?: FlowsSource;
  private detail?: FlowDetail;
  /** The digests of the folder as it is shown: what "Approve and start" approves. */
  private shown: Record<string, string> = {};
  private engines: FlowsEngine[] = [];
  private allEngines: FlowsEngine[] = [];
  private write = true;
  private failed = false;
  private busy?: string;
  private problems: string[] = [];
  private refusal?: string;
  private reading = new Map<string, FileView | "loading" | "error">();
  private loads = 0;

  get source(): FlowsSource | undefined { return this._source; }
  set source(s: FlowsSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }

  attributeChangedCallback(name?: string, was?: string | null, is?: string | null) {
    if (name === "flow" && was !== is && this.connected && this._source) { this.detail = undefined; void this.refresh(); }
    else this.requestRender();
  }
  protected onConnect() { if (this._source && !this.detail) void this.refresh(); }

  async refresh() {
    const id = this.getAttribute("flow");
    if (!this._source || !id) return;
    const n = ++this.loads;
    this.failed = false;
    try {
      // The digests first: a file changed after them, read here or not, is refused at the approval.
      const digests = await this._source.digests(id);
      const [d, i] = await Promise.all([this._source.flow(id), this._source.index()]);
      if (n !== this.loads) return;
      this.detail = d; this.shown = digests; this.allEngines = i.engines; this.engines = i.engines.filter(e => e.available); this.write = i.can.write;
    } catch {
      if (n !== this.loads) return;
      this.failed = true;
    }
    this.requestRender();
  }

  private stateNow(): State {
    if (this.failed) return "error";
    if (!this.detail) return "loading";
    if (!this.write) return "readonly";
    if (this.detail.problems.length) return "blocked";
    return this.busy ? "starting" : "ready";
  }

  protected render() {
    const st = this.stateNow();
    this.setState(st);
    const lang = this.langOf;
    const d = this.detail;
    const h = this.node("title", "h2", "title", { tabindex: "-1" });
    this.text(h, d ? this.t("flows.start.title", { flow: textIn(d.flow.title, lang) }) : this.t("flows.startRun"));
    if (st === "loading" || st === "error" || !d) {
      const p = this.node(st === "error" ? "error" : "loading", "p", st === "error" ? "error" : "loading", { role: st === "error" ? "alert" : "status" });
      this.text(p, st === "error" ? this.t("flows.error") : this.t("flows.loading"));
      this.root([h, p]);
      return;
    }
    const form = this.node("form", "form", "form");
    this.attr(form, "novalidate", true);
    if (!form.dataset.wired) { form.dataset.wired = "1"; form.addEventListener("submit", e => { e.preventDefault(); void this.start(); }); }

    const fields = Object.entries(d.flow.inputs).map(([id, i]) => this.field(id, i, lang));
    // The run's title, then the engine when there is a choice.
    const tl = this.node("run-title-label", "label", "field-label");
    this.attr(tl, "for", `${this.uid}-title`);
    this.text(tl, this.t("flows.start.runTitle"));
    const ti = this.node("run-title", "input", "field");
    ti.type = "text";
    this.attr(ti, "id", `${this.uid}-title`);
    this.attr(ti, "maxlength", "80");
    this.attr(ti, "aria-describedby", `${this.uid}-title-hint`);
    const th = this.node("run-title-hint", "p", "hint");
    this.attr(th, "id", `${this.uid}-title-hint`);
    this.text(th, this.t("flows.start.runTitleHint"));
    const titleBox = this.node("run-title-box", "div", "input");
    this.data("input", "title", titleBox);
    this.kids(titleBox, [tl, ti, th]);
    let engine: HTMLElement | null = null;
    if (this.engines.length > 1) {
      engine = this.node("engine", "fieldset", "input");
      this.data("input", "engine", engine);
      const lg = this.node("engine-legend", "legend", "field-label");
      this.text(lg, this.t("flows.start.engine"));
      const keep = new Set<string>();
      const opts = this.engines.map((e, n) => {
        const k = `eng:${e.id}`; keep.add(k); keep.add(`engl:${e.id}`); keep.add(`engw:${e.id}`);
        const label = this.node(`engl:${e.id}`, "label", "option");
        const r = this.node(k, "input", null);
        if (r.type !== "radio") { r.type = "radio"; r.name = `${this.uid}-engine`; r.value = e.id; r.checked = n === 0; }
        const w = this.node(`engw:${e.id}`, "span", null);
        this.text(w, engineTitle(e.id, this.engines, lang));
        this.kids(label, [r, w]);
        return label;
      });
      this.forget("eng", keep);
      const list = this.node("engine-options", "div", "options");
      this.kids(list, opts);
      this.kids(engine, [lg, list]);
    }

    // The scripts to approve, each readable here.
    let approve: HTMLElement | null = null;
    if (d.unapproved.length && st !== "blocked") {
      approve = this.node("unapproved", "section", "unapproved");
      const lead = this.node("unapproved-lead", "p", "notice-lead");
      this.text(lead, this.t("flows.start.unapproved"));
      const ul = this.node("unapproved-list", "ul", "unapproved-list");
      const keep = new Set<string>();
      this.kids(ul, d.unapproved.map(path => {
        const k = (p: string) => { const key = `u:${p}:${path}`; keep.add(key); return key; };
        const li = this.node(k("li"), "li", "unapproved-file");
        const name = this.node(k("name"), "code", "file-path");
        this.text(name, path);
        const open = this.reading.has(path);
        const read = this.button(k("read"), "read", () => this.toggleRead(path));
        this.data("variant", "link", read);
        this.attr(read, "aria-expanded", open ? "true" : "false");
        this.text(read, open ? this.t("flows.start.hide") : this.t("flows.start.read"));
        let view: HTMLElement | null = null;
        const f = this.reading.get(path);
        if (f && f !== "loading" && f !== "error" && f.text !== undefined) {
          view = this.node(k("pre"), "pre", "code-text-block", { tabindex: "0" });
          this.attr(view, "aria-label", path);
          fillCode(view, f.text);
        } else if (f) { view = this.node(k("note"), "p", "file-note"); this.text(view, f === "loading" ? this.t("flows.file.loading") : this.t("flows.file.error")); }
        this.kids(li, [name, read, view]);
        return li;
      }));
      this.forget("u:", keep);
      this.kids(approve, [lead, ul]);
    }

    let blocked: HTMLElement | null = null;
    if (st === "blocked" || st === "readonly") {
      blocked = this.node("blocked", "div", "blocked", { role: "note" });
      const lead = this.node("blocked-lead", "p", "notice-lead");
      this.text(lead, st === "readonly" ? this.t("flows.readonly") : this.t("flows.start.blocked"));
      const ul = this.node("blocked-list", "ul", "problem-list");
      const keep = new Set<string>();
      this.kids(ul, st === "blocked" ? d.problems.map((p, n) => { const k = `bp:${n}`; keep.add(k); const li = this.node(k, "li", "problem"); this.text(li, p); return li; }) : []);
      this.forget("bp:", keep);
      this.kids(blocked, [lead, st === "blocked" ? ul : null]);
    }

    let refused: HTMLElement | null = null;
    if (this.refusal || this.problems.length) {
      refused = this.node("refused", "div", "refused", { role: "alert" });
      const lead = this.node("refused-lead", "p", "notice-lead");
      this.text(lead, this.problems.length ? this.t("flows.start.refused") : this.refusalWords());
      const ul = this.node("refused-list", "ul", "problem-list");
      const keep = new Set<string>();
      this.kids(ul, this.problems.map((p, n) => { const k = `rp:${n}`; keep.add(k); const li = this.node(k, "li", "problem"); this.text(li, p); return li; }));
      this.forget("rp:", keep);
      this.kids(refused, [lead, this.problems.length ? ul : null]);
    }

    const acts = this.node("acts", "div", "acts");
    const submit = this.node("submit", "button", "submit");
    submit.type = "submit";
    this.text(submit, this.busy ?? (d.unapproved.length ? this.t("flows.start.approveSubmit") : this.t("flows.start.submit")));
    this.attr(submit, "disabled", st !== "ready");
    this.attr(submit, "aria-busy", this.busy ? "true" : null);
    const cancel = this.button("cancel", "cancel", () => this.emit("alta-flow-start-cancel", { flow: (this.detail && flowKeyIn(this.detail)) ?? this.getAttribute("flow") ?? "" }));
    this.data("variant", "quiet", cancel);
    this.text(cancel, this.t("flows.start.cancel"));
    this.kids(acts, [st === "readonly" ? null : submit, cancel]);
    this.kids(form, [titleBox, ...fields, engine, approve, refused, acts]);
    this.root([h, blocked, form]);
  }

  private field(id: string, i: FlowInput, lang: string): HTMLElement {
    const k = (p: string) => `in:${p}:${id}`;
    const many = i.kind === "choice" || i.kind === "choices";
    const box = this.node(k("box"), many ? "fieldset" : "div", "input");
    this.data("input", id, box);
    this.data("kind", i.kind, box);
    const optional = i.required === false;
    const label = this.node(k("label"), many ? "legend" : "label", "field-label");
    if (!many) this.attr(label, "for", `${this.uid}-${id}`);
    const lw = this.node(k("lw"), "span", null);
    this.text(lw, textIn(i.label, lang));
    const opt = this.node(k("opt"), "span", "optional");
    this.text(opt, ` · ${this.t("flows.optional")}`);
    this.kids(label, [lw, optional ? opt : null]);
    const hintText = [i.hint ? textIn(i.hint, lang) : "", i.accept?.length ? this.t("flows.start.accept", { list: i.accept.map(a => `.${a}`).join(", ") }) : ""].filter(Boolean).join(" ");
    let hint: HTMLElement | null = null;
    if (hintText) { hint = this.node(k("hint"), "p", "hint"); this.attr(hint, "id", `${this.uid}-${id}-hint`); this.text(hint, hintText); }
    if (many) {
      const opts = (i.choices ?? []).map(c => {
        const lab = this.node(k(`o:${c.id}`), "label", "option");
        const inp = this.node(k(`oi:${c.id}`), "input", null);
        if (!inp.name) { inp.type = i.kind === "choice" ? "radio" : "checkbox"; inp.name = `${this.uid}-${id}`; inp.value = c.id; }
        const w = this.node(k(`ow:${c.id}`), "span", null);
        this.text(w, textIn(c.label, lang));
        this.kids(lab, [inp, w]);
        return lab;
      });
      const list = this.node(k("opts"), "div", "options");
      this.kids(list, opts);
      this.kids(box, [label, hint, list]);
      return box;
    }
    if (i.kind === "text") {
      const input = this.node(k("field"), "input", "field");
      input.type = "text";
      this.attr(input, "id", `${this.uid}-${id}`);
      this.attr(input, "aria-describedby", hint ? `${this.uid}-${id}-hint` : null);
      this.attr(input, "aria-required", optional ? null : "true");
      this.kids(box, [label, input, hint]);
      return box;
    }
    // A file picker in the page's words (the browser's own button speaks the system's language).
    const input = this.node(k("field"), "input", "file-input");
    if (input.type !== "file") {
      input.type = "file"; input.multiple = i.kind === "files";
      if (i.accept?.length) input.accept = i.accept.map(a => `.${a}`).join(",");
      input.addEventListener("change", () => this.requestRender());
    }
    this.attr(input, "id", `${this.uid}-${id}`);
    this.attr(input, "data-sr", "");
    this.attr(input, "aria-describedby", hint ? `${this.uid}-${id}-hint` : null);
    this.attr(input, "aria-required", optional ? null : "true");
    const row = this.node(k("pickrow"), "div", "file-row");
    const pick = this.node(k("pick"), "label", "file-pick");
    this.attr(pick, "for", `${this.uid}-${id}`);
    this.text(pick, this.t(i.kind === "files" ? "flows.start.chooseFiles" : "flows.start.chooseFile"));
    const chosen = this.node(k("chosen"), "span", "file-chosen");
    const names = [...(input.files ?? [])].map(f => f.name);
    this.data("empty", !names.length, chosen);
    this.text(chosen, names.length ? names.join(", ") : this.t("flows.start.noFile"));
    this.kids(row, [input, pick, chosen]);
    this.kids(box, [label, row, hint]);
    return box;
  }

  /** The words of a refusal without problems. */
  private refusalWords(): string {
    const r = this.refusal ?? "";
    if (r === "folder-changed") return this.t("flows.start.folderChanged");
    if (r === "not-approved") return this.t("flows.start.notApproved");
    if (r === "flow not served") return this.t("flows.start.notServed");
    if (r.startsWith("engine-off:")) return this.t("flows.start.engineOff", { engine: engineTitle(r.slice(11) || undefined, this.allEngines, this.langOf) });
    return this.t("flows.start.failed", { why: r });
  }

  private toggleRead(path: string) {
    const d = this.detail;
    if (!d || !this._source) return;
    if (this.reading.has(path)) { this.reading.delete(path); this.requestRender(); return; }
    this.reading.set(path, "loading");
    this._source.flowFile(flowKeyIn(d), path).then(f => this.reading.set(path, f), () => this.reading.set(path, "error")).finally(() => this.requestRender());
    this.requestRender();
  }

  private async start() {
    const src = this._source, d = this.detail;
    if (!src || !d || this.busy || this.stateNow() !== "ready") return;
    this.problems = []; this.refusal = undefined;
    const inputs: Record<string, string | string[]> = {}, key = flowKeyIn(d);
    try {
      for (const [id, i] of Object.entries(d.flow.inputs)) {
        if (i.kind === "choice" || i.kind === "choices") {
          const on = [...this.querySelectorAll<HTMLInputElement>(`input[name="${this.uid}-${id}"]:checked`)].map(x => x.value);
          if (on.length) inputs[id] = i.kind === "choice" ? on[0] : on;
        } else if (i.kind === "text") {
          const v = (this.nodes.get(`in:field:${id}`) as HTMLInputElement | undefined)?.value.trim();
          if (v) inputs[id] = v;
        } else {
          const files = [...((this.nodes.get(`in:field:${id}`) as HTMLInputElement | undefined)?.files ?? [])];
          if (!files.length) continue;
          this.busy = this.t("flows.start.uploading"); this.requestRender();
          const paths: string[] = [];
          for (const f of files) paths.push(await src.upload(f));
          inputs[id] = i.kind === "file" ? paths[0] : paths;
        }
      }
      this.busy = this.t("flows.start.starting"); this.requestRender();
      if (d.unapproved.length) {
        await src.approve(key, this.shown);
        forgetCan(src);
        this.detail = { ...d, unapproved: [] };
      }
      const title = (this.nodes.get("run-title") as HTMLInputElement | undefined)?.value.trim();
      const engine = this.querySelector<HTMLInputElement>(`input[name="${this.uid}-engine"]:checked`)?.value;
      const run = await src.start(key, { inputs, ...(title ? { title } : {}), ...(engine ? { engine } : {}) });
      this.busy = undefined;
      this.detail = { ...d, unapproved: [] };
      this.requestRender();
      this.emit("alta-run-open", { run: run.id, flow: key });
      return;
    } catch (e) {
      const err = e as FlowsRefusal;
      this.problems = err.problems ?? [];
      // A 409 is said in words: not approved, the folder changed since it was shown, the engine not available, the
      // flow not served yet by the engine's worker.
      this.refusal = isFolderChanged(err) ? "folder-changed" : err.status === 409 && err.code === "not approved" ? "not-approved"
        : err.status === 409 && err.code === "engine not available" ? `engine-off:${err.engine ?? ""}` : err.code ?? "error";
      // Read the flow again: the list of files to approve (and what was opened of them) is the folder's as it is now,
      // the engines the ones available now.
      if (err.status === 409) { this.reading.clear(); void this.refresh(); }
    }
    this.busy = undefined;
    this.requestRender();
  }
}
