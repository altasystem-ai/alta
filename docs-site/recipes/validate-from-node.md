---
title: "Check a file from a Node script"
type: guide
description: "Use the SDK's validate in your own tool, and print each problem with its rule, its fix and its page."
---

# Check a file from a Node script

Your own tool writes or edits content files, and you want it to check them the way `alta lint` does, without running a command.

## Solution

The SDK is not on npm yet: build it in your copy of the Alta OS repository, then add it to your project.

```sh [Terminal]
npm run build --prefix ~/alta-os/packages/sdk
npm install ~/alta-os/packages/sdk
```

Save this script as `validate-file.mjs`:

<!-- example: examples/recipes/sdk/validate-file.mjs -->
```js [validate-file.mjs]
(drawn from the example)
```

Run it on a quest file whose step names an input it does not have:

```sh [Terminal]
node validate-file.mjs broken.json
```

```text [Output]
broken.json › quests[0].steps[2].run.args.name: core.my-pack.welcome/name: run.args.name: unknown input nmae [step.input-ref]
  fix: Write `{ "input": "<id of an input of this step>" }` or `{ "answer": "answers.<key>" }`, and feed every input to an argument (or `saves` it).
  docs: https://docs.altasystem.ai/reference/errors#step-input-ref
1 problem(s) in broken.json
```

## How it works

`validate` finds the standard from the file's `schema` field and returns `ok`, the `problems` and the `warnings`. Each problem carries the field, the message and the rule id; `ruleInfo` gives the rule's summary and fix, and `ruleUrl` its section of the [errors page](/reference/errors). The SDK is pure: it reads nothing from disk and sends nothing anywhere.

## Variants

- **Against the game.** Without a game, a quest file is checked on its own (a warning says so). Pass `{ game }` as the second argument to also check its links to the game's quests.
- **The context lines.** A problem of a step that does something also has `context` (`where`, `detail`, `hint`): the `in`, `detail` and `hint` lines of `alta lint`.
- **A whole folder.** `@altasystem/sdk/node` reads a folder; or run `alta lint <folder> --json` and read its report.

<NextSteps :items="[
  { title: 'validate', text: 'The SDK function behind alta lint.', link: '/reference/sdk/validate', kind: 'reference' },
  { title: 'alta lint', text: 'Every option of the command.', link: '/reference/cli/lint', kind: 'reference' },
  { title: 'Errors', text: 'Every problem alta lint reports, with its fix.', link: '/reference/errors', kind: 'reference' },
]" />
