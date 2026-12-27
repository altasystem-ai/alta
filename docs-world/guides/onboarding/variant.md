---
title: "Create an onboarding variant"
type: guide
split: true
aside: false
description: "Change the first session for one audience, with its own words: the same real quests, told differently."
---

# Create an onboarding variant

You write the guide that walks a new player from "hello" to their first real quest, in the voice of one audience: a long tale for players, three lines and a clock for people who want an agent now. The quests never change; your guide changes what is said, in which order, and which quest comes next.

<Prereqs time="20 minutes">

- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): it checks and plays your files with the game that is there.
- The [quickstart](/quickstart), to know what a quest and a step are.

</Prereqs>

<Steps>

<Step title="Create the guide" id="create">

`alta world new onboarding` writes a guide that already passes `alta lint`. A guide is a list of beats played in order. A beat is one of three kinds: `say` (the narrator speaks), `quest` (a quest of the game, played inside the guide) or `tour` (the camera visits the map).

<template #code>

```sh [Terminal]
alta world new onboarding my-guide
```

```text [Output]
created my-guide/onboarding.json (onboarding, id my-guide)
next: edit the texts, then `alta lint my-guide`, then `alta world dev my-guide`
```

</template>
</Step>

<Step title="Say hello in your voice" id="say">

A `say` beat holds one line or a list of lines, each in English and French. This one opens a short guide for people in a hurry.

<template #code>

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/0 -->
```json [my-guide/onboarding.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Keep both ways in" id="doors">

A player arrives in one of two ways: they download Alta on their machine, or they open a world hosted for them. The game proves each way by itself. Write both: the local way is the quests `core.get`, `core.install` and `core.launch` with `"auto": "app-open"`, the hosted way is `core.arrive` with `"auto": "hosted"`. The guide plays only the beats of the way the player came, so one file serves both.

<template #code>

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/1 -->
```json [my-guide/onboarding.json]
(drawn from the example)
```

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/4 -->
```json [my-guide/onboarding.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Tell a quest in your words" id="quest">

A `quest` beat plays a quest of the game. Under `steps`, give a line per step, keyed by the step's `id`. A quest that installs a chart (`from`) names its steps by the ids the chart gives them (`value-name`, `part-main`): a step can answer once done with `sayDone`, where `{name}` is the name given. In any line, `{owner}` is the owner's name, the answer of `value-display-name` (empty until it is given); both are read again at each line, so a changed answer is the one said.

<template #code>

<!-- example: examples/axes/play/onboarding.play.json#/beats/5/steps/part-main -->
```json [my-guide/onboarding.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Show the team, then point the way" id="tour">

A `tour` beat walks the camera from one thing to the next (`walk`); each stop can tick a step of its quest (`tick`). The last beat names the quest the player follows next, with `track`.

<template #code>

<!-- example: examples/axes/play/onboarding.play.json#/beats/6/stops/0 -->
```json [my-guide/onboarding.json]
(drawn from the example)
```

<!-- example: examples/axes/play/onboarding.play.json#/beats/7 -->
```json [my-guide/onboarding.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

`alta lint` checks your guide against the game's quests: a quest, a step or a `track` that does not exist is refused, and so is a beat that cannot be played the way the player came.

<template #code>

```sh [Terminal]
alta lint my-guide
```

```text [Output]
ok   my-guide/onboarding.json (onboarding)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-guide">

Open the address it prints: your guide plays in every world, from the first line. Nothing runs on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| Both ways in: the local quests and `core.arrive` | Only the local way: a player of a hosted world gets no guide |
| A line per step, keyed by the step's real `id` | A key that is not a step of the quest: refused |
| A `track` that can be played wherever the beat is played | Following a quest that needs a machine from a hosted beat |
| `"schema": "alta.onboarding/0.2"` or later | `alta.onboarding/0.1`: it has no `auto` |

Known limits, said plainly: the game does not pick a guide by audience yet. `alta world dev` plays your file as the guide of every world, which is how you try a variant today. The check does not see an empty line or a `walk` to nothing: read your guide again. The titles of the quests a guide plays keep their own words.

## Go further

- [Onboarding](/reference/standards/onboarding): every beat and field.
- [Quests and proof](/concepts/quests-and-proof): why the guide plays real quests.
- [Errors](/reference/errors#standard-onboarding): each rule of `alta lint` for a guide.

<NextSteps :items="[
  { title: 'Create a cinematic', text: 'A scene a step of your guide can play.', link: '/guides/cinematics/scene', kind: 'guide' },
  { title: 'Create a universe', text: 'Your own words and art for the whole game.', link: '/guides/universes/create', kind: 'guide' },
  { title: 'Onboarding', text: 'Every beat and field.', link: '/reference/standards/onboarding', kind: 'reference' },
]" />
