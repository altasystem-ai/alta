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
