// Lot Q2, generated quests: three quest sources (core/quests/sources), played by the core like any other branch.
//   _repair    an entity of the map in error or degraded: proven by the map (check entity), 40 xp once per incident
//   _system    a probe of the server that fails (Gateway, openclaw, system map): proven by the probe, 20 xp
//   _personal  the owner's tasks, typed in the game or read (never written) from their Markdown file: 5 xp, 25 a day
// Plus a "Repair" button on a broken entity (it opens its quest), and a "Tasks" tab (key T) to type tasks and see the
// task file. Data from the server comes in /api/game `sources` ({ probes, tasks }) with the results of their checks.

import "./generated.css";
import en from "../../../content/copy/en/generated.json";
import fr from "../../../content/copy/fr/generated.json";
import type { QuestView } from "../../../core/quests/standard";
import {
  personalBranch, repairBranch, sayFrom, seenKey, systemBranch, type Probe, type ServerSources, type TaskSource,
} from "../../../core/quests/sources";
import { registerEntityAction, registerQuestSource, registerWindowTab, type App, type Feature } from "../../app/registry";
import { renderTasks } from "./tasks";

export const say = sayFrom({ en, fr });
const probesOf = (server: Record<string, unknown>): Probe[] => Array.isArray((server as ServerSources).probes) ? (server as ServerSources).probes! : [];
const tasksOf = (server: Record<string, unknown>): TaskSource | undefined => {
  const t = (server as ServerSources).tasks;
  return t && Array.isArray(t.tasks) ? t : undefined;
};

/** Opens the journal on a quest. */
export function openQuest(app: App, uid: string) {
  app.S.win = { tab: "quests", uid, branch: uid.split(".")[0], picked: true };
  app.ui.openWindow("quests");
}

export function init(app: App) {
  registerQuestSource("repair", ({ world, save, now }) => repairBranch(world, save, now, say));
  registerQuestSource("system", ({ save, now, server }) => systemBranch(probesOf(server), save, now, say));
  registerQuestSource("personal", ({ save, server }) => personalBranch(tasksOf(server), save, say));

  // "Repair" on an entity that has a repair quest still to do: it opens the quest (look, send an agent, see it heal).
  registerEntityAction(e => {
    const v = ((app.S.ev?.views ?? []) as QuestView[]).find(x => x.type === "repair" && x.quest.target === e.id && x.status !== "done");
    return v ? { label: app.T("gen.action.repair"), primary: true, run: () => openQuest(app, v.quest.uid) } : null;
  });

  registerWindowTab({
    id: "tasks", order: 320, key: "t", icon: "✎", slot: false, label: () => app.T("gen.tasks.tab"),
    render: body => renderTasks(app, body, tasksOf(app.S.sources ?? {})),
    badge: () => null,
  });

  // A task of the file seen open is remembered: ticking it later gives its xp; one already ticked the first time the
  // game sees it gives nothing (core/quests/sources/personal.ts).
  app.bus.on("state", () => {
    for (const t of tasksOf(app.S.sources ?? {})?.tasks ?? []) if (!t.done && !app.save.seen(seenKey(t.id))) app.save.markSeen(seenKey(t.id));
    // A typed task is done when its quest's step is ticked.
    let changed = false;
    for (const t of app.S.save.tasks ?? []) {
      const done = !!app.S.save.ticked?.[`_personal.${t.id}/done`];
      if (!!t.done !== done) { t.done = done; changed = true; }
    }
    if (changed) app.save.persist();
  });
}

export const feature: Feature = { id: "generated", init };
