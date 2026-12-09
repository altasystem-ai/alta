---
title: "Package a quest pack"
type: guide
split: true
aside: false
description: "Package quests as a chart anyone can install: what it adds to a world, on which systems, and how the game proves it arrived. Data only, the simplest chart to share."
---

# Package a quest pack

You package a quest pack as an Agent Chart, ready for the marketplace: what it is, the systems it supports, what it adds to the player's world and how the game proves it arrived. A chart declares; it never holds code that runs. A quest pack is data only: the simplest kind of chart, and the one anyone can share.

<Prereqs time="20 minutes">

- The `alta` command (see [Install the CLI](https://docs.altasystem.ai/start/install)).
- The [quickstart](/quickstart): the quests of a chart are written the same way.
- Read [Badges](https://docs.altasystem.ai/marketplace/badges) to see what the player is shown before they agree.

</Prereqs>

<Steps>

<Step title="Create the chart" id="create">

`alta chart new --kind quest-pack` writes a chart folder that holds a quest pack, ready to check. Its `source` holds placeholders until you publish it from your repository.

<template #code>

```sh [Terminal]
alta chart new my-chart --kind quest-pack
```

```text [Output]
created my-chart/chart.json, my-chart/README.md (chart, id my-chart)
next: edit the texts, then `alta lint my-chart`, then `alta template my-chart`
```

</template>
</Step>

<Step title="Say what it is" id="card">

The card is what the marketplace and the game show: `id` (lower case, the folder's name), `version`, `kind` (`agent`, `team`, `module`, `skill`, `quest-pack`, `universe`), a `title` and a `summary` in each language, and `why`, the reason a player would want it. Then `author`, `license` and `price`: `free` or `paid`. The amount is never in the chart; the catalog holds it.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/summary -->
```json [my-chart/chart.json]
(drawn from the example)
```

<!-- example: examples/chart-data/evening-pack/chart.json#/why -->
```json [my-chart/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Declare the systems" id="support">

`support` is required: the systems the chart works on, and whether it works in a hosted world (`hosted`: `ok`, `limited` with a note for Linux, or `no`). The game shows it before the player agrees, and a player on another system is told plainly.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/support -->
```json [my-chart/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Add the quests" id="quests">

`branch` holds the quests. It is either a whole branch, named like the chart, or a fragment that adds quests to a branch of the game. Either way, the `uid` of each quest carries the chart's id, so two charts never collide. Write the first quest so that it gives a first result the machine can prove. The example comes from a complete chart, `evening-pack`, whose quests make a whole branch (`evening-pack.…`); in the chart `alta new` wrote, a fragment that adds to `core`, a quest's `uid` is `core.my-chart.<name>`, as in its first quest.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/branch/quests/0 -->
```json [my-chart/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Say how it arrives, and the proof" id="install">

`package` says what is installed: `data` for quests or a universe, nothing to download. `parts` lists the steps of the plan, each an executor from a closed list (`item.data` adds the quests), run by the game after the player agrees, with how it is undone (`undo`) and the read-only checks that prove it holds (`proof`). `spawn` is the thing that appears on the map.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/parts -->
```json [my-chart/chart.json]
(drawn from the example)
```

<!-- example: examples/chart-data/evening-pack/chart.json#/spawn -->
```json [my-chart/chart.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

`alta lint` checks the card, the systems, the parts against the closed list and the quests against the game. The warning stays until you publish: [Publish a chart](https://docs.altasystem.ai/marketplace/publish) fills the source.

<template #code>

```sh [Terminal]
alta lint my-chart
```

```text [Output]
ok   my-chart (chart)
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 0 errors, 1 warning
```

</template>
</Step>

</Steps>

<TryIt cmd="alta dev my-chart">

Open the address it prints: the chart's quests are in the journal, as if the player had added it. Nothing runs on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| `package: data` and parts of `item.data` for quests or a universe | Any other executor in a data chart: refused |
| Parts from the closed list, each with its plan card and its proof | Any command of your own: a chart never runs code |
| A folder named after the chart's `id` | A folder with another name: refused |
| `undo` that the executor can really do | An undo that promises more than the executor can undo: refused |

## Go further

- [Agent Chart](https://docs.altasystem.ai/reference/standards/chart): every field of a chart and of the catalog.
- [Badges](https://docs.altasystem.ai/marketplace/badges): what the player sees and agrees to.
- [Errors](https://docs.altasystem.ai/reference/errors#standard-chart): each rule of `alta lint` for a chart.

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin your chart to a commit and list it in a repository.', link: 'https://docs.altasystem.ai/marketplace/publish', kind: 'guide' },
  { title: 'A paid business agent, end to end', text: 'A chart that adds an agent and proves its first result.', link: 'https://docs.altasystem.ai/charts/guides/business-agent', kind: 'guide' },
  { title: 'Agent Chart', text: 'Every field of a chart.', link: 'https://docs.altasystem.ai/reference/standards/chart', kind: 'reference' },
]" />
