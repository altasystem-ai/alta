---
title: "One step per system"
type: guide
split: true
aside: false
description: "Write a quest that plays on macOS and Linux, on the player's own machine or in a hosted world."
---

# One step per system

You write a quest that plays on more than one system: it says where it runs, shows each player the steps of their own system, and keeps what needs the player's own Mac away from a hosted world.

<Prereqs time="10 minutes">

- A quest pack that passes `alta lint`: the [quickstart](/quickstart) makes one, `my-pack`.

</Prereqs>

<Steps>

<Step title="Say where the quest runs" id="where">

`support` lists the systems (`macos`, `linux`, `windows`), with a minimum version when it matters. `hosted` says how the quest plays in a hosted world: `ok`, `limited` or `no`; `ok` needs `linux` in the list. `notes` explain a difference to the player, per system.

Without `support`, a quest is for every system. A branch can carry `support` too; its quests inherit it.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/support -->
```json [my-pack/per-os.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Write one step per system" id="os">

`os` on a step shows it only on those systems. When a proof differs by system, such as a path, write one step for each: the player sees only theirs.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/0 -->
```json [my-pack/per-os.json]
(drawn from the example)
```

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/1 -->
```json [my-pack/per-os.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Or one value per system" id="per-os">

`cmd`, `open` and `run` take a table instead of a value: one entry per system. The table names every system the quest supports, no more, no less. A plain value is for every system.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/2 -->
```json [my-pack/per-os.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Keep the player's Mac to itself" id="host">

`host` shows a step only in a world on the player's own machine (`local`) or only in a hosted one (`hosted`). A step that opens an app of the Mac stays `local`.

On a choice, `off` greys an option out in that host and says why; the player sees it but cannot pick it. `resources` does the same where the machine has less than the option needs (`{ "memory": "8Gi" }`), and says what is missing: see [What a step needs of the machine](/guides/quests/resources). Never put "Recommended" on an option that can be greyed: <ErrorRef id="choice.recommended" />.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/4 -->
```json [my-pack/per-os.json]
(drawn from the example)
```

<!-- example: examples/quest-pack/per-os.fragment.json#/quests/0/steps/3 -->
```json [my-pack/per-os.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check the pack" id="check">

Save the complete example as `my-pack/per-os.json` and check the folder. A table that misses a supported system, or an executor that does not run on the step's systems, is refused: <ErrorRef id="step.per-os" />, <ErrorRef id="step.run-os" />.

<template #code>

<!-- example: examples/quest-pack/per-os.fragment.json -->
```json [my-pack/per-os.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/per-os.json (quests)
ok   my-pack/quests.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints, press <kbd>L</kbd> for the quests, then open **Give your notes a home**. The demo plays the system of your own machine: on a Mac, you see the macOS folder step and the macOS command, not the Linux ones. Add `&host=local` to the address to play a Mac from any machine, or `&host=hosted` to play a hosted world.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| Two steps with `os` when a check differs by system | A `check` written as a per-system table |
| A table that covers every supported system | A table for macOS alone in a quest that supports Linux |
| `host: "local"` on a step that needs the Mac's screen or sound | Showing a hosted player a button that cannot work |
| A note that tells the player what differs | A quest that silently skips steps |

A `check` cannot be a per-system table: it is refused as a check with no type. Most executors run on macOS and Linux, a few on macOS only; the [executors](https://docs.altasystem.ai/reference/standards/executors) page says where each runs and whether it runs in a hosted world.

## Go further

- [Platforms](/concepts/platforms): systems, hosted worlds, what a host has.
- [Quests](/reference/standards/quests): `support`, `os`, `host`, field by field.
- [Executors](https://docs.altasystem.ai/reference/standards/executors): the systems of each action.

<NextSteps :items="[
  { title: 'Make a step that does it', text: 'Ask for what it needs, run it, prove it.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Platforms', text: 'Systems and hosted worlds.', link: '/concepts/platforms', kind: 'concept' },
  { title: 'Validate in CI', text: 'alta lint --json on each push.', link: '/guides/tools/validate-ci', kind: 'guide' },
]" />
