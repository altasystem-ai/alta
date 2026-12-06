// <alta-narrator-line>: one line said by the guide (docs/ui/COMPONENTS.md §13): why this step, what just happened.
// The whole sentence is in the DOM at once; the typing is visual only (a clip, motion.css), so a screen reader reads
// it once. It goes to the polite region only when it is news (the text changed after the first draw).
import { motionOff, textOf, type Text } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const NARRATOR_TONES = ["plain", "good", "warn"] as const;

export class AltaNarratorLine extends AltaElement {
  static component = "narrator-line";
  static get observedAttributes() { return ["lang", "speaker", "avatar", "typing", "tone", "text"]; }
  private _text?: Text;
  /** `{name}` replacements in the line. */
  vars?: Record<string, string>;
  private shown = "";
  private typing = false;

  /** The line (`Text`). Named `line`, not `text`: `text` is the element's own writer. The `text` attribute works too. */
  get line(): Text { return this._text ?? this.getAttribute("text"); }
  set line(v: Text) { this._text = v; this.requestRender(); }

  private sentence(): string {
    let s = textOf(this.line, this.langOf);
    for (const [k, v] of Object.entries(this.vars ?? {})) s = s.split(`{${k}}`).join(v);
    return s;
  }

  protected render() {
    const line = this.sentence();
    const tone = this.getAttribute("tone");
    this.data("tone", tone && (NARRATOR_TONES as readonly string[]).includes(tone) ? tone : "plain");
    const fresh = line !== this.shown;
    const off = this.getAttribute("typing") === "off" || motionOff(this);
    if (fresh) {
      const first = this.shown === "";
      this.shown = line;
      this.typing = !!line && !off;
      if (!this.typing && line) queueMicrotask(() => this.emit("alta-said"));
      const live = this.node("live", "span", null, { role: "status", "aria-live": "polite" });
      this.data("sr", true, live);
      this.text(live, first ? "" : line);
    }
    this.setState(!line ? "idle" : this.typing ? "typing" : "said");

    // The avatar: an image of the page's own origin, else a quiet mark (the Daemon's rings in the game).
    const src = this.getAttribute("avatar");
    let avatar: HTMLElement;
    const own = this.slotted("avatar");
    if (own) { avatar = this.node("avatar", "span"); this.kids(avatar, own); }
    else if (src && safeImage(src)) {
      avatar = this.node("avatar", "span");
      const img = this.node("avatar-img", "img", null, { alt: "" });
      this.attr(img, "src", src);
      this.kids(avatar, [img]);
    } else { avatar = this.node("avatar", "span"); this.kids(avatar, []); }
    this.attr(avatar, "aria-hidden", "true");

    const speaker = this.node("speaker", "span");
    this.text(speaker, this.getAttribute("speaker") ?? this.t("narrator.speaker"));
    const bubble = this.node("bubble", "div");
    const text = this.node("text", "p");
    if (fresh && !text.dataset.wired) {
      text.dataset.wired = "1";
      text.addEventListener("animationend", () => { if (this.typing) { this.typing = false; this.requestRender(); this.emit("alta-said"); } });
    }
    if (fresh) {
      this.text(text, line);
      // The typing time follows the length of the line (a quick reader's pace), bounded.
      text.style.setProperty("--aui-type-steps", String(Math.max(8, Math.min(120, line.length))));
      if (this.typing) { this.data("typing", null, text); void text.offsetWidth; }
      this.data("typing", this.typing ? true : null, text);
    } else this.data("typing", this.typing ? true : null, text);
    const caret = this.node("caret", "span", "caret", { "aria-hidden": "true" });
    this.kids(bubble, [text, caret]);
    const actions = this.slotted("actions");
    const head = this.node("head", "div", "head");
    this.kids(head, [speaker]);
    const main = this.node("main", "div", "main");
    this.kids(main, [head, bubble, ...(actions ?? [])]);
    this.root([avatar, main, this.nodes.get("live")!]);
  }
}

/** An avatar is shown only from the page's own origin (or a data: image the page made). */
function safeImage(src: string): boolean {
  try { const u = new URL(src, location.href); return u.origin === location.origin || u.protocol === "data:"; } catch { return false; }
}
