---
title: "Pin a chart to a commit"
type: guide
description: "Get the address, the commit and the digest of a community chart from its git repository, without sending anything."
---

# Pin a chart to a commit

By the end of this recipe, you have the pointer that names the exact commit the store installs, with its address and its digest, all three read from git. You need the `alta` command ([Install the CLI](/start/install)) and the chart's folder in a git repository whose remote has a public `https://` address.

## Solution

Commit and push the chart's folder, then run `alta publish` on it. Here the chart is `morning-brief`, in the repository `~/my-charts`:

```sh [Terminal]
git add morning-brief && git commit -m "Morning brief" && git push
alta publish morning-brief
```

<!-- example: docs-site/.generated/marketplace/publish.txt -->
```text [Output]
(drawn from the CLI)
```

The first line says `ready to publish`. Copy the pointer into a file of the charts repository, `sources/morning-brief.json`. On a tagged commit it also holds `ref`:

<!-- example: docs-site/.generated/marketplace/pointer.json -->
```json [sources/morning-brief.json]
(drawn from the CLI)
```

Nothing goes in `chart.json`: a chart does not say where it comes from.

## How it works

`alta publish` is a dry run: it sends nothing, and it only runs git commands that read. It checks the folder with the rules of `alta lint`, then that the repository has no uncommitted change and that the current commit is on a remote branch, as git last fetched it.

It prints the remote's https address, the full 40-character commit, the tag when the commit has one (`ref`), and the tree digest of the folder's files at that commit. Pinning the commit means the store installs exactly what you checked, even if the branch moves later.

## When it says not ready

The first line is then `not ready (dry run: nothing sent)`, followed by one `problem:` line per problem, and the command exits with 1.

| Problem | Fix |
|---|---|
| ``the content does not pass `alta lint` `` | Run `alta lint morning-brief` and fix what it reports. |
| `morning-brief is not in a git repository` | Run the command in the clone that holds the folder. |
| `the repository has uncommitted changes: commit them first` | Commit every change of the repository, or set it aside. |
| `no commit yet` | Make the first commit. |
| `this commit is not on any remote branch yet (as last fetched): push it first` | `git push`. When the push was made from another clone, `git fetch`. |
| `no remote`, or `the remote … has no https address the import can clone without credentials` | Give the repository a remote with a public `https://` address. |
| `no tracked file in the folder` | `git add` the folder, then commit. |

## Variants

- **A tag.** Tag the commit (`git tag v0.2.0 && git push --tags`) before `alta publish`: the pointer gets `"ref": "v0.2.0"`.
- **A folder in a bigger repository.** Run it on the folder: the digest covers that folder only, and the output names it.
- **For a script.** `alta publish morning-brief --json` prints the report as JSON (`alta.publish/1`).

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Compute a chart\'s digest', text: 'The tree digest alone, with alta package.', link: '/recipes/chart-digest', kind: 'guide' },
  { title: 'alta publish', text: 'Every option of the command.', link: '/reference/cli/publish', kind: 'reference' },
]" />
