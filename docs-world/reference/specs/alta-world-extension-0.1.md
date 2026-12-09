---
title: "The extension `alta.world` of a chart, 0.1: `extensions[\"alta.world\"]`"
type: "reference"
---

# The extension `alta.world` of a chart, 0.1: `extensions["alta.world"]`

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-world-extension-0.1.md"><code>docs/standards/alta-world-extension-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/world/extension.ts`](https://docs.altasystem.ai/reference/advanced/core-api/world-extension) (the fields, the validator, `worldOf`), [`core/quests/from-chart.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-from-chart) (how the game renders
a chart's install plan), `packages/sdk/src/world-extension-schema.ts` (its JSON Schema,
`schemas/alta.world-extension.schema.json`, a schema of its own: alta.chart's schema names no app). Tests:
[`tests/chart-extensions.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/chart-extensions.test.ts), [`tests/examples.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/examples.test.ts), [`tests/sdk.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/sdk.test.ts).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

A chart ([alta-chart-0.1](https://docs.altasystem.ai/reference/advanced/specs/alta-chart-0.1)) knows nothing of the game. What Alta World shows of a chart, beyond its
install plan, is an **extension**: data under `extensions["alta.world"]`, its files under `extensions/alta.world/`
(alta-chart §3a). The protocol checks only the envelope; this page says what is inside, and the game checks it with its
own standards. An app that does not read `alta.world` ignores it, says so, and installs the chart the same way.

The extension never widens what a chart does. Its risk level, its locality, its plan cards and its proofs are computed
without it; nothing in it is run.

## 1. Fields

```
extensions["alta.world"]: {
  $comment?:  string
  spawn?:     { entity: { id: string, kind: EntityKind, name: string, role?: AgentRole } }
  quests?:    alta.quests/0.2|0.3 fragment, or a branch of alta.game/0.3
  universe?:  alta.universe/0.1 pack
  scene?:     alta.cinematics/0.1 cutscene
  requires?:  { skills: string[] }
  words?:     { "<generated step id>": { title?, hint?, ask?, choices?, inputs? } }
}
```

| Field | What it is | Checked by |
|---|---|---|
| `spawn` | the entity the chart adds to the map once installed: an id that does not hide a core entity, a kind of `ENTITY_KINDS` other than `core` and `agent`, an optional role of `AGENT_ROLES` (both lists are the protocol's: [`core/platform/entities.ts`](https://docs.altasystem.ai/reference/advanced/core-api/platform-entities)) | `world.spawn` |
| `quests` | quests it adds: a fragment ([alta-game-0.3](alta-game-0.3)), merged into the game when the caller gives it, or a branch, checked as a game of one branch. Each quest uid carries the chart's id (`<chart>.<quest>` or `<branch>.<chart>.<quest>`) and is not already in the game | `world.quests`, `world.quest-uid` |
| `universe` | a universe pack ([alta-universe-0.1](alta-universe-0.1)), with its purity rules. Without the game, the quests its guide names are taken as they are | `world.universe` |
| `scene` | the cutscene played once the chart is installed ([alta-cinematics-0.1](alta-cinematics-0.1)) | `world.scene` |
| `requires.skills` | the quest skills the player must have earned before the game offers the chart (alta.game `skills`). It gates what the game offers, never what the machine installs | `world.requires` |
| `words` | the game's words for the generated steps of the chart's install plan, by step id (section 3) | `world.words` |

Any other key is refused (`world.extension`). A chart that carries only game data is of kind `content` (alta-chart §3):
no part, no capability, local by construction.

## 2. The validator

`WORLD_EXTENSION` ([`core/world/extension.ts`](https://docs.altasystem.ai/reference/advanced/core-api/world-extension)) is registered in the protocol's registry of extension validators
(`registerExtension`, [`core/charts/extensions.ts`](https://docs.altasystem.ai/reference/advanced/core-api/charts-extensions)) when the module is imported. The game's composition points import
it: the server through [`core/quests/from-chart.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-from-chart), the SDK and the CLI through `@altasystem/sdk`. A caller gives its
environment as `ChartEnv.apps["alta.world"]`:

```
WorldEnv: { questUids?: Set<string>, game?: Game, neutralTokens?: Set<string>, otherNames?: string[], denylist?: string[] }
```

`questUids` and `game`: the game the quests join; `neutralTokens`, `otherNames`, `denylist`: the purity environment of a
universe pack. Every problem's field starts with `extensions["alta.world"].`.

### Rules

| Rule | When |
|---|---|
| `world.extension` | the extension has a key this page does not list |
| `world.spawn` | `spawn.entity` hides a core entity, has a kind of `core` or `agent` or an unknown kind, or an unknown role |
| `world.quests` | `quests` is not a fragment or a branch, or does not merge into the game |
| `world.quest-uid` | a quest uid does not carry the chart's id, or is already in the game |
| `world.universe` | `universe` breaks a rule of alta.universe/0.1 |
| `world.scene` | `scene` breaks a rule of alta.cinematics/0.1 |
| `world.requires` | `requires` is not `{ "skills": [ … ] }` with at least one skill |
| `world.words` | a key of `words` is not a step the chart's install plan generates, a step takes more than words, the consent step is given a hint, or a text has no English |

## 3. How the game renders a chart

The game is one renderer of the install plan among others (alta-chart §15). It wraps the plan as an `alta.quests/0.3`
fragment that it plays like any other (`chartToQuests` and `planToQuests`, [`core/quests/from-chart.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-from-chart)), and
`GAME_RENDERING` lists the words:

| Chart | Game |
|---|---|
| install | the quest `<branch>.<chart id>.install` |
| uninstall | the quest `<branch>.<chart id>.remove` |
| rollback | the quest `<branch>.<chart id>.rollback`: its consent, then the parts and proofs of the revision gone back to |
| part, sign-in | a quest step (kind `action`) |
| value | a quest step `value-<id>` (a `choice`, or an `action` with one field) |
| need | a line of the consent step, a choice step `need-<id>`; its provider's sign-ins are quest steps |
| proof | an achievement: a check step that turns green |
| `requires` | the talent tree: what unlocks what |
| capability | a skill |
| risk level (computed) | a line and its reasons on the consent step |
| `locality`, `external` | a line and a list on the consent step |

- `words` replaces the generated **text** of a step with the same id: `title`, `hint`, `ask`, and the `label` and
  `hint` of a choice or an input. It never removes a step, a plan card, a proof or the consent step, never changes what
  a step runs or checks, and the consent keeps its hint (what the chart asks for).
- A hand-written quest may play a share of a chart's install with `from` (alta-game-0.3, "A quest that renders a
  chart"): it names parts, sign-ins, needs, values and `ready`, and gets their generated steps with the ids above, in
  this order, with its own words, given after the chart's `words`. The quests of a game that name a chart install all
  of it once (`quest.from-cover`); the game then adds no generated install quest for that chart.
- A quest's `from` (alta-game-0.3) and a guide's `only` (alta-onboarding-0.3) name the selectors every generated step
  carries (alta-chart §15, "What each step comes with"); nothing reads them from a step id.
- `alta world template <dir> […the options of alta template]` prints the plan as the game shows it, the fragment above
  (`alta template` prints it as the protocol does, alta-chart §15).
- Narrative quest packs (story, dialogue, scenes) stay display content: they reference a chart's proofs, they never
  repeat its actions.

## 4. Example

[`examples/chart-content/evening-words/chart.json`](https://github.com/altasystem-ai/alta/blob/main/examples/chart-content/evening-words/chart.json): a content chart that adds a quest and gives the game's words to its
consent step.

```json
{
  "schema": "alta.chart/0.1", "id": "evening-words", "version": "1.0.0", "kind": "content",
  "capabilities": [], "parts": [], "proofs": { "ready": [] },
  "extensions": {
    "alta.world": {
      "quests": { "schema": "alta.quests/0.3", "quests": [ { "id": "wind-down", "uid": "evening-words.wind-down", "…": "…" } ] },
      "words": { "consent": { "title": { "en": "Ready for the evening?", "fr": "Prêt pour la soirée ?" } } }
    }
  }
}
```
