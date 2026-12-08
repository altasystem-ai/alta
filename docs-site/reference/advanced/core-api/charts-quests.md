---
title: "core/charts/quests.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/quests.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/quests.ts"><code>core/charts/quests.ts</code></a> · <code>npm run docs:gen</code></p>

**Standards that cite this file**: [alta.chart/0.1: the Agent Chart](/reference/advanced/specs/alta-chart-0.1) · [alta.game/0.3: steps that act, ask and say why](/reference/advanced/specs/alta-game-0.3)

## Exports

### `GAME_RENDERING` <Badge type="info" text="const" />

Chart words → the game's words (what the docs page "How the game renders a chart" lists).

```ts
const GAME_RENDERING = [ { chart: "release (install)", game: "quest", how: "<branch>.<chart>.install: the owner's yes (the release is written …
```

### `Installed` <Badge type="info" text="type" />

What a machine already has: the installed charts and their versions.

```ts
type Installed = Record<string, string>;
```

### `installability` <Badge type="info" text="function" />

Can this chart be installed here, and if not, why (a condition reason and one line). `world`: the player's bindings (a need no provider fits greys it).

```ts
function installability(c: Chart, host: Host, world?: World): { ok: true } | { ok: false; reason: ConditionReason; detail: string }
```

### `partTitle` <Badge type="info" text="function" />

A step title for a part, from its own title or from what its executor does.

```ts
function partTitle(p: ChartPart, args: Record<string, unknown>, undo = false): T2
```

### `partRefs` <Badge type="info" text="function" />

The needs and values a part waits for (RFC 0003 §3): those its `requires` and its `args` name, and those of what its
arguments name: the agent an `agent.create` makes (its model, channel, permissions, and the automations of that
agent), the automation an `automation.enable` turns on. In the chart's order of appearance.

```ts
function partRefs(c: Chart, p: ChartPart): { needs: string[]; values: string[] }
```

### `networkLines` <Badge type="info" text="function" />

What the chart needs of the network, as the consent step says it (and `alta template`): one line for the level, then
one row per online service that applies to these values. Empty for a data chart.

```ts
function networkLines(c: Chart, chosen: Record<string, unknown>): { en: string[]; fr: string[] }
```

### `ChartQuestsOptions` <Badge type="info" text="interface" />

```ts
interface ChartQuestsOptions {
  /** The branch the quests join (default "core"). */
  branch?: string;
  /** The owner's values (the release's); defaults fill the rest. */
  values?: Record<string, unknown>;
  /** The charts installed on this machine, id → version. */
  installed?: Installed;
  /** The act the quests sit in (default 2). */
  act?: number;
  /** The owner asked to remove it: the remove quest is part of the fragment. */
  removing?: boolean;
  /** The release went back to this version of the chart (`alta rollback`) from the version `from`: the rollback quest
   *  is part of the fragment. */
  rollback?: { from: string };
  /** The bindings of its needs (the release's, or computed by the caller); absent: `bind(chart, world, host)`. */
  bindings?: Record<string, Binding>;
  /** The player's defaults and connected providers, when `bindings` is absent. */
  world?: World;
  host?: Host;
  /** Does this chart carry a provider's alive proof and repairs (see expandChart)? */
  carries?: (provider: string) => boolean;
  /** The runtime the chart is bound to (names it in a generated step; see expandChart). */
  runtime?: string;
  /** What a value's `from` reads (the engine's answers, the owner profile): such a value is answered at the consent. */
  sources?: ValueSources;
  /** The machine's repair policy (`repair` in system.toml, `auto` when absent): the consent says what runs by itself. */
  repairPolicy?: RepairPolicy;
  /**
   * How a need or value answered with no question offers its "change": `words` (default) writes "· change" in its
   * hint and in the consent's binding lines (`alta template`, a text renderer); `control` leaves the words out, for an
   * interface that draws a Change button on the done step (the game, <alta-journey>; docs/ui/COMPONENTS.md).
   */
  change?: "words" | "control";
  /**
   * The release is Ready (its values answered, its ready proofs passing): an answer is then changed only by a new
   * revision (its plan, then the consent; POST /api/charts/answer answers 409), so a need step answered offers no
   * "change": it lists the provider it is bound to only.
   */
  ready?: boolean;
  /**
   * The charts of the catalogue a system chart's `suggests` names, by id (the others are not needed): the step
   * `options` offers those not installed yet. Absent or empty: the catalogue has none of them, no step `options`.
   */
  catalog?: Readonly<Record<string, Chart>>;
  /** The answer of the step `options`, as the release record keeps it (`options`: the chart ids chosen, maybe none). */
  options?: readonly string[];
}
```

### `NEED_TITLE` <Badge type="info" text="const" />

The title of a need step, by kind.

```ts
const NEED_TITLE: Readonly<Record<NeedKind, T2>>
```

### `answeredBinding` <Badge type="info" text="const" />

Is a binding answered with no question (rules 0, 3, 4, 4b of `bind`)? Rules 5 and 6 ask, preselected.

```ts
const answeredBinding = (b: Binding): boolean => …
```

### `needStep` <Badge type="info" text="function" />

The need step `need-<id>` (RFC 0003 §2): a choice whose ids are provider ids, words and resources from the provider
table. Answered with no question, it shows the binding and "change" when there is another candidate; asked, the
preselected provider comes first and is the recommended one. Proven by `chart { id, need }`.

```ts
function needStep(chartId: string, b: Binding, words = true, ready = false): Step | undefined
```

### `valueStep` <Badge type="info" text="function" />

The value step `value-<id>` (RFC 0003 §2): a choice for a choice or a boolean value, else an action with no `run`
and one input; the answer goes to the release (`saves: "values.<id>"`), proven by `chart { id, value }`. `given`:
the answer already there (the release's, or what `from` fills): the step then shows it with "change".

```ts
function valueStep(chartId: string, id: string, v: Value, given?: unknown, words = true): Step
```

### `FromSelector` <Badge type="info" text="type" />

What a generated install step comes with (RFC 0003 §4): the selector of `from` that renders it. `consent` (the
consent and the `requires-<chart>` steps), `part:<id>`, `need:<id>` (its step, its provider's sign-ins and sites, its
bind into the runtime), `value:<id>` (its step, and `part-main` when the main agent's name references it),
`signin:<id>` (a sign-in of the chart's own `signins`), `ready` (every `ready-<n>`), `options` (the step `options`).

```ts
type FromSelector = "consent" | "ready" | "options" | `part:${string}` | `need:${string}` | `value:${string}` | `signin:${string}`;
```

### `InstallSteps` <Badge type="info" text="interface" />

The install steps of a chart in the order of RFC 0003 §3, and for each step id the selector it comes with.

```ts
interface InstallSteps { steps: Step[]; of: ReadonlyMap<string, FromSelector> }
```

### `optionsStep` <Badge type="info" text="function" />

The step `options` of a system chart that suggests charts (`suggests`; RFC "Onboarding options" §2): a choice of
many answers, one choice per suggested chart the catalogue has and this machine has not installed, in the order of
`suggests` (its words: the chart's title, the entry's `why`). A chart that cannot be installed here is shown greyed
with its reason (`off` on this host), never picked. No step when no choice can be picked: nothing to skip. Once
answered (`o.options`), the charts chosen stay listed. Nothing runs through it: the answer is kept in the release
(`chart { id, options: true }`), and each chart chosen is installed by its own install quest, its consent first.

```ts
function optionsStep(chart: Chart, o: Pick<ChartQuestsOptions, "catalog" | "installed" | "options" | "host" | "world"> = {}): Step | undefined
```

### `installSteps` <Badge type="info" text="function" />

The install steps of a chart and the `from` selector each one comes with (RFC 0003 §3, §4).

```ts
function installSteps(chart: Chart, o: ChartQuestsOptions = {}): InstallSteps
```

### `chartToQuests` <Badge type="info" text="function" />

The install and remove quests of a chart, as an alta.quests/0.3 fragment.

```ts
function chartToQuests(chart: Chart, o: ChartQuestsOptions = {}): QuestFragment
```

### `fromSelectors` <Badge type="info" text="function" />

The selectors a `from` names; `consent` when the quest carries the chart's consent (rule `quest.from-order`).

```ts
function fromSelectors(f: QuestFrom, consent: boolean): Set<FromSelector>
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
function renderFrom(q: QuestDef, chart: Chart, o: ChartQuestsOptions & { consent?: boolean } = {}): QuestDef
```
