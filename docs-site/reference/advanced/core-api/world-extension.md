---
title: "core/world/extension.ts"
type: "reference"
outline: [2,3]
---

# `core/world/extension.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/world/extension.ts"><code>core/world/extension.ts</code></a> · <code>npm run docs:gen</code></p>

Alta World's extension of a chart (docs/standards/alta-world-extension-0.1.md): what a chart carries for the game, under `extensions["alta.world"]`. The protocol checks only the envelope (core/charts/extensions.ts); this file says what is inside and checks it with the game's own standards: the entity that appears on the map (`spawn`), the quests it adds (`quests`, alta.quests or a branch of alta.game), its universe (`universe`, alta.universe), its cutscene (`scene`, alta.cinematics), the quest skills it needs (`requires.skills`), and the game's words for the steps of its install plan (`words`). Data only: nothing here is run, and nothing here changes what the chart does on the machine. Importing this file registers the validator (the game's composition points import it: the server through core/quests/from-chart.ts, the SDK, the CLI through the SDK).

**Standards that cite this file**: [The extension `alta.world` of a chart, 0.1: `extensions["alta.world"]`](/world/reference/specs/alta-world-extension-0.1) · [The World app's standards](/world/reference/specs/world-standards)

## Exports

### `WORLD_EXTENSION_ID` <Badge type="info" text="const" />

```ts
const WORLD_EXTENSION_ID = "alta.world"
```

### `StepWords` <Badge type="info" text="interface" />

The words the game gives one generated step of a chart's install plan, by id (as a quest's `from` does).

```ts
interface StepWords {
  title?: { en: string; fr?: string }; hint?: { en: string; fr?: string }; ask?: { en: string; fr?: string };
  choices?: { id: string; label?: { en: string; fr?: string }; hint?: { en: string; fr?: string } }[];
  inputs?: { id: string; label?: { en: string; fr?: string }; hint?: { en: string; fr?: string } }[];
}
```

### `WorldExtension` <Badge type="info" text="interface" />

`extensions["alta.world"]` of a chart.

```ts
interface WorldExtension {
  /** The entity the chart adds to the map once installed: never a core entity. */
  spawn?: { entity: { id: string; kind: EntityKind; name: string; role?: AgentRole } };
  /** Quests it adds: an alta.quests/0.2 or 0.3 fragment, or a branch of alta.game. */
  quests?: QuestFragment | Branch;
  /** A universe pack (alta.universe/0.1). */
  universe?: UniversePack;
  /** The cutscene played once it is installed (alta.cinematics/0.1). */
  scene?: Cutscene;
  /** What the player must have earned in the game before it is offered: quest skills (alta.game `skills`). */
  requires?: { skills: Skill["id"][] };
  /** The game's words for the generated steps of its install plan, by step id (alta-chart §15). */
  words?: Record<string, StepWords>;
}
```

### `WORLD_EXTENSION_KEYS` <Badge type="info" text="const" />

The fields of the extension, closed.

```ts
const WORLD_EXTENSION_KEYS = ["$comment", "spawn", "quests", "universe", "scene", "requires", "words"] as const
```

### `WorldEnv` <Badge type="info" text="interface" />

What the caller gives the validator (ChartEnv.apps["alta.world"]): the game the quests join, and the universe's environment.

```ts
interface WorldEnv {
  /** Quest uids of the game (a chart's quests must not collide). */
  questUids?: Set<string>;
  /** When given, the chart's quest fragment must merge into it. */
  game?: Game;
  /** The neutral words, the other universes' names and the denied words, for the purity of a universe pack. */
  neutralTokens?: Set<string>;
  otherNames?: string[];
  denylist?: string[];
}
```

### `worldOf` <Badge type="info" text="const" />

The World extension of a chart, or undefined.

```ts
const worldOf = (c: Pick<Chart, "extensions"> | null | undefined): WorldExtension | undefined => …
```

### `generatedStepIds` <Badge type="info" text="function" />

Every step id the install plan of a chart may generate, on some machine; undefined when the chart cannot be planned.

```ts
function generatedStepIds(c: Chart): Set<string> | undefined
```

### `worldProblems` <Badge type="info" text="function" />

The problems of `extensions["alta.world"]` (rules `world.*`), each with its field under the extension.

```ts
function worldProblems(w: Record<string, unknown>, chart: Record<string, unknown>, env: WorldEnv = {}): ExtensionProblem[]
```

### `WORLD_EXTENSION` <Badge type="info" text="const" />

The validator the game registers for its extension.

```ts
const WORLD_EXTENSION: ExtensionValidator
```
