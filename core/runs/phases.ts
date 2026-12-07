// The phases of the executors that report progress (the `phases` of their row in core/runs/executors.ts): the
// milestones of a run, in order, in the player's words, with their share of the run (`weight`, relative, default 1).
// The server puts them on the plan card (`card.phases`) and each executor names the one going while it runs
// (`ctx.progress(phase, within)`, server/runs/engine.mjs); the page shows them as the run's parts and says the title
// of the one going. Each list is a real milestone of the program the executor runs: the comment above it says which
// line of that program moves it. Pure data.

import type { CardPhase } from "./card";

const t = (en: string, fr: string) => ({ en, fr });
const phase = (id: string, en: string, fr: string, weight?: number): CardPhase => ({ id, title: t(en, fr), ...(weight === undefined ? {} : { weight }) });

/**
 * The base install (engine/install-alta-os.sh), by its step lines "==> [01] Preflight", "[02] Packages", "[03] Alta
 * OS". setup.base runs on macOS only: the packages step is Apple's Command Line Tools (up to an hour), then Homebrew
 * and the base formulae, told apart by the script's own lines.
 */
export const BASE_MAC_PHASES: readonly CardPhase[] = [
  phase("preflight", "Checking this Mac", "Vérification de ce Mac", 0.5),
  phase("clt", "Apple's command line tools", "Outils en ligne de commande d'Apple", 4),
  phase("brew", "Homebrew, git, Python and Node", "Homebrew, git, Python et Node", 4),
  phase("engine", "Alta OS", "Alta OS", 1),
];
/** The same script for setup.brew, setup.alta-os and setup.machine (setup.alta-os runs on Linux too: no Apple tools). */
export const BASE_PHASES: readonly CardPhase[] = [
  phase("preflight", "Checking this machine", "Vérification de cette machine", 0.5),
  phase("packages", "The base tools", "Les outils de base", 8),
  phase("engine", "Alta OS", "Alta OS", 1),
];

/**
 * The six parts of the Alta install (`alta-step <part> apply`, engine/STEPS.md §2), by the engine's sub-steps: the
 * engine prints `== step <id>` when a sub-step starts and its report lines name it; server/exec/alta.mjs
 * (`PART_PHASES`) says which sub-steps make each phase (tests/run-phases.test.ts keeps the two equal).
 */
export const ALTA_PART_PHASES: Readonly<Record<string, readonly CardPhase[]>> = {
  machine: [
    phase("settings", "Name and power settings", "Nom et alimentation", 0.5),
    phase("tools", "Command line tools", "Outils en ligne de commande", 4),
    phase("apps", "A few apps", "Quelques apps", 3),
    phase("folders", "Folders and paths", "Dossiers et chemins", 0.5),
    phase("openclaw", "OpenClaw, the app and its command line", "OpenClaw, l'app et sa ligne de commande", 2),
    phase("commands", "Alta's commands and skills", "Commandes et compétences d'Alta", 0.5),
  ],
  mind: [
    phase("model", "Its model", "Son modèle", 1),
    phase("claude", "Claude Code", "Claude Code", 1),
    // R7 waits for the local model's download when the mind is local: the engine's percentage moves it.
    phase("provider", "The model in OpenClaw", "Le modèle dans OpenClaw", 5),
    phase("agent", "The main agent and its service", "L'agent principal et son service", 1),
    phase("test", "A test question", "Une question d'essai", 1),
    phase("extras", "Telegram and 1Password", "Telegram et 1Password", 0.5),
    phase("voice", "Local voice", "Voix locale", 3),
  ],
  memory: [
    phase("gbrain", "The brain's program", "Le programme du cerveau", 1),
    phase("postgres", "Postgres and the brain", "Postgres et le cerveau", 4),
    phase("addon", "The data add-on", "Le module de données", 1),
    phase("gateway", "The brain in OpenClaw", "Le cerveau dans OpenClaw", 0.5),
  ],
  agents: [
    phase("owner", "Your owner settings", "Tes réglages", 1),
    phase("workspace", "The main workspace", "L'espace de travail principal", 0.5),
    phase("topics", "Telegram topics", "Sujets Telegram", 0.5),
    phase("agents", "Four agents", "Quatre agents", 3),
  ],
  map: [
    phase("map", "The system map", "La carte du système", 1),
  ],
  modules: [
    phase("modules", "Your modules", "Tes modules", 3),
    phase("boards", "Task boards", "Tableaux de tâches", 0.5),
    phase("automations", "The automations", "Les automatisations", 1),
  ],
};

/** A fresh start (engine/scripts/install/alta-fresh-start apply), by its stages F1 to F5. */
export const FRESH_START_PHASES: readonly CardPhase[] = [
  phase("prepare", "The backup folder", "Le dossier de sauvegarde", 0.5),
  phase("services", "Stopping the services", "Arrêt des services", 1),
  phase("database", "The brain's database", "La base de données du cerveau", 3),
  phase("folders", "Moving the folders", "Déplacement des dossiers", 4),
  phase("finish", "Noting what moved", "Note de ce qui a bougé", 0.5),
];

/** `brew install` (its "==> Fetching", then "==> Pouring" lines), or a maker's installer (downloaded, then run). */
export const PKG_PHASES: readonly CardPhase[] = [
  phase("download", "Downloading", "Téléchargement", 2),
  phase("install", "Installing", "Installation", 1),
];

/** `ollama pull`: the layers with their percentage, then "verifying sha256 digest" and "writing manifest". */
export const MODEL_PULL_PHASES: readonly CardPhase[] = [
  phase("download", "Downloading the model", "Téléchargement du modèle", 9),
  phase("verify", "Checking the download", "Vérification du téléchargement", 1),
];

/**
 * The runtime through its adapter (alta-runtime §3): its program installed or brought into range, then its service
 * started (the default runtime: the engine's R5, R6, then R9; Hermes: its own installer, then its gateway).
 */
export const RUNTIME_PHASES: readonly CardPhase[] = [
  phase("program", "The program", "Le programme", 4),
  phase("service", "Its service", "Son service", 1),
];

/** `alta-backup dump`, then `alta-backup backup <connector>`. */
export const BACKUP_PHASES: readonly CardPhase[] = [
  phase("dump", "The brain's database", "La base de données du cerveau", 1),
  phase("snapshot", "The snapshot", "L'instantané", 2),
];

/** The current voice archived (for the undo), then `local-voice` makes the new one. */
export const VOICE_PHASES: readonly CardPhase[] = [
  phase("archive", "Your current voice, set aside", "Ta voix actuelle, mise de côté", 1),
  phase("make", "The new voice", "La nouvelle voix", 6),
];
