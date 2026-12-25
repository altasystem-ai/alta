---
title: "Publish a chart"
type: guide
description: "List a chart in the store: pin it to one commit and its digest with alta publish, then open a pull request to the community registry."
---

# Publish a chart

By the end of this page, a pull request to the community registry lists your chart in the store, where anyone finds it with `alta search`. The chart stays in your own git repository: `alta publish` prints the two blocks that pin it to one commit and its digest. It sends nothing.

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

<Prereqs time="10 minutes">

- A chart that passes `alta lint`: here `morning-brief`, from the [Quickstart](/start/quickstart).
- A git repository with a remote in `https://`, readable without a password.
- A GitHub account: the pull request comes from a fork of [the community registry](https://github.com/altasystem-ai/registry).
- In `chart.json`: `"privacy": "shareable"` ([Share an agent](/charts/guides/share)), a `locality` and every online service the chart talks to ([Declare online services](/charts/guides/declare-services)).
- In `chart.json` too: `"publisher": { "id": "<your id>", "name": "…" }`, the publisher id you take in the community registry (lower-case letters, digits and dashes).
- A free chart: paid charts are not open in the store.

</Prereqs>

<Steps>

<Step title="Commit and push" id="push">

`alta publish` only reads your repository: it never commits, pushes or fetches. Commit the chart's folder and push it first, so the commit it pins is one anyone can clone.

```sh [Terminal]
git add morning-brief
git commit -m "Morning brief"
git push
```

</Step>

<Step title="Get the source and the pointer" id="publish">

`alta publish` checks the folder with the rules of `alta lint`, checks that it is committed and pushed, and computes the digest of the folder at that commit.

```sh [Terminal]
alta publish morning-brief
```

<!-- example: docs-site/.generated/marketplace/publish.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the first line and at `(pushed)` after the commit: the command is a dry run, and the commit is one a clone can reach. Two blocks follow: `source` goes in the chart, the pointer goes to the community registry.

</Step>

<Step title="Put the source in the chart" id="source">

Copy the `source` block into `chart.json`, next to `"origin": "community"`, in place of the placeholder the template wrote. It says where the chart comes from: `git` is an `https://` address with no user name or password, `commit` the full 40-character commit (never a branch, nor a tag alone), `sha256` the digest. Never write `verified`: a community chart that says it is verified is refused.

<!-- example: docs-site/.generated/marketplace/source.json -->
```json [morning-brief/chart.json: source]
(drawn from the CLI)
```

Check the chart again: the placeholder warning is gone.

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/marketplace/lint-sourced.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the last line: `0 errors, 0 warnings`. The community registry refuses a chart with a warning. Commit and push this change too.

</Step>

<Step title="Open a pull request to the community registry" id="pointer">

The store lists a chart kept in your repository with a pointer: one file, `sources/<chart id>.json`, holding a commit and the digest of the chart's folder at that commit.

The commit you pushed in step 3 is the one to point at: it holds the real `source` block. Run `alta publish morning-brief` once more and take the pointer it prints now, with its new commit and its new digest. The `source` block in `chart.json` stays as it is, one commit behind.

<!-- example: docs-site/.generated/marketplace/pointer.json -->
```json [sources/morning-brief.json]
(drawn from the CLI)
```

In a fork of the community registry, add:

| File | What it holds |
|---|---|
| `sources/morning-brief.json` | The pointer. The file name is the chart's `id`. |
| `publishers/<your id>.json` | The first time only: the `id` your chart names in `publisher`, a `name`, `"tier": "community"` and `github`, the GitHub handle that opens the pull request. |

Then open the pull request: its template asks for the output of `alta lint --strict` and of `alta publish`. A small chart can also live in the community registry itself, in `charts/<chart id>/`, with no pointer.

</Step>

</Steps>

## What the pull request is checked for

The checks run on every pull request, with no secret. The first four refuse the pull request; the last one gives the version a status.

| Check | Refuses when |
|---|---|
| What may change | The pull request touches another publisher's chart or file, the index, or the registry's own files; a published version changes without a new `version`; the `id` is reserved or was used before |
| Lint | `alta lint --strict` reports an error or a warning |
| Digest | The folder at `commit` does not have the digest of the pointer |
| File types | A file is not text (`.md`, `.txt`, `.json`, `LICENSE`, `NOTICE`, `COPYING`) or an image (`.png`, `.webp`, `.jpg`, `.jpeg`), or is executable, a link, an archive or hidden |
| Text audit | Never: it reads every text file and gives `pass`, `warn` or `review` |

Reserved ids start with `alta-`, `core-`, `openclaw-`, `claude-` or `official-`. With `review`, a moderator reads the files before merging, and the version stays `pending` (listed, not installable) until the moderator records a decision. [How charts are reviewed](/marketplace/review) lists what each status means.

A moderator merges. The store's index is then rebuilt and signed. A version whose status is `pass`, `warn` or `review` is installable at the next `alta repo update` of each machine. The registry's own guide, [PUBLISHING.md](https://github.com/altasystem-ai/registry/blob/main/PUBLISHING.md), has the publisher file in full, the wording that triggers a `review`, and the "Submit a chart" form for a chart sent without a pull request.

## A new version

Change the chart, raise its `version`, write what changed in `changes`, commit, push, and run `alta publish` again: a new commit is a new digest, so it is a new pointer and a new pull request. A published version never changes. A new version that asks for more (a new service, a new sign-in, more permissions) asks the owner again before it installs.

To deprecate, rename or withdraw your chart, open an issue or a pull request in the community registry that says so: a moderator records it, and nothing is deleted from the index.

## Pitfalls

| Do | Avoid |
|---|---|
| The full commit, 40 characters | A branch or a tag: they move |
| An `https://` address anyone can clone | An address with a user name, a password or a token: refused |
| The pointer printed after the last push | The pointer of an earlier commit: its chart still has the placeholder `source` |
| The same rules as any chart: closed list, a proof for each part, `support`, `locality` | Expecting a community chart to do more: it never runs code, and never ships scripts |
| Saying in the summary what your chart does | Calling it verified: refused |

<NextSteps :items="[
  { title: 'How charts are reviewed', text: 'The checks, the statuses, and who sets them.', link: '/marketplace/review', kind: 'concept' },
  { title: 'Check a repository in GitHub Actions', text: 'alta lint on every pull request.', link: '/recipes/ci-github-actions', kind: 'guide' },
  { title: 'alta publish', text: 'Every option of the command.', link: '/reference/cli/publish', kind: 'reference' },
]" />
