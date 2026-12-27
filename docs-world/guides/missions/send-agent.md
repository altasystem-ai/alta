---
title: "Send an agent on a mission"
type: guide
split: true
aside: false
description: "A quest step that sends one of the player's agents away with written instructions; its answer proves the step."
---

# Send an agent on a mission

You write a step where the player picks an agent, reads its instructions and sends it. The agent leaves across the map, then comes back with its answer. That answer is the proof: the step is done when the agent returns, not when the player clicks.

<Prereqs time="15 minutes">

- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): it checks and plays your files with the game that is there.
- The [quickstart](/quickstart), to know what a quest and a step are.

</Prereqs>

<Steps>

<Step title="Create the quest" id="create">

`alta world new mission` writes a quest with a mission step that already passes `alta lint`.

<template #code>

```sh [Terminal]
alta world new mission my-mission
```

```text [Output]
created my-mission/mission.json (mission, id my-mission)
next: edit the texts, then `alta lint my-mission`, then `alta world dev my-mission`
```

</template>
</Step>

<Step title="Write the instructions" id="brief">

A step of kind `mission` carries `mission.brief`, the instructions in each language. `agent` is who goes: `daemon`, `architect`, `operator`, `reviewer` or `guardian` (by default, the agent who gives the quest). `target` is the thing of the map the agent walks to. With `editable` (true by default), the player can rewrite the instructions before sending them.

<template #code>

<!-- example: examples/mission/quest.fragment.json#/quests/0/steps/0 -->
```json [my-mission/mission.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Ask for a second opinion" id="second">

A quest can send several agents. This optional step sends the reviewer with instructions the player cannot change (`"editable": false`).

<template #code>

<!-- example: examples/mission/quest.fragment.json#/quests/0/steps/1 -->
```json [my-mission/mission.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Know what leaves, and what proves it" id="proof">

When the player sends the agent, the page asks the player's own machine to pass the text to that agent. The text goes on the program's standard input, never in a command line; it holds 4,000 characters at most. The answer is cut at 8,000 characters, and a mission with no answer after ten minutes fails: the player can send it again. A mission step counts as proven by the machine, so it can close a daily or a repeatable quest.

<template #code>

<!-- example: examples/mission/requests.json#/0 -->
```json [What the page sends]
(drawn from the example)
```

</template>
</Step>

<Step title="Check it" id="verify">

`alta lint` refuses a mission step without instructions, a `mission` field on another kind of step, and an unknown agent.

<template #code>

```sh [Terminal]
alta lint my-mission
```

```text [Output]
ok   my-mission/mission.json (quests)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-mission">

Open the address it prints, then your quest in the journal: the mission step shows the agent and its instructions. In the demo, nothing runs on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| One clear request, with the shape of the answer ("one line each") | Instructions that ask for a secret or a password |
| `editable` left on when the player knows best | Locked instructions the player cannot read before sending |
| A `target` that is a thing of the map (`module:google`) | A free text as target: the agent has nowhere to walk |
| A mission on macOS and Linux | Declaring Windows for a quest with a mission: it does not run there |

Known limits, said plainly: only the five agents of the game take missions; an agent bought in the store does not yet. The check does not yet refuse a target that is not a thing of the map, nor a quest with a mission that declares Windows: read them again.

## Go further

- [Mission](/reference/standards/mission): every field of a mission step.
- [Quests and proof](/concepts/quests-and-proof): why the answer, not the click, proves the step.
- [Errors](/reference/errors#standard-mission): each rule of `alta lint` for missions.

<NextSteps :items="[
  { title: 'Build a business agent', text: 'A chart whose first quest sends an agent.', link: 'https://docs.altasystem.ai/charts/guides/business-agent', kind: 'guide' },
  { title: 'Make a step that does it', text: 'Steps the game does for the player.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Mission', text: 'Every field of a mission step.', link: '/reference/standards/mission', kind: 'reference' },
]" />
