---
title: "core/charts/knowledge.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/knowledge.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/knowledge.ts"><code>core/charts/knowledge.ts</code></a> · <code>npm run docs:gen</code></p>

What a chart says of the knowledge of its space (alta-chart-0.1 §9b, docs/standards/alta-knowledge-0.1.md §3): the blocks of the profile its agents may propose, the space blocks another chart declares that its agents read, and the kinds of documents its agents write. This module checks the field and the agents' knowledge tools (rules `chart.knowledge`, `chart.knowledge-kind`, `chart.knowledge-tool`, `chart.knowledge-unused`), and gives what the install reads: the blocks a chart may name, what a new version widens, the lines of the consent, and a disagreement between two charts of one space on a block. Pure.

**Standards that cite this file**: [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `KNOWLEDGE_SCOPES` <Badge type="info" text="const" />

```ts
const KNOWLEDGE_SCOPES = ["space", "chart"] as const
```

### `KnowledgeScope` <Badge type="info" text="type" />

```ts
type KnowledgeScope = (typeof KNOWLEDGE_SCOPES)[number];
```

### `BlockDecl` <Badge type="info" text="interface" />

A block of the profile a chart declares: its agents may propose it.

```ts
interface BlockDecl { id: string; scope: KnowledgeScope; title: T; hint?: T; ask?: T; max?: number }
```

### `KindDecl` <Badge type="info" text="interface" />

A kind of document a chart's agents write. On the machine it is `<chart id>.<kind>`.

```ts
interface KindDecl { kind: string; title: T; max?: number; fresh?: string }
```

### `Knowledge` <Badge type="info" text="interface" />

```ts
interface Knowledge { blocks?: BlockDecl[]; reads?: string[]; writes?: KindDecl[] }
```

### `MAX_BLOCKS` <Badge type="info" text="const" />

```ts
const MAX_BLOCKS = 12
```

### `MAX_READS` <Badge type="info" text="const" />

```ts
const MAX_READS = 24
```

### `MAX_WRITES` <Badge type="info" text="const" />

```ts
const MAX_WRITES = 12
```

### `FRESH` <Badge type="info" text="const" />

`fresh`: how long a document of the kind stays current, in days, 1d to 365d.

```ts
const FRESH = /^([1-9][0-9]{0,2})d$/
```

### `FRESH_DAYS` <Badge type="info" text="const" />

```ts
const FRESH_DAYS = { min: 1, max: 365 } as const
```

### `BLOCK_KEYS` <Badge type="info" text="const" />

```ts
const BLOCK_KEYS = ["$comment", "id", "scope", "title", "hint", "ask", "max"] as const
```

### `KIND_KEYS` <Badge type="info" text="const" />

```ts
const KIND_KEYS = ["$comment", "kind", "title", "max", "fresh"] as const
```

### `KNOWLEDGE_KEYS` <Badge type="info" text="const" />

```ts
const KNOWLEDGE_KEYS = ["$comment", "blocks", "reads", "writes"] as const
```

### `KNOWLEDGE_TOOLS` <Badge type="info" text="const" />

The Alta tools of the knowledge of a space (alta-runtime-0.1 §6).

```ts
const KNOWLEDGE_TOOLS = ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"] as const
```

### `KNOWLEDGE_MCP` <Badge type="info" text="const" />

The MCP names of the same tools, which a chart never writes: the Alta tool instead.

```ts
const KNOWLEDGE_MCP = /^mcp\.alta\.knowledge_(read|search|write|propose)$/
```

### `knowledgeToolFor` <Badge type="info" text="const" />

The Alta tool to write in place of an MCP name of a knowledge tool, or undefined.

```ts
const knowledgeToolFor = (t: unknown): string | undefined => …
```

### `freshMs` <Badge type="info" text="const" />

Milliseconds of a `fresh` duration, or null.

```ts
const freshMs = (d: unknown): number | null => …
```

### `knowledgeOf` <Badge type="info" text="const" />

The field of a chart that declares its knowledge, or undefined.

```ts
const knowledgeOf = (c: unknown): Knowledge | undefined => …
```

### `perSpace` <Badge type="info" text="function" />

Is the chart installed once per space (RFC 0020 §3)? Kinds `agent` and `team` are by default; a `module` or `content`
chart only when it says `space.scope: "space"`; `system`, `runtime`, `package` and `skill` never.

```ts
function perSpace(c: { kind?: unknown; space?: unknown }): boolean
```

### `knowledgeProblems` <Badge type="info" text="function" />

The problems of a chart's `knowledge` and of its agents' knowledge tools. `say` an error, `warn` a warning; each
with its rule and the field it is about.

```ts
function knowledgeProblems(c: { id?: unknown; kind?: unknown; space?: unknown; knowledge?: unknown; agents?: unknown }, say: Say, warn: Say): void
```

### `readableBlocks` <Badge type="info" text="function" />

The keys of the blocks a chart's agents may read: those it declares (a chart block as `<chart id>/<id>`) and its reads.

```ts
function readableBlocks(c: { id: string; knowledge?: Knowledge }): string[]
```

### `requirableBlocks` <Badge type="info" text="function" />

The names a flow of this chart may write in `requires.blocks` (alta-flow-0.1 §3.2): the ids of the blocks it
declares or reads, and a chart block also as `<chart id>/<id>`.

```ts
function requirableBlocks(c: { id: string; knowledge?: Knowledge }): string[]
```

### `profileKey` <Badge type="info" text="function" />

The key in the profile of a block a flow of this chart names: a chart block written by its id becomes `<chart id>/<id>`.

```ts
function profileKey(c: { id: string; knowledge?: Knowledge }, name: string): string
```

### export … <Badge type="info" text="re-export" />

Re-exported for a caller that checks a requirement with the chart at hand.

```ts
export type { BlockNeed };
```

### `knowledgeWidenings` <Badge type="info" text="function" />

What a new version adds to the knowledge the owner agreed to (alta-chart-0.1 §8, "Widening"): a block, a read, a kind.
A knowledge tool newly allowed is a `tool` widening already. A wider `max` is not one.

```ts
function knowledgeWidenings(old: { id: string; knowledge?: Knowledge }, next: { id: string; knowledge?: Knowledge }): string[]
```

### `blockConflict` <Badge type="info" text="function" />

Two charts of one space that declare the same `space` block must agree on its `max` (§1): the first chart installed
that declares it with another `max`, or undefined. `installed`: the other charts of the space, in the order they
were installed.

```ts
function blockConflict(chart: { id: string; knowledge?: Knowledge }, installed: readonly { id: string; knowledge?: Knowledge }[]): { block: string; chart: string; max: number } | undefined
```

### `knowledgeLines` <Badge type="info" text="function" />

The lines of the consent (§"How it is shown"), one per declaration, in each language. `space`: the space it is
installed in; `filled`: the space blocks some chart of the space declares (a read of another block gets a line that
says no chart fills it yet).

```ts
function knowledgeLines(c: { id: string; knowledge?: Knowledge }, space?: string, filled?: ReadonlySet<string>): { en: string[]; fr: string[] }
```
