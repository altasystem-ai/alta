// <alta-step-chain>: a quest's steps, one open at a time (docs/ui/COMPONENTS.md §2). Done steps folded with a filled
// square and their answer, the current one open with what it needs, the next ones outlined. It decides which step is
// open and hosts the right component in it, by kind:
//
//   part     plan card (+ its agreement) · run progress · proof badge, one run store; a values form first if it asks
//   signin   <alta-signin> over its own sign-in flow
//   value    <alta-choice-group>; the answer is kept and may bring other steps in (`when`)
//   proof    a check to read (or the owner's word)
//   consent  <alta-agreement mode="consent">
//   require  a link to the quest to do first
//
// One store per step, made when the step becomes current and kept while the chain lives (a done step reopened shows
// what it did). When a step is proven, the focus goes to the next step's primary action, only if it was in the chain.
import { splitHosts } from "../../../../core/runs/signin";
import {
  chainMachine, chainSteps, createRunStore, createSigninStore, run as start, stepState, textOf,
  type AltaClient, type ChainS, type ChainStep, type QuestStepLike, type RunE, type RunS, type SigninFlow, type SigninS, type Store, type Text,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";

/** A quest as the chain takes it: its id and its steps as the pack standard writes them. */
export interface ChainQuestInput { id: string; title?: Text; steps: QuestStepLike[] }
/** What a step's body holds: its nodes, and how to stop what it started. */
export interface Hosted { nodes: HTMLElement[]; stop(): void }
/** A page's own body for a step (a kind the library does not draw); null leaves the step to the library. */
export type BodyFor = (step: ChainStep, quest: string) => Hosted | null;
/**
 * A page's own part under a step's plan card (a recorder the plan asks for, say): it reads the run's store and may hold
 * the agreement (`card` is the plan card; its <alta-agreement> takes `disabled`). Null: nothing added.
 */
export type PlanExtra = (step: ChainStep, store: Store<RunS, RunE>, card: HTMLElement) => Hosted | null;

/** How long the fields of a step stay still before its plan is made again. */
const PLAN_AFTER_TYPING_MS = 600;

const PRIMARY = [
  '[data-part="action"]:not([aria-disabled="true"])', '[data-part="confirm"]', '[data-part="check"]',
  '[data-part="choice"][tabindex="0"]', '[data-part="link"]', '[data-part="require"]',
  // A form to fill before anything is planned: its first required field still empty.
  '[data-part="values"] [data-part="field"][data-required]:is([data-state="empty"], [data-state="invalid"]) [data-part="control"]',
].join(",");

export class AltaStepChain extends AltaElement {
  static component = "step-chain";
  static get observedAttributes() { return ["lang"]; }
  private _quest?: ChainQuestInput;
  /** The answers given so far (`answers.wake.mind`): they decide which steps apply, and fill forms. */
  answers: Record<string, unknown> = {};
  /** Steps already proven when the chain is drawn. */
  done?: string[];
  private chain = start(chainMachine, {});
  private wired = false;
  private hosted = new Map<string, Hosted>();
  private offChain?: () => void;
  private lastSaid?: ChainS["said"];
  /** The steps come from the page (`show`): it proves them, the chain only draws and hosts. */
  private external = false;
  /** A page's own body for the steps it draws itself (looked at before the library's kinds). */
  bodyFor?: BodyFor;
  /** A page's own part under the plan card of a step that runs (see PlanExtra). */
  planExtra?: PlanExtra;

  get quest(): ChainQuestInput | undefined { return this._quest; }
  set quest(q: ChainQuestInput | undefined) {
    this._quest = q;
    this.external = false;
    for (const h of this.hosted.values()) h.stop();
    this.hosted.clear();
    this.chain.send({ type: "load", steps: this.stepsOf(q, this.done ?? []) });
  }
  /**
   * Draws steps the page built and proves itself (a game that evaluates its own quests). The same quest drawn again
   * keeps its open step and its flows; a step newly done is marked as when the chain proves it (its mark fills, it is
   * announced), a step no longer done is current again.
   */
  show(quest: { id: string; title?: Text }, steps: ChainStep[]) {
    const same = this.external && this._quest?.id === quest.id;
    this.external = true;
    if (!same) {
      for (const h of this.hosted.values()) h.stop();
      this.hosted.clear();
      this._quest = { id: quest.id, title: quest.title, steps: [] };
      this.chain.send({ type: "load", steps });
      return;
    }
    this._quest = { ...this._quest!, title: quest.title };
    const before = new Set(this.chain.get().steps.filter(x => x.done).map(x => x.id));
    const fresh = steps.filter(x => x.done && !before.has(x.id)).map(x => x.id);
    this.chain.send({ type: "load", steps: steps.map(x => (fresh.includes(x.id) ? { ...x, done: false } : x)), keep: true });
    const hadFocus = this.contains(document.activeElement);
    for (const id of fresh) this.chain.send({ type: "done", id, value: steps.find(x => x.id === id)?.value });
    if (fresh.length && hadFocus) this.focusCurrent();
  }
  /** Drops what a step's body started: its body is made again when it is drawn next. */
  rehost(id: string) { this.hosted.get(id)?.stop(); this.hosted.delete(id); this.requestRender(); }

  /** The chain's store (the rail reads its progress). */
  get chainStore(): Store<ChainS, unknown> { return this.chain as Store<ChainS, unknown>; }

  private stepsOf(q: ChainQuestInput | undefined, done: string[]): ChainStep[] {
    if (!q) return [];
    const lang = this.langOf;
    return chainSteps(q.steps, {
      answers: this.answers, done,
      label: (step, value) => {
        const c = (step.choices as { id: string; label: Text }[] | undefined)?.find(x => x.id === value);
        return c ? textOf(c.label, lang) : typeof value === "string" ? value : "";
      },
    });
  }

  protected onConnect() {
    this.offChain?.();
    this.offChain = this.chain.subscribe(() => this.requestRender());
    if (!this.wired) {
      this.wired = true;
      // Up and Down move between the heads; Home and End to the first and the last.
      this.addEventListener("keydown", e => {
        const t = e.target as HTMLElement;
        if (t.dataset?.part !== "step-head" || !["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        const heads = [...this.querySelectorAll<HTMLElement>('button[data-part="step-head"]')].filter(b => b.closest("alta-step-chain") === this);
        const at = heads.indexOf(t);
        const to = e.key === "Home" ? 0 : e.key === "End" ? heads.length - 1 : at + (e.key === "ArrowDown" ? 1 : -1);
        if (heads[to]) { e.preventDefault(); heads[to].focus(); }
      });
      // A choice picked in a done step reopened to change it: the step folds again (another answer is the page's to
      // keep), so its head opens it the next time. The same answer picked again changes nothing and is not an event
      // of the group: its click folds the step too.
      const foldIfOpen = (from: EventTarget | null) => {
        const step = (from as HTMLElement | null)?.closest?.<HTMLElement>('[data-part="step"]');
        if (step?.closest("alta-step-chain") === this && step.dataset.step === this.chain.get().open) this.chain.send({ type: "fold" });
      };
      this.addEventListener("alta-picked", e => foldIfOpen(e.target));
      // Read before the group handles the click (capture): only the answer it already had.
      this.addEventListener("click", e => {
        const c = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-part="choice"][aria-checked="true"]');
        if (c) foldIfOpen(c);
      }, true);
    }
  }
  protected onDisconnect() {
    this.offChain?.(); this.offChain = undefined;
    for (const h of this.hosted.values()) h.stop();
    this.hosted.clear();
  }

  /** A step is proven: the chain moves on, the page is told, the focus follows if it was here. */
  finish(id: string, o: { value?: Text; answer?: [string, unknown] } = {}) {
    const step = this.chain.get().steps.find(x => x.id === id);
    if (!step || step.done) return;
    const hadFocus = this.contains(document.activeElement) || document.activeElement === document.body;
    this.chain.send({ type: "done", id, value: o.value });
    if (o.answer && !this.external) {
      this.answers = { ...this.answers, [o.answer[0]]: o.answer[1] };
      const done = this.chain.get().steps.filter(x => x.done).map(x => x.id);
      this.chain.send({ type: "load", steps: this.stepsOf(this._quest, done), keep: true });
    }
    // The answer the step gave (a choice picked, a value typed), for a page that keeps the answers itself.
    this.emit("alta-step-done", { step: id, proof: step.proof ?? "machine", ...(o.answer ? { answer: { key: o.answer[0], value: o.answer[1] } } : {}) });
    if (this.chain.get().state === "complete") this.emit("alta-chain-complete", { quest: this._quest?.id });
    if (hadFocus) this.focusCurrent();
  }

  /** Puts the focus on the current step's primary action (when it appears), else on its head. */
  focusCurrent() {
    const until = Date.now() + 4000;
    const tryIt = () => {
      const id = this.chain.get().current;
      if (!id) return;
      const body = this.nodes.get(`body-${id}`);
      const target = body?.querySelector<HTMLElement>(PRIMARY);
      if (target) { target.focus(); return; }
      if (Date.now() > until) { this.nodes.get(`head-${id}`)?.focus(); return; }
      setTimeout(tryIt, 60);
    };
    setTimeout(tryIt, 0);
  }

  // ------------------------------------------------------------------ what each kind of step hosts



  private hostedOf(step: ChainStep): Hosted {
    let h = this.hosted.get(step.id);
    if (h) return h;
    const own = this.slotted(`step:${step.id}`);
    if (own) h = { nodes: own as HTMLElement[], stop() {} };
    else h = this.bodyFor?.(step, this._quest?.id ?? "") ?? this.make(step);
    this.hosted.set(step.id, h);
    return h;
  }

  private make(step: ChainStep): Hosted {
    const client = this.clientOf;
    const quest = this._quest?.id ?? "";
    const el = <T extends HTMLElement>(tag: string, part: string, attrs: Record<string, string> = {}) => {
      const e = document.createElement(tag) as T;
      e.dataset.part = part;
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      return e;
    };
    switch (step.kind) {
      case "part": {
        if (!client) return { nodes: [], stop() {} };
        // With a form, nothing is planned before it is right. One button only, the agreement's: the form has none of
        // its own. The plan follows the fields: made at once when the first values are right (defaults, answers), and
        // made again a moment after each change while they are right (Enter makes it at once). A plan never acts:
        // the player still agrees on the card.
        const asks = !!step.inputs?.length;
        const store = createRunStore({ client, target: { quest, step: step.id }, auto: !asks, proof: step.proof });
        const nodes: HTMLElement[] = [];
        let form: (HTMLElement & { schema?: unknown; answers?: unknown; host?: unknown; secrets?: Record<string, object> }) | null = null;
        let timer: ReturnType<typeof setTimeout> | undefined;
        if (asks) {
          form = el("alta-values-form", "values", { submit: "none" });
          form.schema = step.inputs; form.answers = this.answers; form.host = this.hostOf;
          let valid = false;
          const values = (e: Event) => store.send({ type: "values", values: (e as CustomEvent).detail.values });
          const plan = (wait: number) => {
            clearTimeout(timer);
            timer = setTimeout(() => {
              if (!valid) return;
              if (store.get().state === "planning") { plan(300); return; } // the values of the plan going are older
              store.send({ type: "plan" });
            }, wait);
          };
          form.addEventListener("alta-values-change", e => { values(e); plan(PLAN_AFTER_TYPING_MS); });
          form.addEventListener("alta-values-submit", e => { values(e); valid = true; plan(0); });
          form.addEventListener("alta-values-valid", e => {
            valid = (e as CustomEvent).detail.valid;
            if (valid && store.get().state === "idle") queueMicrotask(() => (form as unknown as { submit(): void }).submit());
          });
          nodes.push(form);
        }
        const card = el<HTMLElement & { store?: unknown; secrets?: Record<string, object> }>("alta-plan-card", "plan", { "no-title": "" });
        // Read when the agreement is drawn: the form's secret fields exist once it rendered.
        if (form) { const f = form; Object.defineProperty(card, "secrets", { get: () => f.secrets, configurable: true }); }
        const progress = el<HTMLElement & { store?: unknown }>("alta-run-progress", "progress");
        const proof = el<HTMLElement & { store?: unknown }>("alta-proof-badge", "proof", { recheck: "" });
        card.store = store; progress.store = store; proof.store = store;
        const extra = this.planExtra?.(step, store, card) ?? null;
        nodes.push(card, ...(extra?.nodes ?? []), progress, proof);
        const off = store.subscribe((s: RunS) => {
          if (s.state !== "done") return;
          const saves = (step.inputs as { saves?: string; id: string }[] | undefined)?.find(i => i.saves);
          const v = saves && "quest" in s.target ? s.target.values?.[saves.id] : undefined;
          this.finish(step.id, saves && v !== undefined ? { answer: [saves.saves!, v], value: String(v) } : {});
        });
        return { nodes, stop() { clearTimeout(timer); off(); extra?.stop(); store.stop(); } };
      }
      case "signin": {
        if (!client) return { nodes: [], stop() {} };
        const a = step.run?.args ?? {};
        const stores = createSigninStore({
          client, tool: String(a.tool), flow: a.flow as SigninFlow | undefined, hosts: splitHosts(a.hosts),
          target: { quest, step: step.id }, host: this.hostOf, auto: true,
        });
        const s = el<HTMLElement & { stores?: unknown }>("alta-signin", "signin", { tool: String(a.tool), signin: step.id });
        s.stores = stores;
        const off = stores.signin.subscribe((x: SigninS) => { if (x.state === "done") this.finish(step.id); });
        return { nodes: [s], stop() { off(); stores.stop(); } };
      }
      case "value": {
        const g = el<HTMLElement & { choices?: unknown; host?: unknown }>("alta-choice-group", "choices", { label: textOf(step.title, this.langOf) });
        g.choices = step.choices; g.host = this.hostOf;
        const cur = step.saves ? this.answers[step.saves] : undefined;
        if (typeof cur === "string") g.setAttribute("value", cur);
        g.addEventListener("alta-picked", e => {
          const id = (e as CustomEvent).detail.id as string;
          const c = (step.choices as { id: string; label: Text }[] | undefined)?.find(x => x.id === id);
          this.finish(step.id, { value: c ? textOf(c.label, this.langOf) : id, ...(step.saves ? { answer: [step.saves, id] as [string, unknown] } : {}) });
        });
        return { nodes: [g], stop() {} };
      }
      case "consent": {
        const a = el<HTMLElement & { asks?: unknown }>("alta-agreement", "consent", { mode: "consent" });
        a.addEventListener("alta-agree", () => this.finish(step.id));
        return { nodes: [a], stop() {} };
      }
      case "require": {
        const b = el<HTMLButtonElement>("button", "require", { type: "button", "data-variant": "quiet" });
        b.textContent = this.t("chain.require", { name: textOf(step.require?.name ?? step.title, this.langOf) });
        b.addEventListener("click", () => this.emit("alta-require-open", { quest: step.require?.quest }));
        return { nodes: [b], stop() {} };
      }
      default: {
        // A proof to read: by the owner's word (a film seen), or by a check the server runs.
        if (step.proof === "word") {
          const b = el<HTMLButtonElement>("button", "confirm", { type: "button", "data-variant": "primary" });
          b.textContent = this.t("chain.confirm");
          b.addEventListener("click", () => this.finish(step.id));
          return { nodes: [b], stop() {} };
        }
        const row = el<HTMLDivElement>("div", "check-row");
        const badge = el<HTMLElement>("alta-proof-badge", "proof", { result: "unread" });
        const b = el<HTMLButtonElement>("button", "check", { type: "button", "data-variant": "primary" });
        b.textContent = this.t("chain.check");
        const note = el<HTMLParagraphElement>("p", "check-note", { role: "status" });
        b.addEventListener("click", () => {
          badge.setAttribute("result", "checking");
          const prove = client?.prove?.bind(client);
          if (!prove) return;
          prove({ quest, step: step.id }).then(r => {
            badge.setAttribute("result", r);
            if (r === "pass") this.finish(step.id);
            else note.textContent = this.t("chain.notYet");
          }, () => badge.setAttribute("result", "fail"));
        });
        row.append(b, badge);
        return { nodes: [row, note], stop() {} };
      }
    }
  }

  // ------------------------------------------------------------------ drawing

  protected render() {
    const s = this.chain.get();
    this.setState(s.state);
    const lang = this.langOf;
    const list = this.node("list", "ol", "list");
    this.attr(list, "aria-label", this.t("chain.label"));
    const keep = new Set<string>();
    const k = (x: string) => { keep.add(x); return x; };
    const items = s.steps.map((step, i) => {
      const st = stepState(s, step);
      const open = st === "current" || s.open === step.id;
      const li = this.node(k(`step-${step.id}`), "li", "step");
      this.data("state", st, li);
      this.data("step", step.id, li);
      this.data("kind", step.kind, li);
      this.data("proof", step.proof ?? "machine", li);
      this.data("open", open ? true : null, li);
      // The step just proven: its mark fills once (motion.css), while it is the last one done.
      this.data("fresh", s.fresh === step.id ? true : null, li);
      this.attr(li, "aria-current", st === "current" ? "step" : null);

      const mark = this.node(k(`mark-${step.id}`), "span", "mark", { "aria-hidden": "true" });
      const conn = i < s.steps.length - 1 ? this.node(k(`conn-${step.id}`), "span", "connector", { "aria-hidden": "true" }) : null;
      const rail = this.node(k(`rail-${step.id}`), "span", "track", { "aria-hidden": "true" });
      this.kids(rail, [mark, conn]);

      // The head: a button for a step that can be opened (done) or is open (current); text for the others.
      const clickable = st === "done" || st === "current";
      const headKey = k(`head-${step.id}`);
      if (this.nodes.get(headKey)?.localName !== (clickable ? "button" : "div")) this.nodes.delete(headKey);
      const head = clickable ? this.button(headKey, "step-head", () => this.toggle(step.id)) : this.node(headKey, "div", "step-head");
      const bodyId = `${this.uid}-b-${step.id}`;
      this.attr(head, "aria-expanded", clickable ? String(open) : null);
      this.attr(head, "aria-controls", clickable && open ? bodyId : null);
      this.attr(head, "title", st === "done" ? (open ? this.t("chain.fold") : this.t("chain.reopen")) : null);
      const title = this.node(k(`title-${step.id}`), "span", "step-title");
      this.text(title, textOf(step.title, lang));
      const value = st === "done" && step.value ? this.node(k(`value-${step.id}`), "span", "step-value") : null;
      if (value) this.text(value, textOf(step.value, lang));
      const sealWord = st === "done" ? (step.proof === "word" ? this.t("chain.word") : this.t("chain.done")) : st === "skipped" ? this.t("chain.skipped") : st === "locked" ? this.t("chain.locked") : "";
      const seal = sealWord ? this.node(k(`seal-${step.id}`), "span", "step-seal") : null;
      if (seal) this.text(seal, sealWord);
      const words = this.node(k(`words-${step.id}`), "span", "step-words");
      this.kids(words, [title, value]);
      this.kids(head, [words, seal]);

      let body: HTMLElement | null = null;
      if (open) {
        body = this.node(k(`body-${step.id}`), "div", "step-body", { id: bodyId });
        const kids: Node[] = [];
        if (st === "current" && (step.why || step.hint)) {
          const why = this.custom<HTMLElement & { line?: Text }>(k(`why-${step.id}`), "alta-narrator-line", "step-why");
          why.line = step.why ?? step.hint;
          kids.push(why);
        }
        kids.push(...this.hostedOf(step).nodes);
        this.kids(body, kids);
      }
      let locked: HTMLElement | null = null;
      if (st === "locked" && step.locked) { locked = this.node(k(`locked-${step.id}`), "p", "locked-reason"); this.text(locked, textOf(step.locked, lang)); }
      const main = this.node(k(`main-${step.id}`), "div", "step-main");
      this.kids(main, [head, locked, body]);
      this.kids(li, [rail, main]);
      return li;
    });
    for (const key of [...this.nodes.keys()]) if (/^(step|mark|conn|rail|head|title|value|seal|words|body|why|locked|main)-/.test(key) && !keep.has(key)) this.nodes.delete(key);
    this.kids(list, items);

    // The polite region: a step done, the chain complete.
    const said = this.node("said", "span", null, { role: "status", "aria-live": "polite" });
    this.data("sr", true, said);
    if (s.said && s.said !== this.lastSaid) {
      const sd = s.said;
      if ("complete" in sd) this.text(said, this.t("chain.complete"));
      else { const st = s.steps.find(x => x.id === sd.id); this.text(said, this.t("chain.announce", { n: sd.n, total: sd.total, title: textOf(st?.title, lang) })); }
    }
    this.lastSaid = s.said;
    this.root([list, said, ...(this.slotted("after") ?? [])]);
  }

  private toggle(id: string) {
    const s = this.chain.get();
    if (id === s.current) { this.focusCurrent(); return; }
    if (s.open !== id) this.emit("alta-step-open", { step: id });
    this.chain.send(s.open === id ? { type: "fold" } : { type: "open", id });
  }
}
