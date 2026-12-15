---
title: "core/projects/kits.ts"
type: "reference"
outline: [2,3]
---

# `core/projects/kits.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/projects/kits.ts"><code>core/projects/kits.ts</code></a> · <code>npm run docs:gen</code></p>

The kits a project chart installs into a project's folder (RFC 0029 §4, alta-spaces-0.1 §6): a closed list in code, like the runtimes. A chart names a kit by its id (the part `project.kit { kit }`); it never ships a script that is run. A kit is code from a pinned commit, reviewed with the engine. Pure: the table and what reads it. The argv of `install`, `generate` and `check` are constant: two words stand for what only the machine knows, and only as a whole argument or its start: `{kit}` is the folder of the kit's pinned files (one folder per kit and commit, under `~/.local/share/alta/kits/`), `{path}` the project's folder. They run with the project's folder as working directory, never in a shell.

**Standards that cite this file**: [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1) · [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `PROJECT_READS` <Badge type="info" text="const" />

What `project.read` may read of a project (RFC 0029 §6): a closed list; a kit says where each is in the folder.

```ts
const PROJECT_READS = ["backlog", "decisions", "reports", "questions", "models", "git"] as const
```

### `ProjectRead` <Badge type="info" text="type" />

```ts
type ProjectRead = (typeof PROJECT_READS)[number];
```

### `ProjectKit` <Badge type="info" text="interface" />

```ts
interface ProjectKit {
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
```

### `KitRun` <Badge type="info" text="interface" />

How one tool runs the team once, headless (`ProjectKit.run`).

```ts
interface KitRun {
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
```

### `RUN_RULES_MAX` <Badge type="info" text="const" />

The most permission rules a run passes, each list.

```ts
const RUN_RULES_MAX = 64
```

### `permissionRuleProblem` <Badge type="info" text="const" />

Why a permission rule read in the project is not passed on, or undefined when it is.

```ts
const permissionRuleProblem = (r: unknown): string | undefined => …
```

### `REQUEST_MAX` <Badge type="info" text="const" />

The longest request `project.run` takes, in characters.

```ts
const REQUEST_MAX = 4000
```

### `RUN_REFUSED_WORDS` <Badge type="info" text="const" />

Words an argv of a headless run never holds: a run never skips the permissions the team's own settings give.

```ts
const RUN_REFUSED_WORDS = ["--dangerously-skip-permissions", "bypassPermissions", "--allow-dangerously-skip-permissions"] as const
```

### `HEADLESS_NOTE` <Badge type="info" text="const" />

What Claude Code is told besides the team's own instructions (`--append-system-prompt`): nobody answers while a
headless run goes, so a question for the owner ends the run.

```ts
const HEADLESS_NOTE = "This run is headless: nobody can answer while it runs. Work on the request the way the project's rules say. When the …
```

### `PROJECT_KITS` <Badge type="info" text="const" />

The kits of this engine: a closed list (RFC 0029 §4).

```ts
const PROJECT_KITS: Readonly<Record<string, ProjectKit>>
```

### `KIT_IDS` <Badge type="info" text="const" />

```ts
const KIT_IDS = Object.keys(PROJECT_KITS)
```

### `kitById` <Badge type="info" text="const" />

```ts
const kitById = (id: unknown): ProjectKit | undefined => …
```

### `kitArgv` <Badge type="info" text="function" />

A kit's argv with `{kit}` and `{path}` filled (only as a whole argument or its start).

```ts
function kitArgv(argv: readonly string[], at: { kit: string; path: string }): string[]
```

### `kitTools` <Badge type="info" text="function" />

The tools of the minds a part names (`claude,codex` → `claude-code`, `codex`), each once, in order; unknown dropped.

```ts
function kitTools(kit: ProjectKit, providers: readonly string[]): string[]
```

### `kitTableProblems` <Badge type="info" text="function" />

Problems of the table itself (tested on the whole list): a pinned commit, argv words, known tools, relative paths.

```ts
function kitTableProblems(): string[]
```

### `runTool` <Badge type="info" text="function" />

The tool a project's team runs in (`project.run`): the one asked, else the first tool of the project's own tool list
whose run is verified, else the first of that list, else the tool of the provider `claude`. `undefined` when nothing
names one.

```ts
function runTool(kit: ProjectKit, listed: readonly string[], asked?: string): string | undefined
```

### `kitRun` <Badge type="info" text="function" />

How the tool runs the team, or why it cannot: `{ run }` or `{ unsupported }` (English, for the card and the CLI).

```ts
function kitRun(kit: ProjectKit, tool: string | undefined): { run: KitRun } | { unsupported: string }
```

### `requestProblem` <Badge type="info" text="function" />

Why a request cannot be sent to the team, or undefined: plain text of 1 to 4000 characters, lines but no control character.

```ts
function requestProblem(v: unknown): string | undefined
```

### `requestTitle` <Badge type="info" text="function" />

The first line of a request, for a card's title: 80 characters at most.

```ts
function requestTitle(v: string): string
```

### `endsOnQuestion` <Badge type="info" text="function" />

Whether a team's final answer ends on a question for the owner: its last line that says something ends with "?".

```ts
function endsOnQuestion(text: string): boolean
```
