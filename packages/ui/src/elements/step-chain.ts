// <alta-step-chain>: a quest's steps, one open at a time (docs/ui/COMPONENTS.md §2). Done steps folded with a filled
// square and their answer, the current one open with what it needs, the next ones outlined. It decides which step is
// open and hosts the right component in it, by kind:
//
//   part     plan card (+ its agreement) · run progress · proof badge, one run store; a values form first if it asks
//   signin   <alta-signin> over its own sign-in flow
//   value    <alta-choice-group>; the answer is kept and may bring other steps in (`when`)
//   proof    a check to read (or the owner's word)
//   consent  <alta-agreement mode="consent">; a chart's consent (RFC 0003): what it asks for, then an explicit yes
//   require  a link to the quest to do first
//
// A step a chart generates for a quest with `from` (its `release`: consent, need-<id>, value-<id>) sends its answer to
// the chart's release through the client (POST /api/charts/consent, /api/charts/answer), never to the save; a refusal
// is said under it and nothing is kept. Done, a need with more than one provider or a value has a Change button (full
// density only): it reopens the choice or the field, and the new answer goes to the release the same way while it is
// not Ready (`alta-step-change`; the page reads the server again). Once the release is Ready (409 `Ready`), another
// provider is a new revision: its plan is shown under the choice (`revision`: the new binding, the steps that run
// again, what leaves the machine), and nothing is kept until the owner agrees (POST /api/charts/change); "Keep" or
// leaving keeps the provider it had.
//
// Density `brief` (the panel on demand): only the step to do now, its title and its own elements in their brief
// density; its `hint` is not drawn (it is the guide's line, given with `alta-step-need`). In both densities the chain
// says what the current step needs of the person (`alta-step-need`: agree, choose, input, failed, running, done).
//
// One store per step, made when the step becomes current and kept while the chain lives (a done step reopened shows
// what it did). When a step is proven, the focus goes to the next step's primary action, only if it was in the chain.
import { splitHosts } from "../../../../core/runs/signin";
import {
  AltaError, TURNED_OFF, chainMachine, chainSteps, createRunStore, createSigninStore, run as start, runNeed, signinNeed, stepState, textOf,
  type AltaClient, type ChartChangePlan, type ChainS, type ChainStep, type PanelNeed, type QuestStepLike, type RunE, type RunS, type SigninFlow, type SigninS, type SigninTried, type Store, type Text,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";

/** A quest as the chain takes it: its id and its steps as the pack standard writes them. */
export interface ChainQuestInput { id: string; title?: Text; steps: QuestStepLike[] }
/** What a step's body holds: its nodes, and how to stop what it started. */
export interface Hosted {
  nodes: HTMLElement[]; stop(): void;
  /** Writes the body's own words again, in the language of the page now (a body is made once and kept). */
  words?: () => void;
  /** What the step needs of the person now (the panel on demand opens for it); else "agree". */
  need?: () => PanelNeed;
  /** Called on every change of what the step shows (its flow's store). */
  watch?: (fn: () => void) => () => void;
  /** The run of the step, when it has one (the chip of the panel reads it). */
  run?: () => RunS | undefined;
}
/** The elements of the library a step hosts that take a density. */
const DENSE = new Set(["alta-plan-card", "alta-run-progress", "alta-signin", "alta-choice-group", "alta-agreement"]);
/** A page's own body for a step (a kind the library does not draw); null leaves the step to the library. */
export type BodyFor = (step: ChainStep, quest: string) => Hosted | null;
/**
 * A page's own part under a step's plan card (a recorder the plan asks for, say): it reads the run's store and may hold
 * the agreement (`card` is the plan card; its <alta-agreement> takes `disabled`). Null: nothing added.
 */
export type PlanExtra = (step: ChainStep, store: Store<RunS, RunE>, card: HTMLElement) => Hosted | null;

/** A run that must not be taken away while it goes. */
const GOING = new Set<string>(["agreeing", "running", "waiting", "stopping", "proving", "done"]);

/** How long the fields of a step stay still before its plan is made again. */
const PLAN_AFTER_TYPING_MS = 600;

const PRIMARY = [
  '[data-part="action"]:not([aria-disabled="true"])', '[data-part="held-keep"]', '[data-part="confirm"]', '[data-part="check"]',
  '[data-part="choice"][tabindex="0"]', '[data-part="link"]', '[data-part="require"]',
  // A form to fill before anything is planned: its first required field still empty.
  '[data-part="values"] [data-part="field"][data-required]:is([data-state="empty"], [data-state="invalid"]) [data-part="control"]',
].join(",");

export class AltaStepChain extends AltaElement {
  static component = "step-chain";
  static get observedAttributes() { return ["lang", "density", "voice", "line", "no-title"]; }
  private _quest?: ChainQuestInput;
  private watching?: { id: string; h?: unknown; off: () => void };
  private lastNeed = "";
  /** The answers given so far (`answers.<quest>.<key>`): they decide which steps apply, and fill forms. */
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
    // A done step reopened to change its answer stays so while the person is in it: what the page draws may have been
    // read before its first answer was kept (not done, then done again), and would fold the field under their hands.
    if (same && this.changing && this.changing === this.chain.get().open) steps = steps.map(x => (x.id === this.changing && !x.done ? { ...x, done: true } : x));
    // A step the page had proven and no longer proves (what it reads changed) is to do again from the start: its body
    // is made again, so its run is a new one (never the earlier run's "done").
    const proven = this.shownDone;
    this.shownDone = new Set(steps.filter(x => x.done).map(x => x.id));
    // An account found connected since the step was drawn, or no longer: its body is made again, unless a sign-in goes.
    if (same) for (const x of steps) {
      const was = this.chain.get().steps.find(y => y.id === x.id), run = this.hosted.get(x.id)?.run?.()?.state;
      if (was && !was.held !== !x.held && !(run && GOING.has(run))) { this.hosted.get(x.id)?.stop(); this.hosted.delete(x.id); }
    }
    if (same) for (const id of proven) if (!this.shownDone.has(id) && this.hosted.has(id)) { this.hosted.get(id)!.stop(); this.hosted.delete(id); }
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
  /** The steps the page said were done when it last drew this quest (`show`). */
  private shownDone = new Set<string>();
  /** The done step last reopened by its Change button; being changed while it is the open one. */
  private changing?: string;
  /** The last move of the focus asked for: an older one still waiting for its step gives up. */
  private focusTurn = 0;
  /** Says again what the step to do now needs (`alta-step-need`), for a listener that was not there before. */
  needAgain() { this.lastNeed = ""; this.requestRender(); }
  /** Drops what a step's body started: its body is made again when it is drawn next. */
  rehost(id: string) { this.hosted.get(id)?.stop(); this.hosted.delete(id); this.requestRender(); }

  /** The chain's store (the rail reads its progress). */
  get chainStore(): Store<ChainS, unknown> { return this.chain as Store<ChainS, unknown>; }
  /** Whether only the step to do now is drawn (the panel on demand). */
  get brief(): boolean { return this.getAttribute("density") === "brief"; }
  /** Whether a step's line is said plainly (`line="plain"`): no narrator's name, avatar or typing. */
  get plainLine(): boolean { return this.getAttribute("line") === "plain"; }
  /** The run of the step to do now, if it has one. */
  currentRun(): RunS | undefined { const id = this.chain.get().current; return id ? this.hosted.get(id)?.run?.() : undefined; }
  /** Calls `fn` at each change of the run of the step in front (the rail's chip follows it while the panel is closed). */
  watchRun(fn: () => void): () => void { const id = this.chain.get().current; return (id ? this.hosted.get(id)?.watch?.(fn) : undefined) ?? (() => {}); }
  /** What the step to do now needs of the person. */
  get need(): PanelNeed {
    const id = this.chain.get().current;
    if (!id) return "none";
    const h = this.hosted.get(id);
    return h ? h.need?.() ?? "agree" : "none";
  }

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
      // of the group: its click folds the step too (a chart's answer as well: nothing to keep).
      const foldIfOpen = (from: EventTarget | null, same = false) => {
        const step = (from as HTMLElement | null)?.closest?.<HTMLElement>('[data-part="step"]');
        if (step?.closest("alta-step-chain") !== this || step.dataset.step !== this.chain.get().open) return;
        // A chart's answer folds once the release kept it (keep), not on the click.
        if (!same && this.chain.get().steps.find(x => x.id === step.dataset.step)?.release) return;
        this.chain.send({ type: "fold" });
      };
      this.addEventListener("alta-picked", e => foldIfOpen(e.target));
      // Read before the group handles the click (capture): only the answer it already had.
      this.addEventListener("click", e => {
        const c = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-part="choice"][aria-checked="true"]');
        if (c) foldIfOpen(c, true);
      }, true);
    }
  }
  protected onDisconnect() {
    this.offChain?.(); this.offChain = undefined;
    this.watching?.off(); this.watching = undefined; this.lastNeed = "";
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
    this.emit("alta-step-done", { step: id, proof: step.proof ?? "machine", ...(o.answer ? { answer: { key: o.answer[0], value: o.answer[1] } } : {}), ...(step.release ? { release: step.release } : {}) });
    if (this.chain.get().state === "complete") this.emit("alta-chain-complete", { quest: this._quest?.id });
    if (hadFocus) this.focusCurrent();
  }

  /**
   * Puts the focus on the current step's primary action (when it appears), else on its head. It waits up to 4 s for
   * the step's body, and gives up as soon as the person puts the focus somewhere else meanwhile (a field clicked, where
   * they type): the focus is never taken from under the keys.
   */
  focusCurrent() {
    const until = Date.now() + 4000;
    const from = document.activeElement, turn = ++this.focusTurn;
    const tryIt = () => {
      if (turn !== this.focusTurn) return;
      const now = document.activeElement;
      if (now && now !== from && now !== document.body) return;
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
    if (h) { h.words?.(); return h; }
    const own = this.slotted(`step:${step.id}`);
    if (own) h = { nodes: own as HTMLElement[], stop() {} };
    else h = this.bodyFor?.(step, this._quest?.id ?? "") ?? this.make(step);
    this.hosted.set(step.id, h);
    return h;
  }

  /** Draws a step again in another way, in its place. */
  private redraw(step: ChainStep) {
    const old = this.hosted.get(step.id);
    if (!old) return;
    old.stop();
    this.hosted.set(step.id, this.make(step));
    this.requestRender();
  }

  /**
   * An account already connected on the machine: whose it is and whether it answers, then kept (the step is done) or
   * changed (the step's own sign-in, in its place).
   */
  private makeHeld(step: ChainStep, client: AltaClient): Hosted {
    const what = () => textOf(step.held!.what, this.langOf);
    const box = document.createElement("div");
    box.dataset.part = "held";
    const line = (part: string, role?: string) => { const p = document.createElement("p"); p.dataset.part = part; if (role) p.setAttribute("role", role); return p; };
    const button = (part: string, on: () => void) => { const b = document.createElement("button"); b.type = "button"; b.dataset.part = part; b.addEventListener("click", on); return b; };
    const title = line("held-title"), account = line("held-account"), note = line("held-note", "status"), row = document.createElement("div");
    row.dataset.part = "held-actions";
    const keep = button("held-keep", () => this.finish(step.id));
    const other = button("held-other", () => change());
    const again = button("held-try", () => read());
    let tried: SigninTried | undefined, inner: Hosted | undefined, stopped = false;
    const watchers = new Set<() => void>(), offs: (() => void)[] = [];
    const draw = () => {
      const bad = tried?.answers === false;
      title.textContent = this.t(bad ? "setup.held.bad" : "setup.held.title", { what: what() });
      account.textContent = tried?.account ? this.t("setup.held.account", { account: tried.account }) : "";
      account.hidden = !tried?.account;
      note.textContent = !tried ? this.t("setup.held.checking", { what: what() })
        : bad ? [tried.why, this.t("setup.held.fix", { what: what() })].filter(Boolean).join(" ") : this.t(tried.answers ? "setup.held.ok" : "setup.held.unknown");
      note.toggleAttribute("data-refused", bad);
      keep.textContent = this.t("setup.held.keep"); other.textContent = this.t("setup.other"); again.textContent = this.t("setup.again");
      keep.dataset.variant = "primary"; other.dataset.variant = bad ? "primary" : "quiet"; again.dataset.variant = "quiet";
      row.replaceChildren(...(!tried ? [] : bad ? [other, again] : [keep, other]));
      box.replaceChildren(title, account, note, row);
    };
    const change = () => {
      if (inner || stopped) return;
      inner = this.make({ ...step, held: undefined });
      box.replaceChildren(...this.dense(inner.nodes, this.brief));
      for (const fn of watchers) { const off = inner.watch?.(fn); if (off) offs.push(off); fn(); }
      this.requestRender();
    };
    const read = () => {
      tried = undefined; draw();
      (client.trySignin?.(step.held!.proof) ?? Promise.resolve<SigninTried>({ signedIn: true })).catch((): SigninTried => ({ signedIn: true })).then(r => {
        if (stopped || inner) return;
        // Gone since: nothing to keep, it is connected.
        if (!r.signedIn) { change(); return; }
        tried = r; draw(); for (const fn of watchers) fn();
      });
    };
    read();
    return {
      nodes: [box], stop() { stopped = true; for (const off of offs) off(); inner?.stop(); },
      words: () => { if (inner) inner.words?.(); else draw(); },
      need: () => (inner ? inner.need?.() ?? "agree" : "choose"),
      watch: fn => { watchers.add(fn); const off = inner?.watch?.(fn); return () => { watchers.delete(fn); off?.(); }; },
      run: () => inner?.run?.(),
    };
  }

  private make(step: ChainStep): Hosted {
    if (step.held && this.clientOf) return this.makeHeld(step, this.clientOf);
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
        // its own, and the card draws that button from the start (it says what to fill, and shows the form's problems
        // when pressed). The plan follows the fields: made at once when the first values are right (defaults, answers), and
        // made again a moment after each change while they are right (Enter makes it at once). A plan never acts:
        // the player still agrees on the card.
        // Fields that may all be left empty wait for the plan, which says those this machine needs (`fill`): an account
        // already connected is not asked for again.
        const inputs = (step.inputs ?? []) as { id: string; required?: boolean }[];
        const later = inputs.length > 0 && inputs.every(i => i.required === false);
        const asks = inputs.length > 0 && !later;
        const store = createRunStore({ client, target: { quest, step: step.id }, auto: !asks, proof: step.proof });
        const nodes: HTMLElement[] = [];
        let form: (HTMLElement & { schema?: unknown; answers?: unknown; host?: unknown; secrets?: Record<string, object> }) | null = null;
        let timer: ReturnType<typeof setTimeout> | undefined;
        if (inputs.length) {
          form = el("alta-values-form", "values", { submit: "none" });
          form.hidden = later; form.schema = later ? [] : inputs; form.answers = this.answers; form.host = this.hostOf;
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
        const card = el<HTMLElement & { store?: unknown; secrets?: Record<string, object>; cta?: Text; lead?: Text; heading?: Text; form?: unknown; executor?: string }>("alta-plan-card", "plan", { "no-title": "", ...(this.hasAttribute("no-title") ? { details: "none" } : {}) });
        // The step's own words: the verb of its button and its one sentence (before the executor's card's).
        card.cta = step.cta; card.lead = step.lead; card.heading = step.title; card.executor = step.run?.do;
        // Read when the agreement is drawn: the form's secret fields exist once it rendered.
        if (form) { const f = form; Object.defineProperty(card, "secrets", { get: () => f.secrets, configurable: true }); if (!later) card.form = f; }
        // One press on a screen of its own: the missing program is installed, then the step goes on.
        let through = false;
        card.addEventListener("alta-install-first", () => { through = this.hasAttribute("no-title"); });
        const progress = el<HTMLElement & { store?: unknown }>("alta-run-progress", "progress");
        const proof = el<HTMLElement & { store?: unknown }>("alta-proof-badge", "proof", { recheck: "" });
        card.store = store; progress.store = store; proof.store = store;
        const extra = this.planExtra?.(step, store, card) ?? null;
        nodes.push(card, ...(extra?.nodes ?? []), progress, proof);
        let known = !later;
        const off = store.subscribe((s: RunS) => {
          if (!known && form && s.active === "main" && s.plan && s.state !== "missing" && s.state !== "planning") {
            known = true;
            const fill = s.plan.card.fill, shown = fill ? inputs.filter(i => fill.includes(i.id)).map(i => ({ ...i, required: true })) : inputs;
            if (shown.length) { form.schema = shown; (form as unknown as { values: object }).values = {}; form.hidden = false; card.form = form; (card as unknown as { requestRender(): void }).requestRender(); }
          }
          if (through && s.active === "install" && (s.state === "planned" || s.state === "already")) queueMicrotask(() => store.send({ type: "agree" }));
          else if (through && s.active === "main" && s.state !== "missing" && s.state !== "planning") {
            through = false;
            // One account there already is shown before it is used, never replaced by itself.
            if (s.state === "planned") queueMicrotask(() => store.send({ type: "agree" }));
          }
          if (s.state !== "done") return;
          const saves = (step.inputs as { saves?: string; id: string }[] | undefined)?.find(i => i.saves);
          const v = saves && "quest" in s.target ? s.target.values?.[saves.id] : undefined;
          this.finish(step.id, saves && v !== undefined ? { answer: [saves.saves!, v], value: String(v) } : {});
        });
        return {
          nodes, stop() { clearTimeout(timer); off(); extra?.stop(); store.stop(); },
          need: () => (asks && store.get().state === "idle" ? "input" : runNeed(store.get())),
          watch: fn => store.subscribe(fn), run: () => store.get(),
        };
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
        let missing = false;
        const off = stores.signin.subscribe((x: SigninS) => {
          if (x.state === "done") { this.finish(step.id); return; }
          if (x.run.state === "missing") missing = true;
          // Its program was missing and is there now: an account it already has is shown first, never asked for again.
          else if (missing && x.run.active === "main" && x.state === "ready") {
            missing = false;
            if (step.account && client.trySignin) queueMicrotask(() => this.redraw({ ...step, held: step.account }));
          }
        });
        return {
          nodes: [s], stop() { off(); stores.stop(); },
          need: () => signinNeed(stores.signin.get()), watch: fn => stores.signin.subscribe(fn), run: () => stores.run.get(),
        };
      }
      case "value": {
        const note = el<HTMLParagraphElement>("p", "release-note", { role: "status" });
        if (step.release && !step.choices?.length) {
          // A chart's value to type (its field, no run): the answer goes to the release.
          const form = el<HTMLElement & { schema?: unknown; answers?: unknown; host?: unknown }>("alta-values-form", "values");
          form.schema = step.inputs; form.answers = this.answers; form.host = this.hostOf;
          const key = (step.inputs?.[0] as { id?: string } | undefined)?.id ?? "";
          const optional = (step.inputs?.[0] as { required?: boolean } | undefined)?.required === false;
          form.addEventListener("alta-values-submit", e => {
            const v = (e as CustomEvent).detail.values?.[key];
            // An optional value left empty is an answer too: kept empty, the step done (chart { id, value } passes).
            if (v === undefined || v === "") { if (optional) void this.keep(step, "", this.t("ui.optional"), note); return; }
            void this.keep(step, String(v), String(v), note);
          });
          return { nodes: [form, note], stop() {}, need: () => "input" };
        }
        const g = el<HTMLElement & { choices?: unknown; host?: unknown }>("alta-choice-group", "choices", { label: textOf(step.title, this.langOf) });
        g.choices = step.choices; g.host = this.hostOf;
        // The answer kept now (the body outlives a change: the one it was made with may be older).
        const show = () => {
          const cur = this.chain.get().steps.find(x => x.id === step.id)?.answer ?? step.answer ?? (step.saves ? this.answers[step.saves] : undefined);
          if (typeof cur === "string") g.setAttribute("value", cur); else g.removeAttribute("value");
        };
        show();
        // A need of a Ready release: the plan of its new revision, drawn here until the owner agrees or keeps.
        const revision = el<HTMLDivElement>("div", "revision", { role: "group" });
        revision.hidden = true;
        const back = () => { revision.hidden = true; revision.replaceChildren(); show(); };
        g.addEventListener("alta-picked", e => {
          const id = (e as CustomEvent).detail.id as string;
          const c = (step.choices as { id: string; label: Text }[] | undefined)?.find(x => x.id === id);
          const shown = c ? textOf(c.label, this.langOf) : id;
          if (step.release) { void this.keep(step, id, shown, note, { box: revision, back }); return; }
          this.finish(step.id, { value: shown, ...(step.saves ? { answer: [step.saves, id] as [string, unknown] } : {}) });
        });
        return { nodes: step.release ? [g, revision, note] : [g], stop() {}, need: () => "choose" };
      }
      case "consent": {
        if (step.release) {
          // A chart's consent: what it asks for (the step's hint, as the server writes it), then an explicit yes.
          const asks = el<HTMLParagraphElement>("p", "consent-text");
          const yes = (step.choices as { label?: Text }[] | undefined)?.[0]?.label;
          const b = el<HTMLButtonElement>("button", "action", { type: "button", "data-variant": "primary" });
          const words = () => {
            const text = textOf(step.hint, this.langOf), label = yes ? textOf(yes, this.langOf) : this.t("agree.consent.approve");
            if (asks.textContent !== text) asks.textContent = text;
            if (b.textContent !== label) b.textContent = label;
          };
          words();
          const note = el<HTMLParagraphElement>("p", "release-note", { role: "status" });
          b.addEventListener("click", () => void this.keep(step, undefined, undefined, note));
          return { nodes: [asks, b, note], stop() {}, words, need: () => "agree" };
        }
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
        // What to do when the check does not pass: the server's sentence for that check (its `fix`), else the general one.
        const sayFix = async () => {
          const p = await client?.proofOf?.({ quest, step: step.id }).catch(() => undefined);
          const fix = p && p.status !== "pass" ? p.fix : undefined;
          note.textContent = fix ? (this.langOf === "fr" ? fix.fr : fix.en) : this.t("chain.notYet");
        };
        // Already read and not passing: said at once, before any click.
        void client?.proofOf?.({ quest, step: step.id }).then(p => {
          if (p?.status === "fail" && p.fix && !note.textContent) note.textContent = this.langOf === "fr" ? p.fix.fr : p.fix.en;
        }, () => undefined);
        b.addEventListener("click", () => {
          badge.setAttribute("result", "checking");
          const prove = client?.prove?.bind(client);
          if (!prove) return;
          prove({ quest, step: step.id }).then(r => {
            badge.setAttribute("result", r);
            if (r === "pass") this.finish(step.id);
            else void sayFix();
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
    const brief = this.brief;
    this.data("density", brief ? "brief" : null);
    this.data("line", this.plainLine ? "plain" : null);
    if (brief) { this.renderBrief(s, lang); this.sayNeed(s); return; }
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
      // Done, an answer that can change (a chart's need or value): its own button next to the head.
      let change: HTMLElement | null = null;
      if (st === "done" && step.change) {
        change = this.button(k(`change-${step.id}`), "change", () => this.change(step.id));
        this.data("variant", "quiet", change);
        this.text(change, this.t("chain.change"));
        this.attr(change, "aria-label", this.t("chain.changeTitle", { title: textOf(step.title, lang) }));
        this.attr(change, "aria-expanded", String(open));
      }
      const headRow = change ? this.node(k(`headrow-${step.id}`), "div", "step-headrow") : null;
      if (headRow) this.kids(headRow, [head, change]);

      let body: HTMLElement | null = null;
      if (open) {
        body = this.node(k(`body-${step.id}`), "div", "step-body", { id: bodyId });
        const kids: Node[] = [];
        // voice="outside": a guide says the hint elsewhere (the panel on demand), so only the step's own line is drawn.
        // A chart's consent draws its hint in its body (what it asks for), not as a line.
        const hint = this.getAttribute("voice") === "outside" || (step.kind === "consent" && step.release) ? undefined : step.hint;
        if (st === "current" && (step.why || hint)) {
          if (this.plainLine) {
            // line="plain": the sentence alone, no speaker, no avatar, no typing.
            const why = this.node(k(`why-plain-${step.id}`), "p", "step-why");
            this.text(why, textOf((step.why ?? hint)!, lang));
            kids.push(why);
          } else {
            const why = this.custom<HTMLElement & { line?: Text }>(k(`why-${step.id}`), "alta-narrator-line", "step-why");
            why.line = (step.why ?? hint)!;
            kids.push(why);
          }
        }
        kids.push(...this.dense(this.hostedOf(step).nodes, false));
        this.kids(body, kids);
      }
      let locked: HTMLElement | null = null;
      if (st === "locked" && step.locked) { locked = this.node(k(`locked-${step.id}`), "p", "locked-reason"); this.text(locked, textOf(step.locked, lang)); }
      const main = this.node(k(`main-${step.id}`), "div", "step-main");
      this.kids(main, [headRow ?? head, locked, body]);
      this.kids(li, [rail, main]);
      return li;
    });
    for (const key of [...this.nodes.keys()]) if (/^(step|mark|conn|rail|head|headrow|change|title|value|seal|words|body|why|locked|main)-/.test(key) && !keep.has(key)) this.nodes.delete(key);
    this.kids(list, items);

    this.root([list, this.said(s, lang), ...(this.slotted("after") ?? [])]);
    this.sayNeed(s);
  }

  /** The polite region: a step done, the chain complete. */
  private said(s: ChainS, lang: string): HTMLElement {
    const said = this.node("said", "span", null, { role: "status", "aria-live": "polite" });
    this.data("sr", true, said);
    if (s.said && s.said !== this.lastSaid) {
      const sd = s.said;
      if ("complete" in sd) this.text(said, this.t("chain.complete"));
      else { const st = s.steps.find(x => x.id === sd.id); this.text(said, this.t("chain.announce", { n: sd.n, total: sd.total, title: textOf(st?.title, lang) })); }
    }
    this.lastSaid = s.said;
    return said;
  }

  /** Each hosted element of the library in the chain's density. */
  private dense(nodes: HTMLElement[], brief: boolean): HTMLElement[] {
    for (const n of nodes) if (DENSE.has(n.localName)) { if (brief) n.setAttribute("density", "brief"); else n.removeAttribute("density"); }
    return nodes;
  }

  /** Brief: the step to do now only, its title, its own line (`why`) and its elements; never its hint. */
  private renderBrief(s: ChainS, lang: string) {
    const step = s.steps.find(x => x.id === s.current);
    const box = this.node("brief", "div", "brief");
    if (step) {
      this.data("step", step.id, box);
      this.data("kind", step.kind, box);
      // `no-title`: the page says the step's title itself.
      const title = this.hasAttribute("no-title") ? null : this.node("brief-title", "h2", "brief-title");
      if (title) this.text(title, textOf(step.title, lang));
      let lead: HTMLElement | null = null;
      // Its one sentence: the guide's line for it, else its own `lead` (before its form, its plan, its run).
      const said = step.why ?? step.lead;
      if (said) { lead = this.node("brief-lead", "p", "brief-lead"); this.text(lead, textOf(said, lang)); }
      this.kids(box, [title, lead, ...this.dense(this.hostedOf(step).nodes, true)]);
    } else this.kids(box, []);
    this.root([box, this.said(s, lang), ...(this.slotted("after") ?? [])]);
  }

  /** Follows the current step's flow, and says what it needs of the person when that changes. */
  private sayNeed(s: ChainS) {
    const id = s.current;
    const h = id ? this.hosted.get(id) : undefined;
    // Another step, or its flow made since (the first render may come before it): follow that one.
    if (this.watching?.id !== id || this.watching?.h !== h) {
      this.watching?.off();
      this.watching = id ? { id, h, off: h?.watch?.(() => this.requestRender()) ?? (() => {}) } : undefined;
    }
    if (!id) {
      // Nothing to do now (every step left waits, or steps aside): the panel is told it needs nothing.
      if (this.lastNeed !== ":none") { this.lastNeed = ":none"; this.emit("alta-step-need", { step: "", need: "none" }); }
      return;
    }
    const need = this.need;
    const key = `${id}:${need}`;
    if (key === this.lastNeed) return;
    this.lastNeed = key;
    const step = s.steps.find(x => x.id === id);
    this.emit("alta-step-need", { step: id, need, ...(step?.hint ? { hint: textOf(step.hint, this.langOf) } : {}) });
  }

  private toggle(id: string) {
    const s = this.chain.get();
    if (id === s.current) { this.focusCurrent(); return; }
    if (s.open !== id) this.emit("alta-step-open", { step: id });
    this.chain.send(s.open === id ? { type: "fold" } : { type: "open", id });
  }

  /** Reopens a done step whose answer can change (its Change button): its choice or its field, the focus on it. */
  change(id: string) {
    const s = this.chain.get();
    const step = s.steps.find(x => x.id === id);
    if (!step?.done || !step.change) return;
    if (s.open === id) { this.chain.send({ type: "fold" }); return; }
    this.emit("alta-step-open", { step: id });
    this.changing = id;
    this.chain.send({ type: "open", id });
    const until = Date.now() + 2000, turn = ++this.focusTurn;
    const tryIt = () => {
      if (turn !== this.focusTurn) return;
      const t = this.nodes.get(`body-${id}`)?.querySelector<HTMLElement>('[data-part="choice"][tabindex="0"], [data-part="control"]');
      if (t) t.focus(); else if (Date.now() < until) setTimeout(tryIt, 40);
    };
    setTimeout(tryIt, 0);
  }

  /**
   * Sends a chart's answer (RFC 0003 §7): the consent, a need's provider or a value. Kept: a step not done yet is
   * finished; a done step (changed) keeps its new answer, folds, and the page is told (`alta-step-change`). A first
   * answer whose step the page drew done before the server's word came back here has nothing left to do: a field
   * reopened meanwhile stays open. Refused: said in `note`, nothing kept.
   */
  private async keep(step: ChainStep, answer: string | undefined, shown: Text | undefined, note: HTMLElement, change?: { box: HTMLElement; back(): void }) {
    const r = step.release;
    if (!r) return;
    const client = this.clientOf, first = !this.chain.get().steps.find(x => x.id === step.id)?.done;
    delete note.dataset.refused;
    if (change) { change.box.hidden = true; change.box.replaceChildren(); }
    note.textContent = this.t("chain.sending");
    try {
      // A done need answered again: its plan first. A Ready release changes it by a new revision, shown before
      // anything is kept; before Ready (`inPlace`) the answer rewrites the current revision.
      if (client && "need" in r && change && this.chain.get().steps.find(x => x.id === step.id)?.done) {
        const p = await client.chartChangePlan({ id: r.chart, need: r.need, provider: String(answer) });
        if (!p.inPlace) { note.textContent = ""; this.revise(step, { chart: r.chart, need: r.need, provider: String(answer) }, p, shown, note, change); return; }
      }
      if (client) {
        if ("consent" in r) await client.chartConsent(r.chart);
        else if ("need" in r) await client.chartAnswer({ id: r.chart, need: r.need, provider: String(answer) });
        else await client.chartAnswer({ id: r.chart, value: r.value, answer });
      }
    } catch (e) {
      const err = e instanceof AltaError ? e : undefined;
      // A need of a Ready release: another provider is a new revision, shown before anything is kept.
      if (err?.status === 409 && err.reason === "Ready" && client && "need" in r && change) {
        const a = { chart: r.chart, need: r.need, provider: String(answer) };
        let p: ChartChangePlan;
        try { p = await client.chartChangePlan({ id: a.chart, need: a.need, provider: a.provider }); } catch (e2) { change.back(); this.refused(note, e2 instanceof AltaError ? e2 : undefined); return; }
        note.textContent = "";
        this.revise(step, a, p, shown, note, change);
        return;
      }
      // Not kept: the choice shows the answer that holds, so the same one can be picked again.
      change?.back();
      this.refused(note, err);
      return;
    }
    note.textContent = "";
    if (first && this.chain.get().steps.find(x => x.id === step.id)?.done) return;
    this.kept(step, answer, shown);
  }

  private refused(note: HTMLElement, err: AltaError | undefined) {
    note.dataset.refused = "";
    note.textContent = err?.status === 403 && err.code === TURNED_OFF ? this.t("chain.notKept.off")
      : err?.status === 409 && err.reason === "Ready" ? this.t("chain.notKept.ready")
      : err?.status === 409 && err.reason === "Stale" ? this.t("chain.revision.stale")
      : this.t("chain.notKept", { why: err?.code ?? "error" });
  }

  /**
   * The plan of a new revision that binds a need to another provider (POST /api/charts/change/plan, read only, given): the new
   * binding's line, the steps that run again (each with its own card later), the services it adds; then the owner's
   * yes (POST /api/charts/change) or "Keep" (nothing written, the choice goes back to the provider it had).
   */
  private revise(step: ChainStep, a: { chart: string; need: string; provider: string }, p: ChartChangePlan, shown: Text | undefined, note: HTMLElement, change: { box: HTMLElement; back(): void }) {
    const client = this.clientOf!;
    const lang = this.langOf;
    if (p.same || !p.plan) { change.back(); this.chain.send({ type: "fold" }); return; }
    const box = change.box;
    const node = <K extends keyof HTMLElementTagNameMap>(tag: K, part: string, text?: string) => { const x = document.createElement(tag); x.dataset.part = part; if (text !== undefined) x.textContent = text; return x; };
    const kids: HTMLElement[] = [node("p", "revision-title", this.t("chain.revision.title", { n: p.to?.revision ?? "" })), node("p", "revision-line", textOf(p.plan.line, lang))];
    const steps = node("ul", "revision-steps");
    for (const x of p.plan.steps) steps.append(node("li", "revision-step", x.again ? textOf(x.title, lang) : this.t("chain.revision.new", { title: textOf(x.title, lang) })));
    kids.push(node("p", "revision-lead", this.t(p.plan.steps.length ? "chain.revision.steps" : "chain.revision.none")));
    if (p.plan.steps.length) kids.push(steps);
    if (p.plan.services.length) {
      kids.push(node("p", "revision-lead", this.t("chain.revision.leaves")));
      const list = node("ul", "revision-services");
      for (const sv of p.plan.services) list.append(node("li", "revision-service", sv.purpose ? `${sv.name}: ${textOf(sv.purpose, lang)}` : sv.name));
      kids.push(list);
    }
    const yes = node("button", "revision-agree", this.t("chain.revision.agree"));
    yes.type = "button"; yes.dataset.variant = "primary";
    const was = (step.choices as { id: string; label: Text }[] | undefined)?.find(x => x.id === p.from.provider);
    const no = node("button", "revision-keep", this.t("chain.revision.keep", { name: was ? textOf(was.label, lang) : (p.from.provider ?? "") }));
    no.type = "button"; no.dataset.variant = "quiet";
    const row = node("div", "revision-actions");
    row.append(yes, no);
    kids.push(row);
    box.replaceChildren(...kids);
    box.hidden = false;
    this.attr(box, "aria-label", this.t("chain.revision.title", { n: p.to?.revision ?? "" }));
    no.addEventListener("click", () => { change.back(); note.textContent = this.t("chain.revision.kept"); this.chain.send({ type: "fold" }); });
    yes.addEventListener("click", async () => {
      yes.disabled = true; no.disabled = true;
      delete note.dataset.refused;
      note.textContent = this.t("chain.sending");
      try { await client.chartChange({ id: a.chart, need: a.need, provider: a.provider, revision: p.from.revision }); } catch (e) {
        change.back(); this.refused(note, e instanceof AltaError ? e : undefined); return;
      }
      box.hidden = true; box.replaceChildren();
      note.textContent = "";
      this.kept(step, a.provider, shown);
    });
    yes.focus();
  }

  /** A chart's answer kept: a step not done yet is finished; a done step (changed) keeps its new answer and folds. */
  private kept(step: ChainStep, answer: string | undefined, shown: Text | undefined) {
    const r = step.release;
    if (!r) return;
    const now = this.chain.get().steps.find(x => x.id === step.id);
    if (now?.done) {
      this.chain.send({ type: "load", keep: true, steps: this.chain.get().steps.map(x => (x.id === step.id ? { ...x, ...(shown !== undefined ? { value: shown } : {}), ...(answer !== undefined ? { answer } : {}) } : x)) });
      this.chain.send({ type: "fold" });
      this.emit("alta-step-change", { step: step.id, release: r, ...(answer !== undefined ? { answer } : {}) });
      return;
    }
    this.finish(step.id, { ...(shown !== undefined ? { value: shown } : {}) });
  }
}
