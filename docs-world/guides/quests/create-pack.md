---
title: "Create a quest pack"
type: guide
split: true
aside: false
description: "Add quests to a branch of the game: the quest, its steps, its reward, and the skill it teaches."
---

# Create a quest pack

You add a quest of your own to the game: who gives it, what it asks, how the game knows it is done, and what the player wins. A quest pack is a folder of JSON files; each file adds quests to a branch the game already has.

<Prereqs time="15 minutes">

- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): it checks and plays your files with the game that is there.
- The [quickstart](/quickstart) done once, so you know `alta lint` and `alta world dev`.

</Prereqs>

<Steps>

<Step title="Create the pack" id="create">

`alta world new quest-pack` writes a folder with one file, `quests.json`, that already passes `alta lint`. Each file of the folder says which branch it adds to (`"branch": "core"` is the main story) and which version of the standard it follows (`alta.quests/0.3`).

<template #code>

```sh [Terminal]
alta world new quest-pack my-pack
```

</template>
</Step>

<Step title="Describe the quest" id="quest">

A quest has a short `id` and a `uid` that starts with its branch (`core.tidy-downloads`): the `uid` is unique in the whole game. `act` is the chapter it belongs to, `giver` the agent who gives it (`daemon`, `architect`, `operator`, `reviewer` or `guardian`). `title` and `summary` are what the player reads, in English and French.

`requires` lists the quests (or skills) to finish first, and `reward.xp` is the experience at the end; in a campaign quest each step done gives 10 more points.

<template #code>

<!-- example: examples/quest-pack/core.fragment.json#/quests/0 -->
```json [my-pack/tidy.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Give it steps" id="steps">

A quest is a list of steps, each of one `kind`. Prefer the ones the machine proves: a step is done when its `check` passes, not when the player clicks.

| `kind` | The player sees | Done when |
|---|---|---|
| `check` | a check | its `check` passes |
| `choice` | a choice (`choices`, `saves`) | the answer is saved |
| `action` | a button and a plan card (`run`) | its `check` passes |
| `command` | a command to copy (`cmd`) | its `check` passes, or the player says so |
| `link` | an `https://` link (`open`) | the player says so |
| `mission` | an agent to send (`mission`) | the agent comes back |
| `manual` | "I did it" | the player says so; `human` says why |

`when` shows a step only after a given answer.

<template #code>

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/steps/1 -->
```json [my-pack/tidy.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Teach a skill" id="skills">

A file can add `skills` to its branch: what the player gains. Name them in `reward.skills` of the quest that teaches them; `agent` is the agent the skill belongs to.

<template #code>

<!-- example: examples/quest-pack/core.fragment.json#/skills -->
```json [my-pack/tidy.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check the pack" id="check">

Save the quest as `my-pack/tidy.json`, next to `quests.json`, and check the folder: every file is checked. A refused file prints the rule, where it is, and how to fix it, with a link to [Errors](https://docs.altasystem.ai/reference/errors).

<template #code>

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/quests.json (quests)
ok   my-pack/tidy.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints and press <kbd>L</kbd>: your quests are in the journal, with the others of their branch; the game runs in a demo, so nothing touches your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| A `uid` that starts with the branch, unique in the game | Two files with the same `uid` |
| A `check` on every step the machine can see | A quest that ends on clicks alone |
| `title` and `summary` in English and French | A text in one language only |
| Copy `requires`, `giver` and `reward.skills` from a quest that works | A typo in them |

Known limits: `alta lint` does not yet verify that `requires`, `act`, `giver` and `reward.skills` name things that exist. A misspelled `requires` locks the quest forever without an error, so read those fields twice. A pack adds to a branch that exists; a branch of your own reaches players through a [chart](/guides/quest-pack).

## Go further

- [Quests](/reference/standards/quests): every field of a quest file.
- [Quests and proof](/concepts/quests-and-proof): why a quest ends on a proof.
- [Closed lists](https://docs.altasystem.ai/reference/standards/closed-lists): step kinds, quest types, agents.

<NextSteps :items="[
  { title: 'Prove a step with a check', text: 'Let the machine say a step is done.', link: '/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Make a step that does it', text: 'Ask for what it needs, run it, prove it.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Daily and repeatable quests', text: 'Quests that come back.', link: '/guides/quests/daily-repeatable', kind: 'guide' },
]" />
