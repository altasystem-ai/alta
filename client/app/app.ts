// The App a feature receives (app/registry.ts), and the loading of the features: every client/features/<name>/index.ts
// is found and started at boot, so a lot adds a folder and touches no common file. Folders starting with "_" are
// examples and tools: loaded in development (vite dev) only, never in the production build.

import { turnIn } from "../../core/quests/standard";
import { S } from "./state";
import { bus } from "./bus";
import { L, T } from "./i18n";
import { call } from "./api";
import { button, el, toast } from "./dom";
import { answer, markSeen, persist, seen, tick, track } from "./save";
import { context, recompute } from "./engine";
import { initFeatures, type App } from "./registry";
import { rerenderPanel } from "../ui/panel";
import { openWindow, rerenderWindow } from "../ui/window";
import { renderGuide } from "../guide/guide";
import { cam, positions } from "../world/scene";
import { walkTo } from "../world/input";

const refresh = () => { recompute(); rerenderWindow(); rerenderPanel(); renderGuide(); };

export const app: App = {
  S, bus, T, L, api: { call },
  save: {
    persist, markSeen, seen, track,
    tick(key, on) { tick(key, on); refresh(); },
    answer(key, value) { answer(key, value); refresh(); },
    completeQuest(uid) {
      const v = S.ev?.views.find(x => x.quest.uid === uid);
      if (!v?.ready) return false;
      S.save = { ...S.save, ...turnIn(context(), v) } as typeof S.save;
      persist(); refresh();
      return true;
    },
  },
  ui: {
    el, button, toast, refresh,
    openWindow: (tab, arg) => openWindow({ tab, arg }),
    openPanel: (name, arg) => { S.panel = { type: "feature", name, arg }; rerenderPanel(); },
  },
  world: {
    walkTo, cam,
    positionOf(id) { const p = positions().find(x => x.e.id === id); return p ? { x: p.x, y: p.y, r: p.r } : null; },
  },
};

const shipped = import.meta.glob(["../features/*/index.ts", "!../features/_*/index.ts"], { eager: true });
// Development only: the condition is false in a production build, so these modules are left out of it.
const devOnly = import.meta.env.DEV ? import.meta.glob("../features/_*/index.ts") : {};

/** Loads and starts every feature; returns their ids. */
export async function loadFeatures(): Promise<string[]> {
  const mods: Record<string, unknown> = { ...shipped };
  for (const [path, load] of Object.entries(devOnly)) mods[path] = await (load as () => Promise<unknown>)();
  return initFeatures(mods, app);
}
