---
title: "Compute a chart's digest"
type: guide
description: "Get the sha256 that proves the store installs exactly the files you wrote."
---

# Compute a chart's digest

By the end of this recipe, you have the value of `source.sha256`: the digest of your chart's folder, the same value a charts repository computes again from your files. You need the `alta` command ([Install the CLI](/start/install)).

## Solution

Run `alta package` on the chart's folder. For the agent chart `alta chart new` creates:

```sh [Terminal]
alta chart new morning-brief --kind agent
alta package morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/package.txt -->
```text [Output]
(drawn from the CLI)
```

Copy the **tree digest** into `source.sha256`. The archive `morning-brief.alta.tar` is written in the folder the command runs in.

When the folder has a problem, `alta package` prints what `alta lint` prints, then `not packaged: fix the problems first`, and exits with 1. No archive is written: fix the problems and run it again.

## How it works

`alta package` checks the folder with the rules of `alta lint`, then computes two values:

- The **tree digest** covers the path and the bytes of every file, in a fixed order. It changes when any file changes and never depends on dates, permissions or the machine. It is the value the store computes again after cloning your repository: a chart whose files differ is refused.
- The **archive sha256** is the digest of the `.alta.tar` file itself, for when you share the archive.

## Variants

- **For a script.** `alta package morning-brief --json` prints the same values as JSON (`alta.pack/1`).
- **Elsewhere.** `--out dist/morning-brief.alta.tar` writes the archive where you want it.
- **The whole source block.** The digest of the folder as committed, with the address and the commit, comes from `alta publish`: see [Pin a commit and fill source](/recipes/pin-commit).

<NextSteps :items="[
  { title: 'Pin a commit and fill source', text: 'The source block, from git.', link: '/recipes/pin-commit', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'alta package', text: 'Every option of the command.', link: '/reference/cli/package', kind: 'reference' },
]" />
