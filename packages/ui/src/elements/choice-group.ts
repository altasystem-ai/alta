// <alta-choice-group>: one answer among a few, as cards (docs/ui/COMPONENTS.md §9). A choice this machine cannot take
// stays visible and reachable by keyboard, greyed with a lock mark and its reason in a sentence. A radio group: one
// tab stop, arrows move, Space or Enter picks; the pick settles after a short pause (`pick`), then `alta-picked`.
// A choice announced for later (`soon`) is shown greyed with "Soon". When one choice names an icon, each has its tile: the
// mark of the set (icons.ts), else the first letter of its label.
// Density `brief` (the panel on demand): the recommended one large, the others small under "Other choices", those for later
// under "Soon"; the choice is marked by its frame and "Continue" settles it. `even`: no large one, cards of one size.
// `held`: no "Continue" of its own, the page settles what is marked (`current`, `alta-choice-mark`).
import type { Choice } from "../../../../core/quests/standard";
import { choiceRows, duration, groupState, textOf, type ChoiceRow } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconTile } from "../icons";

export class AltaChoiceGroup extends AltaElement {
  static component = "choice-group";
  static get observedAttributes() { return ["lang", "value", "label", "columns", "locked", "density", "even", "held"]; }
  choices: Choice[] = [];
  private picking?: string;
  private rows: ChoiceRow[] = [];
  private focusId?: string;
  /** Brief: the choice marked, not yet settled by "Continue". */
  private marked?: string;
  get brief(): boolean { return this.getAttribute("density") === "brief"; }

  /** Brief: the choice in front now, settled or not (`held`: the page settles it with its own button). */
  get current(): string | undefined { return this.marked && this.rows.some(r => r.choice.id === this.marked && r.state !== "off") ? this.marked : undefined; }

  get value(): string | undefined { return this.getAttribute("value") ?? undefined; }
  set value(v: string | undefined) { if (v) this.setAttribute("value", v); else this.removeAttribute("value"); }

  protected render() {
    const lang = this.langOf;
    const locked = this.hasAttribute("locked");
    const brief = this.brief;
    this.data("density", brief ? "brief" : null);
    // Brief: the recommended one is marked first, else the answer already given.
    // One an earlier answer has since ruled out is no longer marked.
    const offered = brief ? choiceRows(this.choices, this.hostOf, undefined) : [];
    const can = (id: string | undefined) => offered.some(r => r.choice.id === id && r.off !== "answer");
    if (brief && !can(this.marked)) this.marked = can(this.value) ? this.value : offered.find(r => r.choice.recommended && !r.off)?.choice.id;
    const value = brief ? this.marked : this.picking ?? this.value;
    this.rows = choiceRows(this.choices, this.hostOf, value, locked);
    this.setState(groupState(value, { locked, picking: !!this.picking }));
    const cols = this.getAttribute("columns");
    this.data("columns", brief ? "1" : cols && ["1", "2", "3"].includes(cols) ? cols : String(Math.min(this.rows.length, 3) || 1));

    const group = this.node("group", "div", "group", { role: "radiogroup" });
    const label = this.getAttribute("label");
    this.attr(group, "aria-label", label);
    const keep = new Set<string>();
    const icons = this.rows.some(r => r.choice.icon);
    this.data("icons", icons ? true : null);
    const current = this.rows.find(r => r.choice.id === (this.focusId ?? value)) ?? this.rows.find(r => r.state !== "off") ?? this.rows[0];
    const even = this.hasAttribute("even");
    this.data("even", brief && even ? true : null);
    const rank = (r: ChoiceRow): "lead" | "other" | "soon" => r.off === "soon" ? "soon" : even ? "other" : r.choice.recommended && !r.off ? "lead" : "other";
    const lead = brief && this.rows.some(r => rank(r) === "lead");
    this.data("lead", lead ? true : null);
    const cards = this.rows.map(r => {
      const id = r.choice.id, k = `c:${id}`;
      for (const s of ["", "m", "i", "l", "h", "w", "t", "k", "x"]) keep.add(k + s);
      const card = this.button(k, "choice", () => this.pick(id));
      card.dataset.choice = id;
      card.dataset.state = r.state;
      this.data("rank", brief ? rank(r) : null, card);
      this.data("off", r.off ?? null, card);
      this.data("short", r.short?.join(" ") ?? null, card);
      this.attr(card, "role", "radio");
      this.attr(card, "aria-checked", String(value === id));
      this.attr(card, "aria-disabled", r.state === "off" || locked ? "true" : null);
      card.tabIndex = r === current ? 0 : -1;
      const med = brief ? null : this.node(`${k}m`, "span", "medallion", { "aria-hidden": "true" });
      const text = this.node(`${k}x`, "span", "choice-text");
      const name = this.node(`${k}l`, "span", "choice-label"); this.text(name, textOf(r.choice.label, lang));
      // Announced for later: what it is stays said, the tag says when.
      const soon = r.off === "soon";
      const hint = r.choice.hint && (!r.off || soon) ? this.node(`${k}h`, "span", "choice-hint") : null; if (hint) this.text(hint, textOf(r.choice.hint, lang));
      const why = r.off && !soon ? this.node(`${k}w`, "span", "choice-why", { id: `${this.uid}-w-${id}` }) : null;
      if (why) this.text(why, textOf(r.why, lang) || this.t("choice.off"));
      const tile = icons ? this.tile(`${k}i`, r.choice.icon, textOf(r.choice.label, lang)) : null;
      this.attr(card, "aria-describedby", why?.id ?? null);
      this.attr(card, "aria-label", brief && soon ? `${textOf(r.choice.label, lang)}, ${this.t("choice.soon")}` : null);
      this.kids(text, [name, hint, why]);
      // Brief: "Soon" is the heading over those cards.
      const tag = (soon && !brief) || (r.choice.recommended && !r.off) ? this.node(`${k}t`, "span", "tag") : null;
      if (tag) { tag.dataset.tag = soon ? "soon" : "recommended"; this.text(tag, this.t(soon ? "choice.soon" : "choice.recommended")); }
      const tick = value === id ? this.node(`${k}k`, "span", "tick", { "aria-hidden": "true" }) : null;
      this.kids(card, [med, tile, text, tag, tick, ...(this.slotted(`choice:${id}`) ?? [])]);
      return card;
    });
    this.forget("c:", keep);
    const ranked = (k: string) => cards.filter(c => c.dataset.rank === k);
    const part = (k: "other" | "soon", words: "choice.others" | "choice.soon") => {
      const list = ranked(k);
      if (!list.length || (k === "other" && !lead)) return list;
      const h = this.node(`h:${k}`, "p", "choice-heading", { "aria-hidden": "true" }); this.text(h, this.t(words));
      return [h, ...list];
    };
    this.kids(group, brief ? [...ranked("lead"), ...part("other", "choice.others"), ...part("soon", "choice.soon")] : cards);
    if (!group.dataset.keys) {
      group.dataset.keys = "1";
      group.addEventListener("keydown", e => this.onKey(e));
    }
    let note: HTMLElement | null = null;
    if (locked && value) { note = this.node("locked-note", "p", "note"); this.text(note, this.t("choice.locked")); }
    let go: HTMLButtonElement | null = null;
    if (brief && !locked && !this.hasAttribute("held")) {
      go = this.button("continue", "continue", () => this.settle());
      this.data("variant", "primary", go);
      this.text(go, this.t("panel.continue"));
      const ok = !!this.marked && this.rows.some(r => r.choice.id === this.marked && r.state !== "off");
      this.attr(go, "aria-disabled", ok && !this.picking ? null : "true");
    }
    this.root([group, note, go]);
  }

  /** The tile of a choice: its mark, else the first letter of its label. */
  private tile(key: string, name: string | undefined, label: string): HTMLElement {
    const box = this.node(key, "span", "icon", { "aria-hidden": "true" });
    return iconTile(box, name, label);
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
    if (this.brief) { if (!this.hasAttribute("locked")) { this.marked = id; this.focusId = id; this.requestRender(); this.emit("alta-choice-mark", { id }); } return; }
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
