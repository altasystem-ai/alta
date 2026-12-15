---
title: "core/runtimes/runtime.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/runtime.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/runtime.ts"><code>core/runtimes/runtime.ts</code></a> · <code>npm run docs:gen</code></p>

The runtime and its adapter (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md): the manifest of an adapter (`runtimes/<id>/runtime.json`), the closed list of capabilities a chart may ask of a runtime, and `checkRuntime`, the rules of a manifest (rule ids `runtime.*`). Pure: no disk, no network.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1)

## Exports

### `Text2` <Badge type="info" text="interface" />

A text in English and French, both required.

```ts
interface Text2 { en: string; fr: string }
```

### `RUNTIME_SCHEMA` <Badge type="info" text="const" />

```ts
const RUNTIME_SCHEMA = "alta.runtime/0.1"
```

### `RUNTIME_ID` <Badge type="info" text="const" />

```ts
const RUNTIME_ID = /^[a-z][a-z0-9-]{1,31}$/
```

### `RUNTIME_CAPABILITIES` <Badge type="info" text="const" />

What a chart may ask of a runtime (closed, alta-runtime §2.1).

```ts
const RUNTIME_CAPABILITIES = [ "agent.persistent", "agent.files", "skills", "schedule", "channel", "browser", "mcp", "multi-agent", …
```

### `RuntimeCapability` <Badge type="info" text="type" />

```ts
type RuntimeCapability = (typeof RUNTIME_CAPABILITIES)[number];
```

### `CapLevel` <Badge type="info" text="type" />

How a runtime offers a capability: itself, through its adapter, or not at all.

```ts
type CapLevel = "native" | "assisted" | "none";
```

### `CAP_LEVELS` <Badge type="info" text="const" />

```ts
const CAP_LEVELS: readonly CapLevel[]
```

### `PROVIDE_KINDS` <Badge type="info" text="const" />

The provider kinds of `provides` (alta-chart §4a).

```ts
const PROVIDE_KINDS = ["mind", "channel", "browser"] as const
```

### `ProvideKind` <Badge type="info" text="type" />

```ts
type ProvideKind = (typeof PROVIDE_KINDS)[number];
```

### `RuntimeManifest` <Badge type="info" text="interface" />

```ts
interface RuntimeManifest {
  schema: typeof RUNTIME_SCHEMA;
  id: string;
  title: Text2;
  /** The adapter's own version (semver). */
  adapter: string;
  /** The versions of the runtime program it speaks to (a Range of alta-chart §7). */
  runtime: string;
  /** `runtime-<id>`: the chart that installs it. */
  chart: string;
  hosts: Support;
  /** True: it runs on the machine and needs no online service of its own. */
  local: boolean;
  capabilities: Record<RuntimeCapability, CapLevel>;
  provides: Record<ProvideKind, string[]>;
  repairs: string[];
  /** How it gives the Alta tools (alta-runtime §6): its own units for each, the inner tools it always gives, MCP names. */
  tools: ToolsBlock;
  /** Where the runtime keeps its state on the machine (`~/` or absolute): its config, agents, workspaces (alta-runtime §2.3). */
  home: string;
  /** A named second install of the runtime on the same account, when the runtime has them (alta-runtime §2.3). */
  profile?: RuntimeProfile;
  /** Folders where the runtime keeps the programs it installs (`~/` allowed). */
  bin?: string[];
  /** The hosts its installer reaches (https; one leading "*." allowed). */
  installHosts?: string[];
  /** The runtime settings a step may change (`runtime.config-set`); never a credential. */
  settings?: string[];
  /**
   * The settings that keep the agents of one space from another's where the runtime has no per-agent switch for it
   * (alta-runtime §2, RFC 0020 §6): `{ <path of settings>: <value> }`. The plan of an instance of a space other than
   * `default` sets each one with `runtime.config-set` (its own card), and skips it once set.
   */
  separation?: Record<string, string>;
  /** The key of its private block in a chart (alta-runtime §7); default `x-<id>`. */
  extension?: string;
}
```

### `RuntimeProfile` <Badge type="info" text="interface" />

How a runtime keeps a named second install on the same account (alta-runtime §2.3): `home` is the home of a profile,
with `{profile}` where its name goes (`~/.<runtime>-{profile}`); `env` the variable the runtime's program reads to
select it (`<RUNTIME>_PROFILE`), set on every program the server starts.

```ts
interface RuntimeProfile { home: string; env?: string }
```

### `PROFILE_ID` <Badge type="info" text="const" />

A profile's name (alta-runtime §2.3).

```ts
const PROFILE_ID = /^[a-z][a-z0-9-]{0,31}$/
```

### `RuntimeProblem` <Badge type="info" text="interface" />

```ts
interface RuntimeProblem { id: string; at: string; msg: string; level?: "warning" }
```

### `runtimeHome` <Badge type="info" text="function" />

The key of a runtime's private block in a chart. 

Where the runtime keeps its state (alta-runtime §2.3), as the manifest writes it (`~/` not expanded): its `home`, or,
with a profile, the profile's home with the name put in. Null when a profile is asked of a runtime that has none, or
the name is malformed. Pure.

```ts
function runtimeHome(m: Pick<RuntimeManifest, "home" | "profile">, profile?: string): { home: string; profile?: string; env?: string } | null
```

### `extensionKey` <Badge type="info" text="const" />

```ts
const extensionKey = (m: Pick<RuntimeManifest, "id" | "extension">) => …
```

### `checkRuntime` <Badge type="info" text="function" />

The problems of a manifest (empty: valid).

```ts
function checkRuntime(input: unknown): RuntimeProblem[]
```
