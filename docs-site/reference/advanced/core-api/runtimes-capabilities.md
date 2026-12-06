---
title: "core/runtimes/capabilities.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/capabilities.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/capabilities.ts"><code>core/runtimes/capabilities.ts</code></a> · <code>npm run docs:gen</code></p>

What a chart asks of a runtime, computed from what it names (alta-runtime §5.2), and what an install does when the bound runtime lacks some of it (§5.3). Never declared by the author: read like the locality floor. Pure.

**Standards that cite this file**: [alta.runtime/0.1: the runtime and its adapter](/reference/advanced/specs/alta-runtime-0.1)

## Exports

### `CapSource` <Badge type="info" text="interface" />

```ts
interface CapSource { at: string; optional: boolean }
```

### `RequiredCap` <Badge type="info" text="interface" />

```ts
interface RequiredCap { cap: RuntimeCapability; sources: CapSource[] }
```

### `NEVER_DEGRADE` <Badge type="info" text="const" />

Two capabilities never degrade: a runtime that cannot enforce them is refused for the chart (§5.3).

```ts
const NEVER_DEGRADE: readonly RuntimeCapability[]
```

### `requiredCapabilities` <Badge type="info" text="function" />

The capabilities a chart needs of its runtime, each with where it comes from and whether that source is optional.
`bindings`: need id → provider id (the real case after binding); absent, a mind need is not known to be local.

```ts
function requiredCapabilities(chart: unknown, bindings: Record<string, string | undefined> = {}): RequiredCap[]
```

### `CapResult` <Badge type="info" text="type" />

```ts
type CapResult = "native" | "assisted" | "left-out" | "blocked";
```

### `Degrade` <Badge type="info" text="interface" />

```ts
interface Degrade {
  state: "ok" | "degraded" | "blocked";
  caps: { cap: RuntimeCapability; level: CapLevel; result: CapResult; sources: CapSource[] }[];
  /** The sources installed without (an automation, a need, an agent's tool): `at` paths of the chart. */
  leftOut: string[];
  reasons: Text2[];
  /** When blocked: the sentence that says why (the first thing it lacks). */
  lacks?: Text2;
}
```

### `CAP_WORDS` <Badge type="info" text="const" />

Each capability in words: what the chart needs, and what the runtime cannot do.

```ts
const CAP_WORDS: Readonly<Record<RuntimeCapability, { need: Text2; cannot: Text2 }>>
```

### `degrade` <Badge type="info" text="function" />

What installing on this runtime does with each required capability.

```ts
function degrade(required: readonly RequiredCap[], manifest: RuntimeManifest): Degrade
```

### `degradeTools` <Badge type="info" text="function" />

The tools of every agent of the chart on this runtime (alta-runtime §6): an allowed tool the runtime cannot give on
its own is narrowed (left out, `agents[i].permissions.tools.allow[j]`, the state degraded); a denied tool it gives
anyway is unenforceable (the chart blocked, `RuntimeLacks`). Never widened. Applied after `degrade`.

```ts
function degradeTools(chart: unknown, manifest: RuntimeManifest, d: Degrade): Degrade
```
