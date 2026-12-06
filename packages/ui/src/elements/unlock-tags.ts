// <alta-unlock-tags>: "Unlocks", what finishing this gives, as tags at the bottom of the rail
// (docs/ui/COMPONENTS.md §12). A tag is a button only when the page says it leads somewhere (`interactive`);
// otherwise plain text. Locked is said in words ("after this quest"), never by colour alone.
import { textOf, type StringKey, type UnlockItem } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const UNLOCK_KINDS = ["skill", "agent", "automation", "chart", "quest"] as const;

export class AltaUnlockTags extends AltaElement {
  static component = "unlock-tags";
  static get observedAttributes() { return ["lang", "label", "max", "interactive"]; }
  private _items: UnlockItem[] = [];
  get items(): UnlockItem[] { return this._items; }
  set items(v: UnlockItem[]) { this._items = v ?? []; this.requestRender(); }

  protected render() {
    const items = this._items;
    const open = items.filter(i => i.unlocked).length;
    this.setState(items.length && open === items.length ? "unlocked" : open ? "partial" : "locked");
    const label = this.node("label", "h3", "label", { id: `${this.uid}-l` });
    this.text(label, this.getAttribute("label") ?? this.t("unlock.label"));
    const list = this.node("list", "ul", "list");
    this.attr(list, "aria-labelledby", label.id);
    const max = Number(this.getAttribute("max")) || items.length;
    const shown = items.slice(0, max);
    const interactive = this.hasAttribute("interactive");
    const keep = new Set<string>();
    const lis = shown.map((it, i) => {
      const k = `tag${i}`; keep.add(k); keep.add(`${k}i`); keep.add(`${k}m`); keep.add(`${k}t`); keep.add(`${k}s`);
      const li = this.node(k, "li", "tag");
      this.data("state", it.unlocked ? "unlocked" : "locked", li);
      this.data("kind", (UNLOCK_KINDS as readonly string[]).includes(it.kind) ? it.kind : "skill", li);
      const inner = interactive ? this.button(`${k}i`, "tag-button", () => this.emit("alta-unlock-open", { kind: it.kind, id: it.id })) : this.node(`${k}i`, "span", "tag-text");
      const mark = this.node(`${k}m`, "span", "tag-mark", { "aria-hidden": "true" });
      const text = this.node(`${k}t`, "span", null);
      this.text(text, textOf(it.label, this.langOf));
      const sr = this.node(`${k}s`, "span", null);
      this.data("sr", true, sr);
      this.text(sr, `${this.t(`unlock.kind.${it.kind}` as StringKey)}${it.unlocked ? "" : `, ${this.t("unlock.after")}`}`);
      this.attr(inner, "title", it.unlocked ? null : this.t("unlock.after"));
      this.kids(inner, [mark, text, sr]);
      this.kids(li, [inner]);
      return li;
    });
    this.forget("tag", keep);
    let more: HTMLElement | null = null;
    if (items.length > shown.length) {
      more = this.node("more", "li", "more");
      this.text(more, `+${items.length - shown.length}`);
    }
    this.kids(list, [...lis, more]);
    this.root([label, list]);
  }
}
