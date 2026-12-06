// <alta-proof-badge>: whether a thing is proven, by what, and a way to ask for the check again
// (docs/ui/COMPONENTS.md §6). Draws the run store's proof when it has one, else its `result` attribute.
import { PROOF_STATES, proofState, type ProofState, type RunS, type StringKey } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const PROOF_ROLES = ["installed", "ready", "alive"] as const;

export class AltaProofBadge extends AltaElement {
  static component = "proof-badge";
  static get observedAttributes() { return ["lang", "result", "proof-role", "label", "recheck"]; }
  /** What was read, folded under the badge: the check's type and what it saw (never a secret). */
  detail?: string;
  private last?: ProofState;

  get proof(): ProofState {
    const s = this.storeOf?.get() as RunS | undefined;
    if (s && "proof" in s) return proofState(s);
    const r = this.getAttribute("result") as ProofState | null;
    return r && (PROOF_STATES as readonly string[]).includes(r) ? r : "unread";
  }

  protected render() {
    const p = this.proof;
    // A proof that just turned green plays the seal once (motion.css), and is announced once.
    const fresh = p === "pass" && this.last !== undefined && this.last !== "pass";
    if (p !== this.last) {
      this.data("fresh", fresh ? true : null);
      if (this.last !== undefined && (p === "pass" || p === "fail")) this.emit("alta-proof", { result: p });
    }
    this.last = p;
    this.setState(p);
    // `proof-role`, not `role`: an ARIA attribute is not borrowed for this.
    const role = this.getAttribute("proof-role");
    this.data("role", role && (PROOF_ROLES as readonly string[]).includes(role) ? role : null);

    const seal = this.node("seal", "span", "seal", { "aria-hidden": "true" });
    const mark = this.node("mark", "span");
    this.kids(seal, [mark]);
    this.data("pulse", p === "checking" || p === "late" ? true : null, mark);

    const label = this.node("label", "span");
    const own = this.getAttribute("label");
    const said = this.t(`proof.${p}` as StringKey);
    this.text(label, own && p === "pass" ? own : said);
    const status = this.node("status", "span", null, { role: "status", "aria-live": "polite" });
    this.data("sr", true, status);
    if (fresh) this.text(status, own ? `${own}: ${said}` : said);
    else if (p !== "pass") this.text(status, "");

    let detail: HTMLElement | null = null;
    if (this.detail) { detail = this.node("detail", "span"); this.text(detail, this.detail); }

    let recheck: HTMLButtonElement | null = null;
    if (this.hasAttribute("recheck") && (p === "fail" || p === "late" || p === "unverifiable")) {
      recheck = this.button("recheck", "recheck", () => {
        if (!this.emit("alta-check", { result: this.proof }, true)) return;
        this.storeOf?.send({ type: "recheck" });
      });
      this.data("variant", "link", recheck);
      this.text(recheck, this.t("proof.recheck"));
    }
    this.root([seal, label, detail, recheck, status]);
  }
}
