---
title: "core/world/steps.ts"
type: "reference"
outline: [2,3]
---

# `core/world/steps.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/world/steps.ts"><code>core/world/steps.ts</code></a> · <code>npm run docs:gen</code></p>

Alta World's step kinds (RFC 0009): the steps only the game can play, drawn by its client. The protocol knows none of them (core/steps/step.ts): the game registers them here, in code, next to its check types (core/world/checks.ts), and every reader that plays or checks the game's files imports this file (core/quests/standard.ts does, so the server and the client have them; the SDK registers them with "@altasystem/sdk/world", and the CLI through it). mission { agent?, brief, editable?, target? } sends one of the player's agents away with written instructions; proven by the check `mission` (the agent came back with an answer) A chart's install plan never builds one: a chart's steps are the protocol's.

**Standards that cite this file**: [alta.game/0.3: steps that act, ask and say why](/reference/specs/alta-game-0.3) · [Missions (sending an agent)](/reference/specs/missions)

## Exports

### `MissionSpec` <Badge type="info" text="interface" />

Sending an agent: who goes, with which instructions, towards what on the map.

```ts
interface MissionSpec {
  agent?: string;            // default: the giver; "daemon" becomes "main" on the server
  brief: Text;               // prefilled instructions
  editable?: boolean;        // default true
  target?: string;           // entity id the orb goes to; default QuestDef.target, else the edge of the world
}
```

### `WORLD_STEP_KINDS` <Badge type="info" text="const" />

The game's step kinds, as it registers them.

```ts
const WORLD_STEP_KINDS: readonly AppStepKind[]
```

### `WORLD_STEP_KIND_IDS` <Badge type="info" text="const" />

Their names.

```ts
const WORLD_STEP_KIND_IDS = WORLD_STEP_KINDS.map(k => k.kind)
```

### `registerWorldStepKinds` <Badge type="info" text="function" />

Registers the game's step kinds with the protocol (idempotent).

```ts
function registerWorldStepKinds(): void
```
