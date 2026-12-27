---
title: "core/plugins/plugin.ts"
type: "reference"
outline: [2,3]
---

# `core/plugins/plugin.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/plugins/plugin.ts"><code>core/plugins/plugin.ts</code></a> · <code>npm run docs:gen</code></p>

An Agent Plugin (docs/standards/alta-plugin-0.1.md): what a folder in the open format of agent-plugins.org gives, read as data. Pure: no disk, no network, nothing is run. The files are given by [`server/lib/plugin-files.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/plugin-files.mjs), which resolves the links and says which ones leave the folder. Both published versions are read (1.0.0 and 1.1.0), whatever the runtime of the machine reads itself. A mistake stays where it is: a bad manifest refuses the plugin, a bad `mcp.json` its servers, a bad server or skill only itself. Everything left out is said, in `left`.

**Standards that cite this file**: [alta-plugin-0.1: what Alta takes from an Agent Plugin](/reference/advanced/specs/alta-plugin-0.1)

## Exports

### `Said` <Badge type="info" text="interface" />

One sentence in both languages.

```ts
interface Said { en: string; fr: string }
```

### `PLUGIN_FILE` <Badge type="info" text="const" />

```ts
const PLUGIN_FILE = "plugin.json"
```

### `PLUGIN_MCP_FILE` <Badge type="info" text="const" />

```ts
const PLUGIN_MCP_FILE = "mcp.json"
```

### `PLUGIN_ICON` <Badge type="info" text="const" />

```ts
const PLUGIN_ICON = "assets/icon.png"
```

### `PLUGIN_VERSIONS` <Badge type="info" text="const" />

```ts
const PLUGIN_VERSIONS = ["1.0.0", "1.1.0"] as const
```

### `PluginSpec` <Badge type="info" text="type" />

```ts
type PluginSpec = (typeof PLUGIN_VERSIONS)[number];
```

### `PLUGIN_NAMESPACE` <Badge type="info" text="const" />

The namespace of Alta's own data in a plugin's `extensions`.

```ts
const PLUGIN_NAMESPACE = "ai.altasystem"
```

### `pluginSchema` <Badge type="info" text="const" />

```ts
const pluginSchema = (v: PluginSpec, file: "plugin" | "mcp"): string => …
```

### `MAX_PLUGIN_FILES` <Badge type="info" text="const" />

The most a plugin may give (its skills, its servers' file, its icon), whatever else its folder holds: many plugins are the root of a whole repository.

```ts
const MAX_PLUGIN_FILES = 2000
```

### `MAX_PLUGIN_BYTES` <Badge type="info" text="const" />

```ts
const MAX_PLUGIN_BYTES = 20 * 1024 * 1024
```

### `MAX_PLUGIN_PATHS` <Badge type="info" text="const" />

The most paths its folder may have.

```ts
const MAX_PLUGIN_PATHS = 50000
```

### `isTaken` <Badge type="info" text="const" />

Is this path one Alta takes from a plugin? The rest of the folder is listed, never read.

```ts
const isTaken = (path: string): boolean => …
```

### `PluginEntry` <Badge type="info" text="interface" />

One path of the plugin's folder, as the disk shows it. A link that stays in the folder is what it points at; one that
leaves it, or points at nothing, is `outside` and never read. `text`: the content of a taken text file of 1 MB at most.

```ts
interface PluginEntry {
  path: string; kind: "file" | "dir" | "outside" | "other"; bytes: number; text?: string;
  /** Its first bytes are those of a program (`#!`, ELF, Mach-O, PE), or a file of text that is not text. Its name then says nothing. */
  runs?: boolean;
}
```

### `PluginSkill` <Badge type="info" text="interface" />

```ts
interface PluginSkill {
  /** Its folder's name, which is its `name`. */
  slug: string;
  description: string;
  /** Its folder in the plugin: `skills/<slug>`. */
  path: string;
  /** Its files that a program could run (paths in the skill's folder). Empty: a skill of text only. */
  programs: string[];
}
```

### `PluginStdio` <Badge type="info" text="interface" />

```ts
interface PluginStdio extends ServerBase { type: "stdio"; command: string; args: string[]; env: Record<string, string>; cwd?: string }
```

### `PluginOnline` <Badge type="info" text="interface" />

```ts
interface PluginOnline extends ServerBase { type: "streamable-http" | "sse"; url: string; headers: Record<string, string> }
```

### `PluginServer` <Badge type="info" text="type" />

```ts
type PluginServer = PluginStdio | PluginOnline;
```

### `Plugin` <Badge type="info" text="interface" />

```ts
interface Plugin {
  spec: PluginSpec;
  name: string;
  /** Its name for people (1.1.0). */
  title?: string;
  version?: string;
  description?: string;
  author?: { name?: string; email?: string; url?: string };
  homepage?: string; repository?: string; license?: string; privacyPolicyUrl?: string; termsOfServiceUrl?: string;
  keywords: string[];
  /** `assets/icon.png`, when the plugin has one. */
  icon?: string;
  skills: PluginSkill[];
  servers: PluginServer[];
  /** `extensions["ai.altasystem"]`, not checked here. */
  alta?: Record<string, unknown>;
}
```

### `PLUGIN_LEFT` <Badge type="info" text="const" />

Why something of the plugin is not taken: `invalid`, a mistake of its author; `ignored`, a thing Alta does not use.

```ts
const PLUGIN_LEFT = ["manifest", "skill", "mcp", "server", "hooks", "extension", "other"] as const
```

### `PluginLeft` <Badge type="info" text="interface" />

```ts
interface PluginLeft { what: (typeof PLUGIN_LEFT)[number]; name: string; why: "invalid" | "ignored"; msg: Said }
```

### `PluginRead` <Badge type="info" text="type" />

```ts
type PluginRead = { ok: true; plugin: Plugin; left: PluginLeft[] } | { ok: false; problems: Said[] };
```

### `PLUGIN_NAME` <Badge type="info" text="const" />

```ts
const PLUGIN_NAME = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]{0,62}[a-z0-9])?$/
```

### `PLUGIN_SKILL` <Badge type="info" text="const" />

A skill's name in the Agent Skills format: 1 to 64, no dash at an end, no two dashes in a row.

```ts
const PLUGIN_SKILL = /^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/
```

### `HEAD_BYTES` <Badge type="info" text="const" />

How many of a file's first bytes `runs` needs.

```ts
const HEAD_BYTES = 8192
```

### `runs` <Badge type="info" text="function" />

Do these first bytes make a program of a file, whatever its name says: `#!`, ELF, Mach-O, PE, or a "text" that is not one?

```ts
function runs(path: string, head: Uint8Array): boolean
```

### `isProgram` <Badge type="info" text="const" />

Could a program run this file? By its first bytes, then by its name.

```ts
const isProgram = (e: PluginEntry): boolean => …
```

### `insidePath` <Badge type="info" text="function" />

The path a plugin-relative `./…` names, or null when it is not one or leaves the folder. "" is the folder itself.

```ts
function insidePath(p: string): string | null
```

### `readPlugin` <Badge type="info" text="function" />

The plugin of a folder. `ok: false`: the folder is not a plugin Alta can read, and why.

```ts
function readPlugin(entries: PluginEntry[]): PluginRead
```
