---
title: How the game renders a chart
type: concept
description: "The chart standard knows nothing of quests. The game is one renderer of a chart: here is how it turns an install into a quest the owner plays."
---

# How the game renders a chart

A chart speaks of releases, parts and proofs; the terminal shows them as a plan (`alta install`, `alta template`). The game is another renderer of the same chart: it turns an install into a quest. Only this page uses the game's words.

<!--@include: @/.generated/charts/game-rendering.en.txt-->

## The install, as the owner plays it

1. **What this asks for.** The first step lists the accounts, what each agent may do, what the server must allow, and the repairs the owner may allow (unticked).
2. **The choices.** Each value is a question; a choice too big for the machine is greyed, with the reason.
3. **The charts required first**, each a step that turns green when it is installed.
4. **The sign-ins**, each with its own step; a secret or a code is asked there, never stored.
5. **The parts**, each a plan card and a yes.
6. **The proofs**, which turn the quest's last steps green.

Uninstalling is a second quest: each part's undo, in reverse order.

## See it from a terminal

`alta template <chart> --renderer game` prints the quests the game would build, with no game and no server. For the chart of the [quickstart](https://docs.altasystem.ai/charts/quickstart):

```sh [Terminal]
alta template morning-brief --renderer game
```

<!-- example: docs-site/.generated/chart-quickstart/template-game.txt -->
```text [Output]
(drawn from the CLI)
```

## What an author writes

Nothing game-specific. You write a chart; the game draws the quest from it. A chart that passes `alta lint` is a quest the game accepts.

<NextSteps :items="[
  { title: 'Your first chart in 5 minutes', text: 'Create a chart and see its plan.', link: 'https://docs.altasystem.ai/charts/quickstart', kind: 'guide' },
  { title: 'Quests and proof', text: 'How quests prove a step on the machine.', link: '/concepts/quests-and-proof', kind: 'concept' },
]" />
