// <alta-run-progress>: a run going, then how it ended (docs/ui/COMPONENTS.md §5). A progress line, the last activity
// in words, a stop button, the log folded away, and on failure the FAIL lines. A run is never green by itself: after
// the run, the proof is read (`proving`), and `done` comes from it.
import { reportLine } from "../../../../core/runs/card";
import { isAllowedLink } from "../../../../core/runs/signin";
import { cardText } from "../../../../core/runs/card";
import { activity, activityPhrase, canUndo, failLines, progressState, runGlance, runNow, windowGone, type ProgressState, type RunS, type StringKey } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { qrSvg } from "../qr";

interface AltaElementLike { requestRender?(): void }

const SAY: Record<ProgressState, StringKey> = {
  idle: "run.idle", starting: "run.starting", running: "run.running", waiting: "run.waiting", stopping: "run.stopping",
  proving: "run.proving", done: "run.done", failed: "run.failed", cancelled: "run.cancelled", lost: "run.lost",
  undoing: "run.undoing", undone: "run.undone",
};

/** The state's sentence; a run that ended with a proof that cannot be read here no longer says it is checking. */
const sayOf = (state: ProgressState, s: RunS | undefined): StringKey => (state === "proving" && s?.proof === "unverifiable" ? "run.done" : SAY[state]);

export class AltaRunProgress extends AltaElement {
  static component = "run-progress";
  static get observedAttributes() { return ["lang", "log", "what", "density"]; }

  /** A QR code the run gives to scan with a phone (a channel's link, phase `qr`): a PNG data URL only, shown as an
   *  image, replaced when it is renewed. Null when there is none. */
  private scanOf(lv: { phase: string; qr?: string; label?: unknown }): HTMLElement | null {
    const qr = lv.phase === "qr" && typeof lv.qr === "string" && lv.qr.length < 200000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(lv.qr) ? lv.qr : null;
    if (!qr) return null;
    const label = cardText(lv.label as never, this.langOf) || "";
    const fig = this.node("live-scan", "figure", "scan");
    const img = this.node("live-scan-img", "img", "scan-img") as HTMLImageElement;
    if (img.getAttribute("src") !== qr) img.src = qr;
    img.alt = this.t("signin.qr.label", { label });
    img.width = 264; img.height = 264;
    const cap = this.node("live-scan-cap", "figcaption", "scan-cap");
    const lead = this.node("live-scan-lead", "strong", "scan-lead"); this.text(lead, this.t("signin.qr.lead", { label }));
    const renew = this.node("live-scan-renew", "span", "scan-renew"); this.text(renew, this.t("signin.qr.renew"));
    this.kids(cap, [lead, renew]);
    this.kids(fig, [img, cap]);
    return fig;
  }
  private logOpen = false;
  /** When this run was first seen going (for the minutes left). */
  private started?: number;
  private last?: ProgressState;
  private spoken = 0;

  protected onConnect() { this.logOpen = this.getAttribute("log") === "open"; }
  private get run(): RunS | undefined { return this.storeOf?.get() as RunS | undefined; }

  /** The code copied: another one is not said copied. */
  private copied?: string;

  protected render() {
    const s = this.run;
    const state: ProgressState = s ? progressState(s) : "idle";
    this.setState(state);
    const r = s?.run;
    if (state === "running" || state === "waiting" || state === "starting") this.started ??= Date.now();
    // Over: another run counts its own time.
    else if (state !== "stopping" && state !== "proving") this.started = undefined;
    if (this.getAttribute("density") === "brief") { this.renderBrief(s, state); return; }
    if (state !== this.last) {
      if (r) this.emit("alta-run-state", { id: r.id, state });
      if (state === "done" && r) this.emit("alta-run-done", { id: r.id });
      if (state === "failed" && r) this.emit("alta-run-failed", { id: r.id, reasons: [s?.job ? "condition.reason.JobFailed" : "condition.reason.ApplyFailed"] });
      this.last = state;
    }
    const going = state === "starting" || state === "running" || state === "waiting" || state === "stopping";
    const percent = s?.percent;
    const known = typeof percent === "number" && state !== "starting";
    this.data("progress", going || state === "proving" ? (known ? "known" : "unknown") : null);
    this.data("job", s?.job ? true : null);

    // The bar: a progressbar with its value when known, and the sentence as its text.
    const bar = this.node("bar", "div", "bar", { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100" });
    const fill = this.node("bar-fill", "span");
    this.kids(bar, [fill]);
    const shown = state === "done" || state === "proving" ? 100 : known ? percent! : 0;
    fill.style.setProperty("--aui-progress", `${shown}%`);
    this.attr(bar, "aria-valuenow", known || state === "done" ? String(Math.round(shown)) : null);
    const line = this.node("line", "p");
    // The phase going (the run's one state, the same the panel and the chip say), even in a background job; before
    // the run names one, a known activity (a model downloading), else its last line.
    const phase = state === "running" ? runNow(s, this.langOf).title : undefined;
    const phrase = state === "running" && !phase ? activityPhrase(r) : null;
    // A background job also says the person can keep going.
    const job = state === "running" && s?.job ? this.t("run.job") : "";
    const said = phase ? (job ? `${phase}. ${job}` : phase) : phrase ? this.t(phrase.key, phrase.vars)
      : job ? job
      : state === "proving" && (s?.proof === "late" || s?.proof === "unverifiable") && windowGone(s) ? this.t("run.windowClosed")
      : (state === "waiting" || state === "proving") && s?.wait === "window" ? this.t("run.waiting.window")
      : state === "waiting" && s?.wait === "dialog" ? this.t("run.waiting.dialog")
      : (state === "running" && activity(r, this.langOf)) || this.t(sayOf(state, s));
    this.text(line, said);
    this.attr(bar, "aria-valuetext", said);
    this.attr(bar, "aria-label", this.getAttribute("what") ?? said);
    // The sentence is said politely, at most every few seconds (lines can arrive fast).
    const status = this.node("status", "span", null, { role: "status", "aria-live": "polite" });
    this.data("sr", true, status);
    const now = Date.now();
    if (now - this.spoken > 4000 || !going) { this.text(status, said); this.spoken = now; }
    let pct: HTMLElement | null = null;
    if (known && going) { pct = this.node("percent", "span", "percent", { "aria-hidden": "true" }); this.text(pct, this.t("run.percent", { n: Math.round(percent!) })); }
    // Never a silent wait: while it goes, how long it has been going (it moves at every read of the run).
    let since: HTMLElement | null = null;
    const started = r?.startedAt ? Date.parse(r.startedAt) : NaN;
    if (going && Number.isFinite(started)) {
      const secs = Math.max(0, Math.round((Date.now() - started) / 1000));
      since = this.node("elapsed", "span", "elapsed", { "aria-hidden": "true" });
      this.text(since, secs < 60 ? this.t("run.elapsedS", { s: secs }) : this.t("run.elapsed", { m: Math.floor(secs / 60), s: String(secs % 60).padStart(2, "0") }));
    }
    const head = this.node("head", "div");
    const mark = this.node("mark", "span", "mark", { "aria-hidden": "true" });
    this.data("pulse", state === "waiting" || going ? true : null, mark);
    this.kids(head, [mark, line, pct, since]);

    // Stop: always reachable while it runs, and named.
    let stop: HTMLButtonElement | null = null;
    if (state === "running" || state === "waiting" || state === "stopping") {
      stop = this.button("stop", "stop", () => { if (this.emit("alta-cancel", { id: this.run?.run?.id }, true)) this.storeOf?.send({ type: "stop" }); });
      this.data("variant", "link", stop);
      const what = this.getAttribute("what");
      this.text(stop, state === "stopping" ? this.t("run.stopping") : this.t("run.stop"));
      this.attr(stop, "aria-label", what ? this.t("run.stopNamed", { what }) : null);
      this.attr(stop, "aria-disabled", state === "stopping" ? "true" : null);
    }

    // A run that signs in (llm.signin): the provider's page as a link (only to the card's own hosts) and the device
    // code to type there. A code to paste back is the sign-in's own element (<alta-signin>, a signin step).
    let live: HTMLElement | null = null;
    const lv = going ? r?.live : undefined;
    if (lv && lv.phase !== "starting" && lv.phase !== "checking") {
      const hosts = s?.plan?.card.signin?.hosts ?? [];
      const url = lv.url && isAllowedLink(lv.url, hosts) ? lv.url : undefined;
      const host = url ? new URL(url).hostname : "";
      live = this.node("live", "div", "live");
      const kids: HTMLElement[] = [];
      if (lv.code) {
        const lead = this.node("live-lead", "p", "device"); this.text(lead, this.t("signin.device.lead", { host: lv.host ?? host }));
        const code = this.node("live-code", "code", "code"); this.text(code, lv.code);
        const copy = this.button("live-copy", "copy", () => { const c = this.run?.run?.live?.code ?? ""; navigator.clipboard?.writeText(c).catch(() => {}); this.copied = c; this.requestRender(); });
        this.data("variant", "quiet", copy);
        this.text(copy, this.t(this.copied === lv.code ? "ui.copied" : "ui.copy"));
        kids.push(lead, code, copy);
      }
      if (url) {
        const a = this.node("live-link", "a", "link") as HTMLAnchorElement;
        if (a.href !== url) a.href = url;
        a.target = "_blank"; a.rel = "noopener noreferrer";
        this.data("variant", "primary", a);
        this.text(a, this.t("signin.link.open", { host: lv.host ?? host }));
        kids.push(a);
        // The same link for a phone (a VM, a shared screen).
        const qr = this.node("live-qr", "figure", "qr");
        if (qr.dataset.url !== url) {
          qr.dataset.url = url;
          const cap = document.createElement("figcaption");
          cap.textContent = this.t("signin.link.qr");
          qr.replaceChildren(qrSvg(url, this.t("signin.link.qrLabel", { host: lv.host ?? host })), cap);
        }
        kids.push(qr);
      }
      const scan = this.scanOf(lv);
      if (scan) kids.push(scan);
      this.kids(live, kids);
    }

    // A system dialog the run waits on: say so, and offer to bring it forward.
    let waiting: HTMLElement | null = null;
    if (state === "waiting" && s?.wait === "dialog") {
      waiting = this.node("waiting", "div");
      const show = this.button("show", "show", () => { this.emit("alta-show-dialog"); this.clientOf?.showWaiting().catch(() => {}); });
      this.data("variant", "quiet", show);
      this.text(show, this.t("run.waiting.show"));
      this.kids(waiting, [show]);
    }

    // The failure: the FAIL lines in the program's own words, as an alert, then what is still needed.
    let fail: HTMLElement | null = null, needs: HTMLElement | null = null;
    if (state === "failed") {
      fail = this.node("fail", "div", "fail", { role: "alert" });
      const lines = failLines(r);
      const h = this.node("fail-h", "p", "fail-title"); this.text(h, this.t("run.failLines"));
      const ul = this.node("fail-list", "ul", null);
      const keep = new Set<string>();
      this.kids(ul, lines.map((t, i) => { const k = `fl${i}`; keep.add(k); const li = this.node(k, "li", "fail-line"); this.text(li, t); return li; }));
      this.forget("fl", keep);
      this.kids(fail, lines.length ? [h, ul] : []);
      if (!lines.length) fail = null;
      const n = r?.result?.needs ?? [];
      if (n.length) {
        needs = this.node("needs", "div");
        const nh = this.node("needs-h", "p", null); this.text(nh, this.t("run.needs"));
        const nl = this.node("needs-l", "ul", null);
        this.kids(nl, n.map((x, i) => { const li = this.node(`nd${i}`, "li", null); this.text(li, String(x.question ?? x.key ?? "")); return li; }));
        this.kids(needs, [nh, nl]);
      }
    }

    // After: undo (when the run can be undone in one click), try again.
    const after: HTMLElement[] = [];
    if ((state === "done" || state === "proving") && s && canUndo(s)) {
      const u = this.button("undo", "undo", () => { if (this.emit("alta-undo", { id: this.run?.run?.id }, true)) this.storeOf?.send({ type: "undo" }); });
      this.data("variant", "link", u); this.text(u, this.t("run.undo")); after.push(u);
    }
    if (state === "failed" || state === "cancelled" || state === "undone") {
      const t = this.button("retry", "retry", () => { this.emit("alta-retry"); this.storeOf?.send({ type: "retry" }); });
      this.data("variant", "quiet", t); this.text(t, this.t("run.retry")); after.push(t);
    }
    let note: HTMLElement | null = null;
    if (s?.note === "run.undoFailed") { note = this.node("note", "p", "note"); this.text(note, this.t("run.undoFailed")); }
    const foot = this.node("foot", "div");
    this.kids(foot, [stop, ...after]);

    // The log, folded: one line each, with its mark. It never steals focus or scroll.
    let toggle: HTMLButtonElement | null = null, log: HTMLElement | null = null;
    const lines = r?.log ?? [];
    if (this.getAttribute("log") !== "none" && lines.length) {
      toggle = this.button("log-toggle", "log-toggle", () => { this.logOpen = !this.logOpen; this.requestRender(); });
      this.text(toggle, this.t("run.log"));
      log = this.node("log", "ol", "log", { id: `${this.uid}-log` });
      this.attr(toggle, "aria-expanded", String(this.logOpen));
      this.attr(toggle, "aria-controls", log.id);
      log.hidden = !this.logOpen;
      if (this.logOpen) {
        const keep = new Set<string>();
        this.kids(log, lines.slice(-200).map((l, i) => {
          const k = `lg${i}`; keep.add(k);
          const li = this.node(k, "li", "log-line");
          const rl = reportLine(l.msg);
          li.dataset.mark = rl.mark;
          this.text(li, rl.text);
          return li;
        }));
        this.forget("lg", keep);
      }
    }
    const bottom = this.node("bottom", "div");
    this.kids(bottom, [foot.childElementCount ? foot : null, toggle]);
    this.root([head, going || state === "proving" ? bar : null, live, waiting, fail, needs, note, bottom.childElementCount ? bottom : null, log, status]);
  }

  /** Since the run was first seen going. */
  get elapsedMs(): number { return this.started ? Date.now() - this.started : 0; }

  /**
   * The brief progress (the panel on demand): the bar, the minutes left and the percentage, the run's parts (done,
   * now, to do), a line that says the panel may be closed, the log folded as a terminal. A failure: one sentence,
   * "Nothing was changed." when the run says so, Try again, and what the program said, folded.
   */
  private renderBrief(s: RunS | undefined, state: ProgressState) {
    this.data("density", "brief");
    const r = s?.run, lang = this.langOf;
    if (state !== this.last) {
      if (r) this.emit("alta-run-state", { id: r.id, state });
      if (state === "done" && r) this.emit("alta-run-done", { id: r.id });
      if (state === "failed" && r) this.emit("alta-run-failed", { id: r.id, reasons: [s?.job ? "condition.reason.JobFailed" : "condition.reason.ApplyFailed"] });
      this.last = state;
    }
    const going = state === "starting" || state === "running" || state === "waiting" || state === "stopping";
    const g = runGlance(s, this.elapsedMs, lang);
    const known = typeof g.percent === "number" && state !== "starting";
    this.data("progress", going || state === "proving" ? (known ? "known" : "unknown") : null);
    this.data("job", s?.job ? true : null);

    // What it says now: a waiting state in its words, else the phase going, else the known activity, else the state's
    // sentence.
    const phrase = state === "running" && !g.now ? activityPhrase(r) : null;
    const said = state === "proving" && (s?.proof === "late" || s?.proof === "unverifiable") && windowGone(s) ? this.t("run.windowClosed")
      : (state === "waiting" || state === "proving") && s?.wait === "window" ? this.t("run.waiting.window")
      : state === "waiting" && s?.wait === "dialog" ? this.t("run.waiting.dialog")
      : state === "running" && g.now ? (s?.job ? `${g.now}. ${this.t("run.job")}` : g.now)
      : phrase ? this.t(phrase.key, phrase.vars) : state === "running" && s?.job ? this.t("run.job")
      : (state === "running" && g.line) || this.t(sayOf(state, s));
    const status = this.node("status", "span", null, { role: "status", "aria-live": "polite" });
    this.data("sr", true, status);
    const now = Date.now();
    if (now - this.spoken > 4000 || !going) { this.text(status, said); this.spoken = now; }

    let bar: HTMLElement | null = null, meta: HTMLElement | null = null, parts: HTMLElement | null = null, line: HTMLElement | null = null;
    if (going || state === "proving") {
      bar = this.node("bar", "div", "bar", { role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100" });
      const fill = this.node("bar-fill", "span");
      this.kids(bar, [fill]);
      const shown = state === "proving" ? 100 : known ? g.percent! : 0;
      fill.style.setProperty("--aui-progress", `${shown}%`);
      this.attr(bar, "aria-valuenow", known ? String(Math.round(shown)) : null);
      this.attr(bar, "aria-valuetext", said);
      this.attr(bar, "aria-label", this.getAttribute("what") ?? said);
      meta = this.node("meta", "div", "meta");
      const left = this.node("left", "span", "left");
      const m = g.minutes;
      const card = s?.plan?.card;
      this.text(left, state === "proving" ? this.t(sayOf(state, s)) : m === undefined ? (card?.duration ? cardText(card.duration, lang) : said) : m < 1 ? this.t("run.leftSoon") : m === 1 ? this.t("run.leftOne") : this.t("run.left", { n: m }));
      const pct = known && going ? this.node("percent", "span", "percent", { "aria-hidden": "true" }) : null;
      if (pct) this.text(pct, this.t("run.percent", { n: Math.round(g.percent!) }));
      this.kids(meta, [left, pct]);
      if (g.parts.length) {
        parts = this.node("parts", "ul", "parts", { "aria-label": this.t("run.parts") });
        const keep = new Set<string>();
        this.kids(parts, g.parts.map((p, i) => {
          const k = `pt${i}`; keep.add(k); keep.add(`${k}w`);
          const li = this.node(k, "li", "part");
          li.dataset.state = p.state;
          const w = this.node(`${k}w`, "span", null, { "data-sr": "" });
          this.text(w, `, ${this.t(`run.part.${p.state}` as StringKey)}`);
          li.textContent = "";
          li.append(document.createTextNode(p.name), w);
          return li;
        }));
        this.forget("pt", keep);
      }
      // A waiting state, a known activity or a job says itself in words (the parts cannot).
      // (Proving: the line beside the bar says it already.)
      if (state !== "proving" && (!g.parts.length || state === "waiting" || phrase || s?.job)) { line = this.node("line", "p"); this.text(line, said); }
    }

    // The sign-in link and code a run may show (llm.signin), as in the full view.
    let live: HTMLElement | null = null;
    const lv = going ? r?.live : undefined;
    if (lv && lv.phase !== "starting" && lv.phase !== "checking") {
      const hosts = s?.plan?.card.signin?.hosts ?? [];
      const url = lv.url && isAllowedLink(lv.url, hosts) ? lv.url : undefined;
      const scan = this.scanOf(lv);
      if (url || scan) {
        live = this.node("live", "div", "live");
        const kids: HTMLElement[] = [];
        if (url) {
          const a = this.node("live-link", "a", "link") as HTMLAnchorElement;
          if (a.href !== url) a.href = url;
          a.target = "_blank"; a.rel = "noopener noreferrer";
          this.data("variant", "primary", a);
          this.text(a, this.t("signin.link.open", { host: lv.host ?? new URL(url).hostname }));
          kids.push(a);
        }
        if (scan) kids.push(scan);
        this.kids(live, kids);
      }
    }
    let waiting: HTMLElement | null = null;
    if (state === "waiting" && s?.wait === "dialog") {
      waiting = this.node("waiting", "div");
      const show = this.button("show", "show", () => { this.emit("alta-show-dialog"); this.clientOf?.showWaiting().catch(() => {}); });
      this.data("variant", "quiet", show);
      this.text(show, this.t("run.waiting.show"));
      this.kids(waiting, [show]);
    }
    let hint: HTMLElement | null = null;
    if (going) { hint = this.node("close-hint", "p", "close-hint"); this.text(hint, this.t("run.closeHint")); }

    // A failure: one sentence, whether anything changed, Try again; the program's own words folded.
    let fail: HTMLElement | null = null, nothing: HTMLElement | null = null;
    if (state === "failed") {
      fail = this.node("fail", "p", "fail", { role: "alert" });
      this.text(fail, failLines(r)[0] ?? this.t("run.failed"));
      if (r?.result?.changed === false) { nothing = this.node("nothing", "p", "nothing"); this.text(nothing, this.t("run.nothingChanged")); }
    } else if (state === "cancelled" || state === "undone" || state === "done") { line = this.node("line", "p"); this.text(line, said); }

    const after: HTMLElement[] = [];
    if (state === "failed" || state === "cancelled" || state === "undone") {
      const t = this.button("retry", "retry", () => { this.emit("alta-retry"); this.storeOf?.send({ type: "retry" }); });
      this.data("variant", state === "failed" ? "primary" : "quiet", t); this.text(t, this.t("run.retry")); after.push(t);
    }
    if ((state === "done" || state === "proving") && s && canUndo(s)) {
      const u = this.button("undo", "undo", () => { if (this.emit("alta-undo", { id: this.run?.run?.id }, true)) this.storeOf?.send({ type: "undo" }); });
      this.data("variant", "link", u); this.text(u, this.t("run.undo")); after.push(u);
    }
    if (going) {
      const stop = this.button("stop", "stop", () => { if (this.emit("alta-cancel", { id: this.run?.run?.id }, true)) this.storeOf?.send({ type: "stop" }); });
      this.data("variant", "link", stop);
      const what = this.getAttribute("what");
      this.text(stop, state === "stopping" ? this.t("run.stopping") : this.t("run.stop"));
      this.attr(stop, "aria-label", what ? this.t("run.stopNamed", { what }) : null);
      this.attr(stop, "aria-disabled", state === "stopping" ? "true" : null);
      after.push(stop);
    }
    const foot = this.node("foot", "div");
    this.kids(foot, after);

    // The log, folded: a terminal with the command and the output as it arrives.
    let toggle: HTMLButtonElement | null = null, term: HTMLElement | null = null;
    const hasLog = !!(r?.log?.length) || state === "failed" || going;
    if (this.getAttribute("log") !== "none" && r && hasLog && state !== "done") {
      toggle = this.button("log-toggle", "log-toggle", () => { this.logOpen = !this.logOpen; this.requestRender(); });
      const product = s?.plan?.card.signin?.product;
      this.text(toggle, state === "failed" ? (product ? this.t("run.saidNamed", { name: product }) : this.t("run.said")) : this.t("run.showLog"));
      term = this.custom("terminal", "alta-terminal", "terminal") as HTMLElement & { lines?: unknown };
      term.id = `${this.uid}-log`;
      // What the program said: its log, and its error when it ended on one.
      // A failure's own message ends the output, unless the log already ends with it.
      const log = r.log ?? [], said = state === "failed" && r.result?.error ? String(r.result.error).split("\n").filter(Boolean) : [];
      const tail = log.slice(-said.length).map(l => l.msg).join("\n");
      (term as { lines?: unknown }).lines = said.length && tail !== said.join("\n") ? [...log, ...said.map(msg => ({ msg }))] : undefined;
      (term as AltaElementLike).requestRender?.();
      this.attr(toggle, "aria-expanded", String(this.logOpen));
      this.attr(toggle, "aria-controls", term.id);
      term.hidden = !this.logOpen;
    }
    this.root([bar, meta, parts, line, live, waiting, fail, nothing, foot.childElementCount ? foot : null, hint, toggle, term, status]);
  }
}
