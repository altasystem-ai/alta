---
title: "Make a step that does it"
type: guide
split: true
aside: false
description: "A step the game does for the player, after they agree: it asks what it needs, runs an executor and proves the result."
---

# Make a step that does it

You write a step with a **Do it** button: the game asks the player what it needs, shows what will run, runs it once they agree, and checks on its own that it worked. "I did it" stays only on what the player alone can do.

<Prereqs time="15 minutes">

- A quest pack that passes `alta lint`: the [quickstart](/quickstart) makes one, `my-pack`.
- Read [The game does it, the player agrees](/concepts/do-it) if the words input, executor or proof are new.

</Prereqs>

<Steps>

<Step title="Ask for what the step needs" id="inputs">

`inputs` is the form of the plan card. Each input has an `id`, a `kind` (text, choice, email, path, number, boolean, secret) and a label in each language. `saves` keeps the answer, so a later step can prefill it with `from`.

The game checks every value twice, in the page and on the player's own server, with the same rules as `alta lint`.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/0/inputs -->
```json [my-pack/do-it.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Hand it to an executor" id="run">

`run.do` names an executor of the [closed list](https://docs.altasystem.ai/reference/standards/executors): each one is a fixed command the game knows, never a command written in your file. `run.args` gives its arguments: a literal, `{ "input": "<id>" }` for a value of the form, or `{ "answer": "answers.<key>" }` for an answer already given.

The player sees the plan card (what runs, what it changes, how to undo it) and says yes. Nothing runs before that.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/0/run -->
```json [my-pack/do-it.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Prove it with a check" id="check">

The step is done when its `check` passes, never when the run ends. A check only reads the machine: here, that the main agent has a name. Pick one in the [check types](https://docs.altasystem.ai/reference/standards/checks).

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/0 -->
```json [my-pack/do-it.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Ask for a secret, safely" id="secret">

A token, a key or a one-time code is a `secret` input: a password field, sent once to the player's own machine, then straight to the program. It has no `default`, `from`, `saves` or `pattern`, and it only feeds an argument the executor declares secret, such as `token` of `channel.connect`. Never write a key in your file: `alta lint` refuses it.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/2 -->
```json [my-pack/do-it.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Leave the player only what is theirs" id="human">

Some steps need the player: speaking, approving a system window, another device, another site. Such a step is `manual` and says why, with `human`. The game still helps: a `run` that changes nothing opens the right pane, and a `check` proves the result, so "I did it" disappears. With no proof of its own, `provenBy` names the step whose proof covers it.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/1/steps/0 -->
```json [my-pack/do-it.json]
(drawn from the example)
```

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/1 -->
```json [my-pack/do-it.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Put it in your pack and check it" id="verify">

Save the complete example as `my-pack/do-it.json`, next to `quests.json`, and check the folder. Every file of the folder is checked.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json -->
```json [my-pack/do-it.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

<!-- example: docs-site/.generated/do-it/check.txt -->
```text [Output]
(drawn from the CLI)
```

</template>
</Step>

<Step title="Read what alta lint says" id="errors">

Add `"saves": "answers.do-it.token"` to the secret input and check again. Under the rule, <ErrorRef id="step.input-secret" />, `alta lint` says which case it is (`detail`), where (`in`), and what this file can write instead (`hint`).

<template #code>

```sh [Terminal]
alta lint my-pack
```

<!-- example: docs-site/.generated/do-it/check-broken.txt -->
```text [Output]
(drawn from the CLI)
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints, then the quest **Talk from your phone**: each step that does it shows **Do it**. In the demo, the card shows what would run; nothing runs on your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| One executor per step, and a check that proves its result | A step that is done when the run ends |
| `human` on every manual step, with a helper and a proof when there is one | "I did it" on something the machine could do |
| A `secret` input for every key, token or code | A key in `run.args`, or a secret saved for later |
| `os` on a step whose executor runs on one system | A macOS-only helper offered on Linux |

An executor runs only if the owner started the game with its capability (for example `--allow-setup`), and some do not run in a hosted world: the card then says why, in words.

## Go further

- [The game does it, the player agrees](/concepts/do-it): why steps are written this way.
- [Executors](https://docs.altasystem.ai/reference/standards/executors) and [check types](https://docs.altasystem.ai/reference/standards/checks): every action and every proof.
- [Errors](https://docs.altasystem.ai/reference/errors#standard-quests): every rule of `alta lint`.

<NextSteps :items="[
  { title: 'Executors', text: 'What each one runs, its arguments, its card.', link: 'https://docs.altasystem.ai/reference/standards/executors', kind: 'reference' },
  { title: 'A sign-in step', text: 'Claude or ChatGPT, proved by the machine.', link: '/guides/quests/sign-in-step', kind: 'guide' },
  { title: 'Validate in CI', text: 'alta lint --json on every push.', link: '/guides/tools/validate-ci', kind: 'guide' },
]" />
