---
title: "core/runtimes/select.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/select.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/select.ts"><code>core/runtimes/select.ts</code></a> · <code>npm run docs:gen</code></p>

Which runtime a chart is installed on (alta-runtime §5.1): the candidates of the registry the chart accepts, that run on this machine, in the version range it requires and that its required capabilities do not block; the machine's own runtime first (one runtime per machine), else the chart's preference, else the registry's order. Pure.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1)

## Exports

### `RuntimeNeed` <Badge type="info" text="interface" />

The need `runtime` of a chart (alta-chart §4b): it narrows the choice, never names how a runtime is driven.

```ts
interface RuntimeNeed { accept?: string[]; prefer?: string[]; why?: Text2; reuse?: "ask" }
```

### `RUNTIME_NEED_KEYS` <Badge type="info" text="const" />

```ts
const RUNTIME_NEED_KEYS = ["$comment", "accept", "prefer", "why", "reuse"] as const
```

### `RuntimeSetup` <Badge type="info" text="interface" />

```ts
interface RuntimeSetup {
  /** The runtime already installed on this machine (`owner.runtime`). */
  runtime?: string;
  /** The version of each runtime installed, as `detect` read it. */
  versions?: Record<string, string>;
}
```

### `BindRuntime` <Badge type="info" text="type" />

```ts
type BindRuntime =
  | { ok: true; id: string; degrade: Degrade }
  | { ok: false; reason: "RuntimeMissing" | "RuntimeLacks"; why: Text2 };
```

### `runtimeNeedOf` <Badge type="info" text="function" />

The chart's `needs.runtime`, or an empty need.

```ts
function runtimeNeedOf(chart: unknown): RuntimeNeed
```

### `runtimeRanges` <Badge type="info" text="function" />

The chart's `requires.runtime`: the version range of each runtime it works with.

```ts
function runtimeRanges(chart: unknown): Record<string, string>
```

### `bindRuntime` <Badge type="info" text="function" />

```ts
function bindRuntime(chart: unknown, setup: RuntimeSetup = {}, host?: Host, registry: readonly RuntimeManifest[] = RUNTIMES, bindings?: Record<string, string | undefined>): BindRuntime
```
