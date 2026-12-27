---
title: "core/world/checks.ts"
type: "reference"
outline: [2,3]
---

# `core/world/checks.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/world/checks.ts"><code>core/world/checks.ts</code></a> · <code>npm run docs:gen</code></p>

Alta World's check types (RFC 0008): the proofs only the game can answer, from what its client holds. The protocol knows none of them (core/steps/checks.ts): the game registers them here, in code, and every reader that plays or checks the game's files imports this file (core/quests/standard.ts does, so the server and the client have them; the SDK registers them with "@altasystem/sdk/world", and the CLI through it). entity { id, state[] } an entity of the map is in one of these states world { kind, state?, min?, max? } the map has between min and max entities of a kind mission {} the agent a mission step sent came back with an answer seen { key } the player watched or skipped a scene, or the step's own action succeeded item { id } a store item is installed (the client when it knows, else the server) None of them is a chart's proof: a proof reads the machine. Their words are in content/copy/&lt;lang&gt;/system.json (`system.check.<type>`), like the protocol's.

**Standards that cite this file**: [alta.game/0.2: quests, types and cycles](/reference/specs/alta-game-0.2) · [alta.game/0.3: steps that act, ask and say why](/reference/specs/alta-game-0.3)

## Exports

### `WORLD_APP_ID` <Badge type="info" text="const" />

The app that registers these types (the id of its chart extension, core/world/extension.ts).

```ts
const WORLD_APP_ID = "alta.world"
```

### `WORLD_ENTRY` <Badge type="info" text="const" />

The entry of the SDK that registers them for a script, named when one is met where they are not registered.

```ts
const WORLD_ENTRY = "@altasystem/sdk/world"
```

### `SEEN_KEY` <Badge type="info" text="const" />

A scene key of `seen`: "trailer" (the trailer of any world), or a key the game saves ("intro:core.wake").

```ts
const SEEN_KEY = /^(trailer|[a-z]{1,16}:[a-z0-9.\-_]{1,80})$/
```

### `WORLD_CHECK_TYPES` <Badge type="info" text="const" />

The game's check types, as it registers them.

```ts
const WORLD_CHECK_TYPES: readonly AppCheckType[]
```

### `WORLD_CHECK_TYPE_IDS` <Badge type="info" text="const" />

Their names.

```ts
const WORLD_CHECK_TYPE_IDS = WORLD_CHECK_TYPES.map(t => t.type)
```

### `registerWorldChecks` <Badge type="info" text="function" />

Registers the game's check types with the protocol (idempotent).

```ts
function registerWorldChecks(): void
```
