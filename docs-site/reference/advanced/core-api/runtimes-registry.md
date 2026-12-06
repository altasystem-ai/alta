---
title: "core/runtimes/registry.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/registry.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/registry.ts"><code>core/runtimes/registry.ts</code></a> · <code>npm run docs:gen</code></p>

The registry of runtimes (alta-runtime §2, §6): the manifests of the adapters this build carries, in the order a runtime is preferred when nothing else decides. They are listed in registry.gen.ts, which `npm run runtimes:gen` writes from runtimes/*/runtime.json: an adapter is added by its folder, never by editing core. The tool vocabulary the chart validator reads (the floor, the network tools, the agent-to-agent tools) is the Alta tools' (tools.ts), never a manifest's. Pure.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `RUNTIMES` <Badge type="info" text="const" />

The adapters of this build.

```ts
const RUNTIMES: readonly RuntimeManifest[]
```

### `RUNTIME_IDS` <Badge type="info" text="const" />

```ts
const RUNTIME_IDS: readonly string[]
```

### `runtimeById` <Badge type="info" text="const" />

```ts
const runtimeById = (id: unknown, registry: readonly RuntimeManifest[] = RUNTIMES): RuntimeManifest | undefined => …
```

### `runtimeSettings` <Badge type="info" text="const" />

The settings a step may change on a runtime (`runtime.config-set`); without an id, those of every runtime.

```ts
const runtimeSettings = (id?: string, registry: readonly RuntimeManifest[] = RUNTIMES): string[] => …
```

### `runtimeInstallHosts` <Badge type="info" text="const" />

The hosts the runtimes' installers reach (`runtime.install`, `runtime.update`, the engine's install).

```ts
const runtimeInstallHosts = (registry: readonly RuntimeManifest[] = RUNTIMES): string[] => …
```

### `runtimeBins` <Badge type="info" text="const" />

The folders where the runtimes keep the programs they install (`bin`, `~/` as written).

```ts
const runtimeBins = (registry: readonly RuntimeManifest[] = RUNTIMES): string[] => …
```
