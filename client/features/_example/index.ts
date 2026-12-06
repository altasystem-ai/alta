// An example feature (development only: folders starting with "_" never enter the production build). It shows how a
// lot plugs into the client without touching the core: a window tab, a step kind, a world layer and a quest source.
// Copy this folder to start a feature; keep texts in content/copy/<lang>/<lot>.json and styles in the folder.

import type { Branch } from "../../../core/quests/standard";
import { registerQuestSource, registerStepKind, registerWindowTab, registerWorldLayer, type Feature } from "../../app/registry";

export const EXAMPLE_MARK = "example-feature-loaded";

export const feature: Feature = {
  id: "_example",
  init(app) {
    // A tab of the big window (and a slot of the action bar).
    registerWindowTab({
      id: "example", order: 900, key: "x", icon: "◇", slot: true, label: () => "Example",
      render(body) {
        const errors = app.S.world?.entities.filter((e: { state: string }) => e.state === "error").length ?? 0;
        body.append(app.ui.el("h2", "", "Example"), app.ui.el("p", "gloss", `${errors} entities in error. ${EXAMPLE_MARK}`));
      },
      badge: () => null,
    });

    // A step kind: drawn by the feature; "null" leaves a step to the default row.
    registerStepKind("example", ({ step }) => {
      const row = app.ui.el("div", "step");
      row.dataset.step = step.step.id;
      row.append(app.ui.el("b", "", `◇ ${app.L(step.step.title)} · ${step.status}`));
      return row;
    });

    // A layer of the world: a ring around the centre, drawn above the entities; it can be clicked.
    registerWorldLayer({
      id: "example", z: "above",
      draw(d) {
        const c = d.ctx;
        c.strokeStyle = d.palette.accent; c.globalAlpha = 0.25 + 0.1 * Math.sin(d.t * 2); c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, 220, 0, Math.PI * 2); c.stroke();
      },
      pick: (wx, wy) => Math.abs(Math.hypot(wx, wy) - 220) < 8 ? { tip: "Example layer", click: () => app.ui.openWindow("example") } : null,
    });

    // A quest source: one generated quest while something is in error on the map, proven by the map itself.
    registerQuestSource("example", ({ world }): Branch | null => {
      const broken = world.entities.filter(e => e.state === "error");
      if (!broken.length) return null;
      return {
        id: "_example", version: "0", generated: true, title: { en: "Example", fr: "Exemple" }, acts: [{ id: 1, title: { en: "Generated" } }], skills: [],
        quests: [{
          id: "calm", uid: "_example.calm", act: 1, giver: "operator", type: "system", title: { en: "Nothing in error", fr: "Rien en erreur" }, reward: { xp: 20 },
          origin: { kind: "probe", ref: "example" },
          steps: [
            { id: "see", kind: "example", title: { en: "See what is in error" }, optional: true },
            { id: "none", kind: "check", title: { en: "No entity in error" }, check: { type: "world", kind: "automation", state: ["error"], max: 0 } },
          ],
        }],
      };
    });
  },
};
