---
title: "core/memory/memory.ts"
type: "reference"
outline: [2,3]
---

# `core/memory/memory.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/memory/memory.ts"><code>core/memory/memory.ts</code></a> · <code>npm run docs:gen</code></p>

The memory of a space, as a page can show it (alta.memory/0.2, docs/standards/alta-memory-0.2.md, RFC 0084). The memory itself is in GBrain, the brain of this machine: one source of it a space, whose pages (a person, a project, an idea, an experience, a book, and the sources they come from) are Markdown files GBrain keeps. `brain.ts` reads them. What GBrain does not hold (how far the reading is, the sources followed, the questions that wait) is one small document the chart that writes the memory keeps, `memory/state.json` in the folder of its instance. This module is pure: the state's format and validator, the memory once read, and what the routes give of it (the index, one page, some months). It knows no chart.

**Standards that cite this file**: [alta.memory/0.2: the memory of a space, in GBrain](/reference/advanced/specs/alta-memory-0.2)

## Exports

### `MEMORY_SCHEMA` <Badge type="info" text="const" />

```ts
const MEMORY_SCHEMA = "alta.memory/0.2"
```

### `MEMORY_FILE` <Badge type="info" text="const" />

The state, in the folder of a chart's instance.

```ts
const MEMORY_FILE = "memory/state.json"
```

### `BRAIN_SOURCE` <Badge type="info" text="const" />

The id of a source of GBrain.

```ts
const BRAIN_SOURCE = /^[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?$/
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
const MAX_MEMORY_BYTES = 4 * 1024 * 1024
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

### `MAX_MEMORY_KINDS` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_KINDS = 40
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
  /** The id of a source of the memory. */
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

### `MemoryFact` <Badge type="info" text="interface" />

A fact GBrain keeps of a page, a line of its table of facts: what is said, and who stands behind it. `owner`: the
owner's own words, added or confirmed by hand; `sources`: read in a source, as it was said; `brain`: understood by a
reader, or a fact another agent kept. `row` is the number of the line, on a fact the memory read in a source and on
the owner's own: by it the owner settles the line. `open` marks one that waits for the owner (understood, or
contested between readings). `denied` marks the owner's word that something is false: it is corrected, not left out.
`ended` marks what a later sentence ended (a move, a stop, a change of mind): it is told as what was said before,
and the owner keeps it as current, leaves it out or corrects it.

```ts
interface MemoryFact { said: string; by: "owner" | "sources" | "brain"; /** YYYY-MM-DD: true since that day. */ since?: string; row?: number; open?: true; contested?: true; denied?: true; ended?: true }
```

### `MAX_MEMORY_FACTS` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_FACTS = 200
```

### `MAX_MEMORY_NAMES` <Badge type="info" text="const" />

```ts
const MAX_MEMORY_NAMES = 20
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
  /** The other names it goes by, and the facts GBrain keeps of it. */
  names?: string[]; facts?: MemoryFact[];
  /** Its moments, oldest first. */
  path: MemoryMoment[];
  /** The day it was written, for a page that has no moment. */
  written?: string;
}
```

### `MemorySource` <Badge type="info" text="interface" />

`text`: its page in the brain holds what it says, which the routes give (`MemorySourceText`).

```ts
interface MemorySource { id: string; kind: string; title: string; text?: true }
```

### `MemorySourceText` <Badge type="info" text="interface" />

What a source says, as its page in the brain holds it; `cut` when only its beginning is given.

```ts
interface MemorySourceText extends Omit<MemorySource, "text"> { says: string; cut?: true }
```

### `MemoryFollowed` <Badge type="info" text="interface" />

A source looked at on its own: whether it is on, the last look, the last arrival, what was taken and what waits.

```ts
interface MemoryFollowed { id: string; title: string; on: boolean; looked?: string; arrived?: string; taken: number; waiting: number; problem?: Said }
```

### `MemoryQuestion` <Badge type="info" text="interface" />

```ts
interface MemoryQuestion { statement: string; why?: string }
```

### `MemoryState` <Badge type="info" text="interface" />

The document the chart keeps beside the brain.

```ts
interface MemoryState {
  schema: typeof MEMORY_SCHEMA;
  /** When it was written (ISO 8601). */
  at: string;
  /** The source of GBrain that holds the memory of this space; left out until the first page is written. */
  source?: string;
  /** The sources kept, those already read, and those kept by kind. */
  counts: { sources: number; read: number; kinds: [string, number][] };
  /** Nothing is read until the owner chooses how much: the sources that arrive are kept and wait. */
  stopped?: true;
  followed?: MemoryFollowed[];
  questions?: MemoryQuestion[];
}
```

### `MemoryPages` <Badge type="info" text="interface" />

What the brain holds of the memory, once read (`brain.ts`).

```ts
interface MemoryPages {
  sources: MemorySource[];
  pages: MemoryPage[];
  /** `[page id, page id, weight]`: how many sources speak of both, and one more when a page names the other. */
  links: [string, string, number][];
}
```

### `Memory` <Badge type="info" text="interface" />

```ts
interface Memory extends Omit<MemoryState, "schema">, MemoryPages {}
```

### `checkMemory` <Badge type="info" text="function" />

The problems of the state of a memory (empty: it is one). Rules `memory.schema`, `memory.field`, `memory.ref`.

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
  counts: { sources: number; read: number; /** The sources kept by kind, the most frequent first. */ kinds: [string, number][] };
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

The index of a memory: the pages with the most moments first.

```ts
function memoryIndex(m: Memory): MemoryIndex
```

### `memoryPage` <Badge type="info" text="function" />

One page of a memory, or undefined.

```ts
function memoryPage(m: Memory, id: string): MemoryPageWhole | undefined
```

### `memorySaid` <Badge type="info" text="function" />

What a source says, from texts kept by its id (the example's memory), or undefined.

```ts
function memorySaid(m: Memory, says: Record<string, string>, id: string): MemorySourceText | undefined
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
function memoryMoments(m: Memory, from: string, to: string): MemoryLine[]
```
