---
title: "core/plugins/files.ts"
type: "reference"
outline: [2,3]
---

# `core/plugins/files.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/plugins/files.ts"><code>core/plugins/files.ts</code></a> · <code>npm run docs:gen</code></p>

The plugins of a chart, read from the chart's own files (docs/standards/alta-chart-extensions-0.2.md §10b). Pure.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `FileOf` <Badge type="info" text="interface" />

A file of the chart folder, as chart validation knows it (`ChartFile`).

```ts
interface FileOf { size: number; text?: string; escapes?: boolean; runs?: boolean }
```

### `pluginsIn` <Badge type="info" text="const" />

The reader `withPlugins` takes, over the files of a chart folder by relative path.

```ts
const pluginsIn = (files: Record<string, FileOf>) => …
```
