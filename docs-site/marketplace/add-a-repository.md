---
title: Add a repository
type: guide
description: "Choose where your machine installs charts from: add a charts repository, fetch its index, list what you have, and remove one without losing anything."
---

# Add a repository

Your machine installs charts from its own folders and from the repositories you add. You add one by name and address, fetch its index when you want, and remove it when you no longer trust it. A repository you have not added is never contacted.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<Prereqs time="3 minutes">

- The `alta` command: [install the CLI](/start/install).
- The address of the repository's `index.json`, from its maintainers. It must be `https://`, with no user name or password in it.

</Prereqs>

<Steps>

<Step title="Add it" id="add">

The name is yours: lower-case letters, digits and dashes. `--key` is the repository's public key, a file its maintainers publish (here saved as `community.pub`): every index is checked against it. Adding writes one line to the list of this machine's repositories and downloads nothing.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/repo-add.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="See what this machine uses" id="list">

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-before.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Fetch the indexes" id="update">

`alta repo update` fetches the index of every repository, or of the one you name (here, the one you just added). Your machine also knows the catalogue Alta runs, `alta` (`https://registry.altasystem.ai/index.json`), from the start: `alta repo remove alta` takes it away. It sends nothing about you or your machine: one request per index, with only `alta-cli/<version>` as its user agent, and it asks for the index again only if it changed.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/repo-update.txt -->
```text [Output]
(drawn from the CLI)
```

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-after.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Remove it" id="remove">

Removing forgets the address and moves the cached index to the archive: nothing is deleted, and the charts you already pulled from it stay where they are.

```sh [Terminal]
alta repo remove community
```

<!-- example: docs-site/.generated/marketplace/repo-remove.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

</Steps>

## A repository without a signature

`alta repo update` refuses an index that has no signature next to it, and a signed index from a repository added without `--key`: nothing could check that signature. For a repository you run yourself and trust, add it with `--insecure-unsigned`: its index is accepted, and every use prints a warning. Never use it for an address someone sent you.

## Where things are kept

| What | Where |
|---|---|
| The repositories you added | `~/.config/alta/repos.json`, readable by you only |
| Their indexes, as last fetched | `~/.cache/alta/repos/<name>/` |
| The charts you pulled | `~/.local/share/alta/charts/<name>/<chart>/` |

<NextSteps :items="[
  { title: 'Find and install a chart', text: 'Search the indexes, pull a chart, read its plan.', link: '/marketplace/find-and-install', kind: 'guide' },
  { title: 'Run a charts repository', text: 'Publish an index for your team.', link: '/marketplace/run-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Every subcommand and option.', link: '/reference/cli/repo', kind: 'reference' },
]" />
