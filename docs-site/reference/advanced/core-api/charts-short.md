---
title: "core/charts/short.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/short.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/short.ts"><code>core/charts/short.ts</code></a> · <code>npm run docs:gen</code></p>

The Agent Chart an author writes (docs/standards/alta-chart-0.2.md, `alta.chart/0.2`), read and turned into the chart the engine works with (core/charts/chart.ts): every step, its order, its undo, its proofs and the usual repairs are worked out here, and nowhere else. A field the format does not have is refused, with its place and what to write. Pure: the caller gives the folder's texts ([`server/lib/chart-file.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/chart-file.mjs), `packages/sdk/src/node.ts`). The plugins stay as they are: core/plugins/expand.ts turns them into skills and servers afterwards.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `CHART_SCHEMA` <Badge type="info" text="const" />

```ts
const CHART_SCHEMA = "alta.chart/0.2"
```

### `CHART_SHAPE` <Badge type="info" text="const" />

What a chart says of itself in memory, once read: never written in a file, so that no file is taken for one already read.

```ts
const CHART_SHAPE = "alta.chart/engine"
```

### `ENGINE_EXTENSION` <Badge type="info" text="const" />

The extensions this engine applies; any other is an app's to read (core/charts/extensions.ts), or refuses the chart when `requires` names it.

```ts
const ENGINE_EXTENSION = "ai.altasystem.engine"
```

### `OUTPUT_EXTENSION` <Badge type="info" text="const" />

The extensions this engine applies; any other is an app's to read (core/charts/extensions.ts), or refuses the chart when `requires` names it.

```ts
const OUTPUT_EXTENSION = "ai.altasystem.output"
```

### `STORE_EXTENSION` <Badge type="info" text="const" />

The extensions this engine applies; any other is an app's to read (core/charts/extensions.ts), or refuses the chart when `requires` names it.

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

### `CORE_TOOLS` <Badge type="info" text="const" />

The tools of the core page; the engine's extension names the others.

```ts
const CORE_TOOLS = ["fs.read", "fs.write", "fs.edit", "shell.run", "web.search", "web.fetch", "web.browse", "channel.send", "agent.send"]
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

### `localityUnsaid` <Badge type="info" text="function" />

Whether the level of a short chart was worked out here, its author having said nothing of it.

```ts
function localityUnsaid(c: unknown): boolean
```

### `writtenField` <Badge type="info" text="function" />

Where the author finds a field of the engine's shape in the chart.json written: an agent, an automation, a question, a
need or a check by its id, what is in an extension with its path there. As given when nothing written matches it
(a step worked out, what a plugin brings).

```ts
function writtenField(chart: unknown, field: string): string
```

### `fromShort` <Badge type="info" text="function" />

Reads a chart.json of the short format. With a problem, only its name and its version are given: nothing can be done with it.

```ts
function fromShort(c: Json, folder?: ShortFolder): Json
```

### `readChartJson` <Badge type="info" text="const" />

What a chart.json gives once parsed: nothing when it is not of the format.

```ts
const readChartJson = (c: unknown, folder: () => ShortFolder): Json | undefined => …
```

### `shortFolderOf` <Badge type="info" text="const" />

The folder `fromShort` reads, over the files of a chart by relative path (`ChartEnv.files`).

```ts
const shortFolderOf = (files: Record<string, { text?: string; escapes?: boolean }>): ShortFolder => …
```
