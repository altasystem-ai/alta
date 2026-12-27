// <alta-values-form>: what the owner chooses before a step acts (docs/ui/COMPONENTS.md §10): a quest step's `inputs`
// or a chart's `values`. Real labels, the core's rules said next to each field once it was left (or on submit), never
// repeating the value. A `secret` input becomes an <alta-secret-field> (its value never enters this form); a choice
// becomes an <alta-choice-group>, or a select past six answers.
import type { Choice } from "../../../../core/quests/standard";
import {
  fieldProblem, fieldState, fieldsOf, formProblems, formState, planValues, shownField, startValues, textOf,
  type FieldSpec, type Value, type ValueSpec, type Values,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { timePicker, type TimePicker } from "../time-picker";

type Control = HTMLInputElement | HTMLSelectElement | HTMLElement;

export class AltaValuesForm extends AltaElement {
  static component = "values-form";
  static get observedAttributes() { return ["lang", "show", "submit"]; }
  /** The chart's `values` map, or a step's `Input[]`. */
  schema: FieldSpec[] | Record<string, ValueSpec> = [];
  /** Answers already given (`from`). */
  answers: Record<string, string> = {};
  private vals?: Values;
  private prefilled = new Set<string>();
  private left = new Set<string>();
  private readonly times = new Map<string, TimePicker>();
  private tried = false;
  private submitted = false;
  private lastValid?: boolean;

  /** The plain values (never a secret). */
  get values(): Values { this.ensure(); return { ...this.vals! }; }
  set values(v: Values) { this.vals = { ...v }; this.requestRender(); }
  /** The secret fields, by input id: give them to <alta-agreement> (`secrets`). */
  get secrets(): Record<string, HTMLElement> {
    const out: Record<string, HTMLElement> = {};
    for (const f of fieldsOf(this.schema)) if (f.kind === "secret") { const n = this.nodes.get(`ctl:${f.id}`); if (n) out[f.id] = n; }
    return out;
  }
  private get fields() { return fieldsOf(this.schema); }
  /**
   * How many fields shown still have a problem (a secret field is the agreement's to say): the step's one button reads
   * it to say what to fill (docs/ui/COMPONENTS.md §4).
   */
  get problems(): number {
    this.ensure();
    const vals = this.vals!;
    const shown = this.fields.filter(f => f.kind !== "secret" && shownField(f, vals) && (this.getAttribute("show") !== "required" || f.required !== false));
    return Object.keys(formProblems(shown, vals)).length;
  }
  private ensure() {
    if (this.vals) return;
    const s = startValues(this.fields, this.answers);
    this.vals = s.values; this.prefilled = s.prefilled;
  }

  /** Shows every problem, focuses the first; true when the form can go. */
  check(): boolean {
    this.tried = true;
    this.renderNow();
    const first = this.querySelector<HTMLElement>('[data-part="field"][data-state="invalid"] [data-part="control"]');
    first?.focus();
    return !first;
  }

  protected render() {
    this.ensure();
    const lang = this.langOf, vals = this.vals!;
    const fields = this.fields.filter(f => shownField(f, vals) && (this.getAttribute("show") !== "required" || f.required !== false));
    const state = formState(fields.filter(f => f.kind !== "secret"), vals, { touched: this.left.size > 0, tried: this.tried, submitted: this.submitted });
    this.setState(state);
    const valid = state === "valid" || state === "submitted";
    if (valid !== this.lastValid) { this.lastValid = valid; this.emit("alta-values-valid", { valid }); }

    const form = this.node("form", "form", "form", { novalidate: "" });
    if (!form.dataset.wired) {
      form.dataset.wired = "1";
      form.addEventListener("submit", e => { e.preventDefault(); this.submit(); });
      // Without its own button (submit="none": the step's agreement is the one button), Enter in a field still sends
      // the form, whatever the number of fields (the browser does it alone only for a single field).
      form.addEventListener("keydown", e => {
        const t = e.target as HTMLElement;
        if (e.key === "Enter" && !e.isComposing && t instanceof HTMLInputElement && this.getAttribute("submit") === "none") { e.preventDefault(); this.submit(); }
      });
    }
    const keep = new Set<string>();
    const rows = fields.map(f => {
      const id = f.id, k = `f:${id}`;
      for (const s of ["", "l", "h", "e", "o", "p", "g", "gh", "ga", "gn"]) keep.add(k + s);
      keep.add(`ctl:${id}`);
      const field = this.node(k, "div", "field");
      field.dataset.kind = f.kind;
      this.data("required", f.required !== false ? true : null, field);
      const get = this.source(f, k);
      if (f.kind === "secret") {
        const sf = this.secretField(f);
        field.dataset.state = (sf as HTMLElement & { filled?: boolean }).filled ? "filled" : "empty";
        this.kids(field, [get, sf]);
        return field;
      }
      const value = vals[id];
      const shown = this.tried || this.left.has(id);
      const problem = shown ? fieldProblem(f, value) : null;
      field.dataset.state = fieldState(f, value, { shownError: shown, prefilled: this.prefilled.has(id) });
      const ctlId = `${this.uid}-${id}`;
      const label = this.node(`${k}l`, f.kind === "choice" || f.kind === "boolean" ? "p" : "label", "label");
      if (label instanceof HTMLLabelElement) label.htmlFor = ctlId; else label.id = `${ctlId}-l`;
      this.text(label, textOf(f.label, lang));
      const opt = f.required === false ? this.node(`${k}o`, "span", "optional") : null;
      if (opt) { this.text(opt, this.t("ui.optional")); label.append(" ", opt); }
      const hintText = textOf(f.hint, lang) || (f.kind === "path" ? this.t("values.pathHint") : "");
      const hint = hintText ? this.node(`${k}h`, "p", "hint", { id: `${ctlId}-h` }) : null;
      if (hint) this.text(hint, hintText);
      const err = this.node(`${k}e`, "p", "error", { id: `${ctlId}-e` });
      this.text(err, problem ? (textOf(problem.text, lang) || this.t(problem.key, problem.vars)) : "");
      err.hidden = !problem;
      const pre = this.prefilled.has(id) && !this.left.has(id) ? this.node(`${k}p`, "p", "prefilled-note") : null;
      if (pre) this.text(pre, this.t("values.prefilled"));
      const ctl = this.control(f, value, ctlId);
      this.attr(ctl, "aria-describedby", [hint?.id, problem ? err.id : null].filter(Boolean).join(" ") || null);
      this.attr(ctl, "aria-invalid", problem ? "true" : null);
      if (label.id) this.attr(ctl, "aria-labelledby", label.id);
      this.kids(field, [get, label, hint, ctl, pre, err]);
      return field;
    });
    this.forget("f:", keep);
    this.forget("ctl:", keep);
    let submit: HTMLButtonElement | null = null;
    if (this.getAttribute("submit") !== "none") {
      submit = this.node("submit", "button", "submit");
      submit.type = "submit";
      this.text(submit, this.t(state === "submitting" ? "values.submitting" : "values.submit"));
    }
    const status = this.node("status", "p", null, { role: "status" });
    this.data("sr", true, status);
    const bad = Object.keys(formProblems(fields.filter(f => f.kind !== "secret"), vals)).length;
    this.text(status, this.tried && bad ? this.t(bad === 1 ? "values.invalid" : "values.invalidMany", { n: bad }) : "");
    this.kids(form, [...rows, submit, status]);
    this.root([form]);
  }

  private set(id: string, v: Value) {
    this.vals = { ...this.vals!, [id]: v };
    this.prefilled.delete(id);
    this.submitted = false;
    this.emit("alta-values-change", { values: planValues(this.fields, this.vals) });
    this.requestRender();
  }

  /** One control per kind, kept across renders (typing keeps its focus). */
  private control(f: FieldSpec, value: Value, id: string): Control {
    const key = `ctl:${f.id}`;
    const slot = this.slotted(`field:${f.id}`)?.[0] as HTMLElement | undefined;
    if (slot) {
      if (!slot.dataset.wired) { slot.dataset.wired = "1"; slot.addEventListener("alta-field-value", e => this.set(f.id, (e as CustomEvent).detail?.value)); }
      return slot;
    }
    const choices = (f as { choices?: Choice[] }).choices ?? [];
    if (f.kind === "choice" && choices.length <= 6) {
      const fresh = !this.nodes.has(key);
      const g = this.node(key, "alta-choice-group" as "div", "control") as unknown as HTMLElement & { choices: Choice[]; value?: string };
      g.choices = choices;
      if (fresh) g.addEventListener("alta-picked", e => { this.left.add(f.id); this.set(f.id, (e as CustomEvent).detail.id); });
      if (typeof value === "string" && g.getAttribute("value") !== value) g.setAttribute("value", value);
      g.setAttribute("label", textOf(f.label, this.langOf));
      return g;
    }
    if (f.kind === "choice") {
      const fresh = !this.nodes.has(key);
      const sel = this.node(key, "select", "control", { id });
      if (fresh) sel.addEventListener("change", () => { this.left.add(f.id); this.set(f.id, sel.value || undefined); });
      // Its answers in the language now, made again only when a word changed.
      const options = [[this.t("values.select"), ""], ...choices.map(c => [textOf(c.label, this.langOf), c.id])];
      if (options.length !== sel.options.length || options.some(([label, v], i) => sel.options[i].textContent !== label || sel.options[i].value !== v)) sel.replaceChildren(...options.map(([label, v]) => new Option(label, v)));
      sel.value = typeof value === "string" ? value : "";
      return sel;
    }
    if (f.kind === "boolean") {
      const fresh = !this.nodes.has(key);
      const box = this.node(key, "input", "control", { id, type: "checkbox", role: "switch" });
      if (fresh) box.addEventListener("change", () => { this.left.add(f.id); this.set(f.id, box.checked); });
      box.checked = value === true;
      return box;
    }
    if (f.kind === "time") {
      let p = this.times.get(f.id);
      if (!p) { p = timePicker(document, { hour: this.t("values.time.hour"), minutes: this.t("values.time.minutes") }, x => { this.left.add(f.id); this.set(f.id, x); }); this.times.set(f.id, p); }
      p.el.id = id; this.attr(p.el, "aria-label", textOf(f.label, this.langOf));
      p.set(typeof value === "string" ? value : undefined);
      return p.el;
    }
    const fresh = !this.nodes.has(key);
    const input = this.node(key, "input", "control", { id });
    if (fresh) {
      input.type = f.kind === "email" ? "email" : "text";
      if (f.kind === "number") input.inputMode = "decimal";
      input.autocomplete = f.kind === "email" ? "email" : "off";
      input.spellcheck = false;
      input.addEventListener("input", () => {
        const raw = input.value;
        this.set(f.id, f.kind === "number" ? (raw.trim() === "" ? undefined : Number(raw.replace(",", "."))) as Value : raw);
      });
      // Leaving a field shows its problem, unless the person is pressing Continue: the form then shows them all at once
      // (a line appearing under the field would move the button away from the pointer between press and release).
      input.addEventListener("blur", e => { this.left.add(f.id); if ((e as FocusEvent).relatedTarget !== this.nodes.get("submit")) this.requestRender(); });
    }
    // What is not a number stays as it was typed, with its problem under it.
    const shown = value === undefined ? "" : Number.isNaN(value) ? input.value : String(value);
    if (document.activeElement !== input && input.value !== shown) input.value = shown;
    return input;
  }

  /**
   * Where the value is made, when another site makes it (`get`): how to get it, then the page as a button that opens in
   * a new tab, above the field. Only an https address whose host it names; anything else draws nothing.
   */
  private source(f: FieldSpec, k: string): HTMLElement | null {
    const g = (f as { get?: { url?: unknown; how?: { en?: string; fr?: string } } }).get;
    let u: URL | null = null;
    try { u = g && typeof g.url === "string" ? new URL(g.url) : null; } catch { u = null; }
    if (!g || !u || u.protocol !== "https:" || u.username || u.password || u.port) return null;
    const wrap = this.node(`${k}g`, "div", "source");
    const how = this.node(`${k}gh`, "p", "source-how");
    this.text(how, textOf(g.how ?? {}, this.langOf));
    const fresh = !this.nodes.has(`${k}ga`);
    const a = this.node(`${k}ga`, "a", "source-link");
    if (fresh) a.addEventListener("click", e => { if (!this.emit("alta-open-link", { host: a.dataset.host ?? "" }, true)) e.preventDefault(); });
    this.attr(a, "href", u.href);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.dataset.host = u.hostname;
    this.data("variant", "quiet", a);
    // The host and a short path ("t.me/BotFather"): the button says where it goes.
    const path = u.pathname.replace(/\/+$/, "");
    const where = path && (u.hostname + path).length <= 40 ? u.hostname + path : u.hostname;
    this.text(a, this.t("signin.link.open", { host: where }));
    const note = this.node(`${k}gn`, "span", "source-note");
    this.text(note, this.t("signin.opensIn"));
    this.kids(wrap, [how, a, note]);
    return wrap;
  }

  private secretField(f: FieldSpec): HTMLElement {
    const key = `ctl:${f.id}`;
    const el = this.node(key, "alta-secret-field" as "div", "control");
    el.setAttribute("label", textOf(f.label, this.langOf));
    const hint = textOf(f.hint, this.langOf);
    if (hint) el.setAttribute("hint", hint);
    if (f.required !== false) el.setAttribute("required", "");
    return el;
  }

  /** Submits: every problem shown, focus on the first; else `alta-values-submit` with the plain values. */
  submit() {
    if (!this.check()) return;
    this.submitted = true;
    this.emit("alta-values-submit", { values: planValues(this.fields, this.vals!) });
    this.requestRender();
  }
}
