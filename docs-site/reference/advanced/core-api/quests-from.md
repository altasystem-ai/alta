---
title: "core/quests/from.ts"
type: "reference"
outline: [2,3]
---

# `core/quests/from.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/quests/from.ts"><code>core/quests/from.ts</code></a> · <code>npm run docs:gen</code></p>

**Standards that cite this file**: [alta.game/0.3: steps that act, ask and say why](/reference/advanced/specs/alta-game-0.3) · [alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words](/reference/advanced/specs/alta-onboarding-0.3)

## Exports

### `ChartResolver` <Badge type="info" text="type" />

A chart the game knows, by id, and how to render it on this machine (its release, the player's bindings, the host).

```ts
type ChartResolver = (id: string) => { chart: Chart; options?: ChartQuestsOptions } | undefined;
```

### `fromQuests` <Badge type="info" text="function" />

The quests of the game whose `from` names a chart, by chart id, in the game's order.

```ts
function fromQuests(game: Game): Map<string, QuestDef[]>
```

### `consentCarriers` <Badge type="info" text="function" />

The uid of the quest that carries the consent of each chart named by a `from`.

```ts
function consentCarriers(game: Game): Map<string, string>
```

### `expandFrom` <Badge type="info" text="function" />

The game with each `from` quest rendered: its own steps, then the generated steps of what it names, in the chart's
order (RFC 0003 §4). A chart the resolver does not know, or that cannot be installed here, gives no generated step:
the quest is shown with the reason (`fromBlocked`), never done. No special case for any chart.

```ts
function expandFrom(game: Game, resolve: ChartResolver): Game
```

### `renderable` <Badge type="info" text="function" />

The generated step ids a `from` may give words to, on some machine (RFC 0003 §4), and the choice and input ids each takes.

```ts
function renderable(chart: Chart, f: QuestFrom, consent: boolean): Map<string, { choices?: Set<string>; inputs?: Set<string> } | null>
```

### `fromProblems` <Badge type="info" text="function" />

Problems of the `from` quests of a game that need their charts (empty = fine). `charts`: the charts the game knows
(the build's catalog, the charts of the same pack). Rules: `quest.from` (an unknown chart or id), `quest.from-step`
(words for a step this quest does not render, a choice or an input the step does not have), `quest.from-cover` and
`quest.from-order` (with the whole game), and `check.chart` (`chart { id, options: true }` on a chart with no
`suggests`, in any quest).

```ts
function fromProblems(game: Game, charts: (id: string) => Chart | undefined): string[]
```
