---
title: "A different step on each system"
type: guide
description: "One step that runs one thing on macOS and another on Linux, or a step shown on one system only."
---

# A different step on each system

Your step does the same job everywhere, but not the same way on macOS and on Linux, or it only makes sense on one of them.

## Solution

Give `run` one entry per system. Each entry is the `run` of that system:

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/steps/3 -->
```json [quests.json]
(drawn from the example)
```

When the step exists on one system only, say so with `os`. This step opens the microphone settings of macOS, and nothing on Linux:

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/1/steps/0 -->
```json [quests.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

## How it works

The game knows the player's system and keeps the entry for it: a `run` with `macos` and `linux` keys runs the matching executor, and a step whose `os` does not list the player's system is not shown to them. A `link` step works the same way: `open` can be one https address or one per system. `alta lint` refuses an executor on a system where it does not run (<ErrorRef id="step.run-os" />), so you learn it before a player does.

## Variants

- **Different words.** The quest's `support.notes` explain a difference to the player, per system, in each language.
- **Not in a hosted world.** Some executors do not run in a world hosted on a server; the [Executors](https://docs.altasystem.ai/reference/standards/executors) page says which, and `support.hosted` tells the player.
- **Which systems at all.** `support.platforms` lists where the whole quest works.

<NextSteps :items="[
  { title: 'One step per system', text: 'macOS, Linux, a hosted world: one step each.', link: '/guides/quests/per-os', kind: 'guide' },
  { title: 'Platforms', text: 'Where your content runs, and how to say it.', link: '/concepts/platforms', kind: 'concept' },
]" />
