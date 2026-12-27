---
title: "core/skills/store.ts"
type: "reference"
outline: [2,3]
---

# `core/skills/store.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/skills/store.ts"><code>core/skills/store.ts</code></a> · <code>npm run docs:gen</code></p>

The skills made on this machine (docs/standards/alta-skill-0.1.md, RFC 0025): a skill a flow delivered, kept by revision, and the agents it was given to. Pure rules: what a skill folder must be before it is kept, and the document that lists its revisions (`skill.json`, alta.skill/0.1). The disk is server/skills/store.mjs.

**Standards that cite this file**: [alta.skill/0.1: the skills made on a machine](/reference/advanced/specs/alta-skill-0.1)

## Exports

### `SKILL_SCHEMA` <Badge type="info" text="const" />

```ts
const SKILL_SCHEMA = "alta.skill/0.1"
```

### `SKILL_FILE` <Badge type="info" text="const" />

```ts
const SKILL_FILE = "SKILL.md"
```

### `SKILL_SLUG` <Badge type="info" text="const" />

A learned skill's name: the `name` of its SKILL.md, and its folder in the store.

```ts
const SKILL_SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/
```

### `MAX_SKILL_FILES` <Badge type="info" text="const" />

```ts
const MAX_SKILL_FILES = 200
```

### `MAX_SKILL_BYTES` <Badge type="info" text="const" />

```ts
const MAX_SKILL_BYTES = 2 * 1024 * 1024
```

### `MAX_SKILL_DESCRIPTION` <Badge type="info" text="const" />

```ts
const MAX_SKILL_DESCRIPTION = 1024
```

### `SKILL_EXTENSIONS` <Badge type="info" text="const" />

The files a skill a flow made may hold: text an agent reads, never a program or an archive.

```ts
const SKILL_EXTENSIONS = [".md", ".txt", ".json", ".yaml", ".yml", ".csv"] as const
```

### `SkillEntry` <Badge type="info" text="interface" />

One file of a skill folder, as the disk shows it: its path under the folder, its size, and what it is.

```ts
interface SkillEntry { path: string; bytes: number; kind: "file" | "dir" | "link" | "other" }
```

### `SkillRevision` <Badge type="info" text="interface" />

```ts
interface SkillRevision {
  n: number;
  at: string;
  /** The flow and the run that made it. */
  flow?: string;
  run?: string;
  /** The runtime whose agent learned it on its own, and that agent's runtime name. */
  runtime?: string;
  agent?: string;
  /** The space of that agent: another space sees neither the revision nor its text. */
  space?: string;
}
```

### `SkillMaker` <Badge type="info" text="type" />

Who made a revision: a run of a flow, or an agent that learned on its own.

```ts
type SkillMaker = Omit<SkillRevision, "n" | "at">;
```

### `SkillGiven` <Badge type="info" text="interface" />

```ts
interface SkillGiven { agent: string; revision: number; at: string }
```

### `SkillDoc` <Badge type="info" text="interface" />

```ts
interface SkillDoc {
  schema: typeof SKILL_SCHEMA;
  slug: string;
  description: string;
  /** The revision an agent gets when none is named. */
  current: number;
  /** The owner chose `current`: a new revision does not take its place. */
  pinned?: boolean;
  revisions: SkillRevision[];
  given?: SkillGiven[];
}
```

### `skillFront` <Badge type="info" text="function" />

The front matter of a SKILL.md: its `name` and `description`; null when there is none.

```ts
function skillFront(text: string): { name?: string; description?: string } | null
```

### `readableFront` <Badge type="info" text="function" />

The text of a SKILL.md whose front matter every YAML reader takes: a plain `description` that holds a colon and a space
("Use when …; source: …") is no YAML text, and a strict reader refuses the whole front matter. It is written again
between double quotes, its words unchanged; anything else is left as it is.

```ts
function readableFront(text: string): string
```

### `skillFolderProblems` <Badge type="info" text="function" />

Why a folder cannot be kept as a skill (empty: it can). `entries`: every file and folder under it; `skillMd`: the
text of its SKILL.md (undefined when there is none). `learned`: an agent wrote it while it worked, and may have
put a script or an image beside its text; the runtime checked those when they were written.

```ts
function skillFolderProblems(entries: SkillEntry[], skillMd: string | undefined, { learned = false } = {}): string[]
```

### `withRevision` <Badge type="info" text="function" />

The document once a new revision is kept. A revision the same run already added is not added twice (`added: false`,
with its number). The new revision becomes `current` unless the owner pinned one.

```ts
function withRevision(doc: SkillDoc | null, slug: string, description: string, { at, ...by }: { at: string } & SkillMaker): { doc: SkillDoc; n: number; added: boolean }
```

### `backTo` <Badge type="info" text="function" />

The document once an agent's own copy of the skill reads as revision `n`, which the store has: an agent that went
back to an earlier text. That revision is `current` again, unless the owner pinned one.

```ts
function backTo(doc: SkillDoc, n: number): SkillDoc
```

### `withGiven` <Badge type="info" text="function" />

The document once `agent` has revision `revision`: one line per agent, the latest.

```ts
function withGiven(doc: SkillDoc, agent: string, revision: number, at: string): SkillDoc
```

### `withoutGiven` <Badge type="info" text="function" />

The document without `agent` (the skill was taken back).

```ts
function withoutGiven(doc: SkillDoc, agent: string): SkillDoc
```

### `withCurrent` <Badge type="info" text="function" />

The document with `revision` as the one agents get, kept there (`pinned`) until the owner chooses again; null when it has no such revision.

```ts
function withCurrent(doc: SkillDoc, revision: number): SkillDoc | null
```

### `skillDocProblems` <Badge type="info" text="function" />

Why a `skill.json` is not one (empty: it is).

```ts
function skillDocProblems(v: unknown): string[]
```
