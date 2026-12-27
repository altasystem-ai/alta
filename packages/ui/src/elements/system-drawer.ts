// <alta-system-drawer>: the one drawer of the System view (docs/ui/COMPONENTS.md §19, PROVISIONAL), on the right,
// the same for every kind: a chart or an object, its two states (sync, then health: RFC 0004 §2) with the reason and
// since when, its action, what is left to do (each todo with why and what it needs), its last repair, then what it
// holds. Every value is a word of the document's closed lists, never an id shown raw. "Comes from" and the contents are links: they open that
// item in the same drawer. It is open only while `item` names an item of its view; Escape and the close button close
// it (`alta-system-close`). Its action is an event (`alta-system-action`): the page plays the step or shows the plan.
//
//   el.view = systemView(doc, catalog); el.setAttribute("item", "mac-mini/default/note-keeper/agent/keeper")
import {
  HEALTH_MARK, SYNC_MARK, hasKey, itemOf, statusWord, systemReasonWords, textOf, type HealthStatus, type StringKey, type SyncStatus,
  type SystemItem, type SystemObject, type SystemReason as Reason, type SystemView, type Todo,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { chartKindWord, wordOf } from "./system-list";

export const SYSTEM_DRAWER_STATES = ["closed", "open"] as const;

type Row = { key: string; label: string; value: string; note?: string; link?: string; mark?: SystemItem };

/** Why the runs that made these objects failed, as they said it: one row per reason, under the first object it stopped. */
function failedRows(objects: readonly SystemObject[], lang: string): Row[] {
  const seen = new Set<string>();
  return objects.filter(o => (o.reason === "ApplyFailed" || o.reason === "JobFailed") && o.message && !seen.has(o.message) && seen.add(o.message))
    .map(o => ({ key: o.id, label: textOf(o.title, lang), value: o.message! }));
}

export class AltaSystemDrawer extends AltaElement {
  static component = "system-drawer";
  static get observedAttributes() { return ["lang", "item"]; }
  private _view?: SystemView;
  private keyed = false;

  get view(): SystemView | undefined { return this._view; }
  set view(v: SystemView | undefined) { this._view = v; this.requestRender(); }
  /** The item shown, or none (closed). */
  get item(): SystemItem | undefined { return this._view ? itemOf(this._view, this.getAttribute("item")) : undefined; }

  protected onConnect() {
    if (!this.keyed) {
      this.keyed = true;
      this.addEventListener("keydown", e => { if (e.key === "Escape" && this.item) { e.preventDefault(); this.shut(); } });
    }
  }
  private shut() {
    this.removeAttribute("item");
    this.emit("alta-system-close", {});
  }
  private go(key: string) {
    if (!key) return;
    this.setAttribute("item", key);
    this.emit("alta-system-open", { key });
    queueMicrotask(() => queueMicrotask(() => (this.nodes.get("title") as HTMLElement | undefined)?.focus()));
  }
  private when(at: string): string {
    const d = new Date(at);
    return isNaN(+d) ? at : d.toLocaleString(this.langOf, { dateStyle: "medium", timeStyle: "short" });
  }
  /** The words of a reason, the standard's (every reason of its closed list has words, tests/ui-system.test.ts); ""
   *  for one the standard adds after this library and has no words for yet (its message still says why). */
  private reasonWords(r: Reason): string {
    return systemReasonWords(r, this.langOf);
  }
  /** What is left to do, one row each: its title, then why and what it needs, in words. */
  private todoRows(todo: readonly Todo[] | undefined, lang: string): Row[] {
    return (todo ?? []).map(t => ({
      key: `todo:${t.step}`, label: this.t("system.step"), value: textOf(t.title, lang),
      note: [this.reasonWords(t.why), this.t(`system.needs.${t.needs}` as StringKey)].filter(Boolean).join(" · "),
    }));
  }

  protected render() {
    const i = this.item;
    this.setState(i ? "open" : "closed");
    this.attr(this, "role", "complementary");
    this.attr(this, "aria-label", this.t("system.drawer"));
    this.attr(this, "hidden", i ? null : true);
    if (!i) { this.root([]); return; }
    const lang = this.langOf;
    this.data("kind", i.kind);
    this.data("group", i.group);

    const head = this.node("head", "div", "head");
    const eyebrow = this.node("eyebrow", "p", "eyebrow");
    // A chart: its kind and where it comes from; an object: its kind (its chart is in its details).
    const kind = i.kind === "chart" ? chartKindWord(this, i.chartKind) : this.t(`system.kind.${i.kind}` as StringKey);
    this.text(eyebrow, i.kind === "chart" && (i.origin === "alta" || i.origin === "community") ? this.t(`system.eyebrow.${i.origin}` as StringKey, { kind }) : kind);
    const close = this.button("close", "close", () => this.shut());
    this.attr(close, "aria-label", this.t("system.close"));
    this.attr(close, "title", this.t("system.close"));
    this.kids(close, [this.node("close-x", "span", null, { "aria-hidden": "true" })]);
    this.kids(head, [eyebrow, close]);

    const title = this.node("title", "h2", "title", { tabindex: "-1" });
    this.text(title, textOf(i.name, lang));
    const leadText = textOf(i.role, lang);
    let lead: HTMLElement | null = null;
    if (leadText) { lead = this.node("lead", "p", "lead"); this.text(lead, leadText); }

    // The state: the two axes, each a mark and a word ("unknown" too); "not installed"; or, outside any chart, a note.
    let state: HTMLElement | null = null;
    let note: HTMLElement | null = null;
    if (i.health) {
      state = this.node("axes", "dl", "axes");
      const axes: HTMLElement[] = [];
      const axis = (name: "sync" | "health", value: SyncStatus | HealthStatus, mark: string) => {
        const row = this.node(`axis:${name}`, "div", "axis");
        this.data("axis", name, row);
        this.data("value", value, row);
        const dt = this.node(`axis-label:${name}`, "dt", "axis-label");
        this.text(dt, this.t(`system.${name}` as StringKey));
        const dd = this.node(`axis-value:${name}`, "dd", "axis-value");
        const m = this.custom(`axis-mark:${name}`, "alta-condition", "axis-mark");
        this.attr(m, "size", "dot");
        this.attr(m, "state", mark);
        this.attr(m, "aria-hidden", "true");
        const w = this.node(`axis-word:${name}`, "span", "axis-word");
        this.text(w, statusWord(name, value as SyncStatus & HealthStatus, this.langOf));
        this.kids(dd, [m, w]);
        this.kids(row, [dt, dd]);
        axes.push(row);
      };
      if (i.sync) axis("sync", i.sync, SYNC_MARK[i.sync]);
      axis("health", i.health, HEALTH_MARK[i.health]);
      this.kids(state, axes);
    } else if (i.group === "outside") {
      note = this.node("note", "p", "note");
      this.text(note, this.t("system.outside"));
    } else {
      state = this.node("not-installed", "p", "condition");
      this.text(state, this.t("system.notInstalled"));
    }

    // Why: the reason in words and since when (with or without a reason). The `message` of a
    // run that failed is in a section of its own ("Why it failed"), as the program said it (alta-system-1 §1).
    let why: HTMLElement | null = null;
    if (i.reason || i.since) {
      why = this.node("why", "div", "why");
      let words: HTMLElement | null = null;
      const reason = i.reason ? this.reasonWords(i.reason) : "";
      if (reason) { words = this.node("why-words", "p", "why-words"); this.text(words, reason); }
      let since: HTMLElement | null = null;
      if (i.since) { since = this.node("since", "p", "since"); this.text(since, this.t("condition.since", { time: this.when(i.since) })); }
      this.kids(why, [words, since]);
    }

    // The action: an event for the page, never a run from here.
    let act: HTMLElement | null = null;
    if (i.action) {
      act = this.node("act", "div", "act");
      const a = i.action;
      const b = this.button("action", "action", () => {
        const now = this.item?.action;
        if (now) this.emit("alta-system-action", { chart: now.chart, do: now.do, ...(now.step ? { step: now.step } : {}), ...(now.space ? { space: now.space } : {}), ...(now.connection ? { connection: now.connection } : {}) });
      });
      this.data("do", a.do, b);
      this.text(b, a.label ? textOf(a.label, lang) : this.t(`system.action.${a.do}` as StringKey));
      const an = this.node("action-note", "span", "action-note");
      this.text(an, this.t("system.action.note"));
      this.kids(act, [b, an]);
    }

    const keep = new Set<string>();
    const sections = (i.kind === "chart" ? this.chartSections(i, lang) : i.object ? this.objectSections(i, lang) : [])
      .filter(s => s.rows.length)
      .map(s => this.section(s.id, s.label, s.rows, keep));
    this.forget("s:", keep);
    this.root([head, title, lead, state, why, note, act, ...sections]);
  }

  private chartSections(i: SystemItem, lang: string) {
    const v = this._view!;
    const todo = this.todoRows(i.todo, lang);
    const contents: Row[] = (i.contents ?? []).map(k => itemOf(v, k)).filter((x): x is SystemItem => !!x).map(x => ({
      key: x.key, label: this.t(`system.kind.${x.kind}` as StringKey), value: textOf(x.name, lang), link: x.key, mark: x,
    }));
    // A chart only available: the agents it would bring, from the catalog (their name and what they do).
    if (!i.release) for (const a of i.catalog?.agents ?? []) {
      const what = a.summary ? textOf(a.summary, lang) : "";
      contents.push({ key: `agent:${a.id}`, label: this.t("system.kind.agent"), value: [textOf(a.name, lang), what].filter(Boolean).join(" · ") });
    }
    const details: Row[] = [];
    if (i.release) {
      details.push({ key: "version", label: this.t("system.row.version"), value: this.t("system.version", { version: i.release.version, revision: i.release.revision }) });
      if (i.release.observedRevision !== undefined) details.push({ key: "observed", label: this.t("system.row.observed"), value: String(i.release.observedRevision) });
      if (i.release.pinned) details.push({ key: "pinned", label: this.t("system.row.pinned"), value: this.t("system.pinned") });
    } else if (i.catalog) details.push({ key: "version", label: this.t("system.row.version"), value: i.catalog.version });
    if (i.release) details.push({ key: "policy", label: this.t("system.row.policy"), value: this.t(`system.policy.${v.repair}` as StringKey) });
    return [
      { id: "todo", label: this.t("system.group.todo"), rows: todo },
      { id: "failed", label: this.t("system.failed"), rows: failedRows(i.release?.objects ?? [], lang) },
      { id: "contents", label: this.t("system.contents"), rows: contents },
      { id: "details", label: this.t("system.details"), rows: details },
    ];
  }

  private objectSections(i: SystemItem, lang: string) {
    const o = i.object!;
    const rows: Row[] = [];
    // A compared field (alta.system/1): present or not, `on` or `off`, or a version; never a secret. Not given: unknown.
    const compared = (x: unknown) => (x === true ? this.t("system.present") : x === false ? this.t("system.absent")
      : x === "on" || x === "off" ? this.t(`system.onoff.${x}` as StringKey) : x === undefined ? this.t("system.onoff.unknown") : String(x));
    rows.push({ key: "from", label: this.t("system.row.from"), value: textOf(i.chartName, lang), link: `chart:${i.chart}` });
    if (o.kind === "automation") {
      if (o.wanted !== undefined) rows.push({ key: "wanted", label: this.t("system.row.wanted"), value: compared(o.wanted) });
      if (o.seen !== undefined) rows.push({ key: "seen", label: this.t("system.row.seen"), value: compared(o.seen) });
      rows.push({ key: "last-run", label: this.t("system.row.lastRun"), value: o.lastRun ? this.t(o.lastRun.ok === "unknown" ? "system.run.unknown" : o.lastRun.ok ? "system.run.ok" : "system.run.failed", { time: this.when(o.lastRun.at) }) : this.t("system.never") });
    } else if (o.sync === "out-of-sync" && (o.wanted !== undefined || o.seen !== undefined)) {
      rows.push({ key: "wanted-seen", label: this.t("system.sync"), value: this.t("system.wantedSeen", { wanted: compared(o.wanted), seen: compared(o.seen) }) });
    }
    if (o.kind === "proof") {
      rows.push({ key: "read", label: this.t("system.row.readAt"), value: o.readAt ? this.when(o.readAt) : this.t("system.never") });
      // How many repairs its chart declares for it (their ids are the chart's, not words).
      if (o.repairs?.length) rows.push({ key: "repairs", label: this.t("system.row.repairs"), value: String(o.repairs.length) });
    }
    // The last repair: what the guard did by itself (`auto`), or what waits for a yes, said by its kind.
    const repaired: Row[] = o.lastRepair ? [{
      key: "last", label: this.when(o.lastRepair.at),
      value: this.t(`system.result.${o.lastRepair.result}` as StringKey, { repair: this.t(`system.repairKind.${o.lastRepair.kind}` as StringKey) }),
    }] : [];
    return [
      { id: "todo", label: this.t("system.group.todo"), rows: this.todoRows(i.todo, lang) },
      { id: "failed", label: this.t("system.failed"), rows: failedRows([o], lang) },
      { id: "repaired", label: this.t("system.lastRepair"), rows: repaired },
      { id: "details", label: this.t("system.details"), rows },
    ];
  }

  private section(id: string, label: string, rows: Row[], keep: Set<string>): HTMLElement {
    const k = (p: string) => { const key = `s:${p}`; keep.add(key); return key; };
    const sec = this.node(k(`sec:${id}`), "section", "section");
    this.data("section", id, sec);
    const h = this.node(k(`h:${id}`), "h3", "section-title");
    this.text(h, label);
    const ul = this.node(k(`ul:${id}`), "ul", "section-rows");
    this.kids(ul, rows.map(r => {
      const li = this.node(k(`li:${id}:${r.key}`), "li", "section-row");
      let mark: HTMLElement | null = null;
      if (r.mark?.health) {
        mark = this.custom(k(`m:${id}:${r.key}`), "alta-condition", "row-mark");
        this.attr(mark, "size", "dot");
        this.attr(mark, "state", HEALTH_MARK[r.mark.health]);
        this.attr(mark, "subject", r.value);
        // The row's words say its state: the mark is seen, not read twice.
        this.attr(mark, "aria-hidden", "true");
      }
      const lab = this.node(k(`l:${id}:${r.key}`), "span", "row-label");
      this.text(lab, r.label);
      let val: HTMLElement;
      if (r.link) {
        // The node is kept across items: the click reads where it goes from the node, not from the first render.
        const b = this.button(k(`a:${id}:${r.key}`), "link", e => this.go((e.currentTarget as HTMLElement).dataset.key ?? ""));
        this.data("variant", "link", b);
        this.data("key", r.link, b);
        this.text(b, r.value);
        val = b;
      } else {
        val = this.node(k(`v:${id}:${r.key}`), "span", "row-value");
        this.text(val, r.value);
      }
      let note: HTMLElement | null = null;
      if (r.note) { note = this.node(k(`n:${id}:${r.key}`), "span", "row-note"); this.text(note, r.note); }
      let word: HTMLElement | null = null;
      if (r.mark) { word = this.node(k(`w:${id}:${r.key}`), "span", "row-word"); this.text(word, wordOf(this, r.mark)); }
      this.kids(li, [mark, lab, val, note, word]);
      return li;
    }));
    this.kids(sec, [h, ul]);
    return sec;
  }
}
