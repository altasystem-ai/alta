---
title: How the store works
type: concept
description: "The store lists public charts at registry.altasystem.ai. A machine searches its index offline, pulls one chart on request, checks its digest, then installs it."
---

# How the store works

The **store** is the public listing of charts, live at [registry.altasystem.ai](https://registry.altasystem.ai). By the end of this page, you know where a chart comes from when it is not on your machine, what `alta` checks before it keeps one, and which page covers each task.

`alta` knows the store from the start, as the repository named `alta`. Two commands show what it lists:

```sh [Terminal]
alta repo update alta
alta search notes
```

The first fetches the store's index and prints the number of charts, followed by `signature verified with the key of alta`. The second searches that index offline. Both need only the `alta` command: [install the CLI](/start/install).

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

## Four words

| Word | Means |
|---|---|
| **Store** | The public listing of charts at `registry.altasystem.ai`. On a machine, it is the repository named `alta`. |
| **Charts repository** | A place that serves an index of charts over https. Anyone can host one; the store is one of them. |
| **The community registry** | The GitHub repository [`altasystem-ai/registry`](https://github.com/altasystem-ai/registry) that feeds the store. A chart is listed there by pull request. |
| **Index** | The file a charts repository serves, `index.json`: every version of every chart, with its digest, what it needs online and its review status. |

Every other term is in the [glossary](/reference/glossary).

## From a publisher to your machine

<svg class="alta-diagram" viewBox="0 0 480 384" role="img" aria-labelledby="mk-title-en">
  <title id="mk-title-en">A publisher's git repository, the community registry, the store's index, then your machine: update, search, pull, install.</title>
  <defs><marker id="mk-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. The publisher's git repository</text><text class="dim" x="40" y="54">a chart, pinned to one commit and its digest</text>
  <path class="line" d="M240 68V82" marker-end="url(#mk-arrow-en)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. The community registry</text><text class="dim" x="40" y="132">a pull request lists the chart; checks set its status</text>
  <path class="line" d="M240 146V160" marker-end="url(#mk-arrow-en)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. The store's index, signed</text><text class="dim" x="40" y="210">every version: digest, locality, services, review status</text>
  <path class="line" d="M240 224V238" marker-end="url(#mk-arrow-en)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. Your machine</text><text class="dim" x="40" y="288">alta repo update, alta search (offline), alta pull (checked)</text>
  <path class="line" d="M240 302V316" marker-end="url(#mk-arrow-en)"/>
  <rect class="box owner" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. alta install</text><text class="dim" x="40" y="366">prints the plan; with --yes, each part runs</text>
</svg>

Any other charts repository works the same way from step 3 on: it serves a signed index, and a machine that added it reads that index.

## What you can do here

| You want to | Start with |
|---|---|
| Install a chart someone else published | [Find and install a chart](/marketplace/find-and-install) |
| Install an Agent Plugin: skills and MCP servers | [Install a plugin](/marketplace/install-a-plugin) |
| Share skills and MCP servers with several programs | [Publish a plugin](/marketplace/publish-a-plugin) |
| Use a charts repository other than the store | [Add a repository](/marketplace/add-a-repository) |
| List your chart in the store | [Publish a chart](/marketplace/publish), then [How charts are reviewed](/marketplace/review) |
| Host charts for a team or a community | [Run a charts repository](/marketplace/run-a-repository) |
| Know what a badge says | [Badges](/marketplace/badges) |
| Tell the store that a chart is wrong or harmful | [Report a chart](/marketplace/report) |

## Three rules of every charts repository

- **A machine contacts a charts repository only on request.** `alta repo update` fetches an index and its signature; `alta pull` fetches one chart. `alta search` reads what was fetched, offline. Nothing counts installs and nothing looks for updates in the background.
- **What is downloaded is what was reviewed.** The index pins each version to a digest of its files. `alta pull` recomputes it, refuses any difference, then runs the checks of `alta lint`.
- **A chart is data.** It names actions from closed lists that ship with Alta OS; installing it runs none of its files. `alta install` prints the plan; with `--yes`, each part runs.

## Where it stands

- **The store is open.** `alta` knows it as the repository `alta`, with the public key of its index built in. `alta repo update` refuses an index that this key did not sign.
- **Every chart of the store is free.** Paid charts are not open: a charts repository of tier `community` cannot list one.
- **Publishing is a pull request** to the community registry. `alta publish` prepares it and sends nothing.
- **Installing needs Alta OS.** `alta search`, `alta pull` and `alta chart inspect` run on any machine with Node 20 or later; `alta install` goes through the server of Alta OS ([Install a chart on a Mac](/start/first-install)).
- **No chart of the store carries its publisher's signature today.** [`alta verify`](/reference/cli/verify) checks who signed an index, or a chart that comes with an attestation.

<NextSteps :items="[
  { title: 'Find and install a chart', text: 'Fetch an index, search it, pull a chart, read its plan.', link: '/marketplace/find-and-install', kind: 'tutorial' },
  { title: 'Publish a chart', text: 'From your git repository to the store, by pull request.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Badges', text: 'Official, verified, community: what each one says.', link: '/marketplace/badges', kind: 'concept' },
]" />
