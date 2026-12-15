---
title: Add a repository
type: guide
description: "Make a machine read one more charts repository: add it with its key, fetch its index, list what the machine uses, and remove one without losing anything."
---

# Add a repository

By the end of this page, your machine reads charts from one more charts repository, and you know how to list, refresh and remove the ones it uses. The store needs none of this: `alta` knows it from the start as the repository `alta`.

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

<Prereqs time="3 minutes">

- The `alta` command, on Node 20 or later: [install the CLI](/start/install).
- The address of the repository's `index.json`, from its maintainers: `https://`, with no user name or password in it. Here `https://charts.example.org/index.json`, an example address.
- The repository's public key, a file its maintainers publish. Here it is saved as `community.pub`.

</Prereqs>

<Steps>

<Step title="Add it" id="add">

Choose the name: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. `--key` names the public key file: every index of this repository is checked against it.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/repo-add.txt -->
```text [Output]
(drawn from the CLI)
```

Adding writes one entry to the list of this machine's repositories and downloads nothing.

</Step>

<Step title="See what this machine uses" id="list">

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-before.txt -->
```text [Output]
(drawn from the CLI)
```

Two repositories: `alta`, the store, which every machine knows from the start, and `community`, the one you added. Both say `never updated`: no index was fetched yet.

</Step>

<Step title="Fetch the indexes" id="update">

`alta repo update` fetches the index of the repository you name. Without a name, it fetches the index of every repository, the store included.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/repo-update.txt -->
```text [Output]
(drawn from the CLI)
```

`signature verified` means the index is the one the repository signed with its key. The list now shows the number of charts and the date:

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-after.txt -->
```text [Output]
(drawn from the CLI)
```

An update sends nothing about you or the machine: one request per index, with `alta-cli/<version>` as its only identifying header. It asks for the index again only if it changed.

</Step>

<Step title="Remove it" id="remove">

Removing forgets the address and moves the cached index to the archive. Nothing is deleted, and the charts already pulled from the repository stay where they are.

```sh [Terminal]
alta repo remove community
```

<!-- example: docs-site/.generated/marketplace/repo-remove.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

</Steps>

## The store, removed and put back

The store is removed like any repository: `alta repo remove alta`. To put it back, save the file `index-key.pub` from the root of the [community registry](https://github.com/altasystem-ai/registry), then run `alta repo add alta https://registry.altasystem.ai/index.json --key index-key.pub`.

## A repository without a signature

`alta repo update` refuses two cases: an index with no signature next to it, and a signed index from a repository added without `--key`, because nothing can check that signature.

For a repository you run yourself, `--insecure-unsigned` on `alta repo add` accepts its index anyway, and every use prints a warning. Never use it for an address someone sent you.

## If something fails

| Message | Cause | Fix |
|---|---|---|
| `a repository named community is already there` | The name is taken on this machine. | `alta repo remove community` first, or choose another name. |
| `the address must be an https address` | The address is `http://` or not an address. | Use the `https://` address of the `index.json`. |
| `the address must not carry a user name or a password` | The address holds credentials. | Ask for an address anyone can read. |
| `not updated: … (the previous index is kept)` | The index could not be fetched or checked; the sentence says why. | Fix the cause, then run `alta repo update` again. Searches keep using the previous index. |

## Where things are kept

| What | Where |
|---|---|
| The repositories of this machine | `~/.config/alta/repos.json`, readable by you only. The file exists once you add or remove one. |
| Their indexes, as last fetched | `~/.cache/alta/repos/<name>/` |
| The charts you pulled | `~/.local/share/alta/charts/<name>/<chart>/` |
| The cached index of a removed repository | `~/.local/share/archive/<date>/` |

<NextSteps :items="[
  { title: 'Find and install a chart', text: 'Search the indexes, pull a chart, read its plan.', link: '/marketplace/find-and-install', kind: 'tutorial' },
  { title: 'Run a charts repository', text: 'Serve an index for a team or a community.', link: '/marketplace/run-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Every subcommand and option.', link: '/reference/cli/repo', kind: 'reference' },
]" />
