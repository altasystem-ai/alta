---
title: "CLI"
type: "index"
---


# The commands `alta world`

The commands of `alta` that author and preview Alta World content: `alta world new`, `alta world dev` and `alta world template`. The other commands, and `alta lint` itself, are in the [CLI reference](https://docs.altasystem.ai/reference/cli/).

| Command | What it does |
|---|---|
| [`alta world new`](/reference/cli/world-new) | creates Alta World content from a skeleton; genres: quest-pack, onboarding, cinematics, universe, mission, signin, content-chart |
| [`alta world dev`](/reference/cli/world-dev) | plays the game in demo with this content, in a temporary copy, read only |
| [`alta world template`](/reference/cli/world-template) | what installing the chart does, as the game shows it: its quests, steps and achievements (read only; the same plan as alta template) |

## Options World adds to `alta lint` {#lint}

`alta lint` checks Alta World's files too (it dispatches by `schema`), with these options:

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--game` | *string* | *Default: the repository's game* | The game file to check quest packs against. |

</div>

## Standards it reads {#standards}

| Kind | Current | Accepted |
|---|---|---|
| game | `alta.game/0.3` | `alta.game/0.1`, `alta.game/0.2`, `alta.game/0.3` |
| quests | `alta.quests/0.3` | `alta.quests/0.2`, `alta.quests/0.3` |
| onboarding | `alta.onboarding/0.3` | `alta.onboarding/0.1`, `alta.onboarding/0.2`, `alta.onboarding/0.3` |
| cinematics | `alta.cinematics/0.1` | `alta.cinematics/0.1` |
| universe | `alta.universe/0.1` | `alta.universe/0.1` |
