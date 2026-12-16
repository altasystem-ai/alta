---
title: "core/charts/connects.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/connects.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/connects.ts"><code>core/charts/connects.ts</code></a> · <code>npm run docs:gen</code></p>

A chart that is a connector (alta.chart/0.1 §3c, RFC 0031 §1): `connects` says that installing it connects the machine to something of the owner's: a channel (where the agents talk with the owner, or messages they read), a source (mail, a calendar, a tablet, a drive: what they read, where they send files), an account (an online service the owner signs in to) or a part of the machine (a local voice, a local transcription: nothing to sign in to). A connector adds no capability of its own: a catalog never lists it as a card, it is set up where the machine's connections are, and the charts that use it bring it (`requires.charts`). Pure.

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1)

## Exports

### export … <Badge type="info" text="re-export" />

```ts
export { CONNECTION_KINDS, DIRECTIONS, KIND_DIRECTIONS };
```

### export … <Badge type="info" text="re-export" />

```ts
export type { ConnectionKind, Direction };
```

### `Connects` <Badge type="info" text="interface" />

A chart's `connects`. `directions`: what the connection is used for; required for a channel and a source, never for an account or a part of the machine.

```ts
interface Connects { kind: ConnectionKind; directions?: Direction[] }
```

### `CONNECTS_KEYS` <Badge type="info" text="const" />

```ts
const CONNECTS_KEYS = ["$comment", "kind", "directions"] as const
```

### `CONNECTOR_KINDS` <Badge type="info" text="const" />

The kinds of chart that may be a connector: a module (it installs a program, a sign-in, a sync).

```ts
const CONNECTOR_KINDS = ["module"] as const
```

### `connectsOf` <Badge type="info" text="function" />

A chart's `connects` when it is well formed, else undefined (lint reports it).

```ts
function connectsOf(c: unknown): Connects | undefined
```

### `isConnector` <Badge type="info" text="const" />

Is this chart a connector?

```ts
const isConnector = (c: unknown): boolean => …
```

### `connectsProblems` <Badge type="info" text="function" />

The problems of a chart's `connects` (rule `chart.connects`).

```ts
function connectsProblems(c: { kind?: unknown; connects?: unknown; space?: unknown }): { rule: string; field: string; msg: string }[]
```
