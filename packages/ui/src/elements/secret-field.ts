// <alta-secret-field>: the only place a secret may be typed (docs/ui/DESIGN.md §7, AGENTS.md §2). A password field in a
// closed shadow root: the page cannot read it (there is no `value`, and `input` events stop at the boundary), the
// browser is told not to remember it, it is never prefilled, copy and cut are refused. The value leaves through one
// door: the client takes it (ui-core/secret.ts) for the body of the one request that carries it, and the field is
// cleared in the same tick. It is cleared too when the element is removed, when the page is hidden for good, and after
// ten minutes untouched.
import { SECRET_MAX } from "../../../../core/runs/inputs";
import { bindSecret, unbindSecret } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const SECRET_STATES = ["empty", "filled", "invalid", "sending", "sent", "unavailable"] as const;
const IDLE_MS = 10 * 60_000;
const REVEAL_MS = 10_000;

/** The look inside the shadow root: tokens only (custom properties cross the boundary). */
const STYLE = `
:host { display: block; }
.f { display: flex; flex-direction: column; gap: var(--aui-space-2, 8px); }
label { font-size: var(--aui-text-sm, 14px); color: var(--aui-color-ink, inherit); font-weight: var(--aui-weight-medium, 500); }
.row { display: flex; align-items: stretch; gap: 0; border: var(--aui-border, 1px) solid var(--aui-field-line, currentColor);
  border-radius: var(--aui-field-radius, 0); background: var(--aui-field-bg, transparent); }
.row:focus-within { outline: var(--aui-focus-width, 2px) solid var(--aui-color-focus, currentColor); outline-offset: 2px; }
:host([data-state="invalid"]) .row { border-color: var(--aui-color-bad, currentColor); }
:host([data-state="unavailable"]) .row { background: var(--aui-color-surface-2, transparent); border-style: dashed; }
input { flex: 1; min-width: 0; min-height: var(--aui-target, 44px); padding: 0 var(--aui-space-3, 12px); border: 0; outline: 0;
  background: transparent; color: var(--aui-field-ink, inherit); font: inherit; font-family: var(--aui-font-mono, monospace);
  font-size: var(--aui-text-md, 15px); letter-spacing: .04em; }
input::placeholder { color: var(--aui-color-muted, GrayText); }
button { border: 0; background: none; color: var(--aui-color-ink-soft, inherit); font: inherit; font-size: var(--aui-text-sm, 14px);
  padding: 0 var(--aui-space-3, 12px); cursor: pointer; }
button:focus-visible { outline: var(--aui-focus-width, 2px) solid var(--aui-color-focus, currentColor); outline-offset: -4px; }
.hint { font-size: var(--aui-text-xs, 12px); color: var(--aui-color-muted, GrayText); line-height: 1.45; }
.error { font-size: var(--aui-text-sm, 14px); color: var(--aui-color-bad, inherit); }
.error:empty, .hint:empty { display: none; }
.done { font-size: var(--aui-text-sm, 14px); color: var(--aui-color-ink-soft, inherit); }
[hidden] { display: none !important; }
`;

export class AltaSecretField extends AltaElement {
  static component = "secret-field";
  static get observedAttributes() { return ["lang", "label", "hint", "required", "min", "max", "reveal", "unavailable"]; }
  readonly #root: ShadowRoot;
  readonly #input: HTMLInputElement;
  readonly #label: HTMLLabelElement;
  readonly #hint: HTMLElement;
  readonly #error: HTMLElement;
  readonly #reveal: HTMLButtonElement;
  readonly #done: HTMLElement;
  #touched = false;
  #sent = false;
  #idle?: ReturnType<typeof setTimeout>;
  #shown?: ReturnType<typeof setTimeout>;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "closed", delegatesFocus: true });
    const style = document.createElement("style"); style.textContent = STYLE;
    const f = document.createElement("div"); f.className = "f";
    this.#label = document.createElement("label"); this.#label.part.add("label");
    const row = document.createElement("div"); row.className = "row";
    const input = this.#input = document.createElement("input");
    // The one password input of the library (tests/ui-secret.test.ts part 2).
    input.type = "password";
    for (const [k, v] of Object.entries({ autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", "data-1p-ignore": "", "data-lpignore": "true", "data-form-type": "other", "data-bwignore": "" })) input.setAttribute(k, v);
    input.part.add("input");
    input.id = "s";
    this.#label.htmlFor = "s";
    this.#hint = document.createElement("div"); this.#hint.className = "hint"; this.#hint.id = "h"; this.#hint.part.add("hint");
    this.#error = document.createElement("div"); this.#error.className = "error"; this.#error.id = "e"; this.#error.part.add("error");
    this.#error.setAttribute("aria-live", "polite");
    this.#reveal = document.createElement("button"); this.#reveal.type = "button"; this.#reveal.part.add("reveal");
    this.#done = document.createElement("div"); this.#done.className = "done"; this.#done.setAttribute("role", "status");
    input.setAttribute("aria-describedby", "h e");
    row.append(input, this.#reveal);
    f.append(this.#label, row, this.#hint, this.#error, this.#done);
    this.#root.append(style, f);

    // Nothing typed leaves as an event: input and change stop here; only whether it holds something does.
    for (const ev of ["input", "change", "keyup", "keypress", "beforeinput", "paste"] as const) input.addEventListener(ev, e => e.stopPropagation());
    input.addEventListener("input", () => { this.#sent = false; this.#armIdle(); this.#changed(); });
    input.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); this.emit("alta-secret-enter"); }
    });
    for (const ev of ["copy", "cut", "dragstart", "drop"] as const) input.addEventListener(ev, e => e.preventDefault());
    input.addEventListener("blur", () => { this.#touched = true; this.data("focus", null); this.requestRender(); });
    input.addEventListener("focus", () => this.data("focus", true));
    // Show: held down, or for ten seconds from the keyboard. Off unless the page allows it (`reveal`).
    this.#reveal.addEventListener("pointerdown", () => this.#show(true));
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) this.#reveal.addEventListener(ev, () => this.#show(false));
    this.#reveal.addEventListener("click", e => { if ((e as MouseEvent).detail === 0) { this.#show(true); this.#shown = setTimeout(() => this.#show(false), REVEAL_MS); } });
  }

  protected onConnect() {
    // The one door out: the client takes the value for its request body, and the field is empty in the same tick.
    // A check before the agreement (`keep`) leaves it typed.
    bindSecret(this, keep => { const v = this.#input.value; if (keep) return v; this.clear(); if (v) { this.#sent = true; this.requestRender(); } return v; });
    addEventListener("pagehide", this.#onHide);
  }
  protected onDisconnect() {
    this.clear();
    unbindSecret(this);
    removeEventListener("pagehide", this.#onHide);
    clearTimeout(this.#idle); clearTimeout(this.#shown);
  }
  /** The page is left (or put in the back-forward cache): nothing typed stays. */
  #onHide = () => this.clear();

  /** Whether the field holds something. Never what, nor how much. */
  get filled(): boolean { return this.#input.value.length > 0; }
  /** The field's label, for the agreement's "Fill in {field} first". */
  get label(): string { return this.getAttribute("label") ?? this.t("secret.label"); }
  /** Empties the field (no event carries what was there). */
  clear() {
    const had = this.#input.value.length > 0;
    this.#input.value = "";
    this.#show(false);
    clearTimeout(this.#idle);
    if (had) this.#changed();
  }
  focus(o?: FocusOptions) { this.#input.focus(o); }
  /** Shows a problem now (the agreement tried with it empty). */
  check(): boolean { this.#touched = true; this.renderNow(); return this.dataset.state !== "invalid"; }

  #lengthOk(): boolean {
    const n = this.#input.value.length, max = Math.min(Number(this.getAttribute("max")) || SECRET_MAX, SECRET_MAX), min = Number(this.getAttribute("min")) || 0;
    return n <= max && (n === 0 || n >= min);
  }
  #changed() {
    this.emit("alta-secret-change", { filled: this.filled, lengthOk: this.#lengthOk() });
    this.requestRender();
  }
  #armIdle() { clearTimeout(this.#idle); this.#idle = setTimeout(() => this.clear(), IDLE_MS); }
  #show(on: boolean) {
    if (on && !this.hasAttribute("reveal")) return;
    clearTimeout(this.#shown);
    this.#input.type = on ? "text" : "password";
    this.#reveal.textContent = this.t(on ? "secret.hide" : "secret.show");
  }

  protected render() {
    const unavailable = this.hasAttribute("unavailable");
    const required = this.hasAttribute("required");
    const tooLong = !this.#lengthOk();
    const missing = required && this.#touched && !this.filled && !this.#sent;
    const state = unavailable ? "unavailable" : this.#sent && !this.filled ? "sent" : tooLong || missing ? "invalid" : this.filled ? "filled" : "empty";
    this.setState(state);
    this.#label.textContent = this.label;
    this.#hint.textContent = this.getAttribute("hint") ?? this.t("secret.hint");
    this.#error.textContent = state === "invalid" ? this.t(tooLong ? "secret.tooLong" : "secret.required") : "";
    this.#input.setAttribute("aria-invalid", String(state === "invalid"));
    this.#input.required = required;
    this.#input.disabled = unavailable;
    if (unavailable && this.#input.value) this.clear();
    this.#reveal.hidden = !this.hasAttribute("reveal") || unavailable;
    if (!this.#reveal.textContent) this.#reveal.textContent = this.t("secret.show");
    this.#reveal.setAttribute("aria-label", this.t("secret.show"));
    this.#done.textContent = state === "sent" ? this.t("secret.sent") : state === "unavailable" ? this.t("secret.unavailable") : "";
  }
}
