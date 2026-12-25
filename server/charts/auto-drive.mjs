// The steps of an install the owner already agreed to, run by the server itself (docs/standards/alta-chart-extensions-0.2.md,
// "Automatic updates" and "An install goes on without its page"):
//   - an automatic update: once the catalog's newer version of a chart is recorded with no widening (core/charts/
//     chart.ts `widenings`: no new capability, tool, sign-in, service, host or data that leaves the machine), its
//     install plan is driven here, as the owner's earlier yes to the same consent covers it;
//   - an install left by its page: the Add button is the owner's yes to the whole install, and the page says the
//     computer stays usable meanwhile. When the page that drove it goes away before its end, it asks the server to
//     carry on (POST /api/charts/drive), so the install does not stop halfway.
// Each step that runs (`run`), asks for no input and whose proof does not hold yet is planned and run with that yes,
// one at a time, in the plan's order, after the run going (one run at a time) ends; the first that fails stops the
// drive, and its card waits for the owner like any other. Never a secret, a typed value or a sign-in: a step that asks
// for an input is left to the owner, as is one whose proof says that an update waits for an agreement. One drive at a time per instance.

import { freshen, game } from "../game.mjs";
import { readSave } from "../save.mjs";
import { engine } from "../runs/index.mjs";
import { partTag } from "./conditions.mjs";
import { scopeParts } from "../spaces/paths.mjs";
import { core } from "../lib/core.mjs";

const CK = await core("steps/checks.ts");
const PU = await core("charts/plan-uid.ts");
const pause = ms => new Promise(r => setTimeout(r, ms));
const driving = new Set();
/**
 * An instance as its plan is asked for and named, from its scope word (server/spaces/paths.mjs): `<chart>` in the machine
 * scope and in `default`, `<space>/<chart>` elsewhere, `<space>/<chart>@<project>` for a project instance.
 */
function instanceOf(id, scope) {
  const { space, project } = scopeParts(scope);
  const own = project || (space && space !== "default" && space !== "machine") ? space : undefined;
  return { key: own ? `${own}/${id}${project ? `@${project}` : ""}` : id, uid: PU.planUid(id, own, "install", "core", project) };
}

/** Whether the steps of the instance `id` are being run here now. */
export const isDriven = (id, space) => driving.has(instanceOf(id, space).key);

/**
 * Drives the install plan of the instance `id` in the scope `space` (a space, or a project's `<space>@<project>`):
 * `rewrite`: the steps whose files the new revision changes (releases.mjs `rewriteSteps`): each runs once even though its
 * proof holds, since the agent or the automation is there with the files of the revision before.
 * { ran: [step ids], stopped?: { step, state }, busy?: true } (`busy`: a drive of that instance is already going;
 * `stopped` with the state `not-served`: this server has no such plan, so nothing of it ran).
 * @param {string} id
 * @param {{ space?: string, rewrite?: readonly string[], timeoutMs?: number, run?: typeof engine }} [opts]
 */
export async function driveAgreed(id, { space, rewrite = [], timeoutMs = 20 * 60 * 1000, run = engine } = {}) {
  const { key, uid } = instanceOf(id, space);
  if (driving.has(key)) return { ran: [], busy: true };
  driving.add(key);
  try {
    const ran = [], tried = new Set();
    for (let n = 0; n < 60; n++) {
      const since = Date.now();
      freshen(true);
      const g = await game({ install: [key] });
      const q = (g.game?.branches ?? []).flatMap(b => b.quests ?? []).find(x => x.uid === uid);
      if (!q) return { ran, stopped: { step: uid, state: "not-served" } };
      // `outdated`: what is there works, and the update waits for the owner (one more command, RFC 0078): never agreed to here.
      const passes = c => { const r = c && g.checks?.[CK.checkKey(c)]; return r?.status === "pass" || (r?.status === "fail" && r.reason === "outdated"); };
      // A sign-in is the owner's, even one that asks for nothing typed (a browser login): never run from here.
      const step = (q.steps ?? []).find(s => s.run && !tried.has(s.id) && !String(s.id).startsWith("signin-") && (rewrite.includes(s.id) || !passes(s.check)) && !(s.inputs ?? []).some(i => i.required !== false));
      if (!step) return { ran };
      tried.add(step.id);
      const r = await startWhenFree(run, step, q, timeoutMs, since);
      if (!r) return { ran, stopped: { step: step.id, state: "busy" } };
      let state = "running";
      for (const end = Date.now() + timeoutMs; Date.now() < end; await pause(500)) {
        state = run.get(r.id)?.state ?? "lost";
        if (state !== "running") break;
      }
      if (state !== "ok") return { ran, stopped: { step: step.id, state } };
      ran.push(step.id);
    }
    return { ran };
  } finally { driving.delete(key); }
}

/** Plans and starts a step once no other run is going (the page's last run may still be going): its run, or null. The
 *  step itself still going (the page's run, or the download it left going), or ended well after the machine was read (`since`), is followed, never started a second time. */
async function startWhenFree(run, step, q, timeoutMs, since) {
  for (const end = Date.now() + timeoutMs; Date.now() < end; await pause(1000)) {
    const answers = (await readSave()).answers ?? {};
    const { planId, card } = await run.planStep(step, {}, answers, { tag: partTag(q, step), since });
    if (card?.following) return { id: card.following };
    try { return await run.run(planId, { agree: true }); }
    catch (e) { if (e?.status !== 409 || !/already going/.test(String(e.message))) throw e; }
  }
  return null;
}
