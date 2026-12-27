---
title: "core/plugins/policy.ts"
type: "reference"
outline: [2,3]
---

# `core/plugins/policy.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/plugins/policy.ts"><code>core/plugins/policy.ts</code></a> · <code>npm run docs:gen</code></p>

What a plugin may do on the machine (docs/standards/alta-plugin-0.1.md §4 to §6, RFC 0073): how each of its MCP servers would run, what has to be fixed or asked before, and what only a verified plugin may bring. The rule is the same for a plugin of a chart and for one installed alone. Pure: the versions are looked up by server/lib/registry.mjs.

**Standards that cite this file**: [alta-plugin-0.1: what Alta takes from an Agent Plugin](/reference/advanced/specs/alta-plugin-0.1)

## Exports

### `PLUGIN_RISKS` <Badge type="info" text="const" />

How risky it is: `low`, text only; `medium`, an online server; `high`, a published package runs here; `critical`, a program of the plugin itself does.

```ts
const PLUGIN_RISKS = ["low", "medium", "high", "critical"] as const
```

### `PluginRisk` <Badge type="info" text="type" />

```ts
type PluginRisk = (typeof PLUGIN_RISKS)[number];
```

### `PluginAsk` <Badge type="info" text="interface" />

Something the owner gives at install: a variable or a header whose value the plugin leaves as `${NAME}`, or one its author declares.

```ts
interface PluginAsk {
  name: string;
  server: string;
  /** Where it goes. `prefix`: what the header says before it. */
  env?: string;
  header?: string;
  prefix?: "Bearer ";
  /** A secret goes to the runtime's secret store; anything else is a value of the release. */
  secret: boolean;
  optional: boolean;
  label: Said;
  hint?: Said;
}
```

### `PluginPin` <Badge type="info" text="interface" />

A package whose version the plugin leaves open: fixed before anything is installed.

```ts
interface PluginPin { registry: "npm" | "pypi"; name: string; tag: string }
```

### `ServerRun` <Badge type="info" text="type" />

```ts
type ServerRun =
  | { id: string; way: "package"; registry: "npm" | "pypi"; name: string; version?: string; tag?: string; bin?: string; args: string[]; env: Record<string, string> }
  | { id: string; way: "online"; from: Extract<McpFrom, { url: string }>; headers: Record<string, string> }
  /** A program of the plugin, or a command Alta cannot name a package for. `why`: the end of the sentence "it …". */
  | { id: string; way: "program"; server: PluginStdio; why: Said };
```

### `PYPI_VERSION` <Badge type="info" text="const" />

```ts
const PYPI_VERSION = /^\d+(?:\.\d+)*(?:(?:a|b|rc)\d+)?(?:\.post\d+)?(?:\.dev\d+)?$/
```

### `isPin` <Badge type="info" text="const" />

```ts
const isPin = (registry: "npm" | "pypi", version: unknown): version is string => …
```

### `serverRun` <Badge type="info" text="function" />

How a server of the plugin would run.

```ts
function serverRun(s: PluginServer): ServerRun
```

### `AskWords` <Badge type="info" text="interface" />

What the author says of a variable, in `extensions["ai.altasystem"].asks`: `{ <NAME>: { label, hint?, secret?, optional?,
server? } }`. `server`: the one that takes it, when `mcp.json` does not name the variable; not needed when the plugin has
one. A chart says the same of a plugin it holds. An entry that is not of this shape is left out.

```ts
interface AskWords { label?: Said; hint?: Said; secret?: boolean; optional?: boolean; server?: string }
```

### `askWords` <Badge type="info" text="function" />

```ts
function askWords(asks: unknown): Record<string, AskWords>
```

### `titleIn` <Badge type="info" text="function" />

The name for people of a skill or a server, in `extensions["ai.altasystem"]`: `skills: { <skill>: { title } }`,
`servers: { <server>: { title } }`, in English and French.

```ts
function titleIn(p: Pick<Plugin, "alta">, what: "skills" | "servers", id: string): Said | undefined
```

### `pluginAsks` <Badge type="info" text="function" />

What the owner is asked for: each open variable and header, then what the author (or the chart, `more`) declares besides.

```ts
function pluginAsks(p: Pick<Plugin, "servers" | "alta">, more?: unknown): PluginAsk[]
```

### `PluginVerdict` <Badge type="info" text="interface" />

```ts
interface PluginVerdict {
  /** May it be installed? Each refusal says what and why. */
  ok: boolean;
  refused: Said[];
  risk: PluginRisk;
  reasons: Said[];
  runs: ServerRun[];
  /** The versions to fix first. With one left, nothing is installed. */
  pins: PluginPin[];
  asks: PluginAsk[];
}
```

### `judgePlugin` <Badge type="info" text="function" />

The rule. `verified`: Alta's own plugin, or one of a repository whose publisher is official or verified. `pins`: the versions
already fixed, by `<registry>:<name>`. `asks`: what a chart says of the plugin's variables.

```ts
function judgePlugin(p: Plugin, { verified = false, pins = {}, asks }: { verified?: boolean; pins?: Record<string, string>; asks?: unknown } = {}): PluginVerdict
```

### `pluginWidenings` <Badge type="info" text="function" />

What a new version of a plugin adds, shown again before it is put in place: a server, another command or address, something asked, a program.

```ts
function pluginWidenings(old: Plugin, next: Plugin): string[]
```
