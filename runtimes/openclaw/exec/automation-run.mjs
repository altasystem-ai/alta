// Executor automation.run: runs one OpenClaw automation now and waits for it (a test brief, for example). It may send
// a message or cost a model call: capability `ask`, plan card, agreement. Commands seen in `openclaw cron --help` of
// OpenClaw 2026.12.2:
//
//   probe   openclaw cron list --all --json                          finds the job of `key` (as automation.enable)
//   run     openclaw cron run <id> --wait --wait-timeout 10m
//
// Nothing to undo (what the automation did is done). Proof: the step's own check.

import { findJob, validateKey } from "./automation-toggle.mjs";
import { oc, say, shown, why } from "../lib/oc.mjs";

const runArgs = id => ["cron", "run", id, "--wait", "--wait-timeout", "10m"];

export default {
  id: "automation.run",
  validate: validateKey,
  async probe(a) { return await findJob(a.key) ?? { error: "openclaw cron list did not answer" }; },
  plan(a, probe) {
    const job = probe?.job;
    return {
      summary: `Run the automation ${job?.name ?? a.key} now`,
      title: say(`Run now: ${job?.name ?? a.key}`, `Lancer maintenant : ${job?.name ?? a.key}`),
      body: say(
        "OpenClaw runs this automation once, now, and the game waits for it (10 minutes at most). It may send a message and use the owner's model.",
        "OpenClaw lance cette automatisation une fois, maintenant, et le jeu l'attend (10 minutes au plus). Elle peut envoyer un message et utiliser le modèle du propriétaire."),
      command: shown(runArgs(job?.id ?? "<id>")),
      writes: ["what this automation does when it runs"],
      reversible: false,
      undo: { how: "none", text: say("What the automation did stays done.", "Ce que l'automatisation a fait reste fait.") },
      ...(probe?.error ? { blocked: say(`Not found: ${probe.error}.`, `Introuvable : ${probe.error}.`) } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const f = await findJob(a.key, signal);
    if (!f?.job) return { ok: false, error: f?.error ?? "openclaw cron list did not answer" };
    log?.("automation started");
    const r = await oc(runArgs(f.job.id), { signal, timeout: 11 * 60 * 1000 });
    log?.(r.ok ? "automation finished" : "automation failed");
    return r.ok ? { ok: true } : { ok: false, error: why(r, "the automation did not finish well") };
  },
};
