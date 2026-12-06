// Feature "missions" (lot M, PLAN-V2 §4 vague 1; inspired by mobile strategy games, with our own visuals): choose
// an agent, write its instructions, send; on the map its orb leaves for the target, with the time elapsed and an
// estimate, then comes back with the answer; the board of missions (a tab of the big window, key N; not a slot of the action bar, whose seven slots are fixed by the core tests); a party badge "on a mission"; the
// step kind `mission`; a first mission (generated quest "_missions.first") when sending is on.
//
// Sending needs the server's `ask` capability (--allow-ask) and a click on "Send" under the text shown: nothing
// leaves before. The answer is shown as text, never as HTML.
//
// For other features (they talk through the panel and the bus, never by import):
//   app.ui.openPanel("mission", { agent?, text?, target? })                       a free mission, prefilled
//   app.ui.openPanel("mission", { review: { item, name, source? }, target? })    the opinion of the Reviewer and the
//       Guardian on a store item (lot S2): two missions, keys "_review.<item>/reviewer" and "_review.<item>/guardian"
//   bus "mission:sent" { id, agent, key? }, "mission:back" { id, ok } (when the orb has landed home)

import type { Branch, Text } from "../../../core/quests/standard";
import { registerEntityAction, registerPanel, registerPartyBadge, registerPoll, registerQuestSource, registerStepKind, registerWindowTab, registerWorldLayer, type App, type Feature } from "../../app/registry";
import { agentName } from "../../app/i18n";
import en from "../../../content/copy/en/missions.json";
import fr from "../../../content/copy/fr/missions.json";
import { drawMissions, pickOrb, where } from "./layer";
import { M, clock, isRead, landNow, outNow, proofs, refreshList, shownState, type Flight } from "./store";
import { board, missionPanel, seeOnMap, stepMission } from "./ui";
import "./missions.css";

const both = (key: keyof typeof en, vars: Record<string, string> = {}): Text => {
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
  return { en: fill(en[key]), fr: fill((fr as Record<string, string>)[key] ?? en[key]) };
};

/** The first mission: one step, sending the Operator, proven when it comes back. Shown only when sending is on. */
function firstMission(app: App): Branch | null {
  if (!app.S.allowAsk) return null;
  const agent = agentName("operator");
  return {
    id: "_missions", version: "1", generated: true, title: both("missions.title"), acts: [{ id: 1, title: both("missions.title") }], skills: [],
    quests: [{
      id: "first", uid: "_missions.first", act: 1, giver: "operator", type: "instant", reward: { xp: 20 },
      title: both("missions.first.title"), summary: both("missions.first.summary", { agent }),
      steps: [{ id: "send", kind: "mission", title: both("missions.first.step", { agent }), hint: both("missions.first.hint"), mission: { agent: "operator", brief: both("missions.first.brief") } }],
    }],
  };
}

let lastFetch = 0;

async function landed(app: App, list: Flight[]) {
  for (const f of list) {
    app.bus.emit("mission:back", { id: f.id, ok: !!f.ok });
    app.ui.toast(app.T(f.ok ? "missions.landed" : "missions.landedFail", { agent: agentName(f.agent) }));
  }
  app.S.missions = proofs();
  app.ui.refresh();
}

export const feature: Feature = {
  id: "missions",
  async init(app) {
    await refreshList(app);
    lastFetch = Date.now();
    app.S.missions = proofs();

    registerStepKind("mission", ({ view, step, locked }) => stepMission(app, view, step, locked));

    registerWindowTab({
      id: "missions", order: 300, key: "n", icon: "◎", slot: false, label: () => app.T("missions.tab"),
      render: body => board(app, body),
      badge: () => (outNow().length ? String(outNow().length) : null),
    });

    registerPanel("mission", (box, arg) => missionPanel(app, box, arg));

    registerEntityAction(e => {
      if (!app.S.allowAsk) return null;
      if ((e.kind === "agent" || e.kind === "core") && e.role) return { label: app.T("missions.action.send"), run: () => app.ui.openPanel("mission", { agent: e.role, text: app.T("missions.brief.agent") }) };
      return { label: app.T("missions.action.here"), run: () => app.ui.openPanel("mission", { target: e.id, text: app.T("missions.brief.entity", { name: e.name, state: e.state }) }) };
    });

    registerPartyBadge(role => {
      const mine = M.list.filter(m => m.agent === role);
      if (mine.some(m => shownState(m) === "out")) return { text: app.T("missions.badge.out"), cls: "mission-out" };
      const last = mine.filter(m => shownState(m) !== "out").sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0];
      if (last && last.state === "ok" && !last.archived && !isRead(last.id)) return { text: app.T("missions.badge.back"), cls: "mission-back" };
      return null;
    });

    registerWorldLayer({
      id: "missions", z: "above",
      draw(d) {
        drawMissions(app, d);
        const l = landNow();
        if (l.length) setTimeout(() => landed(app, l), 0);
      },
      pick(wx, wy) {
        const w = pickOrb(app, wx, wy);
        const m = w && M.list.find(x => x.id === w.f.id);
        if (!w || !m) return null;
        return { tip: app.T("missions.tip", { agent: agentName(m.agent), time: clock(Date.now() - Date.parse(m.sentAt)) }), click: () => app.ui.openWindow("missions") };
      },
    });

    registerQuestSource("missions", () => firstMission(app));

    // Every second while an agent is out or an orb flies; every 10 s otherwise (another tab may have sent one).
    registerPoll(1000, async () => {
      const flying = where(app).length > 0;
      if (!outNow().length && !flying && Date.now() - lastFetch < 10_000) return false;
      lastFetch = Date.now();
      const changed = await refreshList(app);
      const l = landNow();
      if (l.length) await landed(app, l);
      if (changed) app.S.missions = proofs();
      return changed;
    });

    // The clocks of the missions on their way, in the window and the panels.
    setInterval(() => {
      for (const n of document.querySelectorAll<HTMLElement>("[data-mission-since]")) n.textContent = app.T("missions.elapsed", { time: clock(Date.now() - Number(n.dataset.missionSince)) });
    }, 1000);

    // For the tests: where the orbs are, and the missions as the client sees them.
    (window as any).__missions = { get list() { return M.list; }, flights: () => where(app).map(w => ({ id: w.f.id, agent: w.f.agent, phase: w.phase, x: w.x, y: w.y })), proofs, open: (arg: unknown) => app.ui.openPanel("mission", arg), see: (id: string) => { const m = M.list.find(x => x.id === id); if (m) seeOnMap(app, m); } };
  },
};
