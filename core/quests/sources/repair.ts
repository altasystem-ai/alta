// Repair quests generated from the map (PLAN-V2 §2.1, lot Q2): an entity of a repairable kind in `error` or
// `degraded` opens one repair quest, proven by the map itself (check `entity`, never declarable). `incomplete` opens
// none in v1: it is missing configuration, already covered by the campaign.
//
// Life cycle (the core's record() writes the incidents): the entity heals → the quest is done, 40 xp once per
// incident, and it stays shown as done for 24 h; a relapse within 24 h is the same incident (no second xp); the entity
// leaves the map → the quest is removed, without xp.

import type { Entity, EntityKind, EntityState, WorldState } from "../../worldmodel/types";
import type { Branch, QuestDef, Save } from "../standard";
import { XP } from "../standard";
import { generatedBranch, recentlySolved, same, sayOwn, slug, stillOpen, type Say } from "./common";

export const REPAIR_BRANCH = "_repair";
/** Kinds that can be repaired (PLAN-V2 §2.1). */
export const REPAIRABLE: readonly EntityKind[] = ["module", "automation", "agent", "account", "device", "interface"];
/** States that open a repair. */
export const BROKEN: readonly EntityState[] = ["error", "degraded"];
/** What the map shows once it is healthy again. */
export const HEALTHY: EntityState[] = ["running", "ok"];

export const repairUid = (entityId: string) => `${REPAIR_BRANCH}.${slug(entityId)}`;
export const isBroken = (e: Entity) => REPAIRABLE.includes(e.kind) && BROKEN.includes(e.state);

/** Who gives the quest: the entity's own role, else the Operator for an automation, the Architect otherwise. */
export function repairGiver(e: Entity): string {
  if (e.role) return e.role;
  return e.kind === "automation" ? "operator" : "architect";
}

export function repairQuest(e: Entity, say: Say, since?: string): QuestDef {
  const notes = (e.notes ?? []).join(" · ");
  const giver = repairGiver(e);
  const vars = { name: e.name, state: e.state, notes: notes || "—" };
  return {
    id: slug(e.id), uid: repairUid(e.id), act: 1, giver, type: "repair",
    title: say("gen.repair.title", vars), summary: sayOwn(say, "gen.repair.summary", e.state, vars), why: say("gen.repair.why"),
    reward: { xp: XP.repair },
    origin: { kind: "entity", ref: e.id, ...(since ? { since } : {}) },
    target: e.id,
    steps: [
      { id: "look", kind: "manual", human: "judge", optional: true, title: say("gen.repair.look"), hint: notes ? same(notes) : say("gen.repair.noNotes") },
      { id: "send", kind: "mission", optional: true, title: say("gen.repair.send"),
        mission: { agent: giver, brief: sayOwn(say, notes ? "gen.repair.brief" : "gen.repair.briefBare", e.state, vars), editable: true, target: e.id } },
      { id: "healthy", kind: "check", title: say("gen.repair.healthy", vars), check: { type: "entity", id: e.id, state: HEALTHY } },
    ],
  };
}

/**
 * The repair branch for this map and this save: a quest for each broken entity, and for each entity still on the
 * map whose incident is open (it just healed: the core sees it done and gives the xp) or was solved within 24 h.
 */
export function repairBranch(world: WorldState, save: Save, now: number, say: Say): Branch | null {
  const quests: QuestDef[] = [];
  const uids = new Set<string>();
  for (const e of world.entities) {
    if (!REPAIRABLE.includes(e.kind)) continue;
    if (!(isBroken(e) || stillOpen(save, e.id) || recentlySolved(save, e.id, now))) continue;
    const q = repairQuest(e, say, save.incidents?.[e.id]?.since);
    if (uids.has(q.uid)) continue;
    uids.add(q.uid);
    quests.push(q);
  }
  return generatedBranch(REPAIR_BRANCH, say("gen.repair.branch"), say("gen.repair.act"), quests);
}
