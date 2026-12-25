// Repair automations.follow (docs/standards/alta-chart-extensions-0.2.md §13, RFC 0078): after an update of Alta, its own
// automations take the text of the new version, through the engine's command (`alta-bootstrap automations repair --json`):
//
//   - only an automation that still has what Alta last wrote in it: one changed by hand is kept;
//   - on stays on, off stays off, but for those Alta paused for a slow AI of this machine, on again once the AI is another
//     one; none is created;
//   - one whose agent would need a command it is not allowed waits, text and command together, until the owner applies
//     the agents part again.
//
// Nothing to undo. Proof: the check `automations { state: "current" }`.

import { follow, followCommand, forget } from "../lib/automations-follow.mjs";

const say = (en, fr) => ({ en, fr });

export default {
  id: "automations.follow",
  validate: a => Object.keys(a ?? {}).map(k => `unknown argument ${k}`),
  probe: async () => {
    const c = followCommand();
    return c?.cmd ? {} : { error: c?.missing ? `${c.missing} is missing` : "the engine is not on this machine" };
  },
  plan(_a, probe) {
    return {
      summary: "Give Alta's automations their new text",
      title: say("Give Alta's automations their new text", "Donner leur nouveau texte aux automatisations d'Alta"),
      body: say(
        "Alta's own automations take the text and the hours of the version installed. One changed by hand stays as it is, and one turned off by hand stays off. Those Alta paused because the AI of this machine was too slow are on again if the AI has changed. No new command is allowed.",
        "Les automatisations d'Alta prennent le texte et les horaires de la version installée. Une automatisation modifiée à la main ne change pas, et une automatisation éteinte à la main reste éteinte. Celles qu'Alta a mises en pause parce que l'IA de cette machine était trop lente se rallument si l'IA a changé. Aucune nouvelle commande n'est autorisée."),
      command: "alta-bootstrap automations repair",
      writes: [say("the text and the hours of Alta's own automations", "le texte et les horaires des automatisations d'Alta")],
      ...(probe?.error ? { blocked: say(`Not possible: ${probe.error}.`, `Pas possible : ${probe.error}.`) } : {}),
    };
  },
  /** @param {any} _a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(_a, { signal, log } = {}) {
    forget();
    const j = await follow("repair", { signal });
    forget();
    if (j.status === "error") return { ok: false, error: j.error };
    const n = (j.done ?? []).length;
    log?.(n ? `${n} automation(s) updated` : "nothing to update");
    return j.status === "ok" ? { ok: true } : { ok: false, error: j.error ?? "some automations still have an older text" };
  },
};
