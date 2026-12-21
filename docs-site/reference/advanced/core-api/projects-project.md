---
title: "core/projects/project.ts"
type: "reference"
outline: [2,3]
---

# `core/projects/project.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/projects/project.ts"><code>core/projects/project.ts</code></a> · <code>npm run docs:gen</code></p>

Projects (RFC 0029 §2, alta-spaces-0.1 §6): the folders of the owner's, under git, that one space works on. A space lists them in the spaces file (`projects`), written by the server only. This module is the format, pure: the type, the id, the path rules that need no disk, the problems of a space's `projects` (rule `spaces.projects`), and the id of a project instance (`<space>/<chart>@<project>`). The server adds what needs the disk: the real path, no link, `.git`.

**Standards that cite this file**: [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1)

## Exports

### `Project` <Badge type="info" text="interface" />

```ts
interface Project {
  id: string;
  /** The owner's own name: one line, 1 to 60 characters, shown as written. */
  title: string;
  /** Absolute and real (no link), inside the owner's home, the top of a git work tree. Never leaves the owner's page. */
  path: string;
  createdAt: string;
  /** What its sessions share (RFC 0042): the owner's instructions, the files marked, the agents that work on it. */
  context?: ProjectContext;
}
```

### `ProjectContext` <Badge type="info" text="interface" />

The context of a project (RFC 0042 §1): what every session started in the project is given with its first turn.
Written by the owner's page, through the server only. Never in the machine's document, an event or a log.

```ts
interface ProjectContext {
  /** The owner's own text: 1 to 8000 characters. */
  instructions?: string;
  /** Files of the project's folder the owner marked: relative paths, `/` between segments, 1 to 24. */
  files?: string[];
  /** Agents of the space that work on the project: `<chart>/<agent>`, 1 to 16. */
  agents?: string[];
}
```

### `MAX_PROJECTS` <Badge type="info" text="const" />

The most projects one space has.

```ts
const MAX_PROJECTS = 32
```

### `PROJECT_TITLE_MAX` <Badge type="info" text="const" />

```ts
const PROJECT_TITLE_MAX = 60
```

### `isProjectId` <Badge type="info" text="const" />

A project id: the grammar of a space id, its reserved words (RFC 0029 §2).

```ts
const isProjectId = (id: unknown): id is string => …
```

### `PROJECT_REFUSALS` <Badge type="info" text="const" />

The refusals of the routes of a space's projects (409 or 400, `reason`; RFC 0029 §2, §3).

```ts
const PROJECT_REFUSALS = ["ProjectExists", "ProjectsFull", "ProjectPathTaken", "ProjectPathRefused", "ProjectMissing"] as const
```

### `ProjectRefusal` <Badge type="info" text="type" />

```ts
type ProjectRefusal = (typeof PROJECT_REFUSALS)[number];
```

### `projectIdProblem` <Badge type="info" text="function" />

Why an id cannot name a project, or undefined.

```ts
function projectIdProblem(id: unknown): string | undefined
```

### `pathWithin` <Badge type="info" text="const" />

Whether `inner` is `outer` or inside it (by whole segments).

```ts
const pathWithin = (inner: string, outer: string) => …
```

### `pathsOverlap` <Badge type="info" text="const" />

Two paths that are the same folder, or one inside the other.

```ts
const pathsOverlap = (a: string, b: string) => …
```

### `projectPathProblem` <Badge type="info" text="function" />

Why a path cannot be a project's, before the disk is read (400 ProjectPathRefused), or undefined: not absolute or not
normal; with `home` known, the home itself, a folder outside it, or one inside a hidden folder of it (Alta's own
folders, a runtime's, an agent's workspace are all there).

```ts
function projectPathProblem(path: unknown, home?: string): string | undefined
```

### `ProjectProblem` <Badge type="info" text="interface" />

One problem of a space's projects: `field` is the path in the file, `rule` always `spaces.projects`.

```ts
interface ProjectProblem { field: string; msg: string }
```

### `PROJECT_KEYS` <Badge type="info" text="const" />

```ts
const PROJECT_KEYS = ["id", "title", "path", "createdAt", "context"] as const
```

### `CONTEXT_KEYS` <Badge type="info" text="const" />

```ts
const CONTEXT_KEYS = ["instructions", "files", "agents"] as const
```

### `CONTEXT_INSTRUCTIONS_MAX` <Badge type="info" text="const" />

```ts
const CONTEXT_INSTRUCTIONS_MAX = 8000
```

### `MAX_CONTEXT_FILES` <Badge type="info" text="const" />

```ts
const MAX_CONTEXT_FILES = 24
```

### `CONTEXT_FILE_MAX` <Badge type="info" text="const" />

```ts
const CONTEXT_FILE_MAX = 200
```

### `MAX_CONTEXT_AGENTS` <Badge type="info" text="const" />

```ts
const MAX_CONTEXT_AGENTS = 16
```

### `CONTEXT_AGENT` <Badge type="info" text="const" />

An agent of the space, as a context names it: `<chart>/<agent>`.

```ts
const CONTEXT_AGENT = /^[a-z0-9][a-z0-9-]{0,63}\/[a-z][a-z0-9-]{0,63}$/
```

### `contextFileProblem` <Badge type="info" text="function" />

Why a path cannot be a context file, or undefined: relative to the project's folder, `/` between segments, no empty,
`.` or `..` segment, no segment that starts with a dot (the folder's hidden files: `.git`, `.env`), no control
character, 200 characters at most.

```ts
function contextFileProblem(path: unknown): string | undefined
```

### `contextText` <Badge type="info" text="function" />

What a session started in the project is given with its first turn (RFC 0042 §3): the project's title, the owner's
instructions, and the context files by their path in the session's folder with their size (`sizes`: bytes by path; a
file not found there is said missing). The files' text is not in it: the agent reads them with its own tools.
Undefined for a context that holds neither instructions nor files.

```ts
function contextText(project: Pick<Project, "title" | "context">, sizes: Readonly<Record<string, number | undefined>> = {}): string | undefined
```

### `contextProblems` <Badge type="info" text="function" />

The problems of a project's context, each `{ field, msg }` under `at`.

```ts
function contextProblems(c: unknown, at = "context"): ProjectProblem[]
```

### `projectsProblems` <Badge type="info" text="function" />

The problems of the `projects` of every space of a spaces file (rule `spaces.projects`): each list 1 to 32 projects,
each project its keys, its id (grammar, reserved, twice in a space), its title, its date, its path (absolute, normal,
inside `home` when given, not hidden) and no path of the machine twice or one inside another, in any space.

```ts
function projectsProblems(spaces: readonly unknown[], { home }: { home?: string } = {}): ProjectProblem[]
```

### `projectInstanceId` <Badge type="info" text="const" />

A project instance's id (RFC 0029 §3): `<space>/<chart>@<project>`. `@` is in no id's grammar.

```ts
const projectInstanceId = (space: string, chart: string, project: string) => …
```

### `parseProjectInstanceId` <Badge type="info" text="function" />

The space, chart and project of a project instance's id, or null.

```ts
function parseProjectInstanceId(id: unknown): { space: string; chart: string; project: string } | null
```

### `chartSegment` <Badge type="info" text="function" />

The project a chart segment of an object id names (`<chart>@<project>`), else the chart alone.

```ts
function chartSegment(seg: unknown): { chart: string; project?: string } | null
```
