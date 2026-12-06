---
title: "core/runtimes/runtime.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/runtime.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/runtime.ts"><code>core/runtimes/runtime.ts</code></a> · <code>npm run docs:gen</code></p>

The runtime and its adapter (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md): the manifest of an adapter (`runtimes/<id>/runtime.json`), the closed list of capabilities a chart may ask of a runtime, and `checkRuntime`, the rules of a manifest (rule ids `runtime.*`). Pure: no disk, no network.

**Standards that cite this file**: No standard page cites this file yet.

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
  /** Folders where the runtime keeps the programs it installs (`~/` allowed). */
  bin?: string[];
  /** The hosts its installer reaches (https; one leading "*." allowed). */
  installHosts?: string[];
  /** The runtime settings a step may change (`runtime.config-set`); never a credential. */
  settings?: string[];
  /** The key of its private block in a chart (alta-runtime §7); default `x-<id>`. */
  extension?: string;
}
```

### `RuntimeProblem` <Badge type="info" text="interface" />

```ts
interface RuntimeProblem { id: string; at: string; msg: string; level?: "warning" }
```

### `extensionKey` <Badge type="info" text="const" />

The key of a runtime's private block in a chart.

```ts
const extensionKey = (m: Pick<RuntimeManifest, "id" | "extension">) => …
```

### `checkRuntime` <Badge type="info" text="function" />

The problems of a manifest (empty: valid).

```ts
function checkRuntime(input: unknown): RuntimeProblem[]
```
