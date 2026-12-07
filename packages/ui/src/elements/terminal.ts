// <alta-terminal>: what a run does, as a terminal would show it, for the person who wants to see it and for debugging.
// The exact command after a prompt, with a Copy button; then the run's output as it arrives (its log), each line with
// its emphasis (ok, fail, warn), links drawn as text, the end kept in view while the person has not scrolled up.
// Never shown by default: plan cards and run progress fold it under "Details" or "Show log".
//
// Its data: `command` and `lines` given by the page, else the run of the nearest store (the plan card's command, or
// the Terminal way's command when the run went there; the run's log). Every line and the command pass through
// `maskLine` (keys, tokens, a password after `password=`, a code in a link's query become •••): the server already
// scrubs what was typed in the page, this is a second net for what a program prints.
import { maskLine, terminalMark, terminalPieces, type RunS } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

/** Lines kept in the view (the oldest go first). */
const MAX_LINES = 500;

export class AltaTerminal extends AltaElement {
  static component = "terminal";
  static get observedAttributes() { return ["lang", "command", "label"]; }
  /** Lines given by the page (else the store's run log). */
  lines?: (string | { msg: string })[];
  private pinned = true;
  private wired = false;
  private copied = false;

  private get run(): RunS | undefined { return this.storeOf?.get() as RunS | undefined; }

  /** The command shown after the prompt: the attribute, else the way the run went (Terminal), else the card's. */
  get commandText(): string {
    const own = this.getAttribute("command");
    if (own) return own;
    const s = this.run, card = s?.plan?.card;
    const viaTerminal = s?.run?.result?.way === "terminal" || !!s?.run?.result?.window;
    return (viaTerminal ? card?.terminalCommand ?? s?.run?.result?.command : undefined) ?? card?.command ?? s?.run?.result?.command ?? "";
  }

  protected render() {
    const s = this.run;
    const raw = this.lines ?? s?.run?.log ?? [];
    const lines = raw.slice(-MAX_LINES).map(l => maskLine(typeof l === "string" ? l : l.msg));
    const going = !!s && ["agreeing", "running", "waiting", "stopping"].includes(s.state);
    this.setState(going ? "live" : lines.length ? "ended" : "idle");
    this.attr(this, "role", "group");
    this.attr(this, "aria-label", this.getAttribute("label") ?? this.t("terminal.label"));

    // The command, after a prompt, and Copy.
    const cmd = this.commandText ? maskLine(this.commandText) : "";
    let head: HTMLElement | null = null;
    if (cmd) {
      head = this.node("head", "div", "head");
      const prompt = this.node("prompt", "span", "prompt", { "aria-hidden": "true" });
      this.text(prompt, "$");
      const code = this.node("command", "code", "command");
      this.text(code, cmd);
      const copy = this.button("copy", "copy", () => {
        // The text as shown (masked): what is copied is what the person sees.
        void navigator.clipboard?.writeText(cmd).catch(() => {});
        this.copied = true; this.requestRender();
        setTimeout(() => { this.copied = false; this.requestRender(); }, 1600);
      });
      this.data("variant", "link", copy);
      this.text(copy, this.copied ? this.t("ui.copied") : this.t("ui.copy"));
      this.kids(head, [prompt, code, copy]);
    }

    // The output: one line each, with its emphasis; links are text the person can select (never followed from here).
    const out = this.node("output", "ol", "output", { tabindex: "0" });
    this.attr(out, "aria-label", this.t("terminal.output"));
    this.attr(out, "aria-live", going ? "off" : null);
    if (!this.wired) {
      this.wired = true;
      // The end stays in view until the person scrolls up; back at the end, it follows again.
      out.addEventListener("scroll", () => { this.pinned = out.scrollTop + out.clientHeight >= out.scrollHeight - 8; });
    }
    const keep = new Set<string>();
    const rows = lines.map((text, i) => {
      const k = `ln${i}`; keep.add(k);
      const li = this.node(k, "li", "line");
      li.dataset.mark = terminalMark(text);
      const pieces = terminalPieces(text);
      const sig = JSON.stringify(pieces);
      if (li.dataset.sig !== sig) {
        li.dataset.sig = sig;
        li.replaceChildren(...pieces.map(p => {
          if (!p.link) return document.createTextNode(p.text);
          const u = document.createElement("span");
          u.dataset.part = "link";
          u.textContent = p.text;
          return u;
        }));
      }
      return li;
    });
    this.forget("ln", keep);
    let empty: HTMLElement | null = null;
    if (!rows.length) { empty = this.node("empty", "li", "empty"); this.text(empty, this.t("terminal.empty")); }
    this.kids(out, rows.length ? rows : [empty]);
    this.root([head, out]);
    if (this.pinned) requestAnimationFrame(() => { out.scrollTop = out.scrollHeight; });
  }
}
