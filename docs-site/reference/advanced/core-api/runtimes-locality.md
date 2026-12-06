---
title: "core/runtimes/locality.ts"
type: "reference"
outline: [2,3]
---

# `core/runtimes/locality.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runtimes/locality.ts"><code>core/runtimes/locality.ts</code></a> · <code>npm run docs:gen</code></p>

Locality crossed with the runtime (alta-runtime §5.4): the chart's own level with the providers bound to its needs, then the runtime's `local`: a runtime that needs an online service of its own makes every chart at least `cloud`. Pure.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `localityWith` <Badge type="info" text="function" />

The locality of a chart on a runtime. `bindings`: need id → provider id; `values`: the owner's values, when known.

```ts
function localityWith(chart: unknown, manifest: Pick<RuntimeManifest, "local">, bindings: Record<string, string | undefined> = {}, values: Record<string, unknown> = {}): Locality
```
