---
title: "core/plugins/chart.ts"
type: "reference"
outline: [2,3]
---

# `core/plugins/chart.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/plugins/chart.ts"><code>core/plugins/chart.ts</code></a> · <code>npm run docs:gen</code></p>

A plugin installed alone is installed as a chart (docs/standards/alta-plugin-0.1.md §8): this one, written from what the plugin says of itself, with its files in `plugins/<name>/`. Everything a chart gets (the plan, the proofs, the removal) then holds for a plugin. Pure.

**Standards that cite this file**: [alta.index/0.1: the chart repository index](/reference/advanced/specs/alta-index-0.1) · [alta-plugin-0.1: what Alta takes from an Agent Plugin](/reference/advanced/specs/alta-plugin-0.1)

## Exports

### `PLUGIN_SELF` <Badge type="info" text="const" />

The name of the plugin in its chart: its files are in `plugins/plugin/`.

```ts
const PLUGIN_SELF = "plugin"
```

### `pluginChartId` <Badge type="info" text="const" />

The id of the chart of a plugin: its name, or `plugin-<name>` when a chart could not have it.

```ts
const pluginChartId = (name: string): string => …
```

### `PluginPage` <Badge type="info" text="interface" />

What a library shows of a plugin, in `extensions["ai.altasystem"]`: its name and what it does in both languages, where it is listed.

```ts
interface PluginPage { title?: Said; description?: Said; categories?: ChartCategory[] }
```

### `pageOf` <Badge type="info" text="function" />

What the author wrote of it, and the fields that are not of this shape (`wrong`): a program leaves them out, a registry refuses them.

```ts
function pageOf(p: Pick<Plugin, "alta">): { page: PluginPage; wrong: string[] }
```

### `ChartOfPluginOptions` <Badge type="info" text="interface" />

```ts
interface ChartOfPluginOptions {
  /** Where it was taken; absent for a folder of this machine. */
  from?: PluginFrom;
  /** The versions fixed for the packages it leaves open. */
  versions?: Record<string, string>;
  /** The names the main agent's skills and the machine's servers already have, for the chart of this id: the plugin's own go beside them. */
  taken?: (chart: string) => { skills: ReadonlySet<string>; servers: ReadonlySet<string> };
  /** What is new in this version, for the library. */
  changes?: unknown;
}
```

### `PluginChart` <Badge type="info" text="interface" />

What its author would have written.

```ts
interface PluginChart { schema: string; name: string; version: string; displayName?: string | Said; description: string | Said; author: { name: string }; license?: string; plugins?: Record<string, object>; extensions?: Record<string, object> }
```

### `chartOfPlugin` <Badge type="info" text="function" />

The chart.json of a plugin installed alone. Its files go in `plugins/plugin/`.

```ts
function chartOfPlugin(p: Plugin, o: ChartOfPluginOptions = {}): PluginChart
```
