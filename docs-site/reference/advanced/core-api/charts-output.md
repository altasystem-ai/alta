---
title: "core/charts/output.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/output.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/output.ts"><code>core/charts/output.ts</code></a> · <code>npm run docs:gen</code></p>

What a chart makes (`output`, docs/standards/alta-chart-extensions-0.2.md §9b, RFC 0057): named sections, each of a block type of Alta's, the limits of the page, and the editions made of them. The owner's choices within it are in the chart's preferences (§9a). A model fills the blocks with data; the engine's command `alta-output` (engine/lib/alta_output.py) checks, lays out, counts the pages and cuts. Pure: the declaration's types and rules.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `BLOCK_TYPES` <Badge type="info" text="const" />

The block types (closed): what each holds, and one renderer per rendering, are the engine's (engine/lib/alta_output.py).

```ts
const BLOCK_TYPES = ["text", "callout", "list", "checklist", "timeline", "facts", "lines"] as const
```

### `BlockType` <Badge type="info" text="type" />

```ts
type BlockType = (typeof BLOCK_TYPES)[number];
```

### `RENDERINGS` <Badge type="info" text="const" />

```ts
const RENDERINGS = ["page", "message", "speech"] as const
```

### `Rendering` <Badge type="info" text="type" />

```ts
type Rendering = (typeof RENDERINGS)[number];
```

### `PAGE_SIZES` <Badge type="info" text="const" />

```ts
const PAGE_SIZES = ["A4", "A5", "Letter"] as const
```

### `DENSITIES` <Badge type="info" text="const" />

```ts
const DENSITIES = ["comfortable", "dense"] as const
```

### `OUTPUT_LIMITS` <Badge type="info" text="const" />

```ts
const OUTPUT_LIMITS = { sections: 24, editions: 8, items: 30, chars: 6000, pages: 10, custom: 8, ask: 400, theme: 32 * 1024 } as const
```

### `OUTPUT_ID` <Badge type="info" text="const" />

```ts
const OUTPUT_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `OutputSection` <Badge type="info" text="interface" />

```ts
interface OutputSection {
  type: BlockType;
  title: T2;
  /** What to write there, for the model, in English. */
  ask?: string;
  /** The most items (8), for a type that holds items. */
  max?: number;
  /** The most characters (1200), for a type that holds one text. */
  maxChars?: number;
  /** Where the section is shown. Absent: every rendering of the edition. */
  renderings?: Rendering[];
}
```

### `OutputEdition` <Badge type="info" text="interface" />

```ts
interface OutputEdition {
  title: T2;
  /** Its sections by default, in order. `page`: a new page starts with that section, with a title or not. */
  sections: (string | { id: string; page: true | T2 })[];
  /** Those the owner cannot leave out. */
  required?: string[];
  /** Absent: every rendering of the output. */
  renderings?: Rendering[];
}
```

### `Output` <Badge type="info" text="interface" />

```ts
interface Output {
  /** What it can be made as. */
  renderings: Rendering[];
  /** The printed page, when `page` is a rendering. `theme`: a .css file of the chart. */
  page?: { size: (typeof PAGE_SIZES)[number]; maxPages: number; theme?: string; density?: (typeof DENSITIES)[number][] };
  sections: Record<string, OutputSection>;
  editions: Record<string, OutputEdition>;
  /** The sections that lose items when the page is too long, the first one first. */
  cut?: string[];
  /** The owner's own sections: how many (3), of which types (all), how long (8 items). `max` 0: none. */
  custom?: { max?: number; types?: BlockType[]; maxItems?: number };
  /** The old id of a section, and its id now: the choices the owner made follow. */
  renamed?: Record<string, string>;
}
```

### `OUTPUT_KEYS` <Badge type="info" text="const" />

```ts
const OUTPUT_KEYS = { output: ["$comment", "renderings", "page", "sections", "editions", "cut", "custom", "renamed"], outputPage: ["size", …
```

### `outputOf` <Badge type="info" text="const" />

The declaration of a chart, or null when it makes nothing of this kind.

```ts
const outputOf = (c: { output?: unknown } | null | undefined): Output | null => …
```

### `outputProblems` <Badge type="info" text="function" />

What is wrong with `output` and with each automation's `edition` (rule `chart.output`). `files`: the chart's own.

```ts
function outputProblems(c: { kind?: unknown; output?: unknown; automations?: unknown; agents?: unknown }, files?: Record<string, { text?: string }>, project = false): { field: string; msg: string }[]
```

### `cannotRun` <Badge type="info" text="function" />

What keeps an agent of the chart from writing a file, and from running `alta-output` when it has to (`command`), or null:
the main agent, or tools that allow it.

```ts
function cannotRun(agents: unknown, id: unknown, command = true): string | null
```

### `outputCommand` <Badge type="info" text="const" />

The command of the engine that makes an edition of an installed chart. `space`: absent for the machine and `default`.

```ts
const outputCommand = (verb: "show" | "save" | "start" | "make", chart: string, a: { edition?: string; space?: string } = {}): string => …
```

### `editionLine` <Badge type="info" text="const" />

The sentences put before the message of an automation that makes an edition. How to run a command is said: a runtime may
keep the tool that does it out of the list the model reads.

```ts
const editionLine = (chart: string, edition: string, space?: string): string => …
```
