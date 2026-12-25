// Executor flow.secret { name, label, space?, key }: keeps a secret a flow of this machine needs (alta-flow-0.1 §7, a service's
// `secret`): a password, a token, a key. The owner types it in the card; it is written in the flows' own secrets file
// (`<flows home>/secrets.env`, or `<flows home>/spaces/<space>/secrets.env` for a space other than default, mode 600), the place a script step's one secret is read from. The value never goes in an
// argument, a log, a result or an answer; no program is started. Proof: `flow-secret`.

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { core } from "../lib/core.mjs";
import { secretKept, secretsFile, secretsPlace } from "../flows/doers.mjs";
import { isSpace } from "../flows/store.mjs";
import { argsProblems } from "./args.mjs";

const { engineSecret } = await core("flows/flow.ts");
const t = (en, fr) => ({ en, fr });
const lineOf = name => new RegExp(`^\\s*${name}\\s*=`);

/** The secrets file with the line of `name` replaced (or added), the others left as they are, mode 600. */
function keep(name, value, space) {
  const file = secretsFile(space);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const lines = existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(l => !lineOf(name).test(l)) : [];
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, [...lines, `${name}="${value}"`, ""].join("\n"), { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, file);
}

export default {
  id: "flow.secret",
  validate(a) { return [...argsProblems("flow.secret", a), ...(typeof a?.name === "string" && engineSecret(a.name) ? [`name: ${a.name} is a variable of the engine itself`] : []),
    // Never written in the file of `default` in silence.
    ...(a?.space !== undefined && !isSpace(a.space) ? ["space: not a space id"] : [])]; },
  async probe(a) { return { set: secretKept(a.name, a.space) }; },
  plan(a, probe) {
    const card = {
      summary: `Keep the secret ${a.name} for the flows`,
      title: t(`Give the password or key: ${a.label}`, `Donner le mot de passe ou la clé : ${a.label}`),
      body: t(`What is typed here is kept on this machine, in the flows' own secrets file (${secretsPlace(a.space)}), readable by its owner only. Only the script of a flow that names ${a.name} receives it: never an agent, a log or a page.`,
        `Ce qui est tapé ici est gardé sur cette machine, dans le fichier de secrets des flows (${secretsPlace(a.space)}), lisible par son propriétaire seulement. Seul le script d'un flow qui nomme ${a.name} le reçoit : jamais un agent, un journal ou une page.`),
      items: [{ name: a.label, what: t("the password or key, kept on this machine", "le mot de passe ou la clé, gardé sur cette machine") }],
      writes: [`${secretsPlace(a.space)} (the line ${a.name}, mode 600)`],
      reversible: true,
      fill: ["key"],
      undo: { how: "command", command: `remove the line ${a.name} from ${secretsPlace(a.space)}`, text: t(`The line ${a.name} is removed from ${secretsPlace(a.space)}.`, `La ligne ${a.name} se retire de ${secretsPlace(a.space)}.`) },
    };
    if (probe?.set) card.already = t("Already given: another one takes its place, for every flow of this space that uses it.", "Déjà donné : un autre prend sa place, pour tous les flows de cet espace qui s'en servent.");
    return card;
  },
  /** @param {any} a @param {any} ctx */
  async run(a, { secret, log } = {}) {
    const typed = typeof secret === "function" ? secret("key") : null;
    if (!typed?.length) return { ok: false, error: "nothing was typed" };
    try {
      const value = typed.toString("utf8").trim();
      if (!value || /[\r\n\0]/.test(value)) return { ok: false, error: "a password or key is one line" };
      keep(a.name, value, a.space);
      log?.(`${a.name} is kept`);
      return { ok: true };
    } catch (e) { return { ok: false, error: `the secrets file could not be written (${e?.code ?? "error"})` }; } finally { typed.fill(0); }
  },
};
