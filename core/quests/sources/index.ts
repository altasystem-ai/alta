// Generated quests (lot Q2): pure functions that turn the map, the server's probes and the owner's tasks into
// generated branches ("_repair", "_system", "_personal"). The client registers them as quest sources
// (client/features/generated); the core plays them like any other branch.

export * from "./common";
export * from "./repair";
export * from "./system";
export * from "./personal";

import type { WorldState } from "../../worldmodel/types";
import type { Branch, Save } from "../standard";
import type { Say } from "./common";
import { personalBranch, type TaskSource } from "./personal";
import { repairBranch } from "./repair";
import { systemBranch, type Probe } from "./system";

/** What the server sends for the sources (GET /api/game, `sources`). */
export interface ServerSources { probes?: Probe[]; tasks?: TaskSource }

/** Every generated branch for one evaluation (tests and tools; the client registers each source on its own). */
export function generatedBranches(ctx: { world: WorldState; save: Save; now: number; server: ServerSources }, say: Say): Branch[] {
  return [
    repairBranch(ctx.world, ctx.save, ctx.now, say),
    systemBranch(Array.isArray(ctx.server.probes) ? ctx.server.probes : [], ctx.save, ctx.now, say),
    personalBranch(ctx.server.tasks, ctx.save, say),
  ].filter((b): b is Branch => !!b);
}
