---
title: "core/memory/memory.ts"
type: "reference"
outline: [2,3]
---

# `core/memory/memory.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/memory/memory.ts"><code>core/memory/memory.ts</code></a> · <code>npm run docs:gen</code></p>

The memory a chart keeps for its owner, as a page can show it (alta.memory/0.1, docs/standards/alta-memory-0.1.md, RFC 0083). A chart whose flows read the owner's sources (conversations, recordings, notes) writes one document, `memory/memory.json` in the folder of its instance: the pages of the memory (an idea, a project, a person, an experience, a book) with their path moment by moment, what links them, the sources they come from, the sources followed and the questions that wait. The server reads it for the page Memory of the app and gives it in two parts: the index (every page without its path, what the graph and the timeline draw) and one page whole. This module is the format, pure: the names, the limits, the validator, the index and one page. It knows no chart.

**Standards that cite this file**: [alta.memory/0.1: the memory a chart keeps for its owner](/reference/advanced/specs/alta-memory-0.1)

## Exports

### `MEMORY_SCHEMA` <Badge type="info" text="const" />

```ts
const MEMORY_SCHEMA = "alta.memory/0.1"
```

### `MEMORY_FILE` <Badge type="info" text="const" />

The document, in the folder of a chart's instance.

```ts
const MEMORY_FILE = "memory/memory.json"
```

### `MEMORY_KINDS` <Badge type="info" text="const" />

The kinds of pages: a closed list, each with its colour and its word in the app.

```ts
const MEMORY_KINDS = ["idea", "project", "person", "experience", "book"] as const
```

### `MemoryKind` <Badge type="info" text="type" />

```ts
type MemoryKind = (typeof MEMORY_KINDS)[number];
```

### `MEMORY_WHOSE` <Badge type="info" text="const" />

Whose a project or a book is.

```ts
const MEMORY_WHOSE = ["owner", "person", "other", "unknown"] as const
```

### `MAX_MEMORY_BYTES` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_BYTES = 64 * 1024 * 1024
```

### `MAX_MEMORY_PAGES` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_PAGES = 5000
```

### `MAX_MEMORY_LINKS` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_LINKS = 40_000
```

### `MAX_MEMORY_MOMENTS` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_MOMENTS = 2000
```

### `MAX_MEMORY_SOURCES` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_SOURCES = 50_000
```

### `MAX_MEMORY_QUESTIONS` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_QUESTIONS = 200
```

### `MAX_MEMORY_FOLLOWED` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_FOLLOWED = 16
```

### `MEMORY_TITLE_MAX` <Badge type="info" text="const" />

The longest title, and the longest text (a synthesis, a quote), in characters.

```ts
const MEMORY_TITLE_MAX = 200
```

### `MEMORY_TEXT_MAX` <Badge type="info" text="const" />

```ts
const MEMORY_TEXT_MAX = 4000
```

### `MemoryMoment` <Badge type="info" text="interface" />

One moment of a page's path: the day, the source, what it says, and the words quoted when there are some.

```ts
interface MemoryMoment {
  /** YYYY-MM-DD. */
  date: string;
  /** The id of a source of the document. */
  source: string;
  said: string;
  /** Words found in the source, as they were said. */
  quote?: string;
  /** Who says the quote: `owner`, or the label of the voice; left out: not known. */
  who?: string;
  /** What this moment changes, in the synthesis of the page. */
  change?: string;
}
```

### `MemoryWhose` <Badge type="info" text="interface" />

Whose a project or a book is; `sure` is false when it was understood by a reader and not confirmed.

```ts
interface MemoryWhose { is: (typeof MEMORY_WHOSE)[number]; person?: string; sure: boolean }
```

### `MemoryPage` <Badge type="info" text="interface" />

```ts
interface MemoryPage {
  id: string; kind: MemoryKind; title: string;
  about?: string;
  /** Where it is now, and how it changed: texts an AI wrote from the path. */
  today?: string; evolution?: string;
  whose?: MemoryWhose;
  /** Its moments, oldest first, at least one. */
  path: MemoryMoment[];
}
```

### `MemorySource` <Badge type="info" text="interface" />

```ts
interface MemorySource { id: string; kind: string; title: string }
```

### `MemoryFollowed` <Badge type="info" text="interface" />

A source looked at on its own: whether it is on, the last look, the last arrival, what was taken and what waits.

```ts
interface MemoryFollowed { id: string; title: string; on: boolean; looked?: string; arrived?: string; taken: number; waiting: number; problem?: string }
```

### `MemoryQuestion` <Badge type="info" text="interface" />

```ts
interface MemoryQuestion { statement: string; why?: string }
```

### `MemoryDocument` <Badge type="info" text="interface" />

```ts
interface MemoryDocument {
  schema: typeof MEMORY_SCHEMA;
  /** When it was written (ISO 8601). */
  at: string;
  /** The sources kept, and those already read. */
  counts: { sources: number; read: number };
  /** Nothing is read until the owner chooses how much: the sources that arrive are kept and wait. */
  stopped?: true;
  sources: MemorySource[];
  pages: MemoryPage[];
  /** `[page id, page id, weight]`: how many sources speak of both. */
  links: [string, string, number][];
  followed?: MemoryFollowed[];
  questions?: MemoryQuestion[];
}
```

### `checkMemory` <Badge type="info" text="function" />

The problems of a memory document (empty: it is one). Rules `memory.schema`, `memory.field`, `memory.ref`.

```ts
function checkMemory(input: unknown): string[]
```

### `MemoryIndexPage` <Badge type="info" text="interface" />

A page in the index: everything but its path, which is counted by month.

```ts
interface MemoryIndexPage {
  id: string; kind: MemoryKind; title: string; about?: string; whose?: MemoryWhose;
  /** The days of its first and last moment, and how many it has. */
  first: string; last: string; moments: number;
  /** `[YYYY-MM, moments]`, oldest first: what the timeline and the replay draw. */
  months: [string, number][];
}
```

### `MemoryIndex` <Badge type="info" text="interface" />

```ts
interface MemoryIndex {
  at: string;
  counts: { sources: number; read: number; /** The sources by kind, the most frequent first. */ kinds: [string, number][] };
  /** Nothing is read until the owner chooses how much. */
  stopped?: true;
  pages: MemoryIndexPage[];
  links: [string, string, number][];
  followed: MemoryFollowed[];
  questions: MemoryQuestion[];
}
```

### `MemoryPageWhole` <Badge type="info" text="interface" />

One page whole, each moment with its source, and who speaks in it: the quotes of the owner, of others, their labels.

```ts
interface MemoryPageWhole extends Omit<MemoryPage, "path"> {
  path: (Omit<MemoryMoment, "source"> & { source: MemorySource })[];
  spoken: { owner: number; others: number; voices: string[] };
}
```

### `memoryIndex` <Badge type="info" text="function" />

The index of a memory that passes `checkMemory`: the pages with the most moments first.

```ts
function memoryIndex(m: MemoryDocument): MemoryIndex
```

### `memoryPage` <Badge type="info" text="function" />

One page of a memory that passes `checkMemory`, or undefined.

```ts
function memoryPage(m: MemoryDocument, id: string): MemoryPageWhole | undefined
```

### `MemoryLine` <Badge type="info" text="interface" />

A moment with the page it is on: a line of the timeline.

```ts
interface MemoryLine extends Omit<MemoryMoment, "source" | "change"> { page: string; source: MemorySource }
```

### `MAX_MEMORY_LINES` <Badge type="info" text="const" />

The most lines the timeline is given at once.

```ts
const MAX_MEMORY_LINES = 300
```

### `memoryMoments` <Badge type="info" text="function" />

The moments of a memory from one month to another (YYYY-MM, both included), oldest first.

```ts
function memoryMoments(m: MemoryDocument, from: string, to: string): MemoryLine[]
```
