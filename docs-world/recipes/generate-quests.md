---
title: "Generate twenty quests from a table"
type: guide
description: "Write many similar quests from a list in a script, and save the file only when it passes the checks."
---

# Generate twenty quests from a table

You have a list, programs to install or habits to keep, and you want one quest per row without writing twenty blocks by hand.

## Solution

Add the SDK to your project as in [Check a file from a Node script](https://docs.altasystem.ai/recipes/validate-from-node), then save this script as `generate-quests.mjs`:

<!-- example: examples/recipes/sdk/generate-quests.mjs -->
```js [generate-quests.mjs]
(drawn from the example)
```

Run it next to your pack, then check the pack:

```sh [Terminal]
node generate-quests.mjs my-pack/tools.json
alta lint my-pack
```

```text [Output]
wrote 20 quests to my-pack/tools.json
ok   my-pack/quests.json (quests)
ok   my-pack/tools.json (quests)
2 checked, 0 errors, 0 warnings
```

## How it works

Each row becomes a quest with one `check` step: a [bin check](https://docs.altasystem.ai/reference/standards/checks#bin) completes it as soon as the program is installed, so the player never clicks "I did it". The script checks the whole document with `validate` before writing it, so a typo in the table (two rows with the same command, a program name with a capital letter) stops the script instead of producing a broken file. `alta lint` then checks the new file with the rest of your pack.

## Variants

- **Let the game install it.** Make the step an `action` that runs `pkg.install`; its program must be in that executor's closed list. See [Executors](https://docs.altasystem.ai/reference/standards/executors#pkg-install).
- **From a spreadsheet.** Export it as CSV and build `TABLE` from the lines of the file.
- **Builders.** `actionStep` and `humanStep` of the SDK build valid steps that do something; `stepProblems` checks steps alone.

<NextSteps :items="[
  { title: 'Make a step that does it', text: 'An executor, a check and the player’s yes.', link: '/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Executors', text: 'The closed list of what a step may run.', link: 'https://docs.altasystem.ai/reference/standards/executors', kind: 'reference' },
]" />
