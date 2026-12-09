---
title: Find and install a chart
type: tutorial
description: "Add a charts repository, search it offline, pull a chart with its digest checked, and read its install plan before you say yes."
---

# Find and install a chart

You add a charts repository to your machine, find a chart in it, download it with its digest checked, and read what installing it would do. Nothing is installed until you run the install again with `--yes`.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<Prereqs time="5 minutes">

- The `alta` command: [install the CLI](/start/install).
- The address of a charts repository's `index.json`. Here: `https://charts.example.org/index.json`, an example repository with three charts.
- For the last step, the Alta OS server running on this Mac: `alta install` finds it by itself (or another machine running Alta OS, its token in `WORLD_TOKEN`).

</Prereqs>

<Steps>

<Step title="Add the repository" id="add">

First save the repository's public key: its maintainers publish it next to the index (here `https://charts.example.org/repo-key.pub`) or on the repository's page. Keep it as `community.pub` in the folder you run the commands from.

`alta repo add` gives the repository a name on this machine and remembers its address and its key. It downloads nothing.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/add.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Fetch its index" id="update">

`alta repo update` downloads the index and the signature the repository serves next to it, and checks the signature with the key you gave. This and `alta pull` are the only two commands that use the network.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/update.txt -->
```text [Output]
(drawn from the CLI)
```

A bad signature, a signature made with another key, or none at all: the index is refused and the one fetched before is kept.

</Step>

<Step title="Search" id="search">

`alta search` reads the indexes you fetched, offline. Words match the id, the title, the summary and the keywords.

```sh [Terminal]
alta search notes
```

<!-- example: docs-site/.generated/marketplace/search.txt -->
```text [Output]
(drawn from the CLI)
```

**LOCALITY** says how much the chart needs the network once installed: `local` works with the network off, `local-first` uses it only for extras, `cloud` needs the services it lists. To see only what works offline:

```sh [Terminal]
alta search --locality local
```

<!-- example: docs-site/.generated/marketplace/search-local.txt -->
```text [Output]
(drawn from the CLI)
```

Other filters: `--kind agent`, `--tier verified`, `--free`, `--fits` (charts that support this machine), `--repo community`. Add `--json` for a script: it also gives the publisher's tier and why a version is not installable. See [Locality and online services](/charts/concepts/locality).

</Step>

<Step title="Pull the chart" id="pull">

`alta pull` downloads the chart's archive, checks its sha256 and the digest of its files against the index, runs the same checks as `alta lint`, and keeps the folder for `alta install`. If any check fails, nothing is kept.

```sh [Terminal]
alta pull sky-notes
```

<!-- example: docs-site/.generated/marketplace/pull.txt -->
```text [Output]
(drawn from the CLI)
```

A version whose review is not finished cannot be pulled. Pulling `tea-timer` from the same repository prints:

<!-- example: docs-site/.generated/marketplace/pull-pending.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Read the plan, then install" id="install">

`alta install` asks your machine's server for the plan: the values, the sign-ins, each change with how it is undone, and the proofs. Without `--yes` it changes nothing.

```sh [Terminal]
alta install sky-notes
```

<!-- example: docs-site/.generated/marketplace/install.txt -->
```text [Output]
(drawn from the CLI)
```

When the plan is what you expect, run it again with `--yes`. In an app built on Alta OS, the same plan is shown as steps: the first one says what the chart needs online, and you agree to it.

</Step>

</Steps>

## What you did

- Added a repository, and fetched its index once.
- Found a chart offline, by words and by what it needs online.
- Downloaded exactly the files that were reviewed, checked on your machine.

<NextSteps :items="[
  { title: 'Add a repository', text: 'List, update and remove the repositories of this machine.', link: '/marketplace/add-a-repository', kind: 'guide' },
  { title: 'Badges', text: 'What official, verified and community promise.', link: '/marketplace/badges', kind: 'concept' },
  { title: 'alta install', text: 'Every option, and the exit codes.', link: '/reference/cli/install', kind: 'reference' },
]" />
