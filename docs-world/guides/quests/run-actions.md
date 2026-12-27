---
title: "Make a step act"
type: guide
split: true
aside: false
description: "Install a program, a skill or an automation from a step: the executor, the plan card, the undo, and what the owner allows."
---

# Make a step act

You give a step a button that changes the player's machine: install a program, add a skill, turn an automation on. The step names an action the game knows; the game shows the plan, runs it after the player agrees, and proves the result with a check.

<Prereqs time="10 minutes">

- A quest pack that passes `alta lint`: the [quickstart](/quickstart) makes one, `my-pack`.
- A step proven by a check: see [Prove a step with a check](/guides/quests/prove-with-checks).

</Prereqs>

<Steps>

<Step title="Name an executor" id="run">

`run.do` names an executor of the [closed list](https://docs.altasystem.ai/reference/standards/executors), and `run.args` gives its arguments. An executor is a fixed command the game knows: your file never holds a command line, only the executor's name and values it accepts.

Give the step a `check` too: it is done when the check passes, never when the run ends.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/0 -->
```json [my-pack/actions.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Let the plan card speak" id="card">

When the step's turn comes in the quest panel, the game shows a plan card: what will run, what it changes, and how to undo it. Its button names the action (**Install**, **Sign in**…); nothing runs before the player presses it.

Each executor declares its undo. Some are undone by the game (an automation turned off again, a setting put back); others show the command that undoes them; a few cannot be undone, and the card says so.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/1 -->
```json [my-pack/actions.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Know what the owner allows" id="caps">

An executor runs only if the owner of the machine started the game with its capability. Without it, the step does not run on that machine, whatever the pack says: the step tells the player which option the game needs.

| Capability | Started with | For example |
|---|---|---|
| `install` | `--allow-install` | programs, skills, automations |
| `setup` | `--allow-setup` | settings, sign-ins, channels |
| `ask` | `--allow-ask` | a message to an agent |

Some executors also need the player's own Mac (a window, a sound) and do not run in a hosted world; the executors page says which.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/2 -->
```json [my-pack/actions.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Or show a command to copy" id="command">

When there is no executor for what you need, a `command` step shows a command the player copies into their terminal. The game does not run it. Add a `check` if the machine can show the result; otherwise the player says it is done.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/3 -->
```json [my-pack/actions.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Check the pack" id="check">

Save the complete example as `my-pack/actions.json` and check the folder. An executor that is not in the list, or an argument it does not take, is refused: <ErrorRef id="step.run-executor" />, <ErrorRef id="step.run-args" />.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json -->
```json [my-pack/actions.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/actions.json (quests)
ok   my-pack/quests.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Open the address it prints, press <kbd>L</kbd> for the quests, then open **Give your agent tools**. Press **Do it in the quest panel**: each action shows its plan card, and says the game was started without the right to run it. `alta world dev` never changes your machine.

</TryIt>

## Pitfalls

| Do | Avoid |
|---|---|
| One executor per step, and a check that proves its result | A step that is done when the run ends |
| Values from the executor's list (`pkg`, `pane`, `path`…) | A command line, or a value the executor does not take |
| A `hint` that says why the player wants this | A button with no reason on screen |
| A `command` step only when no executor fits | Asking the player to type what the game can do |

Known limits: some executors of the list are declared but not in this version of the game yet; their card says so, and the step stays open. To ask the player for a value (a name, a token) before the run, or to keep a step with the player and still help, see [Make a step that does it](/guides/quests/do-it-step).

## Go further

- [Executors](https://docs.altasystem.ai/reference/standards/executors): what each one runs, its arguments, its undo.
- [Consent](/concepts/consent): what the plan card holds, and who can accept it.
- [The game does it, the player agrees](/concepts/do-it): inputs, secrets and proof.

<NextSteps :items="[
  { title: 'Make a step that does it', text: 'Inputs, secrets, and what stays with the player.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Executors', text: 'Every action a step can name.', link: 'https://docs.altasystem.ai/reference/standards/executors', kind: 'reference' },
  { title: 'A sign-in step', text: 'Claude or ChatGPT, proven by the machine.', link: '/guides/quests/sign-in-step', kind: 'guide' },
]" />
