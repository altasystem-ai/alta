---
title: "Publish a chart"
type: guide
description: "Share a chart from your own git repository: pin it to one commit and its digest with alta publish, then list it in a charts repository with a pull request."
---

# Publish a chart

You share a chart from your own git repository. `alta publish` checks that the commit is pushed and prints two things: the `source` block that pins your chart to that commit and its digest, and the pointer a charts repository needs to list it. You add the pointer to a charts repository with a pull request; its review decides when people can install it.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<Prereqs time="10 minutes">

- A chart that passes `alta lint`: here `morning-brief`, from [your first chart](/charts/quickstart).
- A git repository with a remote in `https://`, readable without a password.
- For a chart others install: `"privacy": "shareable"` ([Share an agent](/charts/guides/share)) and a `locality` ([Say what your chart needs online](/charts/guides/declare-services)).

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

`alta publish` checks the folder with the rules of `alta lint`, checks that it is committed and pushed, and computes the digest of the folder at that commit. It sends nothing: publishing is a dry run in this version.

```sh [Terminal]
alta publish morning-brief
```

<!-- example: docs-site/.generated/marketplace/publish.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Put the source in the chart" id="source">

Copy the `source` block into `chart.json`, next to `"origin": "community"`. It says where the chart comes from: `git` is an `https://` address with no user name or password, `commit` the full 40-character commit (never a branch, nor a tag alone), `sha256` the digest. Never write `verified`: a community chart that says it is verified is refused.

<!-- example: docs-site/.generated/marketplace/source.json -->
```json [morning-brief/chart.json: source]
(drawn from the CLI)
```

The placeholder warning is gone. Commit and push this change too.

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/marketplace/lint-sourced.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Open a pull request to a charts repository" id="pointer">

A charts repository lists a chart kept in your repository with a pointer: one file, `sources/<chart id>.json`, holding the commit and the digest `alta publish` printed. Add it in a pull request. The first time, also add `publishers/<your id>.json` with your name and your handle on the host.

<!-- example: docs-site/.generated/marketplace/pointer.json -->
```json [sources/morning-brief.json]
(drawn from the CLI)
```

The repository's checks clone your commit, recompute the digest and refuse any difference. Then a review sets the chart's status: until it does, the chart is listed but nobody can pull it. See [How charts are reviewed](/marketplace/review).

</Step>

</Steps>

## A new version

Change the chart, raise its `version`, write what changed in `changes`, commit, push, and run `alta publish` again: a new commit is a new digest, so it is a new pointer and a new review. A new version that asks for more (a new service, a new sign-in, more permissions) asks the owner again before it installs.

## Pitfalls

| Do | Avoid |
|---|---|
| The full commit, 40 characters | A branch or a tag: they move |
| An `https://` address anyone can clone | An address with a user name, a password or a token: refused |
| The same rules as any chart: closed list, a proof for each part, `support`, `locality` | Expecting a community chart to do more: it never runs code, and never ships scripts |
| Saying in the summary what your chart does | Calling it verified: refused |

<NextSteps :items="[
  { title: 'How charts are reviewed', text: 'The checks, the statuses, and how long it takes.', link: '/marketplace/review', kind: 'concept' },
  { title: 'Validate in CI', text: 'alta lint --json on every push.', link: 'https://world.altasystem.ai/docs/guides/tools/validate-ci', kind: 'guide' },
  { title: 'alta publish', text: 'Every option of the command.', link: '/reference/cli/publish', kind: 'reference' },
]" />
