// Executors automation.enable and automation.disable: turn one OpenClaw automation on or off. Commands seen in
// `openclaw cron --help` of OpenClaw 2026.12.2:
//
//   probe   openclaw cron list --all --json        finds the job of `key` (below) and its state
//   run     openclaw cron enable <id>  |  openclaw cron disable <id>
//   undo    the other one, only when the run changed the state
//
// `key` finds the job as the `automation` check does: the job id or its declaration key exactly, else the one job whose
// name contains the key (case ignored). No job, or several, is a refusal: the game never guesses which automation.
// Proof: the `automation { key, enabled }` check.

import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

export const KEY = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

/** The job of a key: { job } , { error } (none, several), or null when OpenClaw did not answer. */
export async function findJob(key, signal) {
  const r = await ocJson(["cron", "list", "--all", "--json"], { signal, timeout: 40000 });
  const jobs = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.jobs) ? r.json.jobs : null;
  if (!r.ok || !jobs) return null;
  const exact = jobs.filter(j => j?.id === key || j?.declarationKey === key);
  const hits = exact.length ? exact : jobs.filter(j => String(j?.name ?? "").toLowerCase().includes(key));
  if (hits.length !== 1) return { error: hits.length ? `${hits.length} automations match "${key}"` : `no automation matches "${key}"` };
  const j = hits[0];
  if (!ID.test(String(j.id ?? ""))) return { error: "the automation has an id the game does not run" };
  return { job: { id: j.id, name: String(j.name ?? j.displayName ?? j.id).slice(0, 80), enabled: j.enabled !== false } };
}

export const validateKey = a => [
  ...Object.keys(a ?? {}).filter(k => k !== "key").map(k => `unknown argument ${k}`),
  ...(typeof a?.key === "string" && KEY.test(a.key) ? [] : ["key must be a short id (a-z, 0-9, . _ -)"]),
];

const make = (id, on) => {
  const verb = on ? "enable" : "disable";
  return {
    id,
    validate: validateKey,
    async probe(a) { return await findJob(a.key) ?? { error: "openclaw cron list did not answer" }; },
    plan(a, probe) {
      const job = probe?.job;
      return {
        summary: `${on ? "Turn on" : "Turn off"} the automation ${job?.name ?? a.key}`,
        title: on ? say(`Turn on: ${job?.name ?? a.key}`, `Allumer : ${job?.name ?? a.key}`) : say(`Turn off: ${job?.name ?? a.key}`, `Éteindre : ${job?.name ?? a.key}`),
        body: on
          ? say("OpenClaw runs this automation on its schedule again.", "OpenClaw relance cette automatisation à son horaire.")
          : say("OpenClaw stops running this automation. Nothing is deleted.", "OpenClaw arrête de lancer cette automatisation. Rien n'est effacé."),
        command: shown(["cron", verb, job?.id ?? "<id>"]),
        writes: ["OpenClaw's automations: whether this one runs"],
        reversible: true,
        ...(job && job.enabled === on ? { already: true } : {}),
        undo: { how: "auto", text: say("The game puts it back as it was.", "Le jeu la remet comme avant.") },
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
      if (f.job.enabled === on) { log?.("already so"); return { ok: true, id: f.job.id, was: f.job.enabled, changed: false }; }
      const r = await oc(["cron", verb, f.job.id], { signal, timeout: 40000 });
      log?.(r.ok ? `automation ${on ? "on" : "off"}` : "automation unchanged");
      return r.ok ? { ok: true, id: f.job.id, was: f.job.enabled, changed: true } : { ok: false, error: why(r, `openclaw cron ${verb} failed`) };
    },
    async verify(a) { const f = await findJob(a.key); return { ok: !!f?.job && f.job.enabled === on }; },
    /**
     * @param {any} a
     * @param {import("../../lib/home.mjs").RunCtx} [ctx]
     */
    async undo(a, { result, signal, log } = {}) {
      if (!result?.ok || !result.id) return { ok: false, error: "nothing to undo" };
      if (!result.changed) return { ok: true, changed: false };
      const r = await oc(["cron", on ? "disable" : "enable", result.id], { signal, timeout: 40000 });
      log?.(r.ok ? "automation put back" : "automation not put back");
      return r.ok ? { ok: true } : { ok: false, error: why(r, "openclaw cron failed") };
    },
  };
};

export default {
  ids: ["automation.enable", "automation.disable"],
  byId: { "automation.enable": make("automation.enable", true), "automation.disable": make("automation.disable", false) },
};
