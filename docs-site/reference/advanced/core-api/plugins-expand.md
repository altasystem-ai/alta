---
title: "core/plugins/expand.ts"
type: "reference"
outline: [2,3]
---

# `core/plugins/expand.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/plugins/expand.ts"><code>core/plugins/expand.ts</code></a> · <code>npm run docs:gen</code></p>

The plugins of a chart (docs/standards/alta-chart-extensions-0.2.md §10b, RFC 0073), turned into what a chart is made of: each skill given to the agents that name the plugin, each MCP server a server of the chart, each thing it asks a value or a secret, each address a service. Everything after (the plan, the proofs, the repairs, the removal) reads the chart so expanded, and knows no plugin. Pure: the caller reads the folders ([`server/lib/plugin-files.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/plugin-files.mjs), `packages/sdk/src/node.ts`).

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `PLUGIN_ID` <Badge type="info" text="const" />

```ts
const PLUGIN_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `MAX_PLUGINS` <Badge type="info" text="const" />

```ts
const MAX_PLUGINS = 16
```

### `PluginFrom` <Badge type="info" text="interface" />

Where a plugin that comes from elsewhere was taken: its address, its commit, its folder there, and the digest of its files (alta.tree/1).

```ts
interface PluginFrom { git: string; commit: string; path?: string; sha256: string }
```

### `ChartPlugin` <Badge type="info" text="interface" />

```ts
interface ChartPlugin {
  from?: PluginFrom;
  /** The versions of the packages the plugin leaves open: "npm:<package>" or "pypi:<project>" → version. */
  versions?: Record<string, string>;
  /** What to ask for its variables, as its author could say it (alta-plugin-0.1 §6). */
  asks?: Record<string, AskWords>;
  /** Another name here for a skill (its folder) or a server (its id) of the plugin. */
  names?: { skills?: Record<string, string>; servers?: Record<string, string> };
  /** `space`: its servers are registered once per space, for every chart that brings them, their secrets asked once (RFC 0020 §9). */
  share?: "space";
  when?: When;
}
```

### `pluginFolder` <Badge type="info" text="const" />

```ts
const pluginFolder = (id: string): string => …
```

### `pluginsOf` <Badge type="info" text="const" />

The plugins a chart declares (none when the field is not an object).

```ts
const pluginsOf = (c: { plugins?: unknown }): Record<string, ChartPlugin> => …
```

### `ExpandedPlugin` <Badge type="info" text="interface" />

What a plugin became: the names its skills and servers have here, by the names they have in the plugin.

```ts
interface ExpandedPlugin { verdict: PluginVerdict; left: PluginLeft[]; skills: Record<string, string>; servers: Record<string, string> }
```

### `expandedOf` <Badge type="info" text="const" />

What each plugin of an expanded chart became; undefined when the chart is not expanded.

```ts
const expandedOf = (c: unknown): Record<string, ExpandedPlugin> | undefined => …
```

### `writtenOf` <Badge type="info" text="const" />

The chart as its author wrote it.

```ts
const writtenOf = (c: unknown): unknown => …
```

### `pluginAlone` <Badge type="info" text="function" />

The plugin of an expanded chart that is nothing but one plugin (`chartOfPlugin`, alta-plugin-0.1 §8); undefined for any other chart.

```ts
function pluginAlone(c: unknown): ExpandedPlugin | undefined
```

### `GUEST_AGENT` <Badge type="info" text="const" />

The agent a chart with none of its own gives its plugins to: the machine's main agent, under this id in the chart.

```ts
const GUEST_AGENT = "main-agent"
```

### `GUEST_VALUE` <Badge type="info" text="const" />

The value of a plugin installed alone that says which agent of the machine gets it: its name in the runtime, `main` by default.

```ts
const GUEST_VALUE = "to-agent"
```

### `hostOf` <Badge type="info" text="function" />

The runtime name of the agent an agent entry of a chart stands for, once it is known to be one already there: the one
 chosen for a plugin installed alone, else the machine's main agent.

```ts
function hostOf(agent: string, values?: Record<string, unknown> | null): string
```

### `serverName` <Badge type="info" text="const" />

The name of a plugin's server in a chart.

```ts
const serverName = (id: string): string => …
```

### `ExpandOptions` <Badge type="info" text="interface" />

```ts
interface ExpandOptions {
  /** Is its publisher verified? By default: the chart is Alta's own. */
  verified?: boolean;
}
```

### `withPlugins` <Badge type="info" text="function" />

The chart with its plugins turned into skills, servers, values and services. `read`: the plugin of a folder of the chart.
A plugin that cannot be read, or that the rule refuses, gives nothing here (`chart.plugin` says why). A chart without
plugins, or already expanded, is given back as it is.

```ts
function withPlugins<T>(chart: T, read: (folder: string) => PluginRead | undefined, o: ExpandOptions = {}): T
```

### `ChartPluginProblem` <Badge type="info" text="interface" />

A problem of a chart's plugins, as core/charts/chart.ts writes them.

```ts
interface ChartPluginProblem { rule: string; field: string; msg: string; level?: "warning" }
```

### `chartPluginProblems` <Badge type="info" text="function" />

The problems of what a chart says of its plugins, and of the plugins themselves when its files are given.

```ts
function chartPluginProblems(c: { plugins?: unknown; agents?: unknown; values?: unknown; origin?: unknown; kind?: unknown; parts?: unknown }, files?: Record<string, FileOf>): ChartPluginProblem[]
```
