// Repair instructions.restore (docs/standards/alta-chart-extensions-0.2.md §13, RFC 0046): the engine's rules put back in the main
// agent's instructions file, through the engine's own command (`alta-instructions repair --json`,
// server/lib/instructions.mjs), the same plan as the install's step M1:
//
//   - the file absent: made from the runtime's own starter template, then every block;
//   - a block missing: appended at the end; a block that differs from its template: written again in its place;
//   - before a file that exists is written, its previous text is copied to the archive of the day (mode 600);
//   - text outside the markers, an older hand-written section and broken markers are never touched: a person decides.
//
// Nothing to undo (the copy is the way back). Proof: the check `instructions {}`.

import { instructions, instructionsCommand, notOk } from "../lib/instructions.mjs";

const say = (en, fr) => ({ en, fr });

export default {
  id: "instructions.restore",
  validate(a) {
    return Object.keys(a ?? {}).map(k => `unknown argument ${k}`);
  },
  probe: async () => {
    const c = instructionsCommand();
    return c?.cmd ? {} : { error: c?.missing ? `${c.missing} is missing` : "the engine is not on this machine" };
  },
  plan(_a, probe) {
    return {
      summary: "Put Alta's rules back in the main agent's instructions",
      title: say("Put Alta's rules back in the agent's instructions", "Remettre les règles d'Alta dans les consignes de l'agent"),
      body: say(
        "The blocks of Alta's rules that are missing or damaged in the main agent's AGENTS.md are written again from the engine's templates. The rest of the file stays as it is, and its previous text is copied first.",
        "Les blocs de règles d'Alta qui manquent ou sont abîmés dans le fichier AGENTS.md de l'agent principal sont réécrits depuis les modèles du moteur. Le reste du fichier ne change pas, et son texte d'avant est d'abord copié."),
      command: "alta-instructions repair",
      writes: [say("the main agent's AGENTS.md, between Alta's markers", "le fichier AGENTS.md de l'agent principal, entre les balises d'Alta")],
      ...(probe?.error ? { blocked: say(`Not possible: ${probe.error}.`, `Pas possible : ${probe.error}.`) } : {}),
    };
  },
  /** @param {any} _a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(_a, { signal, log } = {}) {
    const j = await instructions("repair", { signal });
    if (j.status === "error") return { ok: false, error: j.error };
    const done = (j.done ?? []).filter(d => d?.action === "append" || d?.action === "replace").map(d => `${String(d.module).slice(0, 40)} ${d.action === "append" ? "added" : "written again"}`);
    log?.(done.length || j.created ? `rules put back: ${[...(j.created ? ["AGENTS.md created"] : []), ...done].join(", ")}${j.backup ? " (previous text copied)" : ""}` : "nothing to put back");
    if (j.status === "ok") return { ok: true };
    return { ok: false, error: `left for a person: ${notOk(j).join(", ")}` };
  },
};
