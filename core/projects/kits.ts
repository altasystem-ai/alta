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
  /**
   * How a headless run of the team is started in each tool (`project.run`, RFC 0029 §6): a constant argv run in the
   * project's folder, the request on its standard input (never on the argv). Only an entry marked `verified` runs; a
   * tool with no entry, or one not verified, answers `unsupported`.
   */
  run: Readonly<Record<string, KitRun>>;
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

/** How one tool runs the team once, headless (`ProjectKit.run`). */
export interface KitRun {
  /** Constant words; the request is never one of them: it goes on standard input. */
  argv: readonly string[];
  /** Tried on a real machine with this kit: only then does `project.run` start it. */
  verified: boolean;
  /** How its standard output reads: `claude-json` (the one JSON object of `claude -p --output-format json`). */
  output: "claude-json";
  /**
   * Where the team keeps the permissions it gives itself (`permissions.allow` and `permissions.deny` of a JSON file in
   * the project), and the flags that pass them to the tool: a headless run in a folder the tool has never been told
   * to trust ignores the permissions of the folder's own settings. Each rule is checked (`permissionRuleProblem`).
   */
  permissions?: { file: string; allow: string; deny: string };
}

/** The most permission rules a run passes, each list. */
export const RUN_RULES_MAX = 64;
/** A permission rule a run passes as one argument: a tool name, and optionally a pattern of plain words in brackets. */
const RULE = /^[A-Za-z][A-Za-z0-9_]{0,63}(\([A-Za-z0-9 _.:*\/@~=,+-]{1,200}\))?$/;
/** Why a permission rule read in the project is not passed on, or undefined when it is. */
export const permissionRuleProblem = (r: unknown): string | undefined =>
  typeof r !== "string" ? "not a string" : RULE.test(r) ? undefined : "a tool name, with a pattern of plain words in brackets";

/** The longest request `project.run` takes, in characters. */
export const REQUEST_MAX = 4000;
/** Words an argv of a headless run never holds: a run never skips the permissions the team's own settings give. */
export const RUN_REFUSED_WORDS = ["--dangerously-skip-permissions", "bypassPermissions", "--allow-dangerously-skip-permissions"] as const;
/**
 * What Claude Code is told besides the team's own instructions (`--append-system-prompt`): nobody answers while a
 * headless run goes, so a question for the owner ends the run.
 */
export const HEADLESS_NOTE = "This run is headless: nobody can answer while it runs. Work on the request the way the project's rules say. When the owner must decide or answer something first, stop and end the final answer with that question.";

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
  // Claude Code 2.1: `-p` prints the answer and ends, reading the prompt on standard input when it is given no argument;
  // `acceptEdits` lets it change files in the folder, and any command runs only if the team's own .claude/settings.json
  // allows it (a headless run cannot ask, so anything else is refused, never skipped).
  run: {
    "claude-code": { argv: ["claude", "-p", "--output-format", "json", "--permission-mode", "acceptEdits", "--append-system-prompt", HEADLESS_NOTE], verified: true, output: "claude-json",
      permissions: { file: "agents-structure/adapters/claude-code/settings.base.json", allow: "--allowedTools", deny: "--disallowedTools" } },
  },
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
    for (const t of [...Object.values(k.tools), ...Object.keys(k.run)]) if (!k.knownTools.includes(t)) out.push(`${id}: ${t} is not a tool the kit knows`);
    for (const [t, r] of Object.entries(k.run)) {
      if (!r.argv.length || r.argv.some(a => typeof a !== "string" || !a || /[\n;|&`$]/.test(a))) out.push(`${id}: run.${t} is a list of plain words`);
      if (r.argv.some(a => a.startsWith("{"))) out.push(`${id}: run.${t} takes no placeholder: the request goes on standard input`);
      if (r.argv.some(a => RUN_REFUSED_WORDS.some(w => a.includes(w)))) out.push(`${id}: run.${t} never skips the team's permissions`);
      if (r.permissions && (!rel(r.permissions.file) || !/^--[a-zA-Z-]+$/.test(r.permissions.allow) || !/^--[a-zA-Z-]+$/.test(r.permissions.deny))) out.push(`${id}: run.${t}.permissions: a path inside the project and two flags`);
      if (typeof r.verified !== "boolean") out.push(`${id}: run.${t}.verified is true or false`);
    }
    for (const p of [k.marker, k.generated, k.hooks, k.toolList?.file, ...Object.values(k.reads)]) if (p !== undefined && !rel(p)) out.push(`${id}: ${p} is a path inside the project`);
  }
  return out;
}

/**
 * The tool a project's team runs in (`project.run`): the one asked, else the first tool of the project's own tool list
 * whose run is verified, else the first of that list, else the tool of the provider `claude`. `undefined` when nothing
 * names one.
 */
export function runTool(kit: ProjectKit, listed: readonly string[], asked?: string): string | undefined {
  if (asked) return asked;
  const known = listed.filter(t => kit.knownTools.includes(t));
  return known.find(t => kit.run[t]?.verified) ?? known[0] ?? kit.tools.claude;
}

/** How the tool runs the team, or why it cannot: `{ run }` or `{ unsupported }` (English, for the card and the CLI). */
export function kitRun(kit: ProjectKit, tool: string | undefined): { run: KitRun } | { unsupported: string } {
  const r = tool ? kit.run[tool] : undefined;
  if (!tool || !kit.knownTools.includes(tool)) return { unsupported: `${tool ?? "no tool"} is not a tool of this kit` };
  if (!r) return { unsupported: `a run of the team in ${tool} is not supported yet` };
  if (!r.verified) return { unsupported: `a run of the team in ${tool} is not verified yet` };
  return { run: r };
}

const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/;
/** Why a request cannot be sent to the team, or undefined: plain text of 1 to 4000 characters, lines but no control character. */
export function requestProblem(v: unknown): string | undefined {
  if (typeof v !== "string") return "request: text";
  const n = [...v].length;
  if (!v.trim()) return "request: empty";
  if (n > REQUEST_MAX) return `request: at most ${REQUEST_MAX} characters`;
  if (CONTROL.test(v)) return "request: plain text, no control character";
  return undefined;
}

/** The first line of a request, for a card's title: 80 characters at most. */
export function requestTitle(v: string): string {
  const line = v.split("\n").map(l => l.trim()).find(Boolean) ?? "";
  return [...line].length > 80 ? `${[...line].slice(0, 79).join("")}…` : line;
}

/** Whether a team's final answer ends on a question for the owner: its last line that says something ends with "?". */
export function endsOnQuestion(text: string): boolean {
  const last = String(text).split("\n").map(l => l.replace(/[*_`>\s]+$/g, "").trim()).filter(Boolean).at(-1) ?? "";
  return /[?？]$/.test(last);
}
