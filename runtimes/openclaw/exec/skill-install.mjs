// Executor skill.install: installs one ClawHub skill into OpenClaw. Command seen in `openclaw skills install --help` of
// OpenClaw 2026.12.2:
//
//   probe   openclaw skills list --agent main --json        is it there already?
//   run     openclaw skills install <ref>      ref: @owner/slug only (never git:, skills-sh:, a URL or a folder)
//
// No flag that skips OpenClaw's own install policy is passed: a policy warning stops the install, and the card says
// so. OpenClaw 2026.12.2 has no uninstall command (`openclaw skills --help`: check, info, install, library, list,
// search, update, verify): nothing undoes it from the game. Proof: the `skill { name }` check (the slug). `chart`: the
// chart whose part installs it (the adapter labels the skill with the input's `owner`, lib/owners.mjs).

import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

export const REF = /^@[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9][a-z0-9-]{0,63}$/;
const slug = ref => ref.split("/")[1];

async function installed(name, signal) {
  const r = await ocJson(["skills", "list", "--agent", "main", "--json"], { signal, timeout: 20000 });
  const arr = Array.isArray(r.json) ? r.json : r.json?.skills;
  return r.ok && Array.isArray(arr) ? arr.some(s => (s?.name ?? s?.id) === name) : null;
}

export default {
  id: "skill.install",
  validate(a) {
    return [
      ...Object.keys(a ?? {}).filter(k => k !== "ref" && k !== "chart").map(k => `unknown argument ${k}`),
      ...(a?.chart === undefined || (typeof a.chart === "string" && /^[a-z][a-z0-9-]{1,40}$/.test(a.chart)) ? [] : ["chart: a chart id"]),
      ...(typeof a?.ref === "string" && REF.test(a.ref) ? [] : ["ref must be a ClawHub skill, @owner/slug"]),
    ];
  },
  async probe(a) { return { installed: await installed(slug(a.ref)) }; },
  plan(a, probe) {
    return {
      summary: `Install the skill ${a.ref} from ClawHub`,
      title: say(`Install the skill ${slug(a.ref)}`, `Installer la compétence ${slug(a.ref)}`),
      body: say(
        `OpenClaw downloads ${a.ref} from ClawHub and checks it with its install policy. If the policy warns, nothing is installed.`,
        `OpenClaw télécharge ${a.ref} depuis ClawHub et le vérifie avec sa règle d'installation. Si la règle avertit, rien n'est installé.`),
      command: shown(["skills", "install", a.ref]),
      writes: ["OpenClaw's skills: a new skill folder"],
      reversible: false,
      ...(probe?.installed ? { already: true } : {}),
      undo: { how: "none", text: say("OpenClaw has no command to remove a skill: its folder can be deleted by hand.", "OpenClaw n'a pas de commande pour retirer une compétence : on peut effacer son dossier à la main.") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const r = await oc(["skills", "install", a.ref], { signal, timeout: 5 * 60 * 1000 });
    log?.(r.ok ? "skill installed" : "skill not installed", { skill: slug(a.ref) });
    return r.ok ? { ok: true, skill: slug(a.ref) } : { ok: false, error: why(r, "openclaw skills install failed") };
  },
  async verify(a) { return { ok: (await installed(slug(a.ref))) === true }; },
};
