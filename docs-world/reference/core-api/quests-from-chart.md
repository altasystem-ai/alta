---
title: "core/quests/from-chart.ts"
type: "reference"
outline: [2,3]
---

# `core/quests/from-chart.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/quests/from-chart.ts"><code>core/quests/from-chart.ts</code></a> · <code>npm run docs:gen</code></p>

**Standards that cite this file**: [alta.game/0.3: steps that act, ask and say why](/reference/specs/alta-game-0.3) · [alta.onboarding/0.3: a guide that shows some steps of a quest, in its own words](/reference/specs/alta-onboarding-0.3) · [The extension `alta.world` of a chart, 0.1: `extensions["alta.world"]`](/reference/specs/alta-world-extension-0.1) · [The World app's standards](/reference/specs/world-standards)

## Exports

### `GAME_RENDERING` <Badge type="info" text="const" />

The plan's words → the game's words (what the docs page "How the game renders a chart" lists).

```ts
const GAME_RENDERING = [ { chart: "release (install)", game: "quest", how: "<branch>.<chart>.install: the owner's yes (the release is written …
```

### `ChartQuestsOptions` <Badge type="info" text="interface" />

What the game's quests of a chart are rendered with: the plan's options, and where the quests sit in the game.

```ts
interface ChartQuestsOptions extends PlanOptions {
  /** The branch the quests join (default "core"). */
  branch?: string;
  /** The act the quests sit in (default 2). */
  act?: number;
  /** The owner asked to remove it: the remove quest is part of the fragment. */
  removing?: boolean;
}
```

### `chartQuestUid` <Badge type="info" text="function" />

The uid of a chart's generated quest (`install`, `remove`, `rollback`) in a branch: `<branch>.<chart>.<what>` for an
instance of the machine scope or of the space `default` (their objects keep bare names, RFC 0020 §5), and
`<branch>.<space>.<chart>.<what>` for an instance of any other space. A space id and a chart id hold no dot, so the
number of segments tells the two apart.

```ts
function chartQuestUid(chart: string, space?: string, what: "install" | "remove" | "rollback" = "install", branch = "core"): string
```

### `chartQuestOf` <Badge type="info" text="function" />

The instance a generated quest's uid names, with its branch and what it does: `{ branch, chart, space?, what }`, or
undefined. `space` is absent for the machine scope and `default` (chartQuestUid).

```ts
function chartQuestOf(uid: unknown): { branch: string; chart: string; space?: string; what: "install" | "remove" | "rollback" } | undefined
```

### `installQuestChart` <Badge type="info" text="function" />

The instance whose generated install quest a uid names (`core.<chart>.install`, `core.<space>.<chart>.install`: the
branch the server renders installs in), as `<chart>` or `<space>/<chart>`, or undefined. A guide may play it for any
chart of the server's catalog, installed or not: the client asks for it (GET /api/game?install=&lt;chart&gt; or
&lt;space&gt;/&lt;chart&gt;) and the server renders it, its consent first (alta-onboarding-0.3, "A chart's install").

```ts
function installQuestChart(uid: unknown): string | undefined
```

### `chartToQuests` <Badge type="info" text="function" />

The install and remove quests of a chart (and its rollback quest after `alta rollback`), as an alta.quests/0.3 fragment.

```ts
function chartToQuests(chart: Chart, o: ChartQuestsOptions = {}): QuestFragment
```

### `chartWords` <Badge type="info" text="const" />

The game's words for the generated steps of a chart (its World extension's `words`), by step id.

```ts
const chartWords = (chart: Chart | undefined): Readonly<Record<string, StepWords>> => …
```

### `planToQuests` <Badge type="info" text="function" />

An install plan as the game's quests: install, then rollback when the plan has one, then remove when asked. `words`:
the game's words for its generated steps, by id (chartWords).

```ts
function planToQuests(plan: InstallPlan, o: Pick<ChartQuestsOptions, "branch" | "act" | "removing" | "space"> = {}, words: Readonly<Record<string, StepWords>> = {}): QuestFragment
```

### `fromSelectors` <Badge type="info" text="function" />

The selectors a `from` names; `consent` when the quest carries the chart's consent (rule `quest.from-order`).

```ts
function fromSelectors(f: QuestFrom, consent: boolean): Set<PlanSelector>
```

### `FROM_WORD_KEYS` <Badge type="info" text="const" />

The words a `from` quest may give a generated step, and a choice or an input of it.

```ts
const FROM_WORD_KEYS = ["id", "title", "hint", "ask", "choices", "inputs"] as const
```

### `FROM_ITEM_KEYS` <Badge type="info" text="const" />

```ts
const FROM_ITEM_KEYS = ["id", "label", "hint"] as const
```

### `withWords` <Badge type="info" text="function" />

A generated step with the words a quest gives it (RFC 0003 §4, the text replacement of alta-chart §15): its title,
hint and ask, the label and hint of its choices and inputs, by id. Never anything else; the consent keeps its hint.

```ts
function withWords(st: Step, w: Words | undefined): Step
```

### `renderFrom` <Badge type="info" text="function" />

A quest with `from`, rendered (RFC 0003 §4): its own steps first (those whose id is not a generated id), then the
generated steps of what `from` names, in the chart's order, with the words the quest gives them. `consent`: this
quest carries the chart's consent. A chart that cannot be installed here gives no generated step: the quest says why
(`fromBlocked`), never done.

```ts
function renderFrom(q: QuestDef, chart: Chart, o: PlanOptions & { consent?: boolean } = {}): QuestDef
```
