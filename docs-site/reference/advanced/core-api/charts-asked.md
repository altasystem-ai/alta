---
title: "core/charts/asked.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/asked.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/asked.ts"><code>core/charts/asked.ts</code></a> · <code>npm run docs:gen</code></p>

A need asked by a value of the chart (`needs.<id>.from: "$<value>"`, alta-chart-extensions-0.2 §4a, RFC 0064): the chart asks the question in its own words, in its own place, and the owner's answer names the provider. What each provider of the answers brings (its sign-ins, its online service, the chart that puts it on the machine) comes from its row of the table (needs.ts), each held by that answer (`when`), exactly as a chart could write it by hand. Pure.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `ASKED_KINDS` <Badge type="info" text="const" />

The kinds a value may ask: those bound to nothing but their provider's own connection (never a mind, a browser or a database).

```ts
const ASKED_KINDS: readonly NeedKind[]
```

### `AskedNeed` <Badge type="info" text="interface" />

A need asked by a value: the value, and the provider each of its answers names.

```ts
interface AskedNeed { id: string; kind: NeedKind; value: string; why: T2; answers: { choice: string; provider: Provider }[] }
```

### `askedNeeds` <Badge type="info" text="function" />

The needs of a chart a value asks, in their order; one that is not well written is left out (lint reports it).

```ts
function askedNeeds(c: unknown): AskedNeed[]
```

### `withAsked` <Badge type="info" text="function" />

The chart with what its asked needs bring written in it: one sign-in per connection of each provider, one online
service, one required chart, each with the answer that asks for it. What the chart writes itself under the same id
stays. A chart with no asked need is given back as it is; done twice, it changes nothing.

```ts
function withAsked<C>(c: C): C
```
