---
title: "core/memory/brain.ts"
type: "reference"
outline: [2,3]
---

# `core/memory/brain.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/memory/brain.ts"><code>core/memory/brain.ts</code></a> · <code>npm run docs:gen</code></p>

The pages of the memory as GBrain keeps them (docs/standards/alta-memory-0.2.md §2): one Markdown file a page, in the folder of the memory's source. GBrain writes the files and indexes them; this module reads one, and puts the pages of a source together (the sources they come from, what links them). Pure: the server lends the files.

**Standards that cite this file**: [alta.memory/0.2: the memory of a space, in GBrain](/reference/advanced/specs/alta-memory-0.2)

## Exports

### `BRAIN_SUMMARY` <Badge type="info" text="const" />

The sections of a page that are read, by their title.

```ts
const BRAIN_SUMMARY = "Executive Summary"
```

### `BRAIN_EVOLUTION` <Badge type="info" text="const" />

```ts
const BRAIN_EVOLUTION = "How it changed"
```

### `BRAIN_CHANGE` <Badge type="info" text="const" />

What begins the line of a moment that says what it changes.

```ts
const BRAIN_CHANGE = "Change:"
```

### `BrainPage` <Badge type="info" text="type" />

A page of GBrain as this module reads it: a page of the memory with the pages it names, or a source.

```ts
type BrainPage = { page: MemoryPage; names: string[] } | { source: MemorySource };
```

### `frontmatter` <Badge type="info" text="function" />

The words of a frontmatter GBrain writes: `key: value` at the first level, a value folded under its key put back on one line. Lists and objects are left out.

```ts
function frontmatter(text: string): { fields: Record<string, string>; body: string }
```

### `listOf` <Badge type="info" text="function" />

A list of words of a frontmatter, on its line (`aliases: ["a", "b"]`) or under its key (`  - a`), as GBrain writes one.

```ts
function listOf(text: string, key: string): string[]
```

### `BRAIN_OWNER_SAID` <Badge type="info" text="const" />

```ts
const BRAIN_OWNER_SAID = "user_said"
```

### `BRAIN_OWNER_SAID_FALSE` <Badge type="info" text="const" />

Where the owner's word that a fact is false comes from.

```ts
const BRAIN_OWNER_SAID_FALSE = `${BRAIN_OWNER_SAID} · false`
```

### `BRAIN_OWNER_SAID_ENDED` <Badge type="info" text="const" />

Where a fact the owner confirmed comes from, once a later sentence ended it.

```ts
const BRAIN_OWNER_SAID_ENDED = `${BRAIN_OWNER_SAID} · ended`
```

### `BRAIN_READ` <Badge type="info" text="const" />

Where a fact read in a source comes from: `<page of the source> · <owner | people/<slug> | none> · <said | understood | contested>`.

```ts
const BRAIN_READ = /^(sources\/\S+) · (owner|none|people\/[a-z0-9-]+) · (said|understood|contested|ended)$/
```

### `brainSourceSays` <Badge type="info" text="const" />

What the page of a source says: its text, without its frontmatter nor the table of facts GBrain keeps under it.

```ts
const brainSourceSays = (text: string): string => …
```

### `brainPage` <Badge type="info" text="function" />

One page of GBrain, by its slug and its Markdown; undefined when it is neither a page of the memory nor a source.

```ts
function brainPage(slug: string, text: string): (BrainPage & { loose?: MemorySource[] }) | undefined
```

### `brainMemory` <Badge type="info" text="function" />

The pages of a source of GBrain put together: a source a line names and that has no page is known by its slug.

```ts
function brainMemory(read: Iterable<ReturnType<typeof brainPage>>): MemoryPages
```
