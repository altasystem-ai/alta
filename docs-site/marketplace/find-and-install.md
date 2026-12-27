---
title: Find and install a chart
type: tutorial
description: "Fetch the index of a charts repository, search it offline, pull a chart with its digest checked, and read its install plan before anything changes."
---

# Find and install a chart

By the end of this page, a chart from a charts repository is on your machine with its digest checked, and you have read its install plan. Nothing is installed until you run the last command again with `--yes`.

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

<Prereqs time="5 minutes">

- The `alta` command, on Node 20 or later: [install the CLI](/start/install).
- For the last step, Alta OS running on the machine: `alta install` goes through its server ([Install a chart on a Mac](/start/first-install)).

</Prereqs>

## With the store, start at step 2

The steps below use an example repository of three charts, `https://charts.example.org/index.json`, so that every reader sees the same outputs. It is an example address, not a live repository. To run the steps for real, use the store: `alta` already knows it as the repository `alta`, with its key.

| Step | On this page | With the store |
|---|---|---|
| 1 | `alta repo add community … --key community.pub` | nothing to do |
| 2 | `alta repo update community` | `alta repo update alta` |
| 3 | `alta search notes` | the same |
| 4 | `alta pull sky-notes` | `alta pull note-keeper` |
| 5 | `alta install sky-notes` | `alta install note-keeper` |

Without the `alta` command, the page of the machine does steps 2 and 4 for every chart of the store: in Alta OS, **Team**, tab **Add**, then **Update the catalog**. It shows what it downloads and where it writes before anything happens, and adds no chart. The charts then appear in the catalog, each added with its own agreement.

A chart already added needs none of this: the machine reads the store by itself, a while after it starts and then every six hours, and the chart takes its new version. A version that asks for more than the one installed waits for a press on **Update** in the page of the chart. After `alta rollback`, the version left does not come back by itself: a newer one does, or **Update** installs it again.

<Steps>

<Step title="Add the repository" id="add">

Save the repository's public key first. Its maintainers publish it next to the index (here `https://charts.example.org/repo-key.pub`) or on the repository's page. Keep it as `community.pub` in the folder you run the commands from.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/add.txt -->
```text [Output]
(drawn from the CLI)
```

`nothing was downloaded`: the command only records the name, the address and the key. Every index of this repository is checked against that key from now on.

</Step>

<Step title="Fetch its index" id="update">

`alta repo update` downloads the index and the signature served next to it, then checks the signature with the repository's key. This command and `alta pull` are the only two that use the network.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/update.txt -->
```text [Output]
(drawn from the CLI)
```

`signature verified` means the index is the one the repository signed. With a bad signature, a signature made with another key, or none at all, the index is refused and the one fetched before is kept.

</Step>

<Step title="Search" id="search">

`alta search` reads the indexes already fetched, offline. Each word must be found in the id, the title, the summary or the keywords.

```sh [Terminal]
alta search notes
```

<!-- example: docs-site/.generated/marketplace/search.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the **LOCALITY** column. It says how much the chart needs the network once installed: `local` works with the network off, `local-first` uses it only for extras, `cloud` needs the services it lists. To see only what works offline:

```sh [Terminal]
alta search --locality local
```

<!-- example: docs-site/.generated/marketplace/search-local.txt -->
```text [Output]
(drawn from the CLI)
```

| Filter | Keeps |
|---|---|
| `--kind agent` | one kind of chart |
| `--tier verified` | the charts of publishers of that tier: `official`, `verified` or `community` |
| `--free` | free charts |
| `--fits` | the charts that support this machine |
| `--repo community` | one repository |

Add `--json` for a script: it also gives the publisher's tier and why a version is not installable. See [Locality and online services](/charts/concepts/locality).

</Step>

<Step title="Pull the chart" id="pull">

`alta pull` downloads the chart's archive, checks its sha256 and the digest of its files against the index, runs the checks of `alta lint`, and keeps the folder for `alta install`.

```sh [Terminal]
alta pull sky-notes
```

<!-- example: docs-site/.generated/marketplace/pull.txt -->
```text [Output]
(drawn from the CLI)
```

The second line is the proof that the files are the reviewed ones: the digests match the index. If one check fails, nothing is kept. To read a pulled chart before installing it, run `alta chart inspect sky-notes`: it prints the publisher, the licence, the risk level and what each agent may do.

A version whose review is not finished cannot be pulled. Pulling `tea-timer` from the same repository prints:

<!-- example: docs-site/.generated/marketplace/pull-pending.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Read the plan, then install" id="install">

`alta install` asks the server of Alta OS for the plan: what the chart needs, its risk level with the reasons, what goes online, its sign-ins, each part with how it is undone, its proofs and its repairs.

```sh [Terminal]
alta install sky-notes
```

<!-- example: docs-site/.generated/marketplace/install.txt -->
```text [Output]
(drawn from the CLI)
```

The last line says `Nothing changed`: without `--yes`, the command only prints the plan. Read `risk:` and `network:` first. When the plan is the one you expect, run `alta install sky-notes --yes`: each part runs in order, then its proofs are shown.

</Step>

</Steps>

## If something fails

| Message | Cause | Fix |
|---|---|---|
| `--key: community.pub is not an Ed25519 public key` | The key file is missing, or is not the repository's public key. | Save the key its maintainers publish, then run the command again. |
| `not updated: … no signature; an unsigned index is refused` | The repository serves no `index.json.sig`. | Ask its maintainers to sign the index. |
| `not updated: … the signature does not hold` | The index was not signed with the key you gave. | Get the right key, remove the repository and add it again. |
| `no chart <id> in the cached indexes` | The index was never fetched, or the id is wrong. | Run `alta repo update`, then `alta search <id>`. |
| `<id> is in <one> and <other>: say which with --repo` | Two repositories list the same id. | Add `--repo <name>`. |
| `is not installable: its review is not finished` | The version's review status is `pending`. | Wait for the review, or pull an earlier version: `alta pull <id>@<version>`. |
| `no server of this machine is running` | Alta OS is not running. | Open Alta OS, then run `alta install` again. |

## What you did

- Fetched the index of a charts repository once, with its signature checked.
- Found a chart offline, by words and by what it needs online.
- Downloaded exactly the files that were reviewed, checked on your machine, and read their plan.

<NextSteps :items="[
  { title: 'Badges', text: 'What official, verified and community say about a chart.', link: '/marketplace/badges', kind: 'concept' },
  { title: 'Add a repository', text: 'List, update and remove the repositories of this machine.', link: '/marketplace/add-a-repository', kind: 'guide' },
  { title: 'alta install', text: 'Every option, and the exit codes.', link: '/reference/cli/install', kind: 'reference' },
]" />
