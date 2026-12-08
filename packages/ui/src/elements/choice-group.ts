// <alta-choice-group>: one answer among a few, as cards (docs/ui/COMPONENTS.md §9). A choice this machine cannot take
// stays visible and reachable by keyboard, greyed with a lock mark and its reason in a sentence. A radio group: one
// tab stop, arrows move, Space or Enter picks; the pick settles after a short pause (`pick`), then `alta-picked`.
// Density `brief` (the panel on demand): one row per choice, the choice is marked and "Continue" settles it.
// `many` (a step with `many`, such as the step `options`): boxes, any number ticked, none included, and one button
// ("Not now" while none is ticked, "Add" after) that settles the list: `alta-pick` (cancelable), then `alta-picked`
// `{ ids }`. A greyed box is never ticked.
import type { Choice } from "../../../../core/quests/standard";
import { choiceRows, duration, groupState, manyRows, textOf, toggleMany, type ChoiceRow } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export class AltaChoiceGroup extends AltaElement {
  static component = "choice-group";
  static get observedAttributes() { return ["lang", "value", "label", "columns", "locked", "density", "many"]; }
  choices: Choice[] = [];
  /** `many`: the ids ticked, in the choices' order (set it to show an answer already given). */
  picked: string[] = [];
  private picking?: string;
  private rows: ChoiceRow[] = [];
  private focusId?: string;
  /** Brief: the choice marked, not yet settled by "Continue". */
  private marked?: string;
  get brief(): boolean { return this.getAttribute("density") === "brief"; }

  get value(): string | undefined { return this.getAttribute("value") ?? undefined; }
  set value(v: string | undefined) { if (v) this.setAttribute("value", v); else this.removeAttribute("value"); }

  get many(): boolean { return this.hasAttribute("many"); }

  protected render() {
    if (this.many) { this.renderMany(); return; }
    this.data("many", null);
    const lang = this.langOf;
    const locked = this.hasAttribute("locked");
    const brief = this.brief;
    this.data("density", brief ? "brief" : null);
    // Brief: the recommended one is marked first, else the answer already given.
    if (brief && this.marked === undefined) this.marked = this.value ?? (this.choices.find(c => c.recommended)?.id);
    const value = brief ? this.marked : this.picking ?? this.value;
    this.rows = choiceRows(this.choices, this.hostOf, value, locked);
    this.setState(groupState(value, { locked, picking: !!this.picking }));
    const cols = this.getAttribute("columns");
    this.data("columns", brief ? "1" : cols && ["1", "2", "3"].includes(cols) ? cols : String(Math.min(this.rows.length, 3) || 1));

    const group = this.node("group", "div", "group", { role: "radiogroup" });
    const label = this.getAttribute("label");
    this.attr(group, "aria-label", label);
    const keep = new Set<string>();
    const current = this.rows.find(r => r.choice.id === (this.focusId ?? value)) ?? this.rows.find(r => r.state !== "off") ?? this.rows[0];
    const cards = this.rows.map(r => {
      const id = r.choice.id, k = `c:${id}`;
      for (const s of ["", "m", "l", "h", "w", "t", "k", "x"]) keep.add(k + s);
      const card = this.button(k, "choice", () => this.pick(id));
      card.dataset.choice = id;
      card.dataset.state = r.state;
      this.data("off", r.off ?? null, card);
      this.data("short", r.short?.join(" ") ?? null, card);
      this.attr(card, "role", "radio");
      this.attr(card, "aria-checked", String(value === id));
      this.attr(card, "aria-disabled", r.state === "off" || locked ? "true" : null);
      card.tabIndex = r === current ? 0 : -1;
      const med = this.node(`${k}m`, "span", "medallion", { "aria-hidden": "true" });
      const text = this.node(`${k}x`, "span", "choice-text");
      const name = this.node(`${k}l`, "span", "choice-label"); this.text(name, textOf(r.choice.label, lang));
      const hint = r.choice.hint && !r.off ? this.node(`${k}h`, "span", "choice-hint") : null; if (hint) this.text(hint, textOf(r.choice.hint, lang));
      const why = r.off ? this.node(`${k}w`, "span", "choice-why", { id: `${this.uid}-w-${id}` }) : null;
      if (why) this.text(why, textOf(r.why, lang) || this.t("choice.off"));
      this.attr(card, "aria-describedby", why?.id ?? null);
      this.kids(text, [name, hint, why]);
      const tag = r.choice.recommended && !r.off ? this.node(`${k}t`, "span", "tag") : null; if (tag) this.text(tag, this.t("choice.recommended"));
      const tick = value === id ? this.node(`${k}k`, "span", "tick", { "aria-hidden": "true" }) : null;
      this.kids(card, [med, text, tag, tick, ...(this.slotted(`choice:${id}`) ?? [])]);
      return card;
    });
    this.forget("c:", keep);
    this.kids(group, cards);
    if (!group.dataset.keys) {
      group.dataset.keys = "1";
      group.addEventListener("keydown", e => this.onKey(e));
    }
    let note: HTMLElement | null = null;
    if (locked && value) { note = this.node("locked-note", "p", "note"); this.text(note, this.t("choice.locked")); }
    let go: HTMLButtonElement | null = null;
    if (brief && !locked) {
      go = this.button("continue", "continue", () => this.settle());
      this.data("variant", "primary", go);
      this.text(go, this.t("panel.continue"));
      const ok = !!this.marked && this.rows.some(r => r.choice.id === this.marked && r.state !== "off");
      this.attr(go, "aria-disabled", ok && !this.picking ? null : "true");
    }
    this.root([group, note, go]);
  }

  /** Boxes: any number ticked, none included; one button settles the list. */
  private renderMany() {
    const lang = this.langOf;
    const locked = this.hasAttribute("locked");
    this.data("many", "true");
    this.data("density", null);
    this.rows = manyRows(this.choices, this.hostOf, this.picked);
    this.picked = this.picked.filter(id => this.rows.some(r => r.choice.id === id && r.state !== "off"));
    this.setState(locked ? "locked" : this.picked.length ? "picked" : "idle");
    const cols = this.getAttribute("columns");
    this.data("columns", cols && ["1", "2", "3"].includes(cols) ? cols : String(Math.min(this.rows.length, 3) || 1));
    const group = this.node("group", "div", "group", { role: "group" });
    this.attr(group, "aria-label", this.getAttribute("label") ?? this.t("choice.many.label"));
    const keep = new Set<string>();
    const cards = this.rows.map(r => {
      const id = r.choice.id, k = `c:${id}`;
      for (const s of ["", "m", "l", "h", "w", "k", "x"]) keep.add(k + s);
      const card = this.button(k, "choice", () => this.toggle(id));
      card.dataset.choice = id;
      card.dataset.state = r.state;
      this.data("off", r.off ?? null, card);
      this.data("short", r.short?.join(" ") ?? null, card);
      this.attr(card, "role", "checkbox");
      const on = r.state === "picked";
      this.attr(card, "aria-checked", String(on));
      this.attr(card, "aria-disabled", r.state === "off" || locked ? "true" : null);
      card.tabIndex = 0;
      const med = this.node(`${k}m`, "span", "medallion", { "aria-hidden": "true" });
      const text = this.node(`${k}x`, "span", "choice-text");
      const name = this.node(`${k}l`, "span", "choice-label"); this.text(name, textOf(r.choice.label, lang));
      const hint = r.choice.hint && !r.off ? this.node(`${k}h`, "span", "choice-hint") : null; if (hint) this.text(hint, textOf(r.choice.hint, lang));
      const why = r.off ? this.node(`${k}w`, "span", "choice-why", { id: `${this.uid}-w-${id}` }) : null;
      if (why) this.text(why, textOf(r.why, lang) || this.t("choice.off"));
      this.attr(card, "aria-describedby", why?.id ?? null);
      this.kids(text, [name, hint, why]);
      const tick = on ? this.node(`${k}k`, "span", "tick", { "aria-hidden": "true" }) : null;
      this.kids(card, [med, text, tick, ...(this.slotted(`choice:${id}`) ?? [])]);
      return card;
    });
    this.forget("c:", keep);
    this.kids(group, cards);
    let note: HTMLElement | null = null;
    if (locked) { note = this.node("locked-note", "p", "note"); this.text(note, this.t("choice.locked")); }
    let go: HTMLButtonElement | null = null;
    if (!locked) {
      go = this.button("continue", "continue", () => this.settleMany());
      this.data("variant", this.picked.length ? "primary" : "quiet", go);
      this.text(go, this.t(this.picked.length ? "choice.many.add" : "choice.many.none"));
    }
    this.root([group, note, go]);
  }

  /** `many`: ticks or unticks a box (a greyed one says why instead). */
  private toggle(id: string) {
    const r = this.rows.find(x => x.choice.id === id);
    if (!r || this.hasAttribute("locked")) return;
    if (r.state === "off") { this.emit("alta-choice-off", { id, reason: r.off }); return; }
    this.picked = toggleMany(this.rows, this.picked, id);
    this.requestRender();
  }

  /** `many`: the button settles the list ticked, none included (the page may veto it). */
  private settleMany() {
    if (this.hasAttribute("locked")) return;
    const ids = [...this.picked];
    if (!this.emit("alta-pick", { ids }, true)) return;
    this.emit("alta-picked", { ids });
  }

  /** Brief: "Continue" settles the marked choice (the page may veto it, as a pick). */
  private settle() {
    const id = this.marked;
    const r = this.rows.find(x => x.choice.id === id);
    if (!id || !r || r.state === "off" || this.picking) return;
    if (!this.emit("alta-pick", { id }, true)) return;
    this.picking = id;
    this.value = id;
    this.picking = undefined;
    this.emit("alta-picked", { id });
  }

  private onKey(e: KeyboardEvent) {
    const cards = [...this.querySelectorAll<HTMLButtonElement>('[data-part="choice"]')];
    const i = cards.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "Home" ? -i : e.key === "End" ? cards.length - 1 - i : 0;
    if (!d) return;
    e.preventDefault();
    const n = cards[(i + d + cards.length) % cards.length];
    cards.forEach(c => { c.tabIndex = c === n ? 0 : -1; });
    this.focusId = n.dataset.choice;
    n.focus();
  }

  /** Picks a choice: asks the page (cancelable), marks it at once, settles after the pick pause. */
  pick(id: string) {
    const r = this.rows.find(x => x.choice.id === id);
    if (!r) return;
    if (r.state === "off") { this.emit("alta-choice-off", { id, reason: r.off }); return; }
    if (this.brief) { if (!this.hasAttribute("locked")) { this.marked = id; this.focusId = id; this.requestRender(); } return; }
    if (this.hasAttribute("locked") || this.value === id || this.picking) return;
    if (!this.emit("alta-pick", { id }, true)) return;
    this.picking = id;
    this.focusId = id;
    this.requestRender();
    setTimeout(() => {
      this.picking = undefined;
      this.value = id;
      this.emit("alta-picked", { id });
    }, duration("pick", this));
  }
}
