// What the executors of the Alta install share: where `alta-step` is, the eight parts in the player's words, and how an
// engine `need` becomes a field of the card (or another step Alta can do), engine/STEPS.md being the contract.
//
//   alta-step <part> plan|apply|check --json [--answers FILE] [--with IDS] [--steps IDS] [--model M] [--channel C]
//             [--embeddings E] [--company]
//
// `plan` and `check` only read; `apply` writes and implies the owner's yes (Alta asked it with the plan card).
// Always non-interactive: a question the engine cannot answer comes back as a `need` with a key. Alta turns each
// key it knows into a field (`input`, fed back as an argument and then into the answers file) or into the executor
// that does it (`then`: sign in to Claude, connect OpenClaw, install a package), or says in words what only the
// player can do (`human`). An unknown key shows the engine's question as it is.
//
// Not an executor: the engine only loads the files its table names.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { assertSandbox } from "../lib/sandbox.mjs";
import { engineRoot, engineRoots, insideApp } from "../lib/alta-os.mjs";

const t = (en, fr) => ({ en, fr });
export const PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"];
/** Sub-step ids of each part, in their order (engine/STEPS.md §2): progress counts them as the engine reports them. */
export const SUBSTEPS = {
  machine: ["H1", "H2", "H5", "H6", "R6", "S4", "S1", "S2"],
  mind: ["R2", "R3", "R4", "R7", "R8", "R9", "R10", "R11", "R13"],
  tools: ["H3", "H4", "R5"],
  memory: ["R1", "S3", "X", "G1"],
  agents: ["O1", "O2", "O3", "O4", "O6", "M1", "O7", "O8", "1", "2", "3", "4", "5", "6", "7", "8"],
  map: ["S5"],
  modules: ["W", "M2", "M3", "Y1", "Y2"],
  upkeep: ["S6", "S7"],
};

/**
 * The sub-steps of each phase of a part (the phases are the core's, core/runs/phases.ts ALTA_PART_PHASES, in the same
 * order; tests/run-phases.test.ts keeps the two equal): a sub-step the engine starts (`== step <id>`) or reports
 * moves the run to its phase. Every sub-step of SUBSTEPS is in exactly one phase; a phase without one is named by the
 * lines a sub-step prints (`phaseOfLine`).
 */
export const PART_PHASES = {
  machine: { settings: ["H1", "H2"], folders: ["H5", "H6"], runtime: ["R6"], commands: ["S4", "S1", "S2"] },
  mind: { model: ["R2"], claude: ["R3", "R4"], provider: ["R7"], download: [], agent: ["R8", "R9"], test: ["R10"], answer: [], speed: [], telegram: ["R11"], onepassword: ["R13"] },
  tools: { packages: ["H3"], apps: ["H4"], app: ["R5"] },
  memory: { gbrain: ["R1"], postgres: ["S3"], addon: ["X"], gateway: ["G1"] },
  agents: { owner: ["O1", "O2", "O3", "O4", "O6"], workspace: ["M1"], topics: ["O7", "O8"], agents: ["1", "2", "3", "4", "5", "6", "7", "8"] },
  map: { map: ["S5"] },
  modules: { modules: ["W"], boards: ["M2"], automations: ["M3", "Y1", "Y2"] },
  upkeep: { model: ["S6"], autopilot: ["S7"] },
};

/** The phase of a part a sub-step belongs to, or null. */
export function phaseOfStep(part, id) {
  for (const [phase, ids] of Object.entries(PART_PHASES[part] ?? {})) if (ids.includes(id)) return phase;
  return null;
}

/**
 * The phases of the mind a line that is no report names: the wait for its local model (or how much of it is
 * downloaded), then the first answer of that model and the measure of its speed, both long on a slow machine.
 */
/** @type {[string, RegExp][]} */
const LINE_PHASES = [
  ["download", /^\s*(waiting for \S+ to finish downloading|downloading the local model )/],
  ["answer", /^\s*asking the local model a test question/],
  ["speed", /^\s*measuring how fast this computer reads/],
];
export function phaseOfLine(part, line) {
  return part === "mind" ? LINE_PHASES.find(([, re]) => re.test(String(line ?? "")))?.[0] ?? null : null;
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
    title: { en: "Prepare the machine", fr: "Préparer la machine" },
    what: {
      en: "the folders, power settings (never sleep on power), and OpenClaw with its command line",
      fr: "les dossiers, l'alimentation (jamais en veille sur secteur), et OpenClaw avec sa ligne de commande",
    },
  },
  mind: {
    title: { en: "Wake the mind", fr: "Réveiller l'esprit" },
    what: {
      en: "the model the assistant thinks with (local, Claude or Codex), OpenClaw's main agent and its background service, one test question, and the local voice",
      fr: "le modèle avec lequel l'assistant pense (local, Claude ou Codex), l'agent principal d'OpenClaw et son service en arrière-plan, une question d'essai, et la voix locale",
    },
  },
  tools: {
    title: { en: "Add the tools", fr: "Ajouter les outils" },
    what: {
      en: "the command line tools the memory, the agents and the modules use, and the chosen apps",
      fr: "les outils en ligne de commande dont se servent la mémoire, les agents et les modules, et les apps choisies",
    },
  },
  memory: {
    title: { en: "Build the memory", fr: "Construire la mémoire" },
    what: {
      en: "Postgres with pgvector on this machine, the brain (gbrain) and its shared server, the embeddings, and the brain plugged into the agent",
      fr: "Postgres avec pgvector sur cette machine, le cerveau (gbrain) et son serveur partagé, les embeddings, et le cerveau branché sur l'agent",
    },
  },
  agents: {
    title: { en: "Bring in the agents", fr: "Faire venir les agents" },
    what: {
      en: "the owner's settings, the owner's own system folder, the main workspace, then the four agents: operator, reviewer, guardian and architect, with their automations (created turned off)",
      fr: "les réglages du propriétaire, son propre dossier système, l'espace de travail principal, puis les quatre agents : opérateur, relecteur, gardien et architecte, avec leurs automatisations (créées éteintes)",
    },
  },
  map: {
    title: { en: "Draw the map", fr: "Dessiner la carte" },
    what: { en: "the system map Alta reads, refreshed every 15 minutes, and the vital signs", fr: "la carte du système qu'Alta lit, rafraîchie toutes les 15 minutes, et les signes vitaux" },
  },
  modules: {
    title: { en: "Add the modules", fr: "Ajouter les modules" },
    what: {
      en: "the chosen modules, the task boards, the modules' automations, and every automation turned on once",
      fr: "les modules choisis, les tableaux de tâches, les automatisations des modules, et chaque automatisation allumée une fois",
    },
  },
  upkeep: {
    title: { en: "Keep the memory in order", fr: "Entretenir la mémoire" },
    what: {
      en: "the model the memory sorts and links its notes with on this machine (none when the memory works online), and the background service that does it",
      fr: "le modèle avec lequel la mémoire trie et relie ses notes sur cette machine (aucun quand la mémoire travaille en ligne), et le service en arrière-plan qui le fait",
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
    duration: t("1 to 5 min", "1 à 5 min"), size: t("about 500 MB", "environ 500 Mo"),
    items: [
      { only: "openclaw", ids: ["R6"], name: "OpenClaw", what: t("the program of the agents", "le programme des agents") },
      { ids: ["H2"], name: t("Power settings", "Alimentation"), what: t("never sleeps on power", "jamais en veille sur secteur") },
      { ids: ["H1", "H5", "H6", "S4", "S1", "S2"], name: t("Alta's folders and commands", "Dossiers et commandes d'Alta"), what: t("in the home folder", "dans le dossier personnel") },
    ],
  },
  mind: {
    duration: t("5 to 15 min", "5 à 15 min"), size: t("about 600 MB", "environ 600 Mo"),
    items: [
      { ids: ["R2"], name: t("The AI of the agent", "L'IA de l'agent"), what: t("Claude, ChatGPT or a model on this machine", "Claude, ChatGPT ou un modèle sur cette machine") },
      { ids: ["R3", "R4"], name: "Claude Code", what: t("installed and signed in", "installé et connecté") },
      { only: "openclaw", ids: ["R7", "R8"], name: t("The main agent", "L'agent principal"), what: t("OpenClaw's, with its model", "celui d'OpenClaw, avec son modèle") },
      { only: "openclaw", ids: ["R9"], name: t("A background service", "Un service en arrière-plan"), what: t("keeps it running", "le garde allumé") },
      { only: "openclaw", ids: ["R10"], name: t("A test question", "Une question d'essai"), what: t("checks that it answers", "vérifie qu'il répond") },
    ],
  },
  tools: {
    duration: t("3 to 10 min", "3 à 10 min"), size: t("about 1 GB", "environ 1 Go"),
    items: [
      { ids: ["H3"], name: t("Command line tools", "Outils en ligne de commande"), what: t("gh, uv, jq, ripgrep, Ollama, ffmpeg, whisper.cpp, restic", "gh, uv, jq, ripgrep, Ollama, ffmpeg, whisper.cpp, restic") },
      { ids: ["H4"], name: "Google Chrome, Obsidian, Tailscale", what: t("the web, notes, remote access", "le web, les notes, l'accès à distance") },
      { only: "openclaw", ids: ["R5"], name: t("The OpenClaw app", "L'app OpenClaw"), what: t("a window on the same agent", "une fenêtre sur le même agent") },
    ],
  },
  memory: {
    duration: t("5 to 10 min", "5 à 10 min"), size: t("about 400 MB", "environ 400 Mo"),
    items: [
      { ids: ["R1"], name: "gbrain", what: t("the brain's program", "le programme du cerveau") },
      { ids: ["S3"], name: t("Postgres and the brain", "Postgres et le cerveau"), what: t("where memories are kept", "là où vivent les souvenirs") },
      { ids: ["X"], name: t("The data add-on", "Le module de données"), what: t("only if asked", "seulement si demandé") },
      { ids: ["G1"], name: t("The brain in the agent", "Le cerveau dans l'agent"), what: t("it can search there", "il peut y chercher") },
    ],
  },
  agents: {
    duration: t("1 to 3 min", "1 à 3 min"),
    items: [
      { ids: ["O1", "O2", "O3", "O4", "O6"], name: t("The owner's settings", "Les réglages du propriétaire"), what: t("name, language, time zone", "nom, langue, fuseau horaire") },
      { ids: ["M1"], name: t("The main workspace", "L'espace de travail principal"), what: t("where the main agent works", "là où l'agent principal travaille") },
      { only: "openclaw", ids: ["1", "2", "3", "5", "6", "7", "8"], name: t("Four agents", "Quatre agents"), what: t("operator, reviewer, guardian, architect", "opérateur, relecteur, gardien, architecte") },
      { only: "openclaw", ids: ["4"], name: t("The commands they may run", "Les commandes permises"), what: t("each agent runs these ones, and no other", "chaque agent lance celles-là, et aucune autre") },
      { only: "openclaw", ids: ["O7", "O8"], name: t("Telegram topics", "Sujets Telegram"), what: t("one per agent", "un par agent") },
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
      { ids: ["W"], name: t("Skills for the agents", "Compétences des agents"), what: t("the modules of this setup", "les modules de cette installation") },
      { ids: ["M2"], name: t("Task boards", "Tableaux de tâches"), what: t("one per team", "un par équipe") },
      { ids: ["M3", "Y1", "Y2"], name: t("The automations", "Les automatisations"), what: t("each turned on once", "chacune allumée une fois") },
    ],
  },
  upkeep: {
    duration: t("5 min to 1 hour, in the background", "5 min à 1 heure, en arrière-plan"), size: t("5.2 GB", "5,2 Go"),
    items: [
      { ids: ["S6"], name: t("The memory's model", "Le modèle de la mémoire"), what: t("sorts and links the notes, on this machine", "trie et relie les notes, sur cette machine") },
      { ids: ["S7"], name: t("The maintenance service", "Le service d'entretien"), what: t("works in the background", "travaille en arrière-plan") },
    ],
  },
};

/** What a part is with a runtime other than OpenClaw, which its own adapter installs: no OpenClaw step, no team. */
const ELSEWHERE = {
  machine: { what: t("the folders and power settings (never sleep on power)", "les dossiers et l'alimentation (jamais en veille sur secteur)") },
  mind: { what: t("the AI the agent thinks with (Claude or ChatGPT), and its sign-in", "l'IA avec laquelle l'agent réfléchit (Claude ou ChatGPT), et sa connexion") },
  tools: { what: t("the command line tools the memory uses, and the chosen apps", "les outils en ligne de commande dont se sert la mémoire, et les apps choisies") },
  agents: { title: t("Give the agent its rules", "Donner ses règles à l'agent"), what: t("the owner's settings, the owner's own system folder, and the rules the agent reads first", "les réglages du propriétaire, son propre dossier système, et les règles que l'agent lit en premier") },
  map: { what: t("the system map Alta reads, refreshed every 15 minutes, and the guard that checks the agent every 5 minutes", "la carte du système qu'Alta lit, rafraîchie toutes les 15 minutes, et le gardien qui vérifie l'agent toutes les 5 minutes") },
};
/** A part's words on the machine's runtime (its id; none known: OpenClaw's). */
export const partWords = (part, runtime = "openclaw") => ({ ...PART_WORDS[part], ...(runtime === "openclaw" ? {} : ELSEWHERE[part]) });

/** The apps the tools part can install, by the engine's name (engine/lib/alta_machine.py CASKS_GUI). */
export const APP_NAMES = { "google-chrome": "Google Chrome", obsidian: "Obsidian", "tailscale-app": "Tailscale" };

/** The sub-step id of a report line's `where` ("R10 openclaw-in" → "R10"; an agent's own, "architect 4 approvals" → "4"). */
const subId = where => { const [a, b] = String(where ?? "").split(/\s+/); return /^\d+$/.test(b ?? "") ? b : a; };

/**
 * The card's items of a part, from its plan's report lines when there is one: an item whose lines are all OK is
 * `done`; an item the plan only notes (SKIP, NOTE: not chosen, not asked) is left out. Without a plan, the whole list.
 * `runtime`: the machine's; an item of another runtime only (`only`) is left out.
 */
export function partItems(part, steps = null, apps = undefined, runtime = "openclaw") {
  const spec = PART_ITEMS[part];
  if (!spec) return [];
  const out = [];
  for (const it of spec.items) {
    if (it.only && it.only !== runtime) continue;
    const lines = (steps ?? []).filter(s => it.ids.includes(subId(s.where)));
    if (steps && lines.length && lines.every(s => s.kind === "SKIP" || s.kind === "NOTE")) continue;
    if (!steps && it.ids.includes("X")) continue;
    // The apps are named: the chosen ones, none when none was.
    if (it.ids.includes("H4") && apps && !apps.length) continue;
    const names = it.ids.includes("H4") ? (apps ?? Object.keys(APP_NAMES)).map(x => APP_NAMES[x]).join(", ") : it.name;
    const done = !!steps && lines.length > 0 && lines.every(s => s.kind === "OK");
    out.push({ name: names, what: it.what, ...(done ? { done: true } : {}) });
  }
  return out;
}

/** The answers the engine accepts in its file (alta-bootstrap ANSWER_KEYS), as executor arguments. Never a secret. */
export const ANSWER_ARGS = { slug: "slug", group: "group", company: "company", display_name: "display_name", language: "language", timezone: "timezone", telegram: "telegram", default_model: "default_model" };


/**
 * Engine need key → what Alta does with it. `input`: a field of the card, whose value comes back as the argument
 * `arg`; `then`: another executor of the table; `human`: words only; `signin`: the tool whose other account settles it;
 * `settle`: what a person can choose, a need of the chart answered otherwise (`need`) or the same run with more arguments (`args`). Keys from alta-bootstrap and lib/alta_machine.py.
 */
export const NEEDS = {
  model: { arg: "model", input: { id: "model", kind: "choice", label: t("Where the assistant thinks", "Où l'assistant pense"),
    choices: [{ id: "local", label: t("On this machine (local)", "Sur cette machine (local)") }, { id: "claude", label: t("Claude", "Claude") }, { id: "codex", label: t("ChatGPT (Codex)", "ChatGPT (Codex)") }] } },
  slug: { arg: "slug", input: { id: "slug", kind: "text", max: 32, pattern: "^[a-z][a-z0-9]{0,31}$",
    label: t("The owner's short name (lowercase letters and digits, such as a first name)", "Le nom court du propriétaire (minuscules et chiffres, comme un prénom)") } },
  group: { arg: "group", input: { id: "group", kind: "text", max: 64, pattern: "^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$", label: t("Name of the system's group", "Nom du groupe du système") } },
  company: { arg: "company", input: { id: "company", kind: "boolean", label: t("This is Alta System's own install", "C'est l'installation d'Alta System elle-même") } },
  display_name: { arg: "display_name", input: { id: "display-name", kind: "text", max: 80, label: t("The owner's name, as shown in documents", "Le nom du propriétaire, tel qu'il apparaît dans les documents") } },
  language: { arg: "language", input: { id: "language", kind: "text", max: 40, label: t("The language the agents use with the owner", "La langue des agents avec le propriétaire") } },
  timezone: { arg: "timezone", input: { id: "timezone", kind: "text", max: 64, pattern: "^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$", label: t("Time zone (such as Europe/Paris)", "Fuseau horaire (comme Europe/Paris)") } },
  default_model: { arg: "default_model", input: { id: "default-model", kind: "text", max: 120, pattern: "^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$", label: t("Model of the agents (provider/model)", "Modèle des agents (fournisseur/modèle)") } },
  telegram: { arg: "telegram", input: { id: "telegram", kind: "text", max: 24, pattern: "^(-100[0-9]{5,20}|skip)$",
    label: t("Telegram group id (-100…), or skip", "Identifiant du groupe Telegram (-100…), ou skip"),
    hint: t("A group with topics turned on, where the bot is an admin. Typing skip goes on without Telegram.", "Un groupe avec les sujets activés, où le bot est admin. Avec skip, l'installation continue sans Telegram."),
    get: { url: "https://web.telegram.org/a/", how: t(
      "In Telegram, create a group, turn on Topics in its settings and add the bot as an admin. Then open the group in Telegram Web: the end of the address, after #, is its id (it starts with -100).",
      "Dans Telegram : créer un groupe, activer les Sujets dans ses réglages et ajouter le bot comme admin. Ouvrir ensuite le groupe dans Telegram Web : la fin de l'adresse, après #, est son identifiant (il commence par -100).") } } },
  claude_signin: { then: { do: "llm.signin", args: { mind: "claude" } }, text: t("Needs a Claude sign-in first.", "Demande d'abord une connexion à Claude.") },
  // Signed in, and the account is refused: no other step helps, the person settles it with Claude.
  claude_refused: { human: "external", signin: "claude", text: t(
    "Claude is signed in, but the account is refused: a payment past due, a usage limit reached, or an access closed by the organization. To settle on claude.ai/settings/billing, then try again.",
    "Claude est connecté, mais le compte est refusé : un paiement en retard, une limite d'usage atteinte ou un accès fermé par l'organisation. À régler sur claude.ai/settings/billing, puis réessayer.") },
  // The model of this machine answers, too slowly for an agent: another mind, or this one all the same.
  local_slow: { human: "external",
    text: t(
      "This machine is not suited to this AI: in a conversation, an answer can take many minutes, or never come. An online AI, such as Claude or ChatGPT, answers much faster. With this AI kept, what the agents do on their own, such as the work of the night, stays paused.",
      "Cette machine ne convient pas à cette IA : dans une conversation, une réponse peut prendre de longues minutes, ou ne jamais arriver. Une IA en ligne, comme Claude ou ChatGPT, répond bien plus vite. Si cette IA est gardée, ce que les agents font d'eux-mêmes, comme le travail de nuit, reste en pause."),
    settle: [{ need: "mind", label: t("Choose another AI", "Choisir une autre IA") }, { args: { slow: "keep" }, label: t("Keep this AI", "Garder cette IA") }] },
  // The runtime must think with the mind the owner signed in to: the bound runtime's `bind` (alta-runtime §3).
  openclaw_onboard: { then: { do: "runtime.bind", args: { kind: "mind", provider: "claude" } }, text: t("Needs its mind connected first.", "Demande d'abord son esprit branché.") },
  ollama: { then: { do: "pkg.install", args: { pkg: "ollama" } }, text: t("Needs Ollama installed first.", "Demande d'abord Ollama installé.") },
  // Secrets: a `secret` field of the card; the value goes with the agreement, then to the engine on its standard input.
  telegram_bot_token: { arg: "telegram_token", secret: true, input: { id: "telegram-token", kind: "secret",
    label: t("Telegram bot token (from BotFather)", "Le jeton du bot Telegram (donné par BotFather)"),
    hint: t("Used once to create the agents' topics, then forgotten. Without it, no Telegram topics (channel: none).", "Utilisé une fois pour créer les sujets des agents, puis oublié. Sans lui, pas de sujets Telegram (canal : aucun)."),
    get: { url: "https://t.me/BotFather", how: t(
      "In Telegram, BotFather makes a bot with /newbot: a name, then a username ending in bot. Its answer holds the token (like 123456789:AA…), which is pasted here.",
      "Dans Telegram, BotFather crée un bot avec /newbot : un nom, puis un identifiant qui finit par bot. Sa réponse contient le jeton (comme 123456789:AA…), qui se colle ici.") } } },
  gitlab_login: { human: "external", text: t("Hosting the system online needs a GitLab sign-in: this install keeps everything on this machine for now.", "Héberger le système en ligne demande une connexion GitLab : cette installation garde tout sur cette machine pour l'instant.") },
  group_created: { human: "external", text: t("Needs the group created on GitLab in the browser first.", "Demande d'abord le groupe créé sur GitLab dans le navigateur.") },
  // The key of a cloud embeddings provider: its sign-in (the provider's row, flow `secret`), the key typed in its card.
  openai_key: { then: { do: "signin.cli", args: { tool: "openai", flow: "secret" } }, text: t("Needs the OpenAI API key first.", "Demande d'abord la clé de l'API OpenAI.") },
  voyage_key: { then: { do: "signin.cli", args: { tool: "voyage", flow: "secret" } }, text: t("Needs the Voyage AI key first.", "Demande d'abord la clé de Voyage AI.") },
  docker: { human: "approve", text: t("Docker Desktop must be installed and running (only for the optional data add-on).", "Docker Desktop doit être installé et lancé (seulement pour le module de données optionnel).") },
  postgres: { retry: true, text: t("Postgres could not be installed yet: retrying in a moment.", "Postgres n'a pas encore pu être installé : nouvel essai dans un instant.") },
  gbrain_postgres: { retry: true, text: t("The brain is not on Postgres yet: retrying once the memory part is done.", "Le cerveau n'est pas encore sur Postgres : nouvel essai une fois la partie mémoire faite.") },
  gbrain_doctor: { retry: true, text: t("The brain's health check found something to fix: retrying after the fix.", "Le bilan du cerveau a trouvé quelque chose à réparer : nouvel essai après la réparation.") },
  gbrain_repo: { retry: true, text: t("The brain has no folder to follow yet: retrying in a moment.", "Le cerveau n'a pas encore de dossier à suivre : nouvel essai dans un instant.") },
  wait_lock: { retry: true, text: t("Another install is running: retrying once it ends.", "Une autre installation tourne : nouvel essai une fois qu'elle a fini.") },
  confirm_apply: { retry: true, text: t("The card asks for agreement first.", "La carte demande d'abord un accord.") },
};

/**
 * One engine need in Alta's terms: never more than its key, the field or action, and the engine's question.
 * @param {any} n
 * @param {{ model?: string }} [opts]
 */
export function mapNeed(n, { model } = {}) {
  const key = String(n?.key ?? "");
  const question = String(n?.question ?? "").slice(0, 300);
  const known = NEEDS[key];
  if (!known) return { key, question, known: false };
  const out = { key, question, known: true };
  if (known.input) Object.assign(out, { arg: known.arg, input: known.input, ...(known.secret ? { secret: true } : {}) });
  if (known.then) out.then = key === "openclaw_onboard" && model === "codex" ? { do: "runtime.bind", args: { kind: "mind", provider: "codex" } } : known.then;
  if (known.human) out.human = known.human;
  if (known.signin) out.signin = known.signin;
  if (known.retry) out.retry = true;
  if (known.text) out.text = known.text;
  if (known.settle) out.settle = known.settle;
  return out;
}

/** Full path of the `alta-step` to run, and the program that runs it: { cmd, pre } or null. */
export function altaStep() {
  // 1. On PATH or in ~/.local/bin (and the fake one in the tests); never one inside the Mac app (the server points
  //    such a link at the copy when it starts: lib/alta-os.mjs repointToCopy).
  const onPath = bin("alta-step");
  if (onPath.includes("/") && !insideApp(onPath)) return { cmd: onPath, pre: [], script: onPath };
  // 2. The engine this server runs engine commands from (this checkout, or the Mac app's copy of Alta OS, never the
  //    app itself), then the clone install-alta-os.sh makes elsewhere. It needs Python 3.11 or later: never the
  //    system's /usr/bin/python3.
  for (const root of engineRoots()) {
    const script = join(root, "engine", "scripts", "install", "alta-step");
    if (!existsSync(script)) continue;
    assertSandbox({ home: HOME, programs: [script] });
    const py = bin("python3.13");
    if (py.includes("/")) return { cmd: py, pre: [script], script };
    return { cmd: null, pre: [script], script, missing: "python3.13" };
  }
  return null;
}

/** The engine's base script (engine/install-alta-os.sh) of the engine commands run from (never inside the Mac app), or null. */
export function baseScript() {
  const p = join(engineRoot(), "engine", "install-alta-os.sh");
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
  busy: t("Another install is still running: try again once it ends.", "Une autre installation tourne encore : réessayer une fois qu'elle a fini."),
  usage: t("The install did not understand the request.", "L'installation n'a pas compris la demande."),
  engine: t("The install engine did not answer.", "Le moteur d'installation n'a pas répondu."),
};
