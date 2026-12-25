// Executor database.create { name, database, feature? } (docs/standards/alta-chart-extensions-0.2.md §4a, RFC 0015): the chart's
// own database, in the Postgres the owner's need `database` is bound to. What the memory part does for `gbrain`, an
// author's chart does for its own data.
//
//   alta-database create <name> [--feature vector]
//
// `database` is the word of the provider the need is bound to (`need:database`: own or existing); the Engine command
// knows the address and how Alta gets in (never a password here: it is read by that command, from the owner's
// keychain). A second run keeps what is there. Nothing to undo: a database is never dropped by an undo.
// Proof: the check `database { provider: need:database, name, feature? }`.

import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { runProgram } from "./proc.mjs";

const Q = await core("steps/checks.ts");
const WORDS = ["own", "existing"];
/** Names no chart creates: the server's own, the template Alta keeps, and the two the engine and the flows engine own. */
export const RESERVED = ["postgres", "template0", "template1", "alta_template", "gbrain", "inngest"];
const say = (en, fr) => ({ en, fr });
const WHERE = {
  own: say("Alta's own Postgres", "le Postgres d'Alta"),
  existing: say("the Postgres already on this machine", "le Postgres déjà sur cette machine"),
};

/** The constant argv of one creation. */
export const createArgv = a => ["create", a.name, ...(a.feature ? ["--feature", a.feature] : [])];

async function probe(a) {
  const p = bin("alta-database");
  if (!p.includes("/")) return { error: say("the alta-database command is not installed", "la commande alta-database n'est pas installée") };
  const r = await runProgram(p, ["check", a.database, "--name", a.name, ...(a.feature ? ["--feature", a.feature] : [])], { timeoutMs: 15000 });
  if (r.code === 0) return { program: p, already: true };
  const word = String(r.stdout ?? "").trim().split("\n").at(-1) ?? "";
  if (word === "no-database" || word === "no-feature") return { program: p };
  const why = {
    "other-provider": say("the database of this machine is another one than the one chosen", "la base de données de cette machine n'est pas celle choisie"),
    "no-answer": say("Postgres does not answer", "Postgres ne répond pas"),
    "no-access": say("Postgres does not let Alta in", "Postgres ne laisse pas entrer Alta"),
    "not-loopback": say("Alta's Postgres listens beyond this machine", "le Postgres d'Alta écoute au-delà de cette machine"),
  }[word] ?? say("this machine has no database yet", "cette machine n'a pas encore de base de données");
  return { program: p, error: why };
}

export default {
  id: "database.create",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["name", "database", "feature"].includes(k)).map(k => `unknown argument ${k}`);
    if (typeof a?.name !== "string" || !Q.DATABASE_NAME.test(a.name)) p.push("name: a database name (a lowercase letter, then letters, digits or _; 31 at most)");
    else if (RESERVED.includes(a.name)) p.push(`name: ${a.name} is not a chart's to create`);
    if (!WORDS.includes(a?.database)) p.push("database: own or existing (need:database)");
    if (a?.feature !== undefined && !Q.DATABASE_FEATURES.includes(a.feature)) p.push(`feature: ${Q.DATABASE_FEATURES.join(", ")}`);
    return p;
  },
  probe,
  plan(a, pr) {
    const w = WHERE[a.database] ?? WHERE.own;
    const ext = a.feature ? say(` with the extension ${a.feature}`, ` avec l'extension ${a.feature}`) : say("", "");
    return {
      summary: `Create the database ${a.name}`,
      title: say(`Create the database ${a.name}`, `Créer la base de données ${a.name}`),
      body: say(
        `A database named ${a.name}${ext.en} is added to ${w.en}. Nothing else of it changes, and an undo never drops a database.`,
        `Une base de données nommée ${a.name}${ext.fr} est ajoutée dans ${w.fr}. Rien d'autre n'y change, et une annulation ne supprime jamais une base de données.`),
      command: ["alta-database", ...createArgv(a)].join(" "),
      writes: [say(`the database ${a.name} in ${w.en}`, `la base de données ${a.name} dans ${w.fr}`)],
      ...(pr?.already ? { already: say(`The database ${a.name} is there.`, `La base de données ${a.name} est là.`) } : {}),
      ...(pr?.error ? { blocked: say(`Not possible: ${pr.error.en}.`, `Pas possible : ${pr.error.fr}.`) } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    const pr = await probe(a);
    if (pr.error) return { ok: false, error: pr.error.en };
    if (pr.already) return { ok: true };
    const r = await runProgram(pr.program, createArgv(a), { signal, timeoutMs: 120000 });
    log?.(r.code === 0 ? `database ${a.name} created` : `database ${a.name} not created`);
    return r.code === 0 ? { ok: true } : { ok: false, error: r.stderrTail.at(-1) ?? `alta-database ended with ${r.code}` };
  },
};
