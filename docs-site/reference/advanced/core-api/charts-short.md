---
title: "core/charts/short.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/short.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/short.ts"><code>core/charts/short.ts</code></a> · <code>npm run docs:gen</code></p>

The Agent Chart an author writes (rfcs/0000-agent-chart-core/core.md, `alta.chart/0.2`), read and turned into the chart the engine works with (core/charts/chart.ts): every step, its order, its undo, its proofs and the usual repairs are worked out here, and nowhere else. A field the format does not have is refused, with its place and what to write. Pure: the caller gives the folder's texts ([`server/lib/chart-file.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/chart-file.mjs), `packages/sdk/src/node.ts`). The plugins stay as they are: core/plugins/expand.ts turns them into skills and servers afterwards.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `SHORT_SCHEMA` <Badge type="info" text="const" />

```ts
const SHORT_SCHEMA = "alta.chart/0.2"
```

### `ENGINE_EXTENSION` <Badge type="info" text="const" />

The extensions this engine applies; any other is left out, or refuses the chart when `requires` names it.

```ts
const ENGINE_EXTENSION = "ai.altasystem.engine"
```

### `OUTPUT_EXTENSION` <Badge type="info" text="const" />

The extensions this engine applies; any other is left out, or refuses the chart when `requires` names it.

```ts
const OUTPUT_EXTENSION = "ai.altasystem.output"
```

### `STORE_EXTENSION` <Badge type="info" text="const" />

The extensions this engine applies; any other is left out, or refuses the chart when `requires` names it.

```ts
const STORE_EXTENSION = "ai.altasystem.store"
```

### `KNOWN_EXTENSIONS` <Badge type="info" text="const" />

```ts
const KNOWN_EXTENSIONS: readonly string[]
```

### `ShortFolder` <Badge type="info" text="interface" />

What is read of a chart folder: a text file by its path (undefined when it is not there), the folders of `plugins/` that hold a plugin.json, whether a file is there.

```ts
interface ShortFolder { text: (path: string) => string | undefined; has: (path: string) => boolean; plugins: string[] }
```

### `ShortProblem` <Badge type="info" text="interface" />

```ts
interface ShortProblem { field: string; msg: string }
```

### `cronGap` <Badge type="info" text="function" />

The longest wait between two planned runs of a cron line, in minutes.

```ts
function cronGap(line: string): number
```

### `lateAfter` <Badge type="info" text="function" />

How long after a run the next one is late, in hours: the longest wait between two, and how late one may start.

```ts
function lateAfter(s: Schedule, late?: string): number
```

### `shortProblems` <Badge type="info" text="function" />

The problems of a chart an author wrote: where, and what to write.

```ts
function shortProblems(c: Json, folder?: ShortFolder): ShortProblem[]
```

### `agentStep` <Badge type="info" text="const" />

The step that makes an agent or turns an automation on: the names an extension may give in its `requires`.

```ts
const agentStep = (id: string) => …
```

### `automationStep` <Badge type="info" text="const" />

The step that makes an agent or turns an automation on: the names an extension may give in its `requires`.

```ts
const automationStep = (id: string) => …
```

### `chartOfShort` <Badge type="info" text="function" />

The chart the engine works with, from one without a problem.

```ts
function chartOfShort(c: Json, folder?: ShortFolder): Json
```

### `shortOf` <Badge type="info" text="const" />

What the author wrote, and its problems, when a chart comes from the short format.

```ts
const shortOf = (c: unknown): { written: Json; problems: ShortProblem[] } | undefined => …
```

### `fromShort` <Badge type="info" text="function" />

Reads a chart.json of the short format. With a problem, only its name and its version are given: nothing can be done with it.

```ts
function fromShort(c: Json, folder?: ShortFolder): Json
```

### `shortFolderOf` <Badge type="info" text="const" />

The folder `fromShort` reads, over the files of a chart by relative path (`ChartEnv.files`).

```ts
const shortFolderOf = (files: Record<string, { text?: string; escapes?: boolean }>): ShortFolder => …
```
