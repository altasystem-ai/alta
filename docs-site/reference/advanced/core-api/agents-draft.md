---
title: "core/agents/draft.ts"
type: "reference"
outline: [2,3]
---

# `core/agents/draft.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/agents/draft.ts"><code>core/agents/draft.ts</code></a> · <code>npm run docs:gen</code></p>

An agent made by talking (docs/standards/alta-agent-draft-0.1.md, RFC 0062). The owner says what they want to an agent of the machine; that agent writes a DRAFT, one small document; Alta checks it, shows it in plain words, and turns it into an Agent Chart of the owner's own, which is then checked and installed like any chart. The agent never writes a chart, and never names an agent or a skill Alta did not list to it. Pure: the format, its rules, the chart it makes.

**Standards that cite this file**: [alta.agent-draft/0.1: an agent made by talking](/reference/advanced/specs/alta-agent-draft-0.1)

## Exports

### `DRAFT_SCHEMA` <Badge type="info" text="const" />

```ts
const DRAFT_SCHEMA = "alta.agent-draft/0.1"
```

### `DAYS` <Badge type="info" text="const" />

```ts
const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const
```

### `Day` <Badge type="info" text="type" />

```ts
type Day = (typeof DAYS)[number];
```

### `CAN` <Badge type="info" text="const" />

What an agent may be allowed besides answering, remembering and reading its own files. Closed: a program is never one.

```ts
const CAN = { web: ["web.search", "web.fetch"], files: ["fs.write", "fs.edit"] } as const
```

### `Can` <Badge type="info" text="type" />

```ts
type Can = keyof typeof CAN;
```

### `DELIVER` <Badge type="info" text="const" />

Where the messages of its tasks go: the owner's channel, or the machine's own page.

```ts
const DELIVER = ["channel", "alta"] as const
```

### `DraftTask` <Badge type="info" text="interface" />

What the agent does on its own. `days`: absent, every day.

```ts
interface DraftTask { title: string; at: string; days?: Day[]; do: string }
```

### `WrittenSkill` <Badge type="info" text="interface" />

A skill written in the conversation.

```ts
interface WrittenSkill { name: string; about: string; text: string }
```

### `MadeSkill` <Badge type="info" text="interface" />

A skill to make from books, videos and articles on a subject, those of one person when `person` is said: a flow makes it, the agent does not wait for it.

```ts
interface MadeSkill { from: "sources"; subject: string; person?: string; purpose: string }
```

### `DraftSkill` <Badge type="info" text="type" />

A string is an id Alta listed: `<chart>/<slug>` (a skill Alta has), `@owner/slug` (a public one), or a skill kept on this machine.

```ts
type DraftSkill = string | WrittenSkill | MadeSkill;
```

### `AgentDraft` <Badge type="info" text="interface" />

```ts
interface AgentDraft {
  name: string;
  emoji?: string;
  /** What it is for, in one sentence. */
  role: string;
  /** The agent of the catalog it starts from. */
  from?: string;
  /** How it works and speaks, what it never does: the text it will read. */
  how: string;
  tasks?: DraftTask[];
  /** Added to those of the agent it starts from. */
  skills?: DraftSkill[];
  /** Those of the agent it starts from that it does not take. */
  without?: string[];
  /** Words to look for among the public skills: Alta answers with what it finds, and does not keep the field. */
  search?: string;
  can?: Can[];
  deliver?: (typeof DELIVER)[number];
}
```

### `LIMITS` <Badge type="info" text="const" />

```ts
const LIMITS = { name: 40, role: 240, how: 8000, tasks: 12, title: 80, do: 1500, skills: 16, about: 300, text: 40_000, subject: 120, …
```

### `CUT` <Badge type="info" text="const" />

Ends a text that was shortened to fit what the agent is given: a draft that holds it lost words.

```ts
const CUT = "[cut here]"
```

### `isWritten` <Badge type="info" text="const" />

```ts
const isWritten = (s: DraftSkill): s is WrittenSkill => …
```

### `isMade` <Badge type="info" text="const" />

```ts
const isMade = (s: DraftSkill): s is MadeSkill => …
```

### `tidied` <Badge type="info" text="function" />

A draft as its writer meant it: a field left blank is one left out, and `deliver` says nothing without tasks.

```ts
function tidied(d: unknown): unknown
```

### `Known` <Badge type="info" text="interface" />

What the draft may name: the ids Alta really has, or read for this conversation.

```ts
interface Known { agents: ReadonlySet<string>; skills: ReadonlySet<string> }
```

### `draftProblems` <Badge type="info" text="function" />

What is wrong with a draft, in words its writer can follow ([]: nothing).

```ts
function draftProblems(d: unknown, known: Known): string[]
```

### `Sources` <Badge type="info" text="interface" />

Where the books of a skill to make are. Every way can be used with the others.

```ts
interface Sources {
  /** Files sent to the server. */
  copies?: string[];
  /** A folder of the computer: read, never changed. */
  folder?: string;
  /** Titles, one per line, that Alta Library has or looks for a free copy of. */
  books?: string;
  /** The run of the flow that makes the skill. */
  run?: string;
}
```

### `sourcesProblems` <Badge type="info" text="function" />

```ts
function sourcesProblems(b: unknown): string[]
```

### `slugOf` <Badge type="info" text="const" />

A name as an id: no accent, small letters, digits and dashes.

```ts
const slugOf = (name: string, max = 32): string => …
```

### `slugOfSkill` <Badge type="info" text="const" />

The folder of a skill in the chart.

```ts
const slugOfSkill = (s: DraftSkill): string => …
```

### `skillsWith` <Badge type="info" text="const" />

What the agent knows: the skills of the one it starts from (their ids), but those left out, then its own.

```ts
const skillsWith = (d: AgentDraft, base: readonly string[]): DraftSkill[] => …
```

### `chartIdOf` <Badge type="info" text="function" />

The chart's id: the agent's name, never one that is taken.

```ts
function chartIdOf(name: string, taken: (id: string) => boolean): string
```

### `ChartFile` <Badge type="info" text="interface" />

```ts
interface ChartFile { path: string; content: string }
```

### `Material` <Badge type="info" text="interface" />

What the draft takes from elsewhere, read by the server: the files of each skill, and the texts of the agent it starts from.

```ts
interface Material {
  /** By the id the draft names: the files of the skill's folder. */
  skills: Record<string, { title?: { en: string; fr: string }; files: ChartFile[] }>;
  /** The files of the agent it starts from (its own texts, not its skills). */
  base?: { files: ChartFile[]; allow: string[] };
}
```

### `scheduleOf` <Badge type="info" text="const" />

A schedule: every day at an hour, or an hour on some days, in the owner's time zone.

```ts
const scheduleOf = (t: DraftTask): { daily: string } | { cron: string; tz: "owner" } => …
```

### `chartFiles` <Badge type="info" text="function" />

The files of the owner's own chart, made from a draft that has no problem.

```ts
function chartFiles(d: AgentDraft, a: { id: string; version?: string; material: Material }): ChartFile[]
```
