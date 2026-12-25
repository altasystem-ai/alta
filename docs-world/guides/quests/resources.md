---
title: "What a step needs of the machine"
type: guide
split: true
aside: false
description: "Say that a step or an option needs cores, memory, free disk, a GPU or a processor family, written like Kubernetes resources."
---

# What a step needs of the machine

You write a step that needs room (a 4 GB download), or an option that only a big machine can run (a local model). You say what it needs with `resources`; on a machine that has less, the player sees what is missing in one line, such as "Needs 16 GB of memory (this machine: 8 GB).", instead of a step that fails halfway.

<Prereqs time="5 minutes">

- A quest pack that passes `alta lint`: the [quickstart](/quickstart) makes one, `my-pack`.

</Prereqs>

<Steps>

<Step title="Say what the step needs" id="step">

`resources` lists what the step needs, any subset, written like Kubernetes resources:

| Field | Value | Measured on the machine |
|---|---|---|
| `cpu` | cores: `4`, `"4"`, or `"500m"` for half a core | the cores the system offers |
| `memory` | `"16Gi"`, `"512Mi"` (or `"16G"`, decimal) | the total memory |
| `disk` | `"20Gi"` | the free space on the volume of the player's home |
| `gpu` | `true` | a GPU the models can use (Apple Silicon counts) |
| `arch` | `["arm64"]`, `["x64"]` | the processor family |

On a step not done yet, where the machine has less, the step says what is missing and shows no button to run it. It stays visible: it is not hidden like a step of another system (`os`). A step that runs an executor also needs what that executor needs (the larger of the two is kept).

<template #code>

<!-- example: examples/quest-pack/resources.fragment.json#/quests/0/steps/0 -->
```json [my-pack/resources.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Grey out an option" id="choice">

On a choice, `resources` greys the option out where the machine has less, with the same line. Keep at least one option every machine can pick, and never put "Recommended" on an option that can be greyed: `alta lint` tries every choice step on the smallest machine (one core, 1 GB of memory, no free disk, no GPU) and on each kind of world.

<template #code>

<!-- example: examples/quest-pack/resources.fragment.json#/quests/0/steps/1 -->
```json [my-pack/resources.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check the pack" id="check">

A malformed quantity, an unknown resource, or an option that can be greyed and is recommended, is refused: <ErrorRef id="resources.memory" />, <ErrorRef id="resources.field" />, <ErrorRef id="choice.recommended" />.

<template #code>

<!-- example: examples/quest-pack/resources.fragment.json -->
```json [my-pack/resources.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/quests.json (quests)
ok   my-pack/resources.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints with `&machine=memory:8Gi,disk:2Gi` at its end, press <kbd>L</kbd>, then open **Maps without the network**: the download says it needs 5 GB of free disk, and the local model option is greyed. A machine the game did not measure is never refused on a guess.

</TryIt>

<NextSteps :items="[
  { title: 'One step per system', text: 'macOS, Linux, a hosted world: one step each.', link: '/guides/quests/per-os', kind: 'guide' },
  { title: 'Platforms', text: 'Where your content runs, and how to say it.', link: '/concepts/platforms', kind: 'concept' },
  { title: 'Support', text: 'The support block, field by field.', link: 'https://docs.altasystem.ai/reference/standards/support', kind: 'reference' },
]" />
