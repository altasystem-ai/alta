// <alta-achievement-toast>: a proof that turned green, said shortly and without blocking (docs/ui/COMPONENTS.md §14).
// role="status", never an alert, never takes the focus; a close button; paused while hovered or focused; under
// reduced motion it appears and goes without moving. `AltaAchievementToast.show({...})` shows them one at a time.
import { duration } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const TOAST_KINDS = ["proof", "quest", "chart"] as const;
export interface ToastInput { heading: string; text?: string; kind?: (typeof TOAST_KINDS)[number]; duration?: number; icon?: string }

export class AltaAchievementToast extends AltaElement {
  static component = "achievement-toast";
  static get observedAttributes() { return ["lang", "heading", "text", "kind", "duration", "open"]; }
  private phase: "hidden" | "entering" | "shown" | "leaving" = "hidden";
  private timer?: ReturnType<typeof setTimeout>;
  private left = 0;
  private startedAt = 0;
  private paused = false;
  private wired = false;
  private resolveClosed?: () => void;

  private static queue: { input: ToastInput; host: Element }[] = [];
  private static busy = false;
  /** Shows a toast in `host` (default: document.body), after the ones already waiting. */
  static show(input: ToastInput, host: Element = document.body): void {
    this.queue.push({ input, host });
    if (!this.busy) void this.next();
  }
  private static async next() {
    const job = this.queue.shift();
    if (!job) { this.busy = false; return; }
    this.busy = true;
    const t = document.createElement("alta-achievement-toast") as AltaAchievementToast;
    t.setAttribute("heading", job.input.heading);
    if (job.input.text) t.setAttribute("text", job.input.text);
    t.setAttribute("kind", job.input.kind ?? "proof");
    if (job.input.duration !== undefined) t.setAttribute("duration", String(job.input.duration));
    job.host.append(t);
    await t.open();
    t.remove();
    void this.next();
  }

  protected onConnect() {
    if (!this.wired) {
      this.wired = true;
      const pause = () => { if (this.phase !== "shown" || this.paused) return; this.paused = true; clearTimeout(this.timer); this.left -= Date.now() - this.startedAt; };
      const resume = () => { if (!this.paused) return; this.paused = false; this.arm(); };
      this.addEventListener("mouseenter", pause); this.addEventListener("mouseleave", resume);
      this.addEventListener("focusin", pause); this.addEventListener("focusout", resume);
      this.addEventListener("animationend", () => {
        if (this.phase === "entering") { this.phase = "shown"; this.emit("alta-toast-shown"); this.arm(); this.requestRender(); }
        else if (this.phase === "leaving") this.hide();
      });
    }
    if (this.hasAttribute("open") && this.phase === "hidden") void this.open();
  }
  protected onDisconnect() { clearTimeout(this.timer); }

  /** Shows it; resolves when it is closed (by its timer or by the person). */
  open(): Promise<void> {
    clearTimeout(this.timer);
    this.left = Number(this.getAttribute("duration") ?? 5000);
    const moving = duration("base", this) > 0;
    this.phase = moving ? "entering" : "shown";
    this.renderNow();
    if (!moving) { this.emit("alta-toast-shown"); this.arm(); }
    return new Promise(r => { this.resolveClosed = r; });
  }
  /** Closes it now. */
  close(by: "timer" | "person" = "person") {
    if (this.phase === "hidden" || this.phase === "leaving") return;
    clearTimeout(this.timer);
    this.closedBy = by;
    if (duration("fast", this) > 0) { this.phase = "leaving"; this.renderNow(); } else this.hide();
  }
  private closedBy: "timer" | "person" = "timer";
  private hide() {
    this.phase = "hidden"; this.renderNow();
    this.emit("alta-toast-closed", { by: this.closedBy });
    this.resolveClosed?.(); this.resolveClosed = undefined;
  }
  private arm() {
    if (this.left <= 0 && this.getAttribute("duration") === "0") return;
    this.startedAt = Date.now();
    this.timer = setTimeout(() => this.close("timer"), Math.max(0, this.left));
  }

  protected render() {
    this.setState(this.phase);
    const kind = this.getAttribute("kind");
    this.data("kind", kind && (TOAST_KINDS as readonly string[]).includes(kind) ? kind : "proof");
    this.attr(this, "role", "status");
    this.attr(this, "aria-live", "polite");
    this.attr(this, "hidden", this.phase === "hidden");
    const icon = this.node("icon", "span", "icon", { "aria-hidden": "true" });
    this.kids(icon, [this.node("icon-mark", "span", null)]);
    const heading = this.node("heading", "p");
    this.text(heading, this.getAttribute("heading") ?? this.t(`toast.${(this.dataset.kind ?? "proof") as "proof"}`));
    const text = this.getAttribute("text") ? this.node("text", "p") : null;
    if (text) this.text(text, this.getAttribute("text")!);
    const body = this.node("body", "div", "body");
    this.kids(body, [heading, text]);
    const close = this.button("close", "close", () => this.close("person"));
    this.attr(close, "aria-label", this.t("ui.close"));
    this.text(close, "×");
    this.root([icon, body, close]);
  }
}
