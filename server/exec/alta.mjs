// What the executors of the Alta install share: where `alta-step` is, the six parts in the player's words, and how an
// engine `need` becomes a field of the card (or another step the game can do), engine/STEPS.md being the contract.
//
//   alta-step <part> plan|apply|check --json [--answers FILE] [--with IDS] [--steps IDS] [--model M] [--channel C]
//             [--embeddings E] [--company]
//
// `plan` and `check` only read; `apply` writes and implies the owner's yes (the game asked it with the plan card).
// Always non-interactive: a question the engine cannot answer comes back as a `need` with a key. The game turns each
// key it knows into a field (`input`, fed back as an argument and then into the answers file) or into the executor
// that does it (`then`: sign in to Claude, connect OpenClaw, install a package), or says in words what only the
// player can do (`human`). An unknown key shows the engine's question as it is.
//
// Not an executor: the engine only loads the files its table names.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { assertSandbox } from "../lib/sandbox.mjs";

const t = (en, fr) => ({ en, fr });
export const PARTS = ["machine", "mind", "memory", "agents", "map", "modules"];
export const REQUIRES = { machine: [], mind: ["machine"], memory: ["machine", "mind"], agents: ["mind", "memory"], map: ["agents"], modules: ["agents"] };
/** Sub-step ids of each part, in their order (engine/STEPS.md §2): progress counts them as the engine reports them. */
export const SUBSTEPS = {
  machine: ["H1", "H2", "H3", "H4", "H5", "H6", "R5", "R6", "S4", "S1", "S2"],
  mind: ["R2", "R3", "R4", "R7", "R8", "R9", "R10", "R11", "R13", "V1"],
  memory: ["R1", "S3", "X", "G1"],
  agents: ["O1", "O2", "O3", "O4", "O6", "M1", "O7", "O8", "1", "2", "3", "4", "5", "6", "7", "8"],
  map: ["S5"],
  modules: ["W", "M2", "M3", "Y1", "Y2"],
};

/**
 * The sub-steps of each phase of a part (the phases are the core's, core/runs/phases.ts ALTA_PART_PHASES, in the same
 * order; tests/run-phases.test.ts keeps the two equal): a sub-step the engine starts (`== step <id>`) or reports
 * moves the run to its phase. Every sub-step of SUBSTEPS is in exactly one phase.
 */
export const PART_PHASES = {
  machine: { settings: ["H1", "H2"], tools: ["H3"], apps: ["H4"], folders: ["H5", "H6"], runtime: ["R5", "R6"], commands: ["S4", "S1", "S2"] },
  mind: { model: ["R2"], claude: ["R3", "R4"], provider: ["R7"], agent: ["R8", "R9"], test: ["R10"], telegram: ["R11"], onepassword: ["R13"], voice: ["V1"] },
  memory: { gbrain: ["R1"], postgres: ["S3"], addon: ["X"], gateway: ["G1"] },
  agents: { owner: ["O1", "O2", "O3", "O4", "O6"], workspace: ["M1"], topics: ["O7", "O8"], agents: ["1", "2", "3", "4", "5", "6", "7", "8"] },
  map: { map: ["S5"] },
  modules: { modules: ["W"], boards: ["M2"], automations: ["M3", "Y1", "Y2"] },
};

/** The phase of a part a sub-step belongs to, or null. */
export function phaseOfStep(part, id) {
  for (const [phase, ids] of Object.entries(PART_PHASES[part] ?? {})) if (ids.includes(id)) return phase;
  return null;
}

/**
 * The sub-step a line of the engine's report names, or null: its start (`== step H3`, engine/STEPS.md §3) or one of
 * its report lines (`OK    H3 packages   …`).
 */
export function stepOfLine(line) {
  const l = String(line ?? "").replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");
  return /^\s*==\s+step\s+([A-Z]?[0-9]{1,2}|[A-Z])\s*$/.exec(l)?.[1]
    ?? /^\s*(?:OK|DIFF|WARN|FAIL|NOTE|SKIP|NEED)\s+([A-Z]?[0-9]{1,2}|[A-Z])\b/.exec(l)?.[1] ?? null;
}

export const PART_WORDS = {
  machine: {
    title: { en: "Prepare the machine", fr: "Prépare la machine" },
    what: {
      en: "the command line tools and apps the system needs, the folders, power settings (never sleep on power), and OpenClaw with its command line",
      fr: "les outils en ligne de commande et les apps dont le système a besoin, les dossiers, l'alimentation (jamais en veille sur secteur), et OpenClaw avec sa ligne de commande",
    },
  },
  mind: {
    title: { en: "Wake the mind", fr: "Réveille l'esprit" },
    what: {
      en: "the model your assistant thinks with (local, Claude or Codex), OpenClaw's main agent and its background service, one test question, and the local voice",
      fr: "le modèle avec lequel ton assistant pense (local, Claude ou Codex), l'agent principal d'OpenClaw et son service en arrière-plan, une question d'essai, et la voix locale",
    },
  },
  memory: {
    title: { en: "Build the memory", fr: "Construis la mémoire" },
    what: {
      en: "Postgres with pgvector on this machine, the brain (gbrain) and its shared server, the embeddings, and the brain plugged into OpenClaw",
      fr: "Postgres avec pgvector sur cette machine, le cerveau (gbrain) et son serveur partagé, les embeddings, et le cerveau branché sur OpenClaw",
    },
  },
  agents: {
    title: { en: "Bring in the agents", fr: "Fais venir les agents" },
    what: {
      en: "your owner settings, your own system folder, the main workspace, then the four agents: operator, reviewer, guardian and architect, with their automations (created turned off)",
      fr: "tes réglages de propriétaire, ton propre dossier système, l'espace de travail principal, puis les quatre agents : opérateur, relecteur, gardien et architecte, avec leurs automatisations (créées éteintes)",
    },
  },
  map: {
    title: { en: "Draw the map", fr: "Dessine la carte" },
    what: { en: "the system map the game reads, refreshed every 15 minutes, and the vital signs", fr: "la carte du système que le jeu lit, rafraîchie toutes les 15 minutes, et les signes vitaux" },
  },
  modules: {
    title: { en: "Add the modules", fr: "Ajoute les modules" },
    what: {
      en: "the modules you chose, the task boards, the modules' automations, and every automation turned on once",
      fr: "les modules choisis, les tableaux de tâches, les automatisations des modules, et chaque automatisation allumée une fois",
    },
  },
};

/**
 * What each part installs, as the card's short list (`items`, core/runs/card.ts): a name and a few words, in English
 * and French, with the sub-steps it covers (engine/STEPS.md §2). The plan's report says which are already in place
 * (`partItems`). `duration` and `size` are rough, for the card's chips.
 */
export const PART_ITEMS = {
  machine: {
    duration: t("5 to 15 min", "5 à 15 min"), size: t("about 1 GB", "environ 1 Go"),
    items: [
      { ids: ["H3"], name: t("Command line tools", "Outils en ligne de commande"), what: t("git, Node, Python and others", "git, Node, Python et d'autres") },
      { ids: ["H4"], name: t("A few apps", "Quelques apps"), what: t("the ones the system uses", "celles que le système utilise") },
      { ids: ["R5", "R6"], name: "OpenClaw", what: t("the app and its command line", "l'app et sa ligne de commande") },
      { ids: ["H2"], name: t("Power settings", "Alimentation"), what: t("never sleeps on power", "jamais en veille sur secteur") },
      { ids: ["H1", "H5", "H6", "S4", "S1", "S2"], name: t("Alta's folders and commands", "Dossiers et commandes d'Alta"), what: t("in your home folder", "dans ton dossier personnel") },
    ],
  },
  mind: {
    duration: t("5 to 15 min", "5 à 15 min"), size: t("about 600 MB", "environ 600 Mo"),
    items: [
      { ids: ["R2"], name: t("Its model", "Son modèle"), what: t("what it thinks with", "ce avec quoi il pense") },
      { ids: ["R3", "R4"], name: "Claude Code", what: t("installed and signed in", "installé et connecté") },
      { ids: ["R7", "R8"], name: t("The main agent", "L'agent principal"), what: t("OpenClaw's, with its model", "celui d'OpenClaw, avec son modèle") },
      { ids: ["R9"], name: t("A background service", "Un service en arrière-plan"), what: t("keeps it running", "le garde allumé") },
      { ids: ["R10"], name: t("A test question", "Une question d'essai"), what: t("checks that it answers", "vérifie qu'il répond") },
      { ids: ["V1"], name: t("Local voice", "Voix locale"), what: t("transcription on this machine", "transcription sur cette machine") },
    ],
  },
  memory: {
    duration: t("5 to 10 min", "5 à 10 min"), size: t("about 400 MB", "environ 400 Mo"),
    items: [
      { ids: ["R1"], name: "gbrain", what: t("the brain's program", "le programme du cerveau") },
      { ids: ["S3"], name: t("Postgres and the brain", "Postgres et le cerveau"), what: t("where memories are kept", "là où vivent les souvenirs") },
      { ids: ["X"], name: t("The data add-on", "Le module de données"), what: t("only if you asked", "seulement si demandé") },
      { ids: ["G1"], name: t("The brain in OpenClaw", "Le cerveau dans OpenClaw"), what: t("your agents can search it", "tes agents peuvent y chercher") },
    ],
  },
  agents: {
    duration: t("1 to 3 min", "1 à 3 min"),
    items: [
      { ids: ["O1", "O2", "O3", "O4", "O6"], name: t("Your owner settings", "Tes réglages"), what: t("name, language, time zone", "nom, langue, fuseau horaire") },
      { ids: ["M1"], name: t("The main workspace", "L'espace de travail principal"), what: t("where your main agent works", "là où ton agent principal travaille") },
      { ids: ["1", "2", "3", "4", "5", "6", "7", "8"], name: t("Four agents", "Quatre agents"), what: t("operator, reviewer, guardian, architect", "opérateur, relecteur, gardien, architecte") },
      { ids: ["O7", "O8"], name: t("Telegram topics", "Sujets Telegram"), what: t("one per agent", "un par agent") },
    ],
  },
  map: {
    duration: t("under a minute", "moins d'une minute"),
    items: [
      { ids: ["S5"], name: t("The system map", "La carte du système"), what: t("refreshed every 15 minutes", "rafraîchie toutes les 15 minutes") },
    ],
  },
  modules: {
    duration: t("1 to 5 min", "1 à 5 min"),
    items: [
      { ids: ["W"], name: t("Your modules", "Tes modules"), what: t("the ones you chose", "ceux que tu as choisis") },
      { ids: ["M2"], name: t("Task boards", "Tableaux de tâches"), what: t("one per team", "un par équipe") },
      { ids: ["M3", "Y1", "Y2"], name: t("The automations", "Les automatisations"), what: t("each turned on once", "chacune allumée une fois") },
    ],
  },
};

/** The sub-step id of a report line's `where` ("R10 openclaw-in" → "R10"). */
const subId = where => String(where ?? "").split(/\s+/)[0];

/**
 * The card's items of a part, from its plan's report lines when there is one: an item whose lines are all OK is
 * `done`; an item the plan only notes (SKIP, NOTE: not chosen, not asked) is left out. Without a plan, the whole list.
 */
export function partItems(part, steps = null) {
  const spec = PART_ITEMS[part];
  if (!spec) return [];
  const out = [];
  for (const it of spec.items) {
    const lines = (steps ?? []).filter(s => it.ids.includes(subId(s.where)));
    if (steps && lines.length && lines.every(s => s.kind === "SKIP" || s.kind === "NOTE")) continue;
    if (!steps && it.ids.includes("X")) continue;
    const done = !!steps && lines.length > 0 && lines.every(s => s.kind === "OK");
    out.push({ name: it.name, what: it.what, ...(done ? { done: true } : {}) });
  }
  return out;
}

/** The answers the engine accepts in its file (alta-bootstrap ANSWER_KEYS), as executor arguments. Never a secret. */
export const ANSWER_ARGS = { slug: "slug", group: "group", company: "company", display_name: "display_name", language: "language", timezone: "timezone", telegram: "telegram", default_model: "default_model" };


/**
 * Engine need key → what the game does with it. `input`: a field of the card, whose value comes back as the argument
 * `arg`; `then`: another executor of the table; `human`: words only. Keys from alta-bootstrap and lib/alta_machine.py.
 */
export const NEEDS = {
  model: { arg: "model", input: { id: "model", kind: "choice", label: t("Where your assistant thinks", "Où ton assistant pense"),
    choices: [{ id: "local", label: t("On this machine (local)", "Sur cette machine (local)") }, { id: "claude", label: t("Claude", "Claude") }, { id: "codex", label: t("ChatGPT (Codex)", "ChatGPT (Codex)") }] } },
  slug: { arg: "slug", input: { id: "slug", kind: "text", max: 32, pattern: "^[a-z][a-z0-9]{0,31}$",
    label: t("A short name for you (lowercase letters and digits, such as your first name)", "Un nom court pour toi (minuscules et chiffres, comme ton prénom)") } },
  group: { arg: "group", input: { id: "group", kind: "text", max: 64, pattern: "^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$", label: t("Name of your system's group", "Nom du groupe de ton système") } },
  company: { arg: "company", input: { id: "company", kind: "boolean", label: t("This is Alta System's own install", "C'est l'installation d'Alta System elle-même") } },
  display_name: { arg: "display_name", input: { id: "display-name", kind: "text", max: 80, label: t("Your name, as shown in documents", "Ton nom, tel qu'il apparaît dans les documents") } },
  language: { arg: "language", input: { id: "language", kind: "text", max: 40, label: t("The language your agents use with you", "La langue que tes agents utilisent avec toi") } },
  timezone: { arg: "timezone", input: { id: "timezone", kind: "text", max: 64, pattern: "^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$", label: t("Your time zone (such as Europe/Paris)", "Ton fuseau horaire (comme Europe/Paris)") } },
  default_model: { arg: "default_model", input: { id: "default-model", kind: "text", max: 120, pattern: "^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$", label: t("Model of your agents (provider/model)", "Modèle de tes agents (fournisseur/modèle)") } },
  telegram: { arg: "telegram", input: { id: "telegram", kind: "text", max: 24, pattern: "^(-100[0-9]{5,20}|skip)$",
    label: t("Your Telegram group id (-100…), or skip", "L'identifiant de ton groupe Telegram (-100…), ou skip"),
    hint: t("A group with topics turned on, where your bot is an admin. Type skip to go on without Telegram.", "Un groupe avec les sujets activés, où ton bot est admin. Tape skip pour continuer sans Telegram.") } },
  claude_signin: { then: { do: "llm.signin", args: { mind: "claude" } }, text: t("Sign in to Claude first.", "Connecte-toi d'abord à Claude.") },
  // The runtime must think with the mind the owner signed in to: the bound runtime's `bind` (alta-runtime §3).
  openclaw_onboard: { then: { do: "runtime.bind", args: { kind: "mind", provider: "claude" } }, text: t("Connect its mind first.", "Branche d'abord son esprit.") },
  ollama: { then: { do: "pkg.install", args: { pkg: "ollama" } }, text: t("Install Ollama first.", "Installe d'abord Ollama.") },
  // Secrets: a `secret` field of the card; the value goes with the agreement, then to the engine on its standard input.
  telegram_bot_token: { arg: "telegram_token", secret: true, input: { id: "telegram-token", kind: "secret",
    label: t("Your Telegram bot token (from BotFather)", "Le jeton de ton bot Telegram (donné par BotFather)"),
    hint: t("Used once to create your agents' topics, then forgotten. Or go on without Telegram topics (channel: none).", "Utilisé une fois pour créer les sujets de tes agents, puis oublié. Ou continue sans sujets Telegram (canal : aucun).") } },
  gitlab_login: { human: "external", text: t("Hosting your system online needs your GitLab sign-in: this install keeps everything on this machine for now.", "Héberger ton système en ligne demande ta connexion GitLab : cette installation garde tout sur cette machine pour l'instant.") },
  group_created: { human: "external", text: t("Create the group on GitLab in your browser, then try again.", "Crée le groupe sur GitLab dans ton navigateur, puis réessaie.") },
  embeddings_key: { arg: "embeddings_key", secret: true, input: { id: "embeddings-key", kind: "secret",
    label: t("Your OpenAI (or Voyage) key for the cloud embeddings", "Ta clé OpenAI (ou Voyage) pour les embeddings dans le cloud"),
    hint: t("Kept in the brain's own key file on this machine (only you can read it). Or pick local embeddings (Ollama): nothing leaves this machine.", "Gardée dans le fichier de clés du cerveau sur cette machine (toi seul peux le lire). Ou choisis les embeddings locaux (Ollama) : rien ne quitte cette machine.") } },
  docker: { human: "approve", text: t("Docker Desktop must be installed and running (only for the optional data add-on).", "Docker Desktop doit être installé et lancé (seulement pour le module de données optionnel).") },
  postgres: { retry: true, text: t("Postgres could not be installed yet: try again in a moment.", "Postgres n'a pas encore pu être installé : réessaie dans un instant.") },
  gbrain_postgres: { retry: true, text: t("The brain is not on Postgres yet: try again once the memory part is done.", "Le cerveau n'est pas encore sur Postgres : réessaie une fois la partie mémoire faite.") },
  gbrain_doctor: { retry: true, text: t("The brain's health check found something to fix: try again after it.", "Le bilan du cerveau a trouvé quelque chose à réparer : réessaie après.") },
  gbrain_repo: { retry: true, text: t("The brain has no folder to follow yet: try again in a moment.", "Le cerveau n'a pas encore de dossier à suivre : réessaie dans un instant.") },
  wait_lock: { retry: true, text: t("Another install is running: wait for it to end, then try again.", "Une autre installation tourne : attends qu'elle finisse, puis réessaie.") },
  confirm_apply: { retry: true, text: t("The card asks your agreement first.", "La carte demande d'abord ton accord.") },
};

/** One engine need in the game's terms: never more than its key, the field or action, and the engine's question. */
export function mapNeed(n, { model } = {}) {
  const key = String(n?.key ?? "");
  const question = String(n?.question ?? "").slice(0, 300);
  const known = NEEDS[key];
  if (!known) return { key, question, known: false };
  const out = { key, question, known: true };
  if (known.input) Object.assign(out, { arg: known.arg, input: known.input, ...(known.secret ? { secret: true } : {}) });
  if (known.then) out.then = key === "openclaw_onboard" && model === "codex" ? { do: "runtime.bind", args: { kind: "mind", provider: "codex" } } : known.then;
  if (known.human) out.human = known.human;
  if (known.retry) out.retry = true;
  if (known.text) out.text = known.text;
  return out;
}

/** Full path of the `alta-step` to run, and the program that runs it: { cmd, pre } or null. */
export function altaStep() {
  // 1. On PATH or in ~/.local/bin (and the fake one in the tests).
  const onPath = bin("alta-step");
  if (onPath.includes("/")) return { cmd: onPath, pre: [], script: onPath };
  // 2. The engine shipped with the game (run from a checkout of Alta OS, as engine/install-alta-os.sh does), then the
  //    clone install-alta-os.sh makes elsewhere. It needs Python 3.11 or later: never the system's /usr/bin/python3.
  for (const root of [ROOT, join(HOME, "alta_system", "alta-os")]) {
    const script = join(root, "engine", "scripts", "install", "alta-step");
    if (!existsSync(script)) continue;
    assertSandbox({ home: HOME, programs: [script] });
    const py = bin("python3.13");
    if (py.includes("/")) return { cmd: py, pre: [script], script };
    return { cmd: null, pre: [script], script, missing: "python3.13" };
  }
  return null;
}

/** The engine's base script (engine/install-alta-os.sh) shipped with the game, or null. */
export function baseScript() {
  const p = join(ROOT, "engine", "install-alta-os.sh");
  return existsSync(p) ? p : null;
}

/** Status words of alta.step/1 in the player's words. */
export const STATUS_WORDS = {
  ok: t("Nothing to do: it is already in place.", "Rien à faire : c'est déjà en place."),
  diff: t("Here is what will be done.", "Voici ce qui sera fait."),
  drift: t("Something differs from what was installed.", "Quelque chose diffère de ce qui a été installé."),
  need: t("A few answers are missing.", "Il manque quelques réponses."),
  blocked: t("Another part must be done first.", "Une autre partie doit être faite avant."),
  unsupported: t("This part does not run on this system yet.", "Cette partie ne tourne pas encore sur ce système."),
  fail: t("A step failed.", "Une étape a échoué."),
  busy: t("Another install is running: wait for it to end.", "Une autre installation tourne : attends qu'elle finisse."),
  usage: t("The install did not understand the request.", "L'installation n'a pas compris la demande."),
  engine: t("The install engine did not answer.", "Le moteur d'installation n'a pas répondu."),
};
