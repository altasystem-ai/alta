// The interface of the missions: the form (who goes, the exact text, "Send"), the state of a mission (on the way
// with the time elapsed and the estimate, back with the answer), the step `mission`, the board and the review panel.
// An agent's answer is always shown as text (textContent), never as HTML.

import { MISSION_AGENTS, type MissionAgent } from "../../../core/missions/missions";
import type { QuestView, StepView } from "../../../core/quests/standard";
import type { App } from "../../app/registry";
import { agentName } from "../../app/i18n";
import { ROLE_HEX } from "../../app/state";
import { M, archive, busy, clock, detail, latestFor, markRead, outNow, proofs, send, shownState, type Listed } from "./store";

export const asAgent = (a: unknown, fallback: MissionAgent = "daemon"): MissionAgent =>
  a === "main" ? "daemon" : (MISSION_AGENTS as readonly string[]).includes(String(a)) ? (a as MissionAgent) : fallback;

/** The name of an entity (or the edge of the world) as the form shows it. */
function targetName(app: App, id?: string) {
  if (!id) return app.T("missions.edge");
  const e = app.S.world?.entities.find((x: any) => x.id === id);
  if (!e) return id;
  return (e.kind === "agent" || e.kind === "core") && e.role ? agentName(e.role) : e.name;
}

const dot = (app: App, agent: string) => { const s = app.ui.el("span", "mdot"); s.style.color = ROLE_HEX[agent] ?? "currentColor"; return s; };

export interface FormOpts {
  slot: string; agent: MissionAgent; brief: string; editable?: boolean; pickAgent?: boolean; locked?: boolean;
  target?: string; quest?: string; step?: string; key?: string;
}

/** Who goes, the instructions shown as they will be sent, and "Send". Nothing leaves before the click. */
export function missionForm(app: App, o: FormOpts): HTMLElement {
  const { el, button } = app.ui;
  const box = el("div", "mform");
  box.dataset.slot = o.slot;
  const agent = M.chosen.get(o.slot) ?? o.agent;
  if (o.pickAgent !== false) {
    box.append(el("small", "mlabel", app.T("missions.who")));
    const pick = el("div", "mpick");
    for (const a of MISSION_AGENTS) {
      const b = button("", "magent" + (a === agent ? " on" : "") + (busy(a) ? " away" : ""), () => { M.chosen.set(o.slot, a); app.ui.refresh(); });
      b.dataset.agent = a;
      b.append(dot(app, a), document.createTextNode(agentName(a)));
      pick.append(b);
    }
    box.append(pick);
  }
  box.append(el("small", "mlabel", app.T("missions.what")));
  const ta = el("textarea", "mtext");
  ta.value = M.drafts.get(o.slot) ?? o.brief;
  ta.readOnly = o.editable === false;
  ta.rows = 4; ta.maxLength = 4000;
  ta.oninput = () => M.drafts.set(o.slot, ta.value);
  box.append(ta, el("small", "gloss", app.T("missions.whatHint")));
  box.append(el("small", "mlabel", app.T("missions.toward", { name: targetName(app, o.target) })));
  const why = !app.S.allowAsk ? app.T("missions.off", { agent: agentName(agent) })
    : o.locked ? app.T("missions.locked")
    : busy(agent) ? app.T("missions.busy", { agent: agentName(agent) })
    : outNow().length >= 3 ? app.T("missions.full") : "";
  const ctl = el("div", "ctl");
  const go = button(app.T("missions.sendTo", { agent: agentName(agent) }), "btn small primary msend", async b => {
    const text = ta.value.trim();
    if (!text) { ta.focus(); return; }
    b.disabled = true; b.textContent = app.T("missions.sending");
    M.sending.add(o.slot);
    try {
      await send(app, { agent, text, ...(o.quest ? { quest: o.quest } : {}), ...(o.step ? { step: o.step } : {}), ...(o.key ? { key: o.key } : {}), ...(o.target ? { target: o.target } : {}) });
      M.drafts.delete(o.slot); M.chosen.delete(o.slot);
      app.ui.toast(app.T("missions.sent", { agent: agentName(agent) }));
    } catch (e: any) { app.ui.toast(String(e?.message ?? e)); }
    finally { M.sending.delete(o.slot); app.S.missions = proofs(); app.ui.refresh(); }
  }, !!why || M.sending.has(o.slot));
  ctl.append(go, button(app.T("missions.copy"), "btn small", b => { navigator.clipboard?.writeText(ta.value); b.textContent = app.T("missions.copied"); }));
  box.append(ctl);
  if (why) box.append(el("small", "gloss mwhy", why));
  return box;
}

/** A mission's state: on its way (time elapsed, estimate) or back (the answer, as text). */
export function missionState(app: App, m: Listed, opts: { board?: boolean } = {}): HTMLElement {
  const { el, button } = app.ui;
  const box = el("div", "mstate " + shownState(m));
  box.dataset.mission = m.id;
  const who = agentName(m.agent);
  if (shownState(m) === "out") {
    const head = el("b"); head.append(dot(app, m.agent), document.createTextNode(app.T("missions.onWay", { agent: who })));
    const since = el("span", "mclock");
    since.dataset.missionSince = String(Date.parse(m.sentAt));
    since.textContent = app.T("missions.elapsed", { time: clock(Date.now() - Date.parse(m.sentAt)) });
    const est = M.estimates[m.agent];
    box.append(head, since, el("small", "gloss", est ? app.T("missions.estimate", { time: clock(est) }) : app.T("missions.noEstimate")));
    const ctl = el("div", "ctl");
    ctl.append(button(app.T("missions.see"), "btn small", () => seeOnMap(app, m)));
    box.append(ctl);
    return box;
  }
  if (m.state === "failed") {
    box.append(el("b", "", app.T("missions.failed", { agent: who, error: m.error ?? "?" })));
  } else {
    const head = el("b"); head.append(dot(app, m.agent), document.createTextNode(app.T("missions.cameBack", { agent: who, time: clock(m.durationMs ?? 0) })));
    box.append(head);
    const r = el("div", "reply mreply");
    box.append(r);
    if (m.dropped) r.textContent = app.T("missions.dropped");
    else {
      const have = M.details.get(m.id);
      if (have?.reply !== undefined) r.textContent = have.reply;
      else detail(app, m.id).then(d => { r.textContent = d?.reply ?? ""; });
    }
    const ctl = el("div", "ctl");
    ctl.append(button(app.T("missions.copy"), "btn small", b => { navigator.clipboard?.writeText(r.textContent ?? ""); b.textContent = app.T("missions.copied"); }));
    if (opts.board && !m.archived) ctl.append(button(app.T("missions.archive"), "btn small", async () => { await archive(app, m.id).catch(() => null); app.ui.toast(app.T("missions.archived")); app.ui.refresh(); }));
    box.append(ctl);
    markRead(m.id);
  }
  if (opts.board) {
    const asked = el("details", "masked");
    asked.append(el("summary", "", app.T("missions.text")));
    const t = el("div", "mtextShown");
    asked.append(t);
    asked.ontoggle = () => { if (asked.open && !t.textContent) detail(app, m.id).then(d => { t.textContent = d?.text ?? ""; }); };
    box.append(asked);
  }
  return box;
}

/** Closes the big window (the core's own button) and walks to where the agent went. */
export function seeOnMap(app: App, m: Listed) {
  document.getElementById("winClose")?.click();
  const id = (m.target && app.world.positionOf(m.target) ? m.target : null) ?? app.S.world?.entities.find((x: any) => x.role === m.agent && (x.kind === "agent" || x.kind === "core"))?.id;
  if (id) app.world.walkTo(id);
}

/** The step `mission`: the form, then the agent on its way, then its answer; the step ticks when the orb is home. */
export function stepMission(app: App, v: QuestView, sv: StepView, locked: boolean): HTMLElement {
  const { el } = app.ui;
  const s = sv.step, q = v.quest, spec = s.mission ?? { brief: null };
  const row = el("div", "step mstep");
  row.dataset.step = s.id;
  row.dataset.kind = "mission";
  const icon = el("span", `st ${sv.status}`, sv.status === "done" ? "✓" : sv.status === "failing" ? "!" : "");
  row.append(icon);
  const b = el("div", "body");
  b.append(el("b", "", app.L(s.title) + (s.optional ? ` (${app.T("ui.optional")})` : "")));
  if (s.hint) b.append(el("small", "", app.L(s.hint)));
  b.append(el("small", "", app.T(`ui.step.${sv.status}`) + (sv.check ? ` · ${sv.check.detail}` : "")));
  const m = latestFor(sv.key);
  if (m) b.append(missionState(app, m));
  if (!m || (m.state === "failed" && shownState(m) !== "out")) {
    if (sv.status !== "done") b.append(missionForm(app, {
      slot: sv.key, agent: asAgent(spec.agent ?? s.agent ?? q.giver), brief: app.L(spec.brief), editable: spec.editable !== false,
      locked, target: spec.target ?? q.target, quest: q.uid, step: s.id, key: sv.key,
    }));
  }
  row.append(b);
  return row;
}

/** The board: who is out, who came back with what. */
export function board(app: App, root: HTMLElement) {
  const { el, button } = app.ui;
  const body = el("div", "col wide mwrap");
  root.append(body);
  const head = el("div", "mhead");
  head.append(el("h2", "", app.T("missions.title")), button(app.T("missions.new"), "btn small primary mnew", () => { document.getElementById("winClose")?.click(); app.ui.openPanel("mission", {}); }));
  body.append(head, el("p", "gloss", app.T("missions.gloss")));
  const cols = el("div", "mboard");
  const outCol = el("div", "mcol"), backCol = el("div", "mcol");
  const out = M.list.filter(m => shownState(m) === "out").sort((a, b) => a.sentAt.localeCompare(b.sentAt));
  const back = M.list.filter(m => shownState(m) !== "out" && !m.archived).sort((a, b) => b.sentAt.localeCompare(a.sentAt)).slice(0, 20);
  outCol.append(el("h3", "", `${app.T("missions.out")} · ${out.length}/3`));
  if (!out.length) outCol.append(el("p", "gloss", app.T("missions.none")));
  for (const m of out) outCol.append(card(app, m));
  backCol.append(el("h3", "", app.T("missions.back")));
  if (!back.length) backCol.append(el("p", "gloss", app.T("missions.noneBack")));
  for (const m of back) backCol.append(card(app, m));
  cols.append(outCol, backCol);
  body.append(cols);
}

function card(app: App, m: Listed) {
  const c = app.ui.el("div", "mcard");
  c.style.borderColor = ROLE_HEX[m.agent] ?? "";
  if (m.quest) {
    const v = app.S.ev?.views.find((x: QuestView) => x.quest.uid === m.quest);
    if (v) c.append(app.ui.el("small", "gloss", app.T("missions.quest", { title: app.L(v.quest.title) })));
  }
  c.append(missionState(app, m, { board: true }));
  return c;
}

export interface PanelArg { agent?: string; text?: string; target?: string; review?: { item: string; name: string; source?: string } }

/** The panel "mission": a free mission, or the opinion of the Reviewer and the Guardian on a store item (lot S2). */
export function missionPanel(app: App, box: HTMLElement, arg: unknown) {
  const a = (arg ?? {}) as PanelArg;
  const { el, button } = app.ui;
  if (a.review) {
    const r = a.review, slot = `review:${r.item}`;
    box.append(el("h2", "", app.T("missions.review.title", { reviewer: agentName("reviewer"), guardian: agentName("guardian") })), el("p", "gloss", app.T("missions.review.gloss")));
    const ta = el("textarea", "mtext");
    ta.rows = 5; ta.maxLength = 4000;
    ta.value = M.drafts.get(slot) ?? app.T("missions.review.brief", { name: r.name, source: r.source ?? r.item });
    ta.oninput = () => M.drafts.set(slot, ta.value);
    box.append(ta, el("small", "gloss", app.T("missions.whatHint")));
    const slug = r.item.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-").replace(/^[^a-z0-9_]+/, "").slice(0, 60) || "item";
    const mine = M.list.filter(m => m.key?.startsWith(`_review.${slug}/`)).sort((x, y) => y.sentAt.localeCompare(x.sentAt));
    for (const who of ["reviewer", "guardian"] as const) { const m = mine.find(x => x.agent === who); if (m) box.append(missionState(app, m)); }
    const blocked = !app.S.allowAsk || busy("reviewer") || busy("guardian") || outNow().length > 1;
    const ctl = el("div", "ctl");
    ctl.append(button(app.T("missions.review.send"), "btn small primary msend", async b => {
      b.disabled = true;
      try {
        for (const who of ["reviewer", "guardian"] as const) await send(app, { agent: who, text: ta.value.trim(), key: `_review.${slug}/${who}`, ...(a.target ? { target: a.target } : {}) });
      } catch (e: any) { app.ui.toast(String(e?.message ?? e)); }
      app.S.missions = proofs(); app.ui.refresh();
    }, blocked));
    box.append(ctl);
    if (!app.S.allowAsk) box.append(el("small", "gloss mwhy", app.T("missions.off", { agent: agentName("reviewer") })));
    return;
  }
  box.append(el("h2", "", app.T("missions.new")));
  box.append(missionForm(app, { slot: `panel:${a.target ?? ""}`, agent: asAgent(a.agent, "operator"), brief: a.text ?? "", target: a.target }));
  const mine = M.list.filter(m => shownState(m) === "out");
  for (const m of mine) box.append(missionState(app, m));
}
