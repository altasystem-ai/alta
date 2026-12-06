---
title: How the marketplace works
type: concept
description: "Charts that are not on your machine come from repositories: each one publishes an index, your machine searches it offline, downloads a chart only when you ask, checks it, and installs it with your yes."
---

# How the marketplace works

A chart that is not on your machine comes from a **repository**: a place that publishes an **index** of charts, with every version, its digest and what it needs online. Your machine adds the repositories you choose, searches their indexes offline, downloads one chart only when you ask, checks it byte for byte, and installs it the way it installs any chart: a plan, then your yes.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<svg class="alta-diagram" viewBox="0 0 480 384" role="img" aria-labelledby="mk-title-en">
  <title id="mk-title-en">A publisher's git repository, a charts repository and its index, then your machine: add, update, search, pull, install with your yes.</title>
  <defs><marker id="mk-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">1. The publisher's git repository</text><text class="dim" x="40" y="54">a chart, pinned to one commit and its digest</text>
  <path class="line" d="M240 68V82" marker-end="url(#mk-arrow-en)"/>
  <rect class="box" x="20" y="86" width="440" height="60" rx="10"/>
  <text x="40" y="112">2. A charts repository</text><text class="dim" x="40" y="132">a pull request adds the chart; a review sets its status</text>
  <path class="line" d="M240 146V160" marker-end="url(#mk-arrow-en)"/>
  <rect class="box" x="20" y="164" width="440" height="60" rx="10"/>
  <text x="40" y="190">3. Its index</text><text class="dim" x="40" y="210">every version, digest, locality, services, review status</text>
  <path class="line" d="M240 224V238" marker-end="url(#mk-arrow-en)"/>
  <rect class="box" x="20" y="242" width="440" height="60" rx="10"/>
  <text x="40" y="268">4. Your machine</text><text class="dim" x="40" y="288">alta repo update, alta search (offline), alta pull (checked)</text>
  <path class="line" d="M240 302V316" marker-end="url(#mk-arrow-en)"/>
  <rect class="box player" x="20" y="320" width="440" height="60" rx="10"/>
  <text x="40" y="346">5. alta install</text><text class="dim" x="40" y="366">the plan, then your yes: nothing runs before it</text>
</svg>

## What you do here

| You want to | Start with |
|---|---|
| Install a chart someone else published | [Find and install a chart](/marketplace/find-and-install) |
| Use a repository other than the ones you have | [Add a repository](/marketplace/add-a-repository) |
| Share your chart with everyone | [Publish a chart](/marketplace/publish), then [How charts are reviewed](/marketplace/review) |
| Host a list of charts for your team or community | [Run a charts repository](/marketplace/run-a-repository) |
| Know what a badge promises | [Badges](/marketplace/badges) |
| Tell a repository that a chart is wrong or harmful | [Report a chart](/marketplace/report) |

## Three rules that never bend

- **Your machine talks to a repository only when you ask.** `alta repo update` fetches an index, `alta pull` fetches one chart. Searching reads what was fetched, offline. Nothing counts installs and nothing checks for updates in the background.
- **What you download is what was reviewed.** The index pins each version to a digest of its files. `alta pull` recomputes it and refuses any difference, then runs the same checks as `alta lint`.
- **A chart is data.** It names actions from a closed list that ships with Alta OS; it never brings code that runs. Installing it still shows every change first and waits for your yes.

## Where it stands

- The commands work today: `alta repo`, `alta search`, `alta pull`, `alta publish`, `alta repo index`.
- The public charts repository is not open yet. Until then, a team can [run its own](/marketplace/run-a-repository).
- A repository signs its index, and your machine checks the signature with the key you gave when you added it. [`alta verify`](/reference/cli/verify) checks who signed a chart's own files.
- Paid charts are not open: a community repository cannot list one.

<NextSteps :items="[
  { title: 'Find and install a chart', text: 'Add a repository, search it, pull a chart, install it.', link: '/marketplace/find-and-install', kind: 'guide' },
  { title: 'Publish a chart', text: 'From your git repository to a charts repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Badges', text: 'Official, verified, community: what each one promises.', link: '/marketplace/badges', kind: 'concept' },
]" />
