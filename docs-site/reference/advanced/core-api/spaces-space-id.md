---
title: "core/spaces/space-id.ts"
type: "reference"
outline: [2,3]
---

# `core/spaces/space-id.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/spaces/space-id.ts"><code>core/spaces/space-id.ts</code></a> · <code>npm run docs:gen</code></p>

The id of a space (RFC 0020 §1): a named partition of the machine. Pure.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2) · [alta.spaces/0.1: the spaces of a machine](/reference/advanced/specs/alta-spaces-0.1) · [alta.thread/0.1: threads between agents of one space](/reference/advanced/specs/alta-thread-0.1)

## Exports

### `SPACE_ID` <Badge type="info" text="const" />

The id of a space (RFC 0020 §1): a named partition of the machine. Pure.

```ts
const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/
```

### `RESERVED_SPACE_IDS` <Badge type="info" text="const" />

```ts
const RESERVED_SPACE_IDS = ['machine', 'all', 'any', 'spaces', 'charts', 'member'] as const
```

### `DEFAULT_SPACE` <Badge type="info" text="const" />

```ts
const DEFAULT_SPACE = 'default'
```

### `isSpaceId` <Badge type="info" text="function" />

True when `id` may name a space: the grammar, no `--`, no trailing `-`, not a reserved word.

```ts
function isSpaceId(id: unknown): id is string
```
