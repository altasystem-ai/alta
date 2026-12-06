---
title: "Pin a commit and fill source"
type: guide
description: "Get the address, the commit and the digest of a community chart from its git repository, without sending anything."
---

# Pin a commit and fill source

Your chart lives in a public git repository, and its `source` block must name the exact commit the store installs.

## Solution

Commit and push the chart's folder, then run `alta publish` on it:

```sh [Terminal]
git add my-chart && git commit -m "my-chart 0.2.0" && git push
alta publish my-chart
```

`alta publish` prints a `source` block. Paste it into `chart.json`, commit and push again. A finished block looks like this:

<!-- example: examples/chart-community/reading-log/chart.json#/source -->
```json [chart.json]
(drawn from the example)
```

## How it works

`alta publish` is a dry run: it sends nothing, and it only runs git commands that read. It checks the folder with `alta lint`, then that the repository has no uncommitted change and that the current commit is on a remote branch, as git last fetched it. It prints the remote's https address, the full 40-character commit, the tag when the commit has one (`ref`), and the tree digest of the folder's files at that commit. Pinning the commit means the store installs exactly what you checked, even if the branch moves later.

When something is missing, it says what, and exits with 1:

```text [Output]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

## Variants

- **A tag.** Tag the commit (`git tag v0.2.0 && git push --tags`) before `alta publish`: the block gets `"ref": "v0.2.0"`.
- **A folder in a bigger repository.** Run it on the folder: the digest covers that folder only, and the output names it.
- **For a script.** `alta publish my-chart --json` prints the report as JSON (`alta.publish/1`).

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'alta package', text: 'Every option of the command.', link: '/reference/cli/package', kind: 'reference' },
]" />
