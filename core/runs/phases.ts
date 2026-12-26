// The phases of the executors that report progress (the `phases` of their row in core/runs/executors.ts): the
// milestones of a run, in order, in the owner's words, with their share of the run (`weight`, relative, default 1).
// The server puts them on the plan card (`card.phases`) and each executor names the one going while it runs
// (`ctx.progress(phase, within)`, server/runs/engine.mjs); the page shows them as the run's parts and says the title
// of the one going. Each list is a real milestone of the program the executor runs: the comment above it says which
// line of that program moves it. Pure data, and no runtime named: a phase about the runtime composes its title with
// the bound runtime's name (its manifest's `title`, `executorPhases`), else says a neutral title.

import type { CardPhase } from "./card";

type T2 = { en: string; fr: string };
/**
 * A phase of the table. `named`: its title with the runtime's name (the runtime's manifest `title`); `title` is then
 * the neutral one. `when`: the run's argument under which it applies (one of a closed argument's values; the argument
 * absent, the engine's default decides and the phase stays); another value leaves it out of the card, weight included.
 */
export interface TablePhase extends CardPhase { named?: (runtime: T2) => T2; when?: { arg: string; is: readonly string[] } }

const t = (en: string, fr: string) => ({ en, fr });
const phase = (id: string, en: string, fr: string, weight?: number): TablePhase => ({ id, title: t(en, fr), ...(weight === undefined ? {} : { weight }) });
/** A phase that applies only when the argument `arg` is one of `is`. */
const when = (p: TablePhase, arg: string, is: readonly string[]): TablePhase => ({ ...p, when: { arg, is } });
/** A phase about the runtime: its title says the runtime's name, else the neutral `en`/`fr`. */
const ofRuntime = (id: string, named: (n: T2) => T2, en: string, fr: string, weight?: number): TablePhase => ({ ...phase(id, en, fr, weight), named });

/**
 * The base install (engine/install-alta-os.sh), by its step lines "==> [01] Preflight", "[02] Packages", "[03] Alta
 * OS". setup.base runs on macOS only: the packages step is Apple's Command Line Tools (up to an hour), then Homebrew
 * and the base formulae, told apart by the script's own lines.
 */
export const BASE_MAC_PHASES: readonly TablePhase[] = [
  phase("preflight", "Checking this Mac", "Vérification de ce Mac", 0.5),
  phase("clt", "Apple's command line tools", "Outils en ligne de commande d'Apple", 4),
  phase("brew", "Homebrew, git, Python and Node", "Homebrew, git, Python et Node", 4),
  phase("engine", "Alta OS", "Alta OS", 1),
];
/** The same script for setup.brew, setup.alta-os and setup.machine (setup.alta-os runs on Linux too: no Apple tools). */
export const BASE_PHASES: readonly TablePhase[] = [
  phase("preflight", "Checking this machine", "Vérification de cette machine", 0.5),
  phase("packages", "The base tools", "Les outils de base", 8),
  phase("engine", "Alta OS", "Alta OS", 1),
];

/**
 * The eight parts of the Alta install (`alta-step <part> apply`, engine/STEPS.md §2), by the engine's sub-steps: the
 * engine prints `== step <id>` when a sub-step starts and its report lines name it; server/exec/alta.mjs
 * (`PART_PHASES`) says which sub-steps make each phase (tests/run-phases.test.ts keeps the two equal).
 */
export const ALTA_PART_PHASES: Readonly<Record<string, readonly TablePhase[]>> = {
  machine: [
    phase("settings", "Name and power settings", "Nom et alimentation", 0.5),
    phase("folders", "Folders and paths", "Dossiers et chemins", 0.5),
    ofRuntime("runtime", n => n, "The agents' program", "Le programme des agents", 2),
    phase("commands", "Alta's commands and skills", "Commandes et compétences d'Alta", 0.5),
  ],
  mind: [
    phase("model", "Its model", "Son modèle", 1),
    // R3 and R4 install and sign in Claude Code only for the Claude mind (the engine's default).
    when(phase("claude", "Claude Code", "Claude Code", 1), "model", ["claude"]),
    ofRuntime("provider", n => t(`The model in ${n.en}`, `Le modèle dans ${n.fr}`), "The model, set for the agents", "Le modèle, réglé pour les agents", 2),
    // R7 waits for the local model's download when the mind is local: by far the longest, moved by the engine's percentage.
    when(phase("download", "Downloading the AI", "Téléchargement de l'IA", 40), "model", ["local"]),
    phase("agent", "The main agent and its service", "L'agent principal et son service", 1),
    phase("test", "A test question", "Une question d'essai", 1),
    // A model of this machine reads the agent's first words in seconds or in minutes: the page says it can be long.
    when(phase("answer", "A test question, sometimes several minutes", "Une question d'essai, parfois plusieurs minutes", 3), "model", ["local"]),
    when(phase("speed", "Measuring how fast it answers, sometimes several minutes", "Mesure de sa vitesse, parfois plusieurs minutes", 3), "model", ["local"]),
    when(phase("telegram", "Telegram", "Telegram", 0.3), "channel", ["telegram"]),
    phase("onepassword", "1Password, if it was chosen", "1Password, s'il a été choisi", 0.2),
  ],
  tools: [
    phase("packages", "Command line tools", "Outils en ligne de commande", 4),
    phase("apps", "Google Chrome, Obsidian or Tailscale, as chosen", "Google Chrome, Obsidian ou Tailscale, selon le choix", 3),
    ofRuntime("app", n => t(`The ${n.en} app`, `L'app ${n.fr}`), "The agents' desktop app", "L'app de bureau des agents", 2),
  ],
  memory: [
    phase("gbrain", "The brain's program", "Le programme du cerveau", 1),
    phase("postgres", "Postgres and the brain", "Postgres et le cerveau", 4),
    phase("addon", "The data add-on", "Le module de données", 1),
    ofRuntime("gateway", n => t(`The brain in ${n.en}`, `Le cerveau dans ${n.fr}`), "The brain, linked to the agents", "Le cerveau, relié aux agents", 0.5),
  ],
  agents: [
    phase("owner", "The owner's settings", "Les réglages du propriétaire", 1),
    phase("workspace", "The main workspace", "L'espace de travail principal", 0.5),
    when(phase("topics", "Telegram topics", "Sujets Telegram", 0.5), "channel", ["telegram"]),
    phase("agents", "Four agents", "Quatre agents", 3),
  ],
  map: [
    phase("map", "The system map", "La carte du système", 1),
  ],
  modules: [
    phase("modules", "The modules", "Les modules", 3),
    phase("boards", "Task boards", "Tableaux de tâches", 0.5),
    phase("automations", "The automations", "Les automatisations", 1),
  ],
  upkeep: [
    // S6 downloads the model: the engine's percentage moves it. With a cloud embeddings provider there is none.
    phase("model", "Downloading the memory's model (5.2 GB)", "Téléchargement du modèle de la mémoire (5,2 Go)", 20),
    phase("autopilot", "The memory's maintenance", "L'entretien de la mémoire", 0.5),
  ],
};

/**
 * One module installed (`workflow.install`): the same part of the engine, whose boards and automations are checked again
 * after it. The page says the module, then its end: never the names of what that part does for the others.
 */
export const MODULE_INSTALL_PHASES: readonly TablePhase[] = [
  phase("module", "Installing its files", "Installation de ses fichiers", 8),
  phase("finish", "The last checks", "Les dernières vérifications", 2),
];

/** A fresh start (engine/scripts/install/alta-fresh-start apply), by its stages F1 to F5. */
export const FRESH_START_PHASES: readonly TablePhase[] = [
  phase("prepare", "The backup folder", "Le dossier de sauvegarde", 0.5),
  phase("services", "Stopping the services", "Arrêt des services", 1),
  phase("database", "The brain's database", "La base de données du cerveau", 3),
  phase("folders", "Moving the folders", "Déplacement des dossiers", 4),
  phase("finish", "Noting what moved", "Note de ce qui a bougé", 0.5),
];

/** `brew install` (its "==> Fetching", then "==> Pouring" lines), or a maker's installer (downloaded, then run). */
export const PKG_PHASES: readonly TablePhase[] = [
  phase("download", "Downloading", "Téléchargement", 2),
  phase("install", "Installing", "Installation", 1),
];

/**
 * `channel.connect` for WhatsApp: the runtime's plugin added when it is missing (about a minute, once), the account closed
 * to everyone but its owner, the QR code asked, then the scan, which waits for a person. The other channels connect in a
 * few seconds and have no phase.
 */
export const WHATSAPP_PHASES: readonly TablePhase[] = [
  phase("plugin", "The WhatsApp plugin", "L'extension WhatsApp", 6),
  phase("close", "Closed to the contacts and the groups", "Fermé aux contacts et aux groupes", 1),
  phase("code", "The QR code", "Le QR code", 1),
  phase("scan", "The phone's scan", "Le scan du téléphone", 2),
].map(p => when(p, "channel", ["whatsapp"]));

/** `ollama pull`: the layers with their percentage, then "verifying sha256 digest" and "writing manifest". */
export const MODEL_PULL_PHASES: readonly TablePhase[] = [
  phase("download", "Downloading the model", "Téléchargement du modèle", 9),
  phase("verify", "Checking the download", "Vérification du téléchargement", 1),
];

/** The `download` script of a module: its "downloading <what>: N%" lines. */
export const MODULE_DOWNLOAD_PHASES: readonly TablePhase[] = [phase("download", "Downloading", "Téléchargement", 1)];

/**
 * The runtime through its adapter (alta-runtime §3): its program installed or brought into range, then its service
 * started (the default runtime: the engine's R6, then R9; Hermes: its own installer, then its gateway).
 */
export const RUNTIME_PHASES: readonly TablePhase[] = [
  phase("program", "The program", "Le programme", 4),
  phase("service", "Its service", "Son service", 1),
];

/** `alta-backup dump`, then `alta-backup backup <connector>`. */
export const BACKUP_PHASES: readonly TablePhase[] = [
  phase("dump", "The brain's database", "La base de données du cerveau", 1),
  phase("snapshot", "The snapshot", "L'instantané", 2),
];

/** The current voice archived (for the undo), then `local-voice` makes the new one. */
export const VOICE_PHASES: readonly TablePhase[] = [
  phase("archive", "The current voice, set aside", "La voix actuelle, mise de côté", 1),
  phase("make", "The new voice", "La nouvelle voix", 6),
];

/** A provider bound into the runtime (runtime.bind): the runtime's service paused, the sign-in, the service started again. */
export const BIND_PHASES: readonly TablePhase[] = [
  ofRuntime("pause", n => t(`${n.en}, paused`, `${n.fr}, en pause`), "The agents' program, paused", "Le programme des agents, en pause", 1),
  phase("connect", "Connecting the account", "Connexion du compte", 4),
  ofRuntime("restart", n => t(`${n.en}, started again`, `${n.fr}, relancé`), "The agents' program, started again", "Le programme des agents, relancé", 1),
];
