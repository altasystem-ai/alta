// The catalogue's page: the list (search, filters, one card per chart) and the chart page (network, what it asks,
// online services, risk with its reasons, review, files, versions, a link to report a problem, and "Install").
// Every text from a repository is shown as text (textContent), never as HTML; a link is shown only when it is https.

import type { App } from "../../app/registry";
import { LOCALITIES, TIERS, filesOf, installState, pullCommand, riskReasons, safeLink, targetVersion, type MarketChart, type MarketDetail, type MarketVersion } from "./model";
import { LOCALITY_WORDS } from "../../../core/charts/external";
import { M } from "./store";

export interface PageActions {
  search(): void;
  filter(): void;
  open(repo: string, id: string): void;
  back(): void;
  reload(): void;
  install(id: string, name: string): void;
  openQuest(id: string, uid?: string): void;
}

type El = HTMLElement;

/** Remembers which control had the focus, so that a redraw (typing, a poll of the game) gives it back. */
function keepFocus(n: HTMLElement, key: string) {
  n.dataset.focus = key;
  n.addEventListener("focus", () => { M.focusKey = key; });
  n.addEventListener("blur", () => setTimeout(() => { if (n.isConnected && M.focusKey === key && document.activeElement !== n) M.focusKey = ""; }, 0));
}
function giveFocusBack(root: HTMLElement) {
  if (!M.focusKey) return;
  const n = root.querySelector<HTMLElement>(`[data-focus="${M.focusKey}"]`);
  if (!n || document.activeElement === n) return;
  n.focus({ preventScroll: true });
  if (n instanceof HTMLInputElement && n.type === "search") { const e = n.value.length; n.setSelectionRange(e, e); }
}

const badge = (app: App, cls: string, text: string, part?: string) => {
  const b = app.ui.el("span", `mktBadge ${cls}`, text);
  if (part) b.dataset.part = part;
  return b;
};

function localityBadge(app: App, c: { locality?: string; localityNote?: string }) {
  const b = badge(app, `loc ${c.locality ?? "none"}`, app.T(`market.loc.${c.locality ?? "none"}`), "locality");
  if (c.localityNote) b.textContent += ` · ${app.T("market.locPossible")}`;
  return b;
}
const riskBadge = (app: App, risk?: string) => risk ? badge(app, `risk ${risk}`, app.T(`market.risk.${risk}`), "risk") : null;
const pluginBadge = (app: App) => badge(app, "plugin", app.T("market.plugin"), "plugin");
const auditBadge = (app: App, status: string) => badge(app, `audit ${status}`, app.T(`market.audit.${status}`), "audit");

// ---------------------------------------------------------------- the list

function filtersBar(app: App, a: PageActions): El {
  const { el } = app.ui;
  const bar = el("div", "mktBar");
  bar.setAttribute("role", "search");

  const s = el("label", "mktField mktSearch");
  s.append(el("span", "mktLabel", app.T("market.search")));
  const input = el("input");
  input.type = "search"; input.value = M.filters.words; input.placeholder = app.T("market.searchHint"); input.maxLength = 120;
  input.autocomplete = "off"; input.spellcheck = false; input.dataset.part = "search";
  keepFocus(input, "search");
  input.oninput = () => { M.filters.words = input.value; a.search(); };
  s.append(input);

  const pick = (label: string, part: string, value: string, options: [string, string][], set: (v: string) => void) => {
    const f = el("label", "mktField");
    f.append(el("span", "mktLabel", label));
    const sel = el("select");
    sel.dataset.part = part;
    keepFocus(sel, part);
    for (const [v, t] of options) { const o = el("option", "", t); o.value = v; o.selected = v === value; sel.append(o); }
    sel.onchange = () => { set(sel.value); a.filter(); };
    f.append(sel);
    return f;
  };
  const loc = pick(app.T("market.locality"), "locality", M.filters.locality, [["", app.T("market.any")], ...LOCALITIES.map(l => [l, app.T(`market.loc.${l}`)] as [string, string])], v => { M.filters.locality = v as never; });
  const tier = pick(app.T("market.tier"), "tier", M.filters.tier, [["", app.T("market.any")], ...TIERS.map(t => [t, app.T(`market.tier.${t}`)] as [string, string])], v => { M.filters.tier = v as never; });

  const type = pick(app.T("market.type"), "type", M.filters.type, [["", app.T("market.any")], ["chart", app.T("market.type.chart")], ["plugin", app.T("market.type.plugin")]], v => { M.filters.type = v as never; });

  const tick = (label: string, part: "fits" | "free") => {
    const f = el("label", "mktTick");
    const box = el("input");
    box.type = "checkbox"; box.checked = M.filters[part]; box.dataset.part = part;
    keepFocus(box, part);
    box.onchange = () => { M.filters[part] = box.checked; a.filter(); };
    f.append(box, document.createTextNode(label));
    return f;
  };
  const ticks = el("div", "mktTicks");
  ticks.append(tick(app.T("market.fits"), "fits"), tick(app.T("market.free"), "free"));
  bar.append(s, type, loc, tier, ticks);
  return bar;
}

function card(app: App, c: MarketChart, a: PageActions): El {
  const { el } = app.ui;
  const v = targetVersion(c);
  const b = el("button", "mktCard");
  b.type = "button";
  b.dataset.chart = c.id; b.dataset.repo = c.repo;
  b.onclick = () => a.open(c.repo, c.id);
  const head = el("div", "mktCardHead");
  head.append(el("b", "mktName", app.L(c.title)), el("span", "mktVer", c.version));
  const by = el("div", "mktBy", `${c.publisher} · ${app.T(`market.tier.${c.tier}`)}${c.plugin ? "" : ` · ${c.kind}`}`);
  const badges = el("div", "mktBadges");
  if (c.plugin) { b.dataset.plugin = ""; badges.append(pluginBadge(app)); }
  badges.append(localityBadge(app, c), badge(app, `price ${c.price}`, app.T(`market.price.${c.price}`), "price"));
  const r = riskBadge(app, v?.risk); if (r) badges.append(r);
  if (v) badges.append(auditBadge(app, v.audit.status));
  if (v?.installed) badges.append(badge(app, "have", app.T("market.installed"), "installed"));
  else if (v?.pulled) badges.append(badge(app, "have", app.T("market.pulled"), "pulled"));
  b.append(head, by, el("p", "mktSummary", app.L(c.summary)), badges);
  return b;
}

function commands(app: App, lines: string[]): El {
  const box = app.ui.el("div", "mktCmds");
  for (const l of lines) box.append(copyLine(app, l));
  return box;
}

/** A command to copy, with its Copy button. */
function copyLine(app: App, cmd: string): El {
  const { el, button } = app.ui;
  const row = el("div", "mktCmd");
  const code = el("code", "", cmd);
  row.append(code, button(app.T("market.copy"), "btn small", async b => {
    try { await navigator.clipboard.writeText(cmd); b.textContent = app.T("market.copied"); }
    catch { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); }
  }));
  return row;
}

/** The list part (redrawn alone while the player types). */
export function listBody(app: App, a: PageActions): El {
  const { el, button } = app.ui;
  const box = el("div", "mktResults");
  box.setAttribute("aria-live", "polite");
  if (M.error) {
    box.append(el("p", "mktWarn", app.T("market.error", { error: M.error })), button(app.T("market.reload"), "btn small", () => a.reload()));
    return box;
  }
  if (!M.loaded) { box.append(el("p", "gloss", app.T("market.loading"))); return box; }
  if (!M.repos.length) {
    box.dataset.part = "no-repo";
    box.append(el("p", "gloss", app.T("market.noRepo")), commands(app, [app.T("market.noRepoCmd"), app.T("market.noRepoCmd2")]), button(app.T("market.reload"), "btn small", () => a.reload()));
    return box;
  }
  for (const r of M.repos.filter(r => r.invalid)) box.append(el("p", "mktWarn", app.T("market.repoInvalid", { repo: r.name })));
  if (!M.charts.length) { const p = el("p", "gloss", app.T("market.empty")); p.dataset.part = "empty"; box.append(p); return box; }
  const list = el("div", "mktList");
  for (const c of M.charts) list.append(card(app, c, a));
  box.append(list);
  return box;
}

// ---------------------------------------------------------------- the chart page

function section(app: App, title: string, part: string, ...kids: (Node | null)[]): El {
  const s = app.ui.el("section", "mktSec");
  s.dataset.section = part;
  s.append(app.ui.el("h4", "", title), ...kids.filter((k): k is Node => !!k));
  return s;
}
const lines = (app: App, items: string[], cls = "mktLines") => { const ul = app.ui.el("ul", cls); for (const t of items) ul.append(app.ui.el("li", "", t)); return ul; };

function installBox(app: App, d: MarketDetail, a: PageActions): El {
  const { el, button } = app.ui;
  const box = el("div", "mktInstall");
  box.dataset.part = "install";
  const t = M.shown?.template, te = M.shown?.templateError;
  const fits = t ? t.installable : te?.status === 409 ? { ok: false as const, reason: te.reason ?? "machine", detail: te.message } : undefined;
  const st = installState(d, { canInstall: !!app.S.caps?.install, fits, invalid: te?.status === 422 });
  box.dataset.state = st.state;
  const name = app.L(d.title);
  if (st.state === "installed") {
    box.append(el("p", "mktOk", app.T("market.installedV", { v: st.version })), button(app.T("market.openQuest"), "btn small", () => a.openQuest(d.id)));
  } else if (st.state === "ready") {
    const go = button(M.busy ? app.T("market.installing") : app.T("market.install"), "btn primary", () => a.install(d.id, name), M.busy);
    go.dataset.part = "install-go";
    box.append(go);
    if (st.note) box.append(el("p", "mktNote", app.T(st.note)));
  } else if (st.state === "pull") {
    const off = button(app.T("market.install"), "btn primary", () => {}, true);
    off.setAttribute("aria-describedby", "mktWhy");
    const why = el("p", "mktWhy", app.T("market.pullFirst")); why.id = "mktWhy";
    const cmd = copyLine(app, pullCommand(d.id, st.version, d.repo.name));
    cmd.dataset.part = "pull";
    box.append(off, why, cmd, button(app.T("market.reload"), "btn small", () => a.reload()));
  } else {
    const off = button(app.T("market.install"), "btn primary", () => {}, true);
    off.setAttribute("aria-describedby", "mktWhy");
    const why = el("p", "mktWhy", app.T(st.key, st.vars ?? {})); why.id = "mktWhy"; why.dataset.why = st.key.replace("market.why.", "");
    box.append(off, why);
  }
  return box;
}

function asksOf(app: App, v: MarketVersion, chart: any): string[] {
  const out = v.capabilities.map(c => app.T(`market.cap.${c}`));
  if (chart) {
    const signins = Object.entries(chart.signins ?? {}).map(([id, s]: [string, any]) => (s?.title ? app.L(s.title) : id));
    if (signins.length) out.push(app.T("market.asks.signins", { list: signins.join(", ") }));
    const req = (chart.requires?.charts ?? []).map((r: any) => `${r.id} ${r.version ?? ""}`.trim());
    if (req.length) out.push(app.T("market.asks.requires", { list: req.join(", ") }));
    const values = Object.keys(chart.values ?? {}).length;
    if (values) out.push(app.T("market.asks.values", { n: values }));
  }
  return out.length ? out : [app.T("market.asks.none")];
}

function servicesOf(app: App, v: MarketVersion): El {
  if (!v.services.length) return app.ui.el("p", "gloss", app.T("market.svc.none"));
  const ul = app.ui.el("ul", "mktLines");
  for (const s of v.services) {
    const li = app.ui.el("li");
    li.dataset.service = s.id;
    const when = s.phase.map(p => app.T(`market.svc.${p}`)).join(", ");
    li.append(app.ui.el("b", "", s.name), document.createTextNode(` · ${when} · ${app.T(s.required ? "market.svc.required" : "market.svc.optional")} · ${app.T(`market.svc.account.${s.account}`)}`));
    if (s.hosts.length) li.append(app.ui.el("small", "mktHosts", s.hosts.join(", ")));
    ul.append(li);
  }
  return ul;
}

function versionsOf(app: App, d: MarketDetail): El {
  const ul = app.ui.el("ul", "mktVersions");
  for (const v of d.versions) {
    const li = app.ui.el("li");
    li.dataset.version = v.version;
    const head = app.ui.el("div", "mktVHead");
    head.append(app.ui.el("b", "", v.version), app.ui.el("small", "", v.created.slice(0, 10)), auditBadge(app, v.audit.status));
    if (v.installed) head.append(badge(app, "have", app.T("market.installed")));
    else if (v.pulled) head.append(badge(app, "have", app.T("market.pulled")));
    li.append(head);
    if (v.changes) li.append(app.ui.el("p", "mktChanges", app.L(v.changes)));
    if (v.withdrawn) li.append(app.ui.el("p", "mktWarn", app.T("market.v.withdrawn", { date: v.withdrawn.at.slice(0, 10), reason: app.L(v.withdrawn.reason) })));
    ul.append(li);
  }
  return ul;
}

/** A plugin: what is taken of it, and what is left out with the sentences of the list. */
function pluginOf(app: App, p: NonNullable<MarketVersion["plugin"]>): El[] {
  const taken = [
    ...(p.skills.length ? [app.T("market.plugin.skills", { list: p.skills.join(", ") })] : []),
    ...(p.servers.length ? [app.T("market.plugin.servers", { list: p.servers.join(", ") })] : []),
  ];
  return [
    section(app, app.T("market.h.taken"), "plugin-taken", taken.length ? lines(app, taken) : app.ui.el("p", "gloss", app.T("market.plugin.empty"))),
    section(app, app.T("market.h.left"), "plugin-left", p.left.length ? lines(app, p.left.map(l => app.L(l.msg))) : app.ui.el("p", "gloss", app.T("market.plugin.whole"))),
  ];
}

export function chartPage(app: App, a: PageActions): El {
  const { el, button } = app.ui;
  const page = el("div", "mktPage");
  const back = button(`← ${app.T("market.back")}`, "btn small mktBack", () => a.back());
  keepFocus(back, "back");
  page.append(back);
  const shown = M.shown!;
  if (shown.error) { page.append(el("p", "mktWarn", app.T("market.error", { error: shown.error }))); return page; }
  const d = shown.detail;
  if (!d) { page.append(el("p", "gloss", app.T("market.loading"))); return page; }
  page.dataset.chart = d.id;
  const v = targetVersion(d);
  const chart = shown.template?.chart;

  const head = el("div", "mktHead");
  const who = el("div");
  who.append(el("h3", "", app.L(d.title)), el("div", "mktBy", `${app.T("market.by", { name: d.publisherName })} · ${app.T(`market.tier.${d.tier}`)}${v?.plugin ? "" : ` · ${d.kind}`}${v ? ` · ${app.T("market.version", { v: v.version })}` : ""}`));
  head.append(who);
  const badges = el("div", "mktBadges");
  if (v?.plugin) badges.append(pluginBadge(app));
  if (v) { badges.append(localityBadge(app, v)); const r = riskBadge(app, v.risk); if (r) badges.append(r); badges.append(auditBadge(app, v.audit.status)); }
  page.append(head, el("p", "mktSummary", app.L(d.summary)), badges, installBox(app, d, a));
  if (!v) return page;

  const grid = el("div", "mktGrid");
  if (v.plugin) grid.append(...pluginOf(app, v.plugin));
  grid.append(section(app, app.T("market.h.locality"), "locality",
    el("p", "", app.L(LOCALITY_WORDS[v.locality ?? "undeclared"])), v.localityCheck ? el("small", "gloss", app.T(`market.check.${v.localityCheck}`)) : null));
  grid.append(section(app, app.T("market.h.asks"), "asks", lines(app, asksOf(app, v, chart))));
  grid.append(section(app, app.T("market.h.services"), "services", servicesOf(app, v)));

  const risk = riskReasons(v, d.kind, chart);
  const lang = app.S.lang === "fr" ? "fr" : "en";
  grid.append(section(app, app.T("market.h.risk"), "risk-reasons",
    riskBadge(app, v.risk),
    risk.reasons.length ? lines(app, risk.reasons.map(r => r[lang])) : el("p", "gloss", app.T("market.risk.noReason")),
    risk.complete ? null : el("small", "gloss", app.T("market.risk.reasonsPartial"))));
  grid.append(section(app, app.T("market.h.audit"), "audit", auditBadge(app, v.audit.status),
    v.audit.by || v.audit.at ? el("p", "gloss", app.T("market.audit.by", { by: v.audit.by ?? "?", date: (v.audit.at ?? "").slice(0, 10) })) : null));
  const files = filesOf(chart);
  grid.append(section(app, app.T("market.h.files"), "files", files.length ? lines(app, files.map(f => f.path), "mktLines mktFiles") : el("p", "gloss", app.T("market.files.none"))));
  page.append(grid);
  page.append(section(app, app.T("market.h.versions"), "versions", versionsOf(app, d)));

  const report = safeLink(d.repo.report);
  const rep = section(app, app.T("market.h.report"), "report");
  if (report) { const l = el("a", "mktReport", app.T("market.report")); l.href = report; l.target = "_blank"; l.rel = "noopener noreferrer"; rep.append(l); }
  else rep.append(el("p", "gloss", app.T("market.report.none")));
  page.append(rep);
  return page;
}

/** The whole page, into the window's body. */
export function renderPage(app: App, body: HTMLElement, a: PageActions) {
  const { el } = app.ui;
  const wrap = el("div", "col mkt");
  wrap.dataset.market = "";
  wrap.append(el("h2", "", app.T("market.title")));
  if (M.shown) wrap.append(chartPage(app, a));
  else {
    wrap.append(el("p", "gloss", app.T("market.gloss")), filtersBar(app, a), listBody(app, a));
  }
  body.append(wrap);
  giveFocusBack(wrap);
}

