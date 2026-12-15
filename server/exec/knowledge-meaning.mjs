// Executor knowledge.meaning { space, state: on | off, provider? } (docs/standards/alta-knowledge-0.1.md §4): the owner
// turns the search by meaning of one space on or off.
//
//   on   alta-knowledge-meaning on <space> <provider>: the space's own database, knowledge_<8 hex of sha256(space)>,
//        with the extension vector, in the Postgres the owner's need `database` is bound to, and the provider kept in
//        it; then every document of the space is queued and indexed behind (server/knowledge/meaning.mjs). A cloud
//        provider (openai, voyage) receives the texts of the space's documents and of each search: the card says so.
//   off  alta-knowledge-meaning off <space>: that database dropped; the search is by words again. The documents stay.
//
// Constant argv; no secret passes here (a cloud provider's key is read by the command from where alta-memory-key keeps
// it). Blocked when the space is not one of the machine's, the command is not installed, the owner's Postgres does not
// let Alta in (alta-database status), or the provider is not ready: Ollama without its embeddings model, a cloud
// provider without its key (alta-memory-key status). Nothing to undo: turning it off is the other state.

import { bin } from "../lib/bins.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { openSpace, readMeaning } from "../knowledge/store.mjs";
import { PROGRAM, turnedOff, turnedOn } from "../knowledge/meaning.mjs";
import embeddings from "../checks/embeddings.mjs";
import { runProgram } from "./proc.mjs";

const say = (en, fr) => ({ en, fr });
export const PROVIDERS = ["ollama", "openai", "voyage"];
const NAMES = { ollama: say("Ollama, on this machine", "Ollama, sur cette machine"), openai: say("OpenAI, online", "OpenAI, en ligne"), voyage: say("Voyage AI, online", "Voyage AI, en ligne") };
const ONLINE = { openai: "OpenAI", voyage: "Voyage AI" };

/** The constant argv of the command. */
export const meaningArgv = a => (a.state === "on" ? ["on", a.space, a.provider] : ["off", a.space]);

async function ready(a) {
  if (!listSpaces().some(s => s.id === a.space)) return { why: say(`no space ${a.space} on this machine`, `aucun espace ${a.space} sur cette machine`) };
  const p = bin(PROGRAM);
  if (!p.includes("/")) return { why: say(`the ${PROGRAM} command is not installed`, `la commande ${PROGRAM} n'est pas installée`) };
  const now = readMeaning(openSpace(a.space));
  if (a.state === "off") return { program: p, already: !now };
  if (now?.provider === a.provider) return { program: p, already: true };
  const db = bin("alta-database");
  if (!db.includes("/") || (await runProgram(db, ["status"], { timeoutMs: 15000, noStdin: true })).code !== 0)
    return { program: p, why: say("the database of this machine does not let Alta in (Postgres with vector, set up with the memory)", "la base de données de cette machine ne laisse pas entrer Alta (Postgres avec vector, installé avec la mémoire)") };
  if (a.provider === "ollama") {
    const c = await embeddings({ provider: "ollama" }, {});
    if (c.status !== "pass") return { program: p, why: say(`Ollama is not ready: ${c.detail}`, `Ollama n'est pas prêt : ${c.detail}`) };
  } else {
    const k = bin("alta-memory-key");
    if (!k.includes("/") || (await runProgram(k, ["status", a.provider], { timeoutMs: 10000, noStdin: true })).code !== 0)
      return { program: p, why: say(`no ${ONLINE[a.provider]} key is set: it is added with the memory's embeddings`, `aucune clé ${ONLINE[a.provider]} n'est enregistrée : elle s'ajoute avec les embeddings de la mémoire`) };
  }
  return { program: p };
}

export default {
  id: "knowledge.meaning",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["space", "state", "provider"].includes(k)).map(k => `unknown argument ${k}`);
    if (typeof a?.space !== "string" || !/^[a-z][a-z0-9-]{1,31}$/.test(a.space)) p.push("space: a space id");
    if (!["on", "off"].includes(a?.state)) p.push("state: on or off");
    if (a?.state === "on" && !PROVIDERS.includes(a?.provider)) p.push(`provider: ${PROVIDERS.join(", ")} (with state on)`);
    if (a?.state === "off" && a?.provider !== undefined) p.push("provider: only with state on");
    return p;
  },
  probe: ready,
  plan(a, pr) {
    const s = a.space;
    /** @type {import("./proc.mjs").PlanCard} */
    const card = a.state === "on"
      ? {
        summary: `Turn on the search by meaning in ${s}, with ${a.provider}`,
        title: say(`Search by meaning in ${s}`, `Recherche par le sens dans ${s}`),
        body: say(
          `A search then also finds the documents of ${s} that say the same thing in other words. A database of its own is added to the machine's Postgres; every document is cut into paragraphs and each paragraph becomes a vector, made by ${NAMES[a.provider].en}. The vectors are kept, never the texts. Turning it off drops that database.`,
          `Une recherche trouve alors aussi les documents de ${s} qui disent la même chose avec d'autres mots. Une base de données propre est ajoutée au Postgres de la machine ; chaque document est découpé en paragraphes et chaque paragraphe devient un vecteur, fait par ${NAMES[a.provider].fr}. Les vecteurs sont gardés, jamais les textes. La désactiver supprime cette base.`),
        ...(ONLINE[a.provider] ? { notice: say(
          `The texts of the documents of ${s}, and the words of each search, are sent to ${ONLINE[a.provider]} online, paid by its key's account.`,
          `Les textes des documents de ${s}, et les mots de chaque recherche, sont envoyés à ${ONLINE[a.provider]} en ligne, payés par le compte de sa clé.`) } : {}),
        cta: say("Turn it on", "L'activer"),
        command: `${PROGRAM} ${meaningArgv(a).join(" ")}`,
        items: [{ name: say("Provider", "Fournisseur"), what: NAMES[a.provider] }],
        writes: [
          say(`the database ${s}'s search by meaning in the machine's Postgres (vectors and document ids only)`, `la base de la recherche par le sens de ${s} dans le Postgres de la machine (vecteurs et identifiants de documents seulement)`),
        ],
        ...(pr?.already ? { already: say(`The search by meaning of ${s} is on with this provider.`, `La recherche par le sens de ${s} est active avec ce fournisseur.`) } : {}),
      }
      : {
        summary: `Turn off the search by meaning in ${s}`,
        title: say(`Search by words only in ${s}`, `Recherche par les mots seulement dans ${s}`),
        body: say(
          `The database of the search by meaning of ${s} is dropped: its vectors are gone. The documents stay as they are, and a search finds them by their words.`,
          `La base de la recherche par le sens de ${s} est supprimée : ses vecteurs disparaissent. Les documents restent tels quels, et une recherche les trouve par leurs mots.`),
        cta: say("Turn it off", "La désactiver"),
        command: `${PROGRAM} ${meaningArgv(a).join(" ")}`,
        writes: [say(`the database of ${s}'s search by meaning, dropped`, `la base de la recherche par le sens de ${s}, supprimée`)],
        ...(pr?.already ? { already: say(`The search of ${s} is by words only.`, `La recherche de ${s} se fait déjà par les mots seulement.`) } : {}),
      };
    if (pr?.why) card.blocked = say(`Not possible: ${pr.why.en}.`, `Pas possible : ${pr.why.fr}.`);
    return card;
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    const pr = await ready(a);
    if (pr.why) return { ok: false, error: pr.why.en, message: pr.why };
    const store = openSpace(a.space);
    if (pr.already) return { ok: true, result: { state: a.state, ...(a.state === "on" ? { provider: a.provider } : {}) } };
    const r = await runProgram(pr.program, meaningArgv(a), { signal, timeoutMs: 120000, noStdin: true });
    if (r.code !== 0) return { ok: false, error: r.stderrTail.at(-1) ?? `${PROGRAM} ended with ${r.code}` };
    if (a.state === "on") { turnedOn(store, a.provider); log?.(`search by meaning on in ${a.space}`); }
    else { turnedOff(store); log?.(`search by meaning off in ${a.space}`); }
    return { ok: true, result: { state: a.state, ...(a.state === "on" ? { provider: a.provider } : {}) } };
  },
};

