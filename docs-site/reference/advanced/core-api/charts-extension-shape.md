---
title: "core/charts/extension-shape.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/extension-shape.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/extension-shape.ts"><code>core/charts/extension-shape.ts</code></a> · <code>npm run docs:gen</code></p>

The shape of what Alta OS reads in the extensions of a chart (`ai.altasystem.engine`, `.output`, `.store`): which field is an object, which one a list, and of what. Read before anything else, so that a chart with a field of the wrong type is told so, where it is written, and the rest of the engine only ever meets the shapes it walks through. What a field may say is checked after, by core/charts/chart.ts; a field not named here is checked there alone.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `ShapeProblem` <Badge type="info" text="interface" />

```ts
interface ShapeProblem { field: string; msg: string }
```

### `extensionShapeProblems` <Badge type="info" text="function" />

The fields of the extensions this engine reads that are not of the type it reads, each where it is written.

```ts
function extensionShapeProblems(extensions: Record<string, unknown>): ShapeProblem[]
```
