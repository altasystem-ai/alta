---
title: "Compute a chart's digest"
type: guide
description: "Get the sha256 that proves the store installs exactly the files you wrote."
---

# Compute a chart's digest

Your chart needs `source.sha256`, the digest of its folder, and you want the exact value a charts repository will compute.

## Solution

Run `alta package` on the chart's folder. For a content chart made with `alta chart new`:

```sh [Terminal]
alta chart new my-chart --kind content
alta package my-chart
```

```text [Output]
packaged 2 files into …/my-chart.alta.tar (4096 bytes)
  archive sha256: a30045b31da71b388cfc50eb0129337b5af1479a928b7c71e12493fed100a2cc
  tree digest (the source.sha256 of a chart): fe92aa8392d86267af415a95022e3d8d59066c4fe0cc435e51efe5c40f27cc82
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "fe92aa8392d86267af415a95022e3d8d59066c4fe0cc435e51efe5c40f27cc82"
    }
```

Copy the **tree digest** into `source.sha256`.

## How it works

`alta package` checks the folder first and stops on a problem. Then it computes two values. The **tree digest** covers the path and the bytes of every file, in a fixed order, so it changes when any file changes and never depends on dates, permissions or the machine: it is the value the store recomputes after cloning your repository, and a chart whose files differ is refused. The **archive sha256** is the digest of the `.alta.tar` file written next to the folder, for when you share the archive itself.

## Variants

- **For a script.** `alta package my-chart --json` prints the same values as JSON.
- **Elsewhere.** `--out dist/my-chart.alta.tar` writes the archive where you want it.
- **The whole source block.** The digest of the folder as committed, with the address and the commit, comes from `alta publish`: see [Pin a commit and fill source](/recipes/pin-commit).

<NextSteps :items="[
  { title: 'Pin a commit and fill source', text: 'The source block, from git.', link: '/recipes/pin-commit', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'alta package', text: 'Every option of the command.', link: '/reference/cli/package', kind: 'reference' },
]" />
