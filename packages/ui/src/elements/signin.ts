// <alta-signin>: connects an account in the way its kind needs, and ends on a proof (docs/ui/COMPONENTS.md §7).
// Over one run store (the plan card, the agreement and the proof badge drawn inside it share it) and the sign-in
// flow of @altasystem/ui-core (its clock, its code, its kind).
//
// The link is drawn only when `isAllowedLink` accepts it for the card's hosts: a real <a target="_blank"
// rel="noopener noreferrer"> whose text names the host. The code to paste is an <alta-secret-field>: the field itself
// goes to the client, which takes its value and empties it (AGENTS.md §2); nothing here reads it.
//
// Density `brief` (the panel on demand): the head is said to screen readers only (the panel shows the step's title),
// the link is the one primary action, then the code field, "Waiting for you"; the link as a QR code is folded behind
// "Use your phone instead" (drawn from the same allowed link, never from anything else).
import { cardText } from "../../../../core/runs/card";
import { signinTool, splitHosts } from "../../../../core/runs/signin";
import {
  SIGNIN_FLOWS, createSigninStore, minutesLeft, qrMatrix, qrSvgPath, shownLink, spell, textOf,
  type RunStoreOptions, type SigninFlow, type SigninS, type SigninStores, type StringKey, type Target, type Text,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { qrSvg } from "../qr";

interface SecretLike extends HTMLElement { readonly filled: boolean; readonly label?: string; focus(o?: FocusOptions): void }

export class AltaSignin extends AltaElement {
  static component = "signin";
  static get observedAttributes() { return ["lang", "tool", "flow", "hosts", "quest", "step", "signin", "first", "why", "density"]; }
  /** The flows this host offers, the default first (else every kind of the tool this host can run). */
  kinds?: SigninFlow[];
  /** Why this sign-in, in the guide's words. */
  why?: Text;
  /** A flow the page made (createSigninStore); else the element makes its own from its attributes. */
  stores?: SigninStores;
  /** The proof once the run ended well, when the sign-in has no step of a quest to prove (a sign-in played alone). */
  prove?: RunStoreOptions["prove"];
  private own = false;
  private unsubSignin?: () => void;
  private lastState = "";
  private lastProblem?: string;
  private copied = false;
  private phoneOpen = false;
  get brief(): boolean { return this.getAttribute("density") === "brief"; }

  get signin(): SigninS | undefined { return this.stores?.signin.get(); }
  private get id_(): string { return this.getAttribute("signin") ?? this.getAttribute("tool") ?? "signin"; }

  /** Whether the focus is in the sign-in (kept when the focused part is removed: it moves to the next one). */
  private focusIn = false;
  private focusWired = false;

  protected onConnect() {
    if (!this.focusWired) {
      this.focusWired = true;
      this.addEventListener("focusin", () => { this.focusIn = true; });
      this.addEventListener("focusout", e => { const to = (e as FocusEvent).relatedTarget as Node | null; if (to && !this.contains(to)) this.focusIn = false; });
    }
    if (!this.stores) {
      const client = this.clientOf, tool = this.getAttribute("tool");
      if (!client || !tool) return;
      const quest = this.getAttribute("quest"), step = this.getAttribute("step");
      const target: Target | undefined = quest && step ? { quest, step } : undefined;
      const flow = this.getAttribute("flow") as SigninFlow | null;
      this.stores = createSigninStore({
        client, tool, target, host: this.hostOf, kinds: this.kinds, auto: true,
        flow: flow && (SIGNIN_FLOWS as readonly string[]).includes(flow) ? flow : undefined,
        hosts: splitHosts(this.getAttribute("hosts")), first: this.hasAttribute("first"),
        ...(this.prove ? { prove: this.prove } : {}),
      });
      this.own = true;
    }
    this.use(this.stores.run);
    this.unsubSignin?.();
    this.unsubSignin = this.stores.signin.subscribe(() => this.requestRender());
  }
  protected onDisconnect() {
    this.unsubSignin?.(); this.unsubSignin = undefined;
    if (this.own) { this.stores?.stop(); this.stores = undefined; this.store = undefined; this.own = false; }
  }

  private send(e: Parameters<SigninStores["signin"]["send"]>[0]) { this.stores?.signin.send(e); }

  protected render() {
    const s = this.signin;
    const state = s?.state ?? "idle";
    this.setState(state);
    this.data("kind", s?.flow ?? this.getAttribute("flow"));
    this.data("wait", state === "waiting" ? s?.wait : null);
    this.data("problem", s?.problem);
    this.data("block", state === "blocked" ? s?.block : null);
    const card = s?.run.plan?.card;
    const lang = this.langOf;
    const tool = signinTool(s?.tool ?? this.getAttribute("tool"));
    const toolName = card?.signin ? cardText(card.signin.label, lang) : tool ? tool.label[lang as "en" | "fr"] ?? tool.label.en : this.getAttribute("tool") ?? "";
    const product = card?.signin?.product ?? tool?.product ?? "";
    this.announce(s);

    // Head: why, then the account and the program.
    const whyText = this.why ? textOf(this.why, lang) : this.getAttribute("why");
    const why = whyText ? this.node("why", "p") : null;
    if (why) this.text(why, whyText!);
    const head = this.node("tool", "div");
    const title = this.node("title", "h3", "title", { id: `${this.uid}-t` });
    this.text(title, this.t("signin.start", { tool: toolName }));
    const prod = product && product !== toolName ? this.node("product", "span") : null;
    if (prod) this.text(prod, product);
    this.kids(head, [title, prod]);
    const brief = this.brief;
    this.data("density", brief ? "brief" : null);
    this.data("sr", brief ? true : null, head);
    this.attr(this, "role", "group");
    this.attr(this, "aria-labelledby", title.id);

    const settled = !["starting", "waiting", "checking", "proving", "done"].includes(state);
    const kinds = s && settled && s.kinds.length > 1 && !brief ? this.kindSwitch(s) : null;
    const body = this.body(s, toolName);
    const help = this.slotted("help");
    const after = this.slotted("after");
    this.root([why, head, kinds, ...body, ...(help ?? []), ...(after ?? [])]);
  }

  /** The kind switcher: a radiogroup, arrows move and pick (one kind at a time). */
  private kindSwitch(s: SigninS): HTMLElement {
    const g = this.node("kinds", "div", "kind-switch", { role: "radiogroup" });
    this.attr(g, "aria-label", this.t("signin.kinds"));
    const keep = new Set<string>();
    const btns = s.kinds.map((k, i) => {
      const key = `kind-${k}`; keep.add(key);
      const b = this.button(key, "kind", () => this.pick(k));
      if (!b.dataset.wired) {
        b.dataset.wired = "1";
        b.addEventListener("keydown", e => {
          const list = this.signin?.kinds ?? [];
          const at = list.indexOf(k);
          const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? at + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
          if (to === null) return;
          e.preventDefault();
          const next = list[(to + list.length) % list.length];
          this.pick(next);
          queueMicrotask(() => (this.nodes.get(`kind-${next}`) as HTMLElement | undefined)?.focus());
        });
      }
      b.setAttribute("role", "radio");
      const on = k === s.flow;
      this.attr(b, "aria-checked", on ? "true" : "false");
      this.attr(b, "tabindex", on ? "0" : "-1");
      this.data("state", on ? "picked" : null, b);
      this.data("index", String(i), b);
      this.text(b, this.t(`signin.kind.${k}` as StringKey));
      return b;
    });
    this.forget("kind-", keep);
    this.kids(g, btns);
    return g;
  }
  private pick(k: SigninFlow) {
    if (k === this.signin?.flow) return;
    this.emit("alta-signin-switch", { kind: k });
    this.send({ type: "switch", flow: k });
  }

  private note(text: string, alert = false): HTMLElement {
    const n = this.node("note", "p", "note");
    this.attr(n, "role", alert ? "alert" : null);
    this.text(n, text);
    return n;
  }

  private body(s: SigninS | undefined, toolName: string): (HTMLElement | null)[] {
    const state = s?.state ?? "idle";
    // "Install it first" agreed: the missing program's own card (its title, what it installs, Install), never the
    // sign-in's button over an install, until the sign-in is planned again.
    if (s?.run.active === "install") {
      const going = ["running", "waiting", "stopping", "proving"].includes(s.run.state);
      return [this.planCard(), going ? this.custom("install-progress", "alta-run-progress", "install-progress") : null];
    }
    switch (state) {
      case "blocked": {
        if (s?.block === "screen") return [this.note(this.t("signin.blocked.screen"))];
        if (s?.block === "first") return [this.note(this.t("signin.blocked.first"))];
        if (s?.block === "off") return [this.note(this.t("signin.blocked.off"))];
        // The tool missing ("Install it first"), or the card's own reason: the plan card says it and offers the way.
        return [this.planCard()];
      }
      case "unavailable": return [this.note(this.t("signin.unavailable", { tool: toolName }))];
      case "idle": case "planning": case "ready": return this.ready(s);
      case "starting": return [this.progress(this.t("signin.starting"))];
      case "waiting": return this.waiting(s!, toolName);
      case "checking": return [this.progress(this.t("signin.checking"))];
      case "proving": case "done": return [this.proof(state)];
      case "failed": case "expired": case "cancelled": {
        // The tool's own window stopped and nothing is proven: never said open; it can be opened again.
        const gone = state === "failed" && !!s?.run.run?.result?.window;
        const word = state === "expired" ? "signin.expired" : state === "cancelled" ? "signin.cancelled" : gone ? "signin.windowGone" : "signin.failed";
        const again = this.button("again", "again", () => this.send({ type: "again" }));
        // A key typed here that did not do: the service refuses it, or it is not whole. Said so, and another one is typed.
        const key = state === "failed" && s?.run.run?.result?.ok === false && s.flow === "secret" && !!signinTool(s.tool)?.page;
        this.text(again, this.t(gone ? "signin.openAgain" : key ? "signin.key.again" : "signin.again"));
        this.data("variant", "quiet", again);
        return [this.note(key ? this.t("signin.key.refused", { who: toolName }) : this.t(word), state !== "cancelled"), again];
      }
    }
    return [];
  }

  private planCard(): HTMLElement {
    const pc = this.custom("plan", "alta-plan-card", "plan");
    pc.setAttribute("no-title", "");
    return pc;
  }

  /** Before the run: the key to type (secret kind), then the agreement (the one primary action). */
  private ready(s: SigninS | undefined): HTMLElement[] {
    const out: HTMLElement[] = [];
    const ag = this.custom("agreement", "alta-agreement", "agreement") as HTMLElement & { secrets?: Record<string, SecretLike> };
    ag.setAttribute("verb", "signin");
    if (this.brief) ag.setAttribute("density", "brief"); else ag.removeAttribute("density");
    // The tool's own window picked on a card planned for the page (its ways: page, terminal): the agreement is for
    // the terminal way of that same card.
    const card = s?.run.plan?.card;
    const viaTerminal = s?.flow === "tool-browser" && card?.signin?.flow !== "tool-browser" && !!card?.ways?.includes("terminal");
    if (viaTerminal) ag.setAttribute("way", "terminal"); else ag.removeAttribute("way");
    // Before anything runs, one sentence says what the person will do, by the kind of sign-in (the screen alone must
    // be enough: where to go, what to bring back).
    const flow = s?.flow;
    if (flow && card?.signin) {
      const who = (card.signin.label ? textOf(card.signin.label, this.langOf) : "") || card.signin.product;
      const host = card.signin.hosts?.[0] ?? "";
      const lead = this.node("ready-lead", "p", "lead");
      // A secret that is a password (the sign-in's own word) is said as one, never as a key.
      const ready = flow === "secret" && card.signin.secret === "password" ? "secret-password" : flow;
      const page = flow === "secret" ? signinTool(s?.tool)?.page : undefined;
      if (page) {
        // Where the key is made: opened first, then pasted below.
        const how = this.node("key-lead", "p", "lead"), row = this.node("key-row", "div", "link-row"), a = this.node("key-link", "a", "link"), where = this.node("key-host", "span", "link-host");
        this.text(how, this.t("signin.key.lead"));
        const at = new URL(page).host;
        this.attr(a, "href", page); a.target = "_blank"; a.rel = "noopener noreferrer"; a.dataset.host = at;
        this.data("variant", "primary", a);
        this.text(a, this.t("signin.link.open", { host: at })); this.text(where, this.t("signin.opensIn"));
        this.kids(row, [a, where]);
        out.push(how, row);
      }
      this.text(lead, this.t(page ? "signin.key.paste" : `signin.ready.${ready}`, { who, host, tool: card.signin.product }));
      out.push(lead);
    }
    // What was typed is validated, like a pasted code.
    this.attr(ag, "cta", s?.flow === "secret" ? this.t("signin.code.submit") : null);
    if (s?.flow === "secret") {
      const f = this.custom("code-field", "alta-secret-field", "code-field") as unknown as SecretLike;
      const what = card?.signin?.secret === "password" ? "password" : "secret";
      f.setAttribute("label", this.t(`signin.${what}.label`));
      f.dataset.phrase = this.t(`signin.${what}.phrase`);
      const file = signinTool(s.tool ?? this.getAttribute("tool"))?.keeps;
      if (file) f.setAttribute("hint", this.t("secret.hint.file", { file })); else f.removeAttribute("hint");
      // Named as the plan names its secret input (the step's own id, "token"...), "token" (the executor's own argument) for a sign-in no step holds.
      ag.secrets = { [s.run.plan?.secretIds?.[0] ?? "token"]: f };
      out.push(f);
    } else ag.secrets = undefined;
    out.push(ag);
    return out;
  }

  private progress(text: string): HTMLElement {
    const p = this.node("progress", "p", "progress", { role: "status" });
    this.text(p, text);
    return p;
  }

  private proof(state: "proving" | "done"): HTMLElement {
    const b = this.custom("proof", "alta-proof-badge", "proof");
    b.setAttribute("label", this.t("signin.done"));
    void state;
    return b;
  }

  private link(s: SigninS): HTMLElement | null {
    const l = shownLink(s);
    if (!l) return null;
    const wrap = this.node("link-row", "div", "link-row");
    const fresh = !this.nodes.has("link");
    const a = this.node("link", "a", "link");
    if (fresh) a.addEventListener("click", e => {
      const host = a.dataset.host ?? "";
      if (!this.emit("alta-open-link", { host }, true)) e.preventDefault();
    });
    this.attr(a, "href", l.url);
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.dataset.host = l.host;
    this.data("variant", this.brief || ((s.flow === "link-code" && s.wait === "link") || s.flow === "page-code") ? "primary" : "quiet", a);
    this.text(a, this.t("signin.link.open", { host: l.host }));
    const host = this.node("link-host", "span");
    this.text(host, this.t("signin.opensIn"));
    this.kids(wrap, [a, host]);
    return wrap;
  }
  private linkCopied = false;
  /** The same link to take elsewhere: copied, or scanned with a phone (a VM, a shared screen). After the step's own fields. */
  private linkMore(s: SigninS): HTMLElement | null {
    const l = shownLink(s);
    if (!l) return null;
    const more = this.node("link-more", "div", "link-more");
    const copy = this.button("link-copy", "link-copy", () => {
      void navigator.clipboard?.writeText(shownLink(this.signin!)?.url ?? "").catch(() => {});
      this.linkCopied = true; this.requestRender();
      setTimeout(() => { this.linkCopied = false; this.requestRender(); }, 2000);
    });
    this.data("variant", "quiet", copy);
    this.text(copy, this.linkCopied ? this.t("ui.copied") : this.t("signin.link.copy"));
    const qr = this.node("qr", "figure", "qr");
    if (qr.dataset.url !== l.url) {
      qr.dataset.url = l.url;
      const cap = document.createElement("figcaption");
      cap.textContent = this.t("signin.link.qr");
      qr.replaceChildren(qrSvg(l.url, this.t("signin.link.qrLabel", { host: l.host })), cap);
    }
    this.kids(more, [copy, qr]);
    return more;
  }


  private timer(s: SigninS): HTMLElement | null {
    const n = minutesLeft(s);
    if (n === undefined) return null;
    const t = this.node("timer", "p");
    this.text(t, n <= 1 ? this.t("signin.timerOne") : this.t("signin.timer", { n }));
    return t;
  }

  private waiting(s: SigninS, toolName: string): (HTMLElement | null)[] {
    const live = s.run.run?.live;
    const stop = this.button("stop", "stop", () => this.storeOf?.send({ type: "stop" }));
    this.data("variant", "link", stop);
    this.text(stop, this.t("signin.stop"));
    const alt = this.alternative(s);
    const foot = this.node("foot", "div", "foot");
    this.kids(foot, [this.timer(s), stop]);
    if (s.wait === "link" || s.wait === "code") {
      const lead = this.node("lead", "p");
      this.text(lead, this.t("signin.link.lead"));
      if (this.brief) return [lead, this.link(s), this.codeForm(s), this.waitingYou(), ...this.phone(s, false), alt, foot];
      return [lead, this.link(s), this.codeForm(s), this.linkMore(s), alt, foot];
    }
    if (s.wait === "device") {
      const host = shownLink(s)?.host ?? live?.host ?? "";
      const lead = this.node("lead", "p");
      this.text(lead, this.t("signin.device.lead", { host }));
      const box = this.node("device", "div", "device");
      const code = this.node("code", "output", "code");
      const c = live?.code ?? "";
      this.text(code, c);
      this.attr(code, "aria-label", this.t("signin.device.spell", { spelled: spell(c) }));
      const copy = this.button("copy", "copy", () => {
        void navigator.clipboard?.writeText(this.signin?.run.run?.live?.code ?? "").catch(() => {});
        this.copied = true; this.requestRender();
        setTimeout(() => { this.copied = false; this.requestRender(); }, 2000);
      });
      this.data("variant", "quiet", copy);
      this.text(copy, this.copied ? this.t("ui.copied") : this.t("ui.copy"));
      const said = this.node("copied", "span", null, { role: "status" });
      this.data("sr", true, said);
      this.text(said, this.copied ? this.t("ui.copied") : "");
      this.kids(box, [code, copy, said]);
      const wait = this.node("device-wait", "p", "lead");
      this.text(wait, this.t("signin.device.wait", { tool: live?.product ?? toolName }));
      if (this.brief) return [lead, box, this.link(s), this.waitingYou(), ...this.phone(s, true), alt, foot];
      return [lead, box, this.link(s), wait, this.linkMore(s), alt, foot];
    }
    if (s.wait === "email") {
      const e = this.node("email", "p");
      this.text(e, this.t("signin.email.lead"));
      return [e, this.link(s), this.linkMore(s), alt, foot];
    }
    // The tool's own window, on this Mac.
    const t = this.node("terminal", "p");
    this.text(t, this.t("signin.terminal.lead", { tool: live?.product ?? signinTool(s.tool)?.product ?? toolName }));
    const show = this.button("show-window", "show-window", () => { this.clientOf?.showWaiting().catch(() => {}); });
    this.data("variant", "quiet", show);
    this.text(show, this.t("signin.terminal.show"));
    return [t, show, foot];
  }

  /** Brief: "Waiting for you", a quiet line that pulses (no spinner). */
  private waitingYou(): HTMLElement {
    const w = this.node("waiting-you", "p", "waiting-you");
    this.text(w, this.t("signin.waitingYou"));
    return w;
  }

  /** Brief: the link as a QR code, folded behind "Use your phone instead". Only the allowed link is drawn. */
  private phone(s: SigninS, auto: boolean): HTMLElement[] {
    const l = shownLink(s);
    if (!l) return [];
    const toggle = this.button("phone-toggle", "phone-toggle", () => { this.phoneOpen = !this.phoneOpen; this.requestRender(); });
    const box = this.node("phone", "div", "phone", { id: `${this.uid}-phone` });
    this.text(toggle, this.t("signin.phone"));
    this.attr(toggle, "aria-expanded", String(this.phoneOpen));
    this.attr(toggle, "aria-controls", box.id);
    box.hidden = !this.phoneOpen;
    if (this.phoneOpen) {
      let qr = this.nodes.get("qr");
      if (!qr || qr.dataset.url !== l.url) {
        const m = qrMatrix(l.url);
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        const n = m.length + 8;
        svg.setAttribute("viewBox", `0 0 ${n} ${n}`);
        svg.setAttribute("role", "img");
        svg.setAttribute("shape-rendering", "crispEdges");
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", qrSvgPath(m));
        svg.append(path);
        qr = this.node("qr", "div", "qr");
        qr.dataset.url = l.url;
        qr.replaceChildren(svg);
      }
      const svg = qr.querySelector("svg");
      if (svg) svg.setAttribute("aria-label", this.t("signin.qr"));
      const lead = this.node("phone-lead", "p", "phone-lead");
      this.text(lead, this.t(auto ? "signin.phone.leadAuto" : "signin.phone.lead"));
      this.kids(box, [qr, lead]);
    }
    return [toggle, box];
  }

  /** "Use the tool's own login instead": the Terminal kind, when this host can and the person is not already there. */
  private alternative(s: SigninS): HTMLElement | null {
    if (s.flow === "tool-browser" || !s.kinds.includes("tool-browser") || !s.screen) return null;
    const b = this.button("alternative", "alternative", () => this.pick("tool-browser"));
    this.data("variant", "link", b);
    this.text(b, this.t("signin.alternative"));
    return b;
  }

  /** The code the provider's page shows, pasted here: a secret field, sent to the program's standard input. */
  private codeForm(s: SigninS): HTMLElement {
    const form = this.node("code-form", "form", "code-form");
    const f = this.custom("code-field", "alta-secret-field", "code-field") as unknown as SecretLike;
    f.setAttribute("label", this.t("signin.code.label")); f.setAttribute("hint", this.t("secret.hint.once"));
    const submit = this.node("submit", "button", "submit");
    if (!form.dataset.wired) {
      form.dataset.wired = "1";
      form.noValidate = true;
      submit.type = "submit";
      form.addEventListener("submit", e => { e.preventDefault(); this.sendCode(); });
      f.addEventListener("alta-secret-enter", () => this.sendCode());
      f.addEventListener("alta-secret-change", () => this.requestRender());
    }
    this.text(submit, s.sending ? this.t("signin.code.sending") : this.t("signin.code.submit"));
    this.attr(submit, "aria-busy", s.sending ? "true" : null);
    this.attr(submit, "aria-disabled", s.sending || !f.filled ? "true" : null);
    let problem: HTMLElement | null = null;
    if (s.problem) {
      problem = this.node("problem", "p", "problem", { role: "alert" });
      const key = s.problem === "refused" ? "signin.code.problem" : `signin.problem.${s.problem}`;
      this.text(problem, this.t(key as StringKey));
    }
    const row = this.node("code-row", "div", "code-row");
    this.kids(row, [f, submit]);
    this.kids(form, [problem, row]);
    return form;
  }
  private sendCode() {
    const f = this.nodes.get("code-field") as unknown as SecretLike | undefined;
    if (!f || !f.filled || this.signin?.sending) { f?.focus(); return; }
    this.send({ type: "code", field: f });
  }

  /** Events on each change of state; the field takes the focus back when a pasted code was refused. */
  private announce(s: SigninS | undefined) {
    if (!s) return;
    const key = `${s.state}|${s.wait ?? ""}`;
    if (key !== this.lastState) {
      this.emit("alta-signin-state", { id: this.id_, state: s.state, ...(s.wait && s.state === "waiting" ? { wait: s.wait } : {}) });
      if (s.state === "done") this.emit("alta-signin-done", { id: this.id_ });
      if (s.state === "failed" || s.state === "expired") this.emit("alta-signin-failed", { id: this.id_, reason: s.state === "expired" ? "expired" : s.run.refusal ?? s.run.error ?? "failed" });
      this.lastState = key;
      // The part that had the focus went away (the action became a link, a code): the focus follows, if it was here.
      if (this.focusIn) queueMicrotask(() => {
        const a = document.activeElement;
        if (a && a !== document.body && this.contains(a)) return;
        const part = s.state === "waiting" ? ({ link: "link", code: "code-field", device: "copy", email: "link", tool: "show-window" } as const)[s.wait ?? "link"]
          : s.state === "ready" ? null : ["failed", "expired", "cancelled"].includes(s.state) ? "again" : null;
        const target = part ? this.nodes.get(part) : this.querySelector<HTMLElement>('[data-part="action"]');
        target?.focus();
      });
    }
    if (s.problem && s.problem !== this.lastProblem) {
      queueMicrotask(() => (this.nodes.get("code-field") as unknown as SecretLike | undefined)?.focus());
    }
    this.lastProblem = s.problem;
  }
}
