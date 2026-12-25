---
title: Quickstart
type: tutorial
split: true
aside: false
description: Your first quest pack, visible in the game, in 5 minutes.
---

# Your first quest pack, in the game, in 5 minutes

You create a quest pack, check it, and see your quest in the game on your machine. Then you break it on purpose, to learn how to read an error.

<Prereqs time="5 minutes">

- Node 22.18 or later, and git.
- The `alta` command, [installed from the repository](https://docs.altasystem.ai/start/install#from-the-repository): it plays your pack in the game that is there.

</Prereqs>

<details class="alta-agent">
<summary>Prompt for your agent</summary>

Paste this into Claude Code or Cursor, in an empty folder:

```text [Prompt]
Run `alta world new quest-pack my-first-pack`, then `alta lint my-first-pack`, and tell me what the pack contains.
Then run `alta world dev my-first-pack` and give me the address it prints. If `alta` is missing, follow
https://docs.altasystem.ai/start/install#from-the-repository first.
```

</details>

<Steps>

<Step title="Create the pack" id="create">

In an empty folder, ask `alta` for a quest pack. It writes one file, `my-first-pack/quests.json`.

<template #code>

```sh [Terminal]
alta world new quest-pack my-first-pack
```

<!-- example: docs-site/.generated/quickstart/new.txt -->
```text [Output]
(drawn from the CLI)
```

</template>
</Step>

<Step title="Look at what was created" id="look">

A **quest** has a title the player reads, a reward in experience points, and **steps**. The first step is `manual`: the player says it is done. The pack holds two more quests, one of them proved by the machine (`kind: "check"`).

<template #code>

<!-- example: docs-site/.generated/quickstart/quests.json -->
```json{11-14,19-21,24-25} [my-first-pack/quests.json]
(drawn from the CLI)
```

</template>
</Step>

<Step title="Check it" id="check">

`alta lint` runs the same validators as the game. A pack that passes here loads in the game.

<template #code>

```sh [Terminal]
alta lint my-first-pack
```

<!-- example: docs-site/.generated/quickstart/check.txt -->
```text [Output]
(drawn from the CLI)
```

</template>
</Step>

<Step title="See it in the game" id="see">

`alta world dev` builds the game with your pack and serves it on your machine. Open the address it prints: your quest is in **Tracked quests**.

<TryIt cmd="alta world dev my-first-pack" shot="/shots/quickstart-game.png" alt="The game's tracked quests, with My First Pack: first steps, 0/2">

The terminal prints `Open: http://127.0.0.1:8797/?t=…` (or the next free port, if 8797 is taken). Open it; leave the terminal running.

</TryIt>
</Step>

<Step title="Change a text and look again" id="change">

Stop the server with <kbd>Ctrl</kbd>+<kbd>C</kbd>. In `quests.json`, change the English title of the first quest, for example to `"My First Pack: hello"`. Run `alta world dev my-first-pack` again and open the new address it prints: the new title is there.

</Step>

<Step title="Break it on purpose" id="break">

Misspell the first `"kind"` as `"knd"` and check again. `alta lint` names the file, the field and the rule, <ErrorRef id="step.kind" />, says how to fix it and links to the rule's page. Put `"kind"` back and the check passes.

<template #code>

<BeforeAfter>
<template #before>

```json [quests.json]
"knd": "manual",
```

</template>
<template #after>

```json [quests.json]
"kind": "manual",
```

</template>
</BeforeAfter>

```sh [Terminal]
alta lint my-first-pack
```

<!-- example: docs-site/.generated/quickstart/check-broken.txt -->
```text [Output]
(drawn from the CLI)
```

</template>
</Step>

</Steps>

<NextSteps :items="[
  { title: 'Your first Agent Chart', text: 'Package an agent: create, lint and install it in 5 minutes.', link: 'https://docs.altasystem.ai/start/quickstart', kind: 'guide' },
  { title: 'Prove a step by the machine', text: 'A step that completes itself when the machine shows it is done.', link: '/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Publish from git', text: 'Share your pack from a repository, pinned to a commit.', link: 'https://docs.altasystem.ai/marketplace/publish', kind: 'guide' },
]" />
