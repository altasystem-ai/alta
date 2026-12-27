---
title: "Prove a step with a check"
type: guide
split: true
aside: false
description: "Let the machine say a step is done: a file, a program, an answer, the map of the player's system."
---

# Prove a step with a check

You give a step a `check`: a question the game asks the machine, read only, that answers yes or no. When it says yes, the step turns green on its own; if it stops being true later, the quest reopens (the experience stays won). The player never has to say "I did it".

<Prereqs time="10 minutes">

- A quest pack that passes `alta lint`: the [quickstart](/quickstart) makes one, `my-pack`.

</Prereqs>

<Steps>

<Step title="Prove a file" id="file">

A `check` step shows only its check. The `file` type passes when that path exists under the player's home folder (`~/`). Write a `hint` that says what to do: the step updates by itself when the file appears.

A check only reads, and never sends back what it read: here, only whether the folder exists.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/0 -->
```json [my-pack/checks.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Prove a program" id="bin">

The `bin` type passes when a program is installed. For a program the game knows, it also asks the program its version, so a broken install does not pass.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/1 -->
```json [my-pack/checks.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Prove an answer" id="answer">

A `choice` step saves the player's answer under its `saves` key. An `answer` check passes once that key has an answer: use it to make a later step, or another quest, wait for the choice.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/2 -->
```json [my-pack/checks.json]
(drawn from the example)
```

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/3 -->
```json [my-pack/checks.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Prove from the map" id="map">

The game keeps a map of the player's system: modules, automations, agents, devices. The `world` type counts entities of a kind (in some states) between `min` and `max`; `entity` asks about one entity; `automation`, `module` and `skill` ask about one thing by its name.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/4 -->
```json [my-pack/checks.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check the pack" id="check">

Save the complete example as `my-pack/checks.json` and check the folder. A check `type` the game does not know is refused: <ErrorRef id="check.type" />. Each type has the fields it needs, listed with every other type on the [check types](https://docs.altasystem.ai/reference/standards/checks) page.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json -->
```json [my-pack/checks.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/checks.json (quests)
ok   my-pack/quests.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints, press <kbd>L</kbd> for the quests, then open **Set up your workbench**. In the demo the game reads a pretend machine: some checks pass, others wait. Nothing reads your own files.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| A check for what the step changes on the machine | A check that passes before the player did anything |
| A `hint` that says what makes the step pass | A check step with no clue for the player |
| Two steps with `os` when the path differs by system | One path that only exists on macOS |
| `answer` to wait for a choice | `answer` as the only proof of a daily quest |

A check never returns a value it read, never a secret, and never a file's content. A `service` check only asks addresses on the player's machine (`http://127.0.0.1:<port>`). A per-system `check` table is refused: write one step per system, see [One step per system](/guides/quests/per-os).

## Go further

- [Check types](https://docs.altasystem.ai/reference/standards/checks): every type of the protocol, its fields, who answers it.
- [The game's check types](/reference/standards/checks): `entity`, `world`, `mission`, `seen` and `item`, registered by the game.
- [Quests and proof](/concepts/quests-and-proof): why a quest ends on a proof.
- [Make a step that does it](/guides/quests/do-it-step): a check after an action.

<NextSteps :items="[
  { title: 'Make a step that does it', text: 'Ask for what it needs, run it, prove it.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Check types', text: 'Every check, its fields.', link: 'https://docs.altasystem.ai/reference/standards/checks', kind: 'reference' },
  { title: 'One step per system', text: 'macOS, Linux, hosted.', link: '/guides/quests/per-os', kind: 'guide' },
]" />
