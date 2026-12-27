// <alta-agreement>: the owner's yes (docs/ui/COMPONENTS.md §4). Mode `plan`: the primary action under a plan card,
// which sends the agreement and nothing else. Mode `consent`: "What this asks for", a list to read, then an explicit
// approval (nothing is ticked for the owner).
//
// Secrets: `secrets` maps a name to an <alta-secret-field>. The element hands the fields themselves to the client
// (`secretsFrom`); it never reads a value. While a required field is empty the state is `invalid` and the action
// says what to fill.
import { agreementState, textOf, type RunS, type StringKey, type Text } from "../../../ui-core/src/index";
import { AltaElement } from "../base";

/** One line of the consent list. */
export interface Ask { kind: "capability" | "permission" | "signin" | "service" | "repair"; name: Text; why?: Text; new?: boolean }
export const ASK_KINDS = ["capability", "permission", "signin", "service", "repair"] as const;

/** What a secret field shows the agreement: whether it holds something, never what. `data-phrase`: its label as said inside a sentence. */
interface SecretLike extends HTMLElement { readonly filled: boolean; readonly label?: string }
/**
 * The step's form (an <alta-values-form>): with one, this action is the step's only button. While a field is not right
 * it says what to fill and, pressed, shows the form's problems; while the plan follows the fields, pressed, it plans now.
 */
interface FormLike extends HTMLElement { readonly problems: number; check(): boolean; submit(): void }

const VERBS: Record<string, StringKey> = {
  install: "agree.verb.install", signin: "agree.verb.signin", "turn-on": "agree.verb.turnOn", open: "agree.verb.open", remove: "agree.verb.remove", go: "agree.verb",
};
/** Whether an executor takes something off the machine: its action never says "Install", its card says when there is no way back. */
export const removes = (executor: string | undefined): boolean => /\.(remove|archive|disconnect)$/.test(executor ?? "");
/** The default verb of an executor: removals remove, setup and installs install, sign-ins sign in. */
export function verbOf(executor: string | undefined): StringKey {
  if (!executor) return "agree.verb";
  // A clean start installs nothing: it sets the previous install aside.
  if (executor === "setup.fresh-start") return "agree.verb";
  if (removes(executor)) return "agree.verb.remove";
  if (/^signin\b|\.signin\b|login/.test(executor)) return "agree.verb.signin";
  if (/^(setup|install|pkg|brew|app|openclaw|agent)\b/.test(executor) || /\.install$/.test(executor)) return "agree.verb.install";
  if (/^(service|launchd|start)\b/.test(executor)) return "agree.verb.turnOn";
  if (/^(connector|channel)\.connect$/.test(executor)) return "agree.verb.connect";
  if (/^open\b/.test(executor)) return "agree.verb.open";
  return "agree.verb";
}

export class AltaAgreement extends AltaElement {
  static component = "agreement";
  static get observedAttributes() { return ["lang", "mode", "verb", "cta", "way", "disabled", "decline", "require-read", "invalid", "density"]; }
  /** name → <alta-secret-field>: handed to the client as they are. */
  secrets?: Record<string, SecretLike>;
  /** The step's form, when it has one (see FormLike). */
  form?: FormLike;
  /** The executor of the step, for the button's verb before any plan and while a missing program is in front. */
  executor?: string;
  /** Consent mode: what the install asks for. */
  asks?: Ask[];
  private read = false;
  private lastState = "";
  private consented = false;

  // A secret field of this agreement typed or cleared (wherever it sits in the page) changes whether it is ready.
  // So does a field of the step's form.
  protected onConnect() { document.addEventListener("alta-secret-change", this.onSecret); document.addEventListener("alta-values-change", this.onForm); document.addEventListener("alta-values-valid", this.onForm); }
  protected onDisconnect() { document.removeEventListener("alta-secret-change", this.onSecret); document.removeEventListener("alta-values-change", this.onForm); document.removeEventListener("alta-values-valid", this.onForm); }
  private onSecret = (e: Event) => { if (Object.values(this.secrets ?? {}).includes(e.target as SecretLike)) this.requestRender(); };
  private onForm = (e: Event) => { if (this.form && e.target === this.form) this.requestRender(); };

  get mode(): "plan" | "consent" { return this.getAttribute("mode") === "consent" ? "consent" : "plan"; }
  private get run(): RunS | undefined { return this.storeOf?.get() as RunS | undefined; }
  /** The first secret field still empty, if any. */
  private emptySecret(): SecretLike | undefined { return Object.values(this.secrets ?? {}).find(f => !f.filled); }

  protected render() { if (this.mode === "consent") this.renderConsent(); else this.renderPlan(); }

  /** Says, once, that the action was agreed or refused. */
  private say(state: string, s: RunS | undefined) {
    if (state === this.lastState) return;
    this.lastState = state;
    if (state === "agreed" && s?.run) this.emit("alta-agreed", { runId: s.run.id });
    if (state === "refused") this.emit("alta-refused", { code: s?.refusal ?? "other" });
  }
  /** Called by the plan card before it takes this button out: a run that began is said while the button is in the page. */
  leave() { const s = this.run; if (s && this.isConnected) this.say(agreementState(s), s); }

  private renderPlan() {
    const s = this.run;
    const empty = this.emptySecret();
    const bad = this.form?.problems ?? 0;
    let state = s ? agreementState(s, !!empty || bad > 0 || this.hasAttribute("invalid")) : "idle";
    if (this.hasAttribute("disabled") && (state === "ready" || state === "invalid")) state = "disabled";
    this.setState(state);
    this.say(state, s);

    // The `way` attribute: the way the action agrees to (a sign-in switched to the tool's own window: "terminal").
    const action = this.button("action", "action", () => this.agree(this.getAttribute("way") ?? undefined));
    const verbKey = VERBS[this.getAttribute("verb") ?? ""] ?? (this.getAttribute("verb")?.startsWith("agree.") ? this.getAttribute("verb") as StringKey : verbOf(this.executor ?? s?.plan?.executor));
    // `cta`: the words of the step or of its card ("Start clean"), in place of the executor's verb.
    const verb = this.getAttribute("cta") || this.t(verbKey);
    const busy = state === "agreeing" || state === "queued";
    const off = state !== "ready";
    const fill = bad === 1 && !empty ? this.t("agree.fillField") : empty && !bad && !empty.dataset.phrase ? this.t("agree.fillField") : empty?.label && !bad ? this.t("agree.fill", { field: empty.dataset.phrase ?? empty.label }) : this.t("agree.fillSome");
    this.text(action, state === "queued" ? this.t("agree.queued.busy") : busy ? this.t("agree.agreeing") : verb);
    // What is missing is said to a screen reader; the hand is led to the field when the button is pressed.
    this.attr(action, "aria-description", state === "invalid" ? fill : null);
    // Never removed while it works: disabled for the hand, still reachable and named.
    this.attr(action, "aria-disabled", off ? "true" : null);
    this.attr(action, "aria-busy", busy || s?.state === "planning" ? "true" : null);

    let alternative: HTMLButtonElement | null = null;
    const ways = s?.plan?.card.ways ?? [];
    // Brief (the panel on demand): the other way is under the card's "Details".
    if (this.getAttribute("density") !== "brief" && ways.includes("terminal") && ways[0] !== "terminal" && !this.hasAttribute("way") && (state === "ready" || state === "invalid")) {
      alternative = this.button("alternative", "alternative", () => this.agree("terminal"));
      this.data("variant", "link", alternative);
      this.text(alternative, this.t("agree.terminal"));
    }
    let decline: HTMLButtonElement | null = null;
    if (this.hasAttribute("decline") && (state === "ready" || state === "invalid")) {
      decline = this.button("decline", "decline", () => { this.emit("alta-decline"); this.storeOf?.send({ type: "decline" }); });
      this.data("variant", "link", decline);
      this.text(decline, this.t("agree.decline"));
    }
    let note: HTMLElement | null = null;
    const noteKey: StringKey | null =
      state === "refused" ? (s?.refusal === "capability" ? "agree.refused.capability" : "agree.refused")
      : state === "declined" ? "agree.declined"
      : s?.secretsComing ? "secret.unavailable"
      // The plan is still being read (a busy machine can take a while): said, never a silent greyed button.
      : s?.state === "planning" ? "agree.preparing" : null;
    // Another action goes first: named, waited for, then this one starts by itself (the run store asks again).
    if (state === "queued") {
      const action = s?.holder?.title ? textOf(s.holder.title, this.langOf) : "";
      note = this.node("note", "p", "note", { role: "status" });
      this.text(note, action ? this.t("agree.queued", { action }) : this.t("agree.queued.some"));
    } else if (noteKey) { note = this.node("note", "p", "note", state === "refused" ? { role: "alert" } : noteKey === "agree.preparing" ? { role: "status" } : {}); this.text(note, this.t(noteKey)); }
    let again: HTMLButtonElement | null = null;
    if (state === "refused" || state === "declined") {
      again = this.button("again", "again", () => this.storeOf?.send({ type: state === "refused" ? "retry" : "plan" }));
      this.data("variant", "quiet", again);
      this.text(again, state === "declined" ? verb : this.t("run.retry"));
    }
    if (state === "queued") {
      again = this.button("again", "again", () => this.storeOf?.send({ type: "stop" }));
      this.data("variant", "quiet", again);
      this.text(again, this.t("agree.queued.stop"));
    }
    const showAction = state !== "refused" && state !== "declined";
    this.root([...(this.slotted("before-action") ?? []), showAction ? action : null, again, alternative, decline, note, ...(this.slotted("legal") ?? [])]);
  }

  /** Agrees: asks the page (cancelable), then sends the agreement with the secret fields themselves. */
  agree(way?: string) {
    const s = this.run;
    // The tool's own window asks for the secret itself: an empty secret field does not hold that way back.
    const terminalOk = way === "terminal" && this.dataset.state === "invalid" && !this.hasAttribute("invalid");
    if (!s?.plan || !(this.dataset.state === "ready" || terminalOk)) {
      // A field of the step's form not right: the form shows its problems and focuses the first. Else an empty
      // secret: focus it, the action said what to fill.
      if (this.dataset.state === "invalid" && this.form && this.form.problems > 0) { this.form.check(); return; }
      if (this.dataset.state === "invalid") (this.emptySecret() as (SecretLike & { focus(): void }) | undefined)?.focus();
      // The plan follows the form's fields: pressed meanwhile, it is made now (agreeing stays a press on the plan).
      else if (this.form && s && ["idle", "stale"].includes(s.state)) this.form.submit();
      return;
    }
    if (!this.emit("alta-agree", { planId: s.plan.planId, executor: s.plan.executor, ...(way ? { way } : {}) }, true)) return;
    const secretsFrom = way !== "terminal" && this.secrets && Object.keys(this.secrets).length ? { ...this.secrets } as Record<string, object> : undefined;
    this.storeOf?.send({ type: "agree", ...(way ? { way } : {}), ...(secretsFrom ? { secretsFrom } : {}) });
  }

  // ------------------------------------------------------------------------------------------ consent

  private renderConsent() {
    const asks = this.asks ?? [];
    const needRead = this.hasAttribute("require-read");
    const state = this.consented ? "agreed" : this.hasAttribute("disabled") ? "disabled" : needRead && !this.read ? "invalid" : "ready";
    this.setState(state);
    const lang = this.langOf;
    const summary = this.node("summary", "div");
    const h = this.node("consent-title", "h3", "title"); this.text(h, this.t("agree.consent.title"));
    const lead = this.node("consent-lead", "p", "lead"); this.text(lead, this.t("agree.consent.lead"));
    this.kids(summary, [h, lead]);
    const list = this.node("asks", "ul", "asks", { tabindex: "0", "aria-label": this.t("agree.consent.title") });
    const keep = new Set<string>();
    this.kids(list, asks.map((a, i) => {
      const k = `ask${i}`; keep.add(k); keep.add(`${k}k`); keep.add(`${k}n`); keep.add(`${k}w`); keep.add(`${k}new`);
      const li = this.node(k, "li", "ask", { "data-ask": a.kind });
      this.data("new", a.new ? true : null, li);
      const kind = this.node(`${k}k`, "span", "ask-kind"); this.text(kind, this.t(`agree.ask.${a.kind}` as StringKey));
      const name = this.node(`${k}n`, "span", "ask-name"); this.text(name, textOf(a.name, lang));
      const why = a.why ? this.node(`${k}w`, "span", "ask-why") : null; if (why) this.text(why, textOf(a.why, lang));
      const nw = a.new ? this.node(`${k}new`, "span", "chip", { "data-chip": "new" }) : null; if (nw) this.text(nw, this.t("agree.consent.new"));
      this.kids(li, [kind, name, nw, why]);
      return li;
    }));
    this.forget("ask", keep);
    // The list is read: scrolled to its end, or walked through by focus.
    if (needRead && !list.dataset.watch) {
      list.dataset.watch = "1";
      const seen = () => { if (!this.read && list.scrollTop + list.clientHeight >= list.scrollHeight - 4) { this.read = true; this.requestRender(); } };
      list.addEventListener("scroll", seen);
      list.addEventListener("focus", () => { this.read = true; this.requestRender(); });
      requestAnimationFrame(seen);
    }
    const action = this.button("action", "action", () => {
      if (this.dataset.state !== "ready") return;
      if (!this.emit("alta-agree", { consent: true }, true)) return;
      this.consented = true; this.requestRender();
    });
    this.text(action, this.consented ? this.t("agree.agreed") : this.t("agree.consent.approve"));
    this.attr(action, "aria-disabled", state === "ready" ? null : "true");
    const decline = this.button("decline", "decline", () => this.emit("alta-decline"));
    this.data("variant", "link", decline);
    this.text(decline, this.t("agree.decline"));
    const row = this.node("consent-actions", "div", "actions");
    this.kids(row, [action, state === "agreed" ? null : decline]);
    this.root([summary, list, ...(this.slotted("before-action") ?? []), row, ...(this.slotted("legal") ?? [])]);
  }
}
