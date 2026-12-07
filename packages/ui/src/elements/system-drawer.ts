// <alta-system-drawer>: the one drawer of the System view (docs/ui/COMPONENTS.md §18, PROVISIONAL), on the right,
// the same for every kind: a chart or an object, its state with its reason (<alta-condition size="line">), its
// action, then what it holds. "Comes from" and the contents are links: they open that item in the same drawer. It is
// open only while `item` names an item of its view; Escape and the close button close it (`alta-system-close`). Its
// action is an event (`alta-system-action`): the page plays the step, shows the plan, asks for the repair.
//
//   el.view = systemView(doc, catalog); el.setAttribute("item", "agent:note-keeper/keeper")
import { conditionWord, itemOf, textOf, type StringKey, type SystemItem, type SystemView } from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { wordOf } from "./system-list";

export const SYSTEM_DRAWER_STATES = ["closed", "open"] as const;

type Row = { key: string; label: string; value: string; link?: string; mark?: SystemItem; badge?: HTMLElement };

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
    this.setAttribute("item", key);
    this.emit("alta-system-open", { key });
    queueMicrotask(() => queueMicrotask(() => (this.nodes.get("title") as HTMLElement | undefined)?.focus()));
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

    const head = this.node("head", "div", "head");
    const eyebrow = this.node("eyebrow", "p", "eyebrow");
    const kind = this.t(`system.kind.${i.kind}` as StringKey);
    const origin = i.kind === "chart"
      ? (i.origin === "alta" || i.origin === "community" ? this.t(`system.origin.${i.origin}` as StringKey) : i.origin)
      : textOf(i.chartName, lang);
    this.text(eyebrow, origin ? this.t("system.eyebrow", { kind, origin }) : kind);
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

    // The state: a condition with its reason and since when, or "not installed".
    let state: HTMLElement;
    if (i.condition) {
      state = this.custom("condition", "alta-condition", "condition");
      this.attr(state, "size", "line");
      this.attr(state, "state", i.condition.state);
      this.attr(state, "reason", i.condition.reason ?? null);
      this.attr(state, "since", i.condition.since ?? null);
      this.attr(state, "detail", i.kind === "proof" ? null : i.condition.detail ?? null);
    } else {
      state = this.node("not-installed", "p", "condition");
      this.text(state, this.t("system.notInstalled"));
    }
    let note: HTMLElement | null = null;
    if (i.condition?.state === "Unknown" && i.kind !== "chart") { note = this.node("note", "p", "note"); this.text(note, this.t("system.unknown")); }

    // The action: an event for the page, never a run from here.
    let act: HTMLElement | null = null;
    if (i.action) {
      act = this.node("act", "div", "act");
      const a = i.action;
      const b = this.button("action", "action", () => {
        const now = this.item?.action;
        if (now) this.emit("alta-system-action", { chart: now.chart, do: now.do, ...(now.step ? { step: now.step } : {}), ...(now.repair ? { repair: now.repair } : {}) });
      });
      this.data("do", a.do, b);
      this.text(b, a.label ? textOf(a.label, lang) : this.t(`system.action.${a.do}` as StringKey));
      const an = this.node("action-note", "span", "action-note");
      this.text(an, this.t("system.action.note"));
      this.kids(act, [b, an]);
    }

    const keep = new Set<string>();
    const sections = (i.kind === "chart" ? this.chartSections(i, lang) : this.objectSections(i, lang))
      .filter(s => s.rows.length)
      .map(s => this.section(s.id, s.label, s.rows, keep));
    this.forget("s:", keep);
    this.root([head, title, lead, state, note, act, ...sections]);
  }

  private chartSections(i: SystemItem, lang: string) {
    const v = this._view!;
    const contents: Row[] = (i.contents ?? []).map(k => itemOf(v, k)).filter((x): x is SystemItem => !!x).map(x => ({
      key: x.key, label: this.t(`system.kind.${x.kind}` as StringKey), value: textOf(x.name, lang), link: x.key, mark: x,
    }));
    const waiting: Row[] = (i.todo ?? []).map(t => ({ key: `todo:${t.step}`, label: this.t(`condition.${conditionWord(t.why)}` as StringKey), value: textOf(t.title, lang) }));
    const details: Row[] = [];
    if (i.release) details.push({ key: "version", label: this.t("system.row.version"), value: this.t("system.version", { version: i.release.version, revision: i.release.revision }) });
    else if (i.catalog) details.push({ key: "version", label: this.t("system.row.version"), value: i.catalog.version });
    return [
      { id: "waiting", label: this.t("system.waiting"), rows: waiting },
      { id: "contents", label: this.t("system.contents"), rows: contents },
      { id: "details", label: this.t("system.details"), rows: details },
    ];
  }

  private objectSections(i: SystemItem, lang: string) {
    const o = i.object!;
    const rows: Row[] = [];
    const when = (at: string) => { const d = new Date(at); return isNaN(+d) ? at : d.toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" }); };
    const onoff = (x: string) => this.t(`system.onoff.${x}` as StringKey);
    if (o.provider) rows.push({ key: "provider", label: this.t("system.row.provider"), value: o.provider });
    rows.push({ key: "from", label: this.t("system.row.from"), value: textOf(i.chartName, lang), link: `chart:${i.chart}` });
    if (o.kind === "automation") {
      if (o.wanted) rows.push({ key: "wanted", label: this.t("system.row.wanted"), value: onoff(o.wanted) });
      rows.push({ key: "seen", label: this.t("system.row.seen"), value: onoff(o.seen ?? "unknown") });
      rows.push({ key: "last-run", label: this.t("system.row.lastRun"), value: o.lastRun ? this.t(o.lastRun.ok ? "system.run.ok" : "system.run.failed", { time: when(o.lastRun.at) }) : this.t("system.never") });
    }
    if (o.kind === "proof") {
      // The proof's badge: passed, failed or not read, by its last reading.
      const badge = this.custom("badge", "alta-proof-badge", "proof");
      const result = o.state === "Ready" ? "pass" : o.state === "Drifted" || o.state === "Failed" ? "fail" : "unread";
      this.attr(badge, "result", result);
      this.attr(badge, "label", textOf(o.title, lang));
      rows.push({ key: "read", label: this.t("system.row.readAt"), value: o.readAt ? when(o.readAt) : this.t("system.never"), badge });
      if (o.detail) rows.push({ key: "saw", label: this.t("system.row.saw"), value: o.detail });
      if (o.repairs?.length) rows.push({ key: "repairs", label: this.t("system.row.repairs"), value: o.repairs.join(", ") });
    }
    return [{ id: "details", label: this.t("system.details"), rows }];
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
      if (r.mark?.condition) {
        mark = this.custom(k(`m:${id}:${r.key}`), "alta-condition", "row-mark");
        this.attr(mark, "size", "dot");
        this.attr(mark, "state", r.mark.condition.state);
        this.attr(mark, "subject", r.value);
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
      let word: HTMLElement | null = null;
      if (r.mark) { word = this.node(k(`w:${id}:${r.key}`), "span", "row-word"); this.text(word, wordOf(this, r.mark)); }
      this.kids(li, [mark, lab, val, word, r.badge ?? null]);
      return li;
    }));
    this.kids(sec, [h, ul]);
    return sec;
  }
}
