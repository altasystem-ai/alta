// The kits a project chart installs into a project's folder (RFC 0029 §4, alta-spaces-0.1 §6): a closed list in code,
// like the runtimes. A chart names a kit by its id (the part `project.kit { kit }`); it never ships a script that is
// run. A kit is code from a pinned commit, reviewed with the engine. Pure: the table and what reads it.
//
// The argv of `install`, `generate` and `check` are constant: two words stand for what only the machine knows, and only
// as a whole argument or its start: `{kit}` is the folder of the kit's pinned files (one folder per kit and commit,
// under `~/.local/share/alta/kits/`), `{path}` the project's folder. They run with the project's folder as working
// directory, never in a shell.

/** What `project.read` may read of a project (RFC 0029 §6): a closed list; a kit says where each is in the folder. */
export const PROJECT_READS = ["backlog", "decisions", "reports", "questions", "models", "git"] as const;
export type ProjectRead = (typeof PROJECT_READS)[number];

export interface ProjectKit {
  /** The kit's name for the owner, in English and French. */
  title: { en: string; fr: string };
  /** The title of its install step, in English and French. */
  does: { en: string; fr: string };
  /** Its version at the pinned commit (what the plan card and the marker say). */
  version: string;
  /** The pinned source, fetched once per commit. */
  source: { git: string; commit: string };
  /** Run with the project's folder as working directory: it never replaces a file the project changed, deletes nothing. */
  install: readonly string[];
  /** What makes the coding tools' files from the kit's sources (run in the project's folder). */
  generate?: readonly string[];
  /** Read only: exit 0 when the kit is in place and consistent. */
  check: readonly string[];
  /** A file the kit writes in the folder, JSON with its `version`: read by the check `project-kit`. */
  marker: string;
  /**
   * A file only the kit's `generate` writes (never its installer): the check `project-kit` passes only once it is
   * there, so a folder where the installer ran and the generation was refused is not taken for an installed team.
   */
  generated?: string;
  /** The kit's own git hooks folder, set as the repository's `core.hooksPath` after the install. */
  hooks?: string;
  /** Which coding tool each mind provider runs on (`need` provider → tool word). */
  tools: Readonly<Record<string, string>>;
  /** The tools the kit knows (the words its tool list takes). */
  knownTools: readonly string[];
  /** The tools whose headless run is verified (`project.run`): the others answer `unsupported`. */
  verified: readonly string[];
  /**
   * The tool list the kit installs and the template it was copied from, in the kit's own files: Alta writes the tools
   * of the bound minds into it once, only while it is still the template byte for byte (RFC 0029 §4, step 3).
   */
  toolList?: { file: string; template: string };
  /** Where `project.read` reads each `what` (a file, or a folder for `reports`), inside the project's folder. */
  reads: Readonly<Partial<Record<Exclude<ProjectRead, "git">, string>>>;
  /** What the plan card says it adds: how many agents, their skills, a check before each commit. */
  adds: { agents: number; skills: boolean; precommit: boolean };
}

const ARCHITECTURE: ProjectKit = {
  title: { en: "Development team", fr: "Équipe de développement" },
  does: { en: "Install the development team in the project", fr: "Installer l'équipe de développement dans le projet" },
  version: "4.2.1",
  source: { git: "https://github.com/altasystem-ai/alta-architecture.git", commit: "db6ee958a2adf3ed27e29d21e10f9626334e45ed" },
  install: ["python3", "{kit}/scripts/install", "{path}", "--apply"],
  generate: ["python3", "agents-structure/adapters/generate.py"],
  check: ["python3", "agents-structure/adapters/generate.py", "--check"],
  marker: "agents-structure/.alta.json",
  generated: "agents-structure/docs/agent-registry.md",
  hooks: "agents-structure/hooks",
  tools: { claude: "claude-code", codex: "codex", gemini: "gemini-cli" },
  knownTools: ["claude-code", "codex", "qwen-code", "gemini-cli", "opencode"],
  verified: ["claude-code"],
  toolList: { file: "agents-structure/adapters/tools.json", template: "core/file-templates/tools.json" },
  reads: {
    backlog: "agents-structure/workspace/backlog.md",
    decisions: "agents-structure/workspace/decisions.md",
    reports: "agents-structure/workspace/reports",
    questions: "agents-structure/workspace/reports",
    models: "agents-structure/models.yaml",
  },
  adds: { agents: 4, skills: true, precommit: true },
};

/** The kits of this engine: a closed list (RFC 0029 §4). */
export const PROJECT_KITS: Readonly<Record<string, ProjectKit>> = { "alta-architecture": ARCHITECTURE };
export const KIT_IDS = Object.keys(PROJECT_KITS);
export const kitById = (id: unknown): ProjectKit | undefined => (typeof id === "string" && Object.hasOwn(PROJECT_KITS, id) ? PROJECT_KITS[id] : undefined);

/** A kit's argv with `{kit}` and `{path}` filled (only as a whole argument or its start). */
export function kitArgv(argv: readonly string[], at: { kit: string; path: string }): string[] {
  return argv.map(a => (a.startsWith("{kit}") ? at.kit + a.slice(5) : a.startsWith("{path}") ? at.path + a.slice(6) : a));
}

/** The tools of the minds a part names (`claude,codex` → `claude-code`, `codex`), each once, in order; unknown dropped. */
export function kitTools(kit: ProjectKit, providers: readonly string[]): string[] {
  return [...new Set(providers.map(p => kit.tools[p]).filter((t): t is string => typeof t === "string"))];
}

/** Problems of the table itself (tested on the whole list): a pinned commit, argv words, known tools, relative paths. */
export function kitTableProblems(): string[] {
  const out: string[] = [];
  const rel = (p: unknown) => typeof p === "string" && !!p && !p.startsWith("/") && !p.split("/").includes("..");
  for (const [id, k] of Object.entries(PROJECT_KITS)) {
    if (!/^https:\/\/[^\s]+\.git$/.test(k.source.git)) out.push(`${id}: source.git is an https address of a git repository`);
    if (!/^[0-9a-f]{40}$/.test(k.source.commit)) out.push(`${id}: source.commit is 40 hex digits`);
    for (const [name, argv] of [["install", k.install], ["generate", k.generate ?? []], ["check", k.check]] as const)
      if (argv.some(a => typeof a !== "string" || !a || /[\n;|&`$]/.test(a))) out.push(`${id}: ${name} is a list of plain words`);
    for (const t of [...Object.values(k.tools), ...k.verified]) if (!k.knownTools.includes(t)) out.push(`${id}: ${t} is not a tool the kit knows`);
    for (const p of [k.marker, k.generated, k.hooks, k.toolList?.file, ...Object.values(k.reads)]) if (p !== undefined && !rel(p)) out.push(`${id}: ${p} is a path inside the project`);
  }
  return out;
}
