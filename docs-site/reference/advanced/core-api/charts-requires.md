---
title: "core/charts/requires.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/requires.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/requires.ts"><code>core/charts/requires.ts</code></a> · <code>npm run docs:gen</code></p>

The charts a chart requires (alta-chart-extensions-0.2 §7, `requires.charts`), for the values chosen: an entry with a `when` counts only while that value has one of these answers (the briefs sent to a reMarkable require its connector, those sent to an iPad the iPad's). Pure.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `RequiredChart` <Badge type="info" text="interface" />

An entry of `requires.charts`. `when`: a value of the chart, and the answers that ask for it.

```ts
interface RequiredChart { id: string; version: string; optional?: boolean; when?: { value: string; is: (string | boolean)[] } }
```

### `requiredCharts` <Badge type="info" text="function" />

The entries of `requires.charts` that hold for these values (each value's default where nothing was chosen).

```ts
function requiredCharts(c: Requiring, chosen: Record<string, unknown> = {}): RequiredChart[]
```
