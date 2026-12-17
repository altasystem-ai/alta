// <alta-connection-list>: the connections of one kind on this machine (docs/ui/COMPONENTS.md §19b, provisional like
// the document it reads): its channels, its sources or its accounts (RFC 0031, alta.system/1 §3b). Above them, what
// each direction means (Talk, Read, Send); then the rows grouped "connected" and "available" (those to come tagged
// "Soon"). A row: its icon, its title and the server's sentence about it (one line), its directions (used: solid,
// possible but not used here: dashed), its state in the standard's words, how many use it, and the one action that
// exists for it. The count is a button: it unfolds who set the connection up and the list of those that use it. It
// runs nothing: the action is an event for the page.
//
//   el.source = systemDemo()       reads the document and the catalog (a SystemSource)
//   el.view = { doc, catalog }      or the page gives them
//   kind="channel"                  which connections (channel, source, account or machine; default channel)
//   el.pages = ["provider/telegram"]  the connections that have a page of their own: their row's button opens it
//
//   alta-connection-action  { id, do: "step" | "open" | "add", chart, step?, space?, connection? (a step's: the row's id) }
//                           { id, do: "signin", use, args, signin? }: a sign-in played alone (Connect, Renew; RFC 0038 §5)
//                           { id, do: "page" }: the connection's own page (Connect, or Manage once it is in place)
import {
  CONNECTION_KINDS, HEALTH_MARK, SHOWN_DIRECTIONS, connectionGroups, loadConnections, statusWord, systemReasonWords, textOf,
  type ConnectionKind, type ConnectionRowView, type ConnectionsData, type ConnectionUser, type Direction, type StringKey, type SystemSource,
} from "../../../ui-core/src/index";
import { AltaElement } from "../base";
import { iconTile } from "../icons";

export const CONNECTION_LIST_STATES = ["loading", "ready", "error"] as const;
type State = (typeof CONNECTION_LIST_STATES)[number];

/** The icon of a connection: its provider's or connector's own, else a line icon of what it is. */
const ICON: Record<string, string> = {
  google: "mail", inbox: "mail", ipad: "tablet", remarkable: "tablet", "external-drive-ingest": "drive", "local-voice": "mic",
  "local-transcription": "wave", "openai-speech": "mic", "openai-transcription": "wave", "agent-chrome": "web", gemini: "cloud",
};
const iconName = (r: ConnectionRowView) => {
  const id = r.id.startsWith("sites/") ? "agent-chrome" : r.id.replace(/^(provider|chart)\//, "").replace(/@.*$/, "");
  return ICON[id] ?? id;
};

export class AltaConnectionList extends AltaElement {
  static component = "connection-list";
  static get observedAttributes() { return ["lang", "kind"]; }
  private _source?: SystemSource;
  private _data?: ConnectionsData;
  private _pages: readonly string[] = [];
  private state: State = "loading";
  private loads = 0;
  /** The rows drawn, by id: a button reads its row at the click. */
  private shown = new Map<string, ConnectionRowView>();
  /** The rows whose users are unfolded, by id. */
  private open = new Set<string>();

  /** Where the document and the catalog are read from. */
  get source(): SystemSource | undefined { return this._source; }
  set source(s: SystemSource | undefined) { this._source = s; if (this.connected) void this.refresh(); }
  /** The document and the catalog now (given by the page, or read from the source). */
  get view(): ConnectionsData | undefined { return this._data; }
  set view(d: ConnectionsData | undefined) { this._data = d; this.state = d ? "ready" : "loading"; this.requestRender(); }
  /** The ids of the connections that have a page of their own: their button opens it ("Connect", then "Manage"). */
  get pages(): readonly string[] { return this._pages; }
  set pages(p: readonly string[] | undefined) { this._pages = p ?? []; this.requestRender(); }
  /** The kind listed. */
  get kind(): ConnectionKind {
    const k = this.getAttribute("kind");
    return (CONNECTION_KINDS as readonly string[]).includes(k ?? "") ? (k as ConnectionKind) : "channel";
  }
  set kind(k: ConnectionKind) { this.setAttribute("kind", k); }

  /** Reads the source again. */
  async refresh() {
    if (!this._source) return;
    const n = ++this.loads;
    this.state = "loading"; this.requestRender();
    try {
      const d = await loadConnections(this._source);
      if (n !== this.loads) return;
      this._data = d; this.state = "ready";
    } catch {
      if (n !== this.loads) return;
      this.state = "error";
    }
    this.requestRender();
  }

  protected onConnect() {
    if (this._source && !this._data) void this.refresh();
    else if (this._data) this.state = "ready";
  }

  protected render() {
    this.setState(this.state);
    const kind = this.kind;
    this.data("kind", kind);
    const data = this._data;

    // What each direction means, for a kind that has directions.
    let legend: HTMLElement | null = null;
    const dirs = SHOWN_DIRECTIONS[kind];
    if (dirs.length) {
      legend = this.node("legend", "dl", "legend");
      this.attr(legend, "aria-label", this.t("connection.legend"));
      const items = dirs.flatMap(d => {
        const term = this.node(`legend-dir:${d}`, "dt", "legend-dir");
        this.data("dir", d, term);
        this.text(term, this.t(`connection.dir.${d}` as StringKey));
        const note = this.node(`legend-note:${d}`, "dd", "legend-note");
        this.text(note, this.t((d === "read" ? `connection.dirNote.read.${kind === "source" ? "source" : "channel"}` : `connection.dirNote.${d}`) as StringKey));
        return [term, note];
      });
      this.kids(legend, items);
    }

    const panel = this.node("panel", "div", "panel");
    this.attr(panel, "aria-busy", this.state === "loading" ? "true" : null);
    const keep = new Set<string>();
    this.shown.clear();
    let content: HTMLElement[] = [];
    if (this.state === "loading" && !data) {
      const p = this.node("loading", "p", "loading", { role: "status" });
      this.text(p, this.t("connection.loading"));
      content = [p];
    } else if (this.state === "error") {
      const p = this.node("error", "p", "error", { role: "alert" });
      this.text(p, this.t("connection.error"));
      const retry = this.button("retry", "retry", () => void this.refresh());
      this.data("variant", "quiet", retry);
      this.text(retry, this.t("connection.retry"));
      content = [p, retry];
    } else if (data) {
      const groups = connectionGroups(data, kind, this._pages);
      if (!data.doc) {
        const p = this.node("unread", "p", "unread", { role: "note" });
        this.text(p, this.t("connection.unread"));
        content = [p];
      } else if (!groups.length) {
        const p = this.node("empty", "p", "empty");
        this.text(p, this.t("connection.empty"));
        content = [p];
      } else content = groups.map(g => {
        const k = (p: string) => { const key = `g:${p}:${g.group}`; keep.add(key); return key; };
        const sec = this.node(k("group"), "section", "group");
        this.data("group", g.group, sec);
        const h = this.node(k("title"), "h3", "group-title");
        this.attr(h, "id", `${this.uid}-g-${g.group}`);
        this.attr(sec, "aria-labelledby", `${this.uid}-g-${g.group}`);
        this.text(h, this.t("connection.groupCount", { group: this.t(`connection.group.${g.group}` as StringKey), n: g.rows.length }));
        const ul = this.node(k("rows"), "ul", "rows");
        this.kids(ul, g.rows.map(r => this.row(r, keep)));
        this.kids(sec, [h, ul]);
        return sec;
      });
    }
    this.forget("g:", keep);
    this.forget("r:", keep);
    this.kids(panel, content);
    this.root([legend, panel]);
  }

  private row(r: ConnectionRowView, keep: Set<string>): HTMLElement {
    const lang = this.langOf;
    this.shown.set(r.id, r);
    const k = (p: string) => { const key = `r:${p}:${r.id}`; keep.add(key); return key; };
    const li = this.node(k("li"), "li", "row");
    this.data("id", r.id, li);
    this.data("group", r.group, li);
    this.data("status", r.status, li);

    const icon = this.node(k("icon"), "span", "icon", { "aria-hidden": "true" });
    iconTile(icon, iconName(r), textOf(r.title, lang));

    const words = this.node(k("words"), "span", "row-words");
    const name = this.node(k("name"), "span", "row-name");
    this.text(name, textOf(r.title, lang));
    const detail = this.node(k("detail"), "span", "row-detail");
    this.text(detail, r.detail ? textOf(r.detail, lang) : "");
    this.attr(detail, "title", r.detail ? textOf(r.detail, lang) : null);
    this.kids(words, [name, r.detail ? detail : null]);

    // Its directions: the ones its kind shows that it can take, solid when used here.
    let dirs: HTMLElement | null = null;
    if (SHOWN_DIRECTIONS[r.kind].length) {
      dirs = this.node(k("dirs"), "span", "dirs");
      this.kids(dirs, r.directions.map(d => this.pill(k, d.dir, d.used)));
    }

    // Its state: the health and its reason in the standard's words; "Connected" for one connected with no health (a
    // space's sites); "Not connected" for one that is not.
    const state = this.node(k("state"), "span", "state");
    let mark: HTMLElement | null = null;
    if (r.health) {
      mark = this.custom(k("mark"), "alta-condition", "mark");
      this.attr(mark, "size", "dot");
      this.attr(mark, "state", HEALTH_MARK[r.health]);
      this.attr(mark, "reason", null);
      this.attr(mark, "aria-hidden", "true");
    }
    const word = this.node(k("word"), "span", "state-word");
    this.data("health", r.health ?? null, word);
    const reason = r.reason ? systemReasonWords(r.reason as never, lang) : "";
    // The reason is said beside a health that asks for a hand; otherwise it is the word's title.
    const loud = r.health === "degraded" || r.health === "missing";
    this.text(word, r.health ? [statusWord("health", r.health, lang), loud ? reason : ""].filter(Boolean).join(" · ") : this.t(r.status === "connected" ? "connection.signin.ok" : "connection.notConnected"));
    this.attr(word, "title", reason && !loud ? reason : null);
    const todo = this.node(k("todo"), "span", "state-todo");
    this.text(todo, r.todo ? this.t("connection.todo", { title: textOf(r.todo.title, lang) }) : "");
    this.kids(state, [mark, word, r.todo ? todo : null]);

    // Who uses it (connected only): one name, or a count; the button unfolds who set it up and the whole list.
    let who: HTMLElement | null = null;
    let more: HTMLElement | null = null;
    if (r.group === "connected") {
      const id = r.id;
      const names = this.users(r.usedBy);
      const isOpen = this.open.has(id);
      who = this.button(k("who"), "who", () => { if (!this.open.delete(id)) this.open.add(id); this.requestRender(); });
      this.attr(who, "aria-expanded", isOpen ? "true" : "false");
      this.attr(who, "aria-controls", `${this.uid}-more-${id}`);
      this.text(who, names.length === 0 ? this.t("connection.usedByNone") : names.length === 1 ? names[0] : this.t("connection.usedByCount", { n: names.length }));
      if (isOpen) {
        more = this.node(k("more"), "div", "more");
        this.attr(more, "id", `${this.uid}-more-${id}`);
        const from = this.node(k("from"), "span", "from");
        this.text(from, this.fromWords(r));
        const used = this.node(k("used"), "ul", "used");
        this.attr(used, "aria-label", this.t("connection.usedByLabel"));
        this.kids(used, names.map((n, i) => {
          const u = this.node(k(`user:${i}`), "li", "user");
          this.text(u, n);
          return u;
        }));
        this.kids(more, [from.textContent ? from : null, names.length ? used : null]);
      }
    }

    // The one action that exists, or the "Soon" tag.
    const act = this.node(k("act"), "span", "act");
    let action: HTMLElement | null = null;
    if (r.action) {
      const id = r.id;
      const b = this.button(k("action"), "row-action", () => this.press(id));
      this.data("do", r.action.do, b);
      // A connection's own page: "Manage" once it is in place, "Connect" until then.
      const manage = r.action.do === "open" || (r.action.do === "page" && r.action.there);
      const label = this.t(r.action.do === "page" ? (manage ? "connection.action.open" : "connection.action.add") : (`connection.action.${r.action.do}` as StringKey));
      this.data("variant", manage ? "link" : r.action.do === "signin" || r.action.do === "page" ? "primary" : "quiet", b);
      this.text(b, label);
      this.attr(b, "aria-label", `${label}: ${textOf(r.title, lang)}`);
      action = b;
    } else if (r.status === "soon") {
      action = this.node(k("tag"), "span", "tag");
      this.text(action, this.t("connection.soon"));
    }
    this.kids(act, [action]);

    this.kids(li, [icon, words, dirs, state, who, act, more, this.signins(r, k)]);
    return li;
  }

  /**
   * The sign-ins that keep a connection (RFC 0038 §3): each one's title, its state in one word, its date (since when,
   * until when its session is kept, when it ended) and one button, "Sign in" when it was never done, else "Renew",
   * which opens its step (the same card as the first time). A rule of a channel (`rule`) shows its words alone: one
   * channel is one connection, never two lines "Connected".
   */
  private signins(r: ConnectionRowView, k: (p: string) => string): HTMLElement | null {
    if (!r.signins?.length) return null;
    const lang = this.langOf;
    const ul = this.node(k("signins"), "ul", "signins");
    this.attr(ul, "aria-label", this.t("connection.signins"));
    this.kids(ul, r.signins.map((s, i) => {
      const li = this.node(k(`si:${i}`), "li", "signin");
      this.data("state", s.state, li);
      const name = this.node(k(`si-name:${i}`), "span", "signin-name");
      this.text(name, textOf(s.title, lang));
      // A rule of the connection (a channel's sign-in done, nothing to renew): its words alone.
      this.data("rule", s.rule ? "" : null, li);
      if (s.rule) { this.kids(li, [name]); return li; }
      const word = this.node(k(`si-state:${i}`), "span", "signin-state");
      this.data("state", s.state, word);
      this.text(word, this.t(`connection.signin.${s.state}` as StringKey));
      const when = this.node(k(`si-when:${i}`), "span", "signin-when");
      const said = this.signinWhen(s.state, s.at, s.expires);
      this.text(when, said);
      let b: HTMLElement | null = null;
      if (s.action) {
        const a = s.action, id = r.id;
        const sid = s.id;
        b = this.button(k(`si-act:${i}`), "signin-action", () => this.emit("alta-connection-action", { id, do: "signin", use: a.use, args: a.args, signin: sid }));
        const label = this.t(s.state === "missing" ? "connection.signin.connect" : "connection.signin.renew");
        this.data("variant", s.state === "ok" ? "quiet" : "primary", b);
        this.text(b, label);
        this.attr(b, "aria-label", `${label}: ${textOf(s.title, lang)}`);
      }
      this.kids(li, [name, word, said ? when : null, b]);
      return li;
    }));
    return ul;
  }

  /** The date a sign-in shows: until when its session is kept, when it ended, or since when it is done. */
  private signinWhen(state: string, at?: string, expires?: string): string {
    const day = (iso: string) => {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(this.langOf, { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });
    };
    if (expires && state === "expired") return this.t("connection.signin.ended", { date: day(expires) });
    if (expires && (state === "ok" || state === "expiring")) return this.t("connection.signin.until", { date: day(expires) });
    if (at && state !== "missing") return this.t("connection.signin.since", { date: day(at) });
    return "";
  }

  private pill(k: (p: string) => string, d: Direction, used: boolean): HTMLElement {
    const s = this.node(k(`dir:${d}`), "span", "dir");
    this.data("dir", d, s);
    this.data("used", used, s);
    const word = this.t(`connection.dir.${d}` as StringKey);
    this.text(s, word);
    this.attr(s, "title", this.t(used ? "connection.dirUsed" : "connection.dirUnused", { dir: word }));
    return s;
  }

  private fromWords(r: ConnectionRowView): string {
    if (!r.from) return "";
    if (r.from.by === "chart") return this.t("connection.from.chart", { chart: textOf(r.from.title, this.langOf) });
    return this.t(`connection.from.${r.from.by}` as StringKey);
  }

  private users(list: ConnectionUser[]): string[] {
    const lang = this.langOf;
    const said = list.map(u => (u.spaceTitle ? this.t("connection.inSpace", { chart: textOf(u.title, lang), space: textOf(u.spaceTitle, lang) }) : textOf(u.title, lang)));
    return [...new Set(said)];
  }

  private press(id: string) {
    const r = this.shown.get(id);
    const a = r?.action;
    if (!a) return;
    this.emit("alta-connection-action", a.do === "step" ? { id, do: a.do, chart: a.chart, step: a.step, space: a.space, connection: id }
      : a.do === "signin" ? { id, do: a.do, use: a.use, args: a.args } : a.do === "page" ? { id, do: a.do } : { id, do: a.do, chart: a.chart });
  }
}
