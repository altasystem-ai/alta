// What the game lends the cinematics feature: playing a scene with the live world (camera, entities, the active
// world's texts), the queue of celebrations, and whether the guide plays. client/guide/cutscene.ts fills it when the
// game starts; the feature only reads it, so it never imports the game's modules.

import type { Cutscene } from "../../../core/cinematics/cinematics";
import type { App } from "../../app/registry";

export interface GameHooks {
  play(c: Cutscene, o: { backdrop: "own" | "world"; id?: string }): Promise<"ended" | "skipped">;
  /** Runs after the celebrations already queued (a quest's banner, a level). */
  queue(fn: () => Promise<void>): Promise<void>;
  guiding(): boolean;
  /** The App given to the feature, passed on to the shot kinds other lots register. */
  app: App;
}

export const gameHooks: Partial<GameHooks> = {};
