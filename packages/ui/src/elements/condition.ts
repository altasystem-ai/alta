// <alta-condition>: the one state word of a part, a sign-in, a proof or a release, with its reason
// (alta-chart-extensions-0.2 §14; docs/ui/COMPONENTS.md §11). Always a word, never only a colour: the standard's words
// (content/copy/<lang>/conditions.json).
import { conditionWord, CONDITION_STATES, CONDITION_WORDS, REASONS, type ConditionWord, type StringKey } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

export const CONDITION_SIZES = ["dot", "tag", "line"] as const;
const ANNOUNCED: readonly ConditionWord[] = ["failed", "drifted"];

export class AltaCondition extends AltaElement {
  static component = "condition";
  static get observedAttributes() { return ["lang", "state", "reason", "since", "detail", "subject", "size", "action"]; }

  /** The state as the standard writes it (`NeedsInput`) or as a word (`needs-input`). */
  get word(): ConditionWord {
    const raw = this.getAttribute("state") ?? "unknown";
    const w = conditionWord(raw);
    return CONDITION_WORDS.includes(w) ? w : "unknown";
  }

  protected render() {
    const w = this.word;
    const size = (CONDITION_SIZES as readonly string[]).includes(this.getAttribute("size") ?? "") ? this.getAttribute("size")! : "tag";
    const reason = this.getAttribute("reason");
    const known = reason && (REASONS as readonly string[]).includes(reason) ? reason : null;
    this.setState(w);
    this.data("reason", known);
    this.data("size", size);

    const mark = this.node("mark", "span", "mark", { "aria-hidden": "true" });
    const word = this.node("word", "span");
    const subject = this.getAttribute("subject");
    const said = this.t(`condition.state.${CONDITION_STATES[CONDITION_WORDS.indexOf(w)]}` as StringKey);
    this.text(word, said);
    // A dot shows no word: the word is its accessible name, with the subject.
    this.data("sr", size === "dot" ? true : null, word);
    this.attr(this, "role", ANNOUNCED.includes(w) ? "status" : null);
    this.attr(this, "aria-label", subject ? `${subject}: ${said}` : null);

    let reasonNode: HTMLElement | null = null, since: HTMLElement | null = null, action: HTMLButtonElement | null = null;
    if (size === "line" && (known || this.getAttribute("detail"))) {
      reasonNode = this.node("reason", "span");
      this.text(reasonNode, known ? this.t(`condition.reason.${known}` as StringKey) : this.getAttribute("detail")!);
    }
    const at = this.getAttribute("since");
    if (size === "line" && at) {
      since = this.node("since", "time");
      this.attr(since, "datetime", at);
      const d = new Date(at);
      const when = isNaN(+d) ? at : d.toLocaleString(this.langOf, { dateStyle: "medium", timeStyle: "short" });
      this.text(since, this.t("condition.since", { time: when }));
    }
    const act = this.getAttribute("action");
    if (size !== "dot" && act && ["open-repair", "open-step", "retry"].includes(act)) {
      action = this.button("action", "action", () => this.emit("alta-condition-action", { action: this.getAttribute("action") }));
      this.data("variant", "link", action);
      this.text(action, this.t(`condition.action.${act}` as StringKey));
    }
    this.root([mark, word, reasonNode, since, action]);
  }
}
