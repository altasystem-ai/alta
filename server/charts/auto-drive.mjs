// The steps of an automatic update that ask nothing new (docs/standards/alta-chart-0.1.md, "Automatic updates"): once
// the catalog's newer version of a chart is recorded with no widening (core/charts/chart.ts `widenings`: no new
// capability, tool, sign-in, service, host or data that leaves the machine), its install plan is driven here, as the
// owner's earlier yes to the same consent covers it. Each step that runs (`run`), asks for no input and whose proof
// does not hold yet is planned and run with that yes, one at a time, in the plan's order; the first that fails stops
// the drive, and its card waits for the owner like any other. Never a secret, a typed value or a sign-in: a step that
// asks for an input is left to the owner.

import { freshen, game } from "../game.mjs";
import { readSave } from "../save.mjs";
import { engine } from "../runs/index.mjs";
import { partTag } from "./conditions.mjs";
import { core } from "../lib/core.mjs";

const CK = await core("steps/checks.ts");
const pause = ms => new Promise(r => setTimeout(r, ms));

/** Drives the install plan of `id`: { ran: [step ids], stopped?: { step, state } }. */
export async function driveAgreed(id, { timeoutMs = 20 * 60 * 1000, run = engine } = {}) {
  const uid = `core.${id}.install`, ran = [], tried = new Set();
  for (let n = 0; n < 60; n++) {
    freshen(true);
    const g = await game({ install: [id] });
    const q = (g.game?.branches ?? []).flatMap(b => b.quests ?? []).find(x => x.uid === uid);
    if (!q) return { ran };
    const passes = c => !!c && g.checks?.[CK.checkKey(c)]?.status === "pass";
    const step = (q.steps ?? []).find(s => s.run && !tried.has(s.id) && !passes(s.check) && !(s.inputs ?? []).some(i => i.required !== false));
    if (!step) return { ran };
    tried.add(step.id);
    const answers = (await readSave()).answers ?? {};
    const { planId } = await run.planStep(step, {}, answers, { tag: partTag(q, step) });
    const r = await run.run(planId, { agree: true });
    let state = "running";
    for (const end = Date.now() + timeoutMs; Date.now() < end; await pause(500)) {
      state = run.get(r.id)?.state ?? "lost";
      if (state !== "running") break;
    }
    if (state !== "ok") return { ran, stopped: { step: step.id, state } };
    ran.push(step.id);
  }
  return { ran };
}
