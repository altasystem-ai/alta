---
title: "alta repo"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta repo: where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull)."
---


# `alta repo`

Where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull).

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta repo list | add <name> <url> [--key <file>] [--insecure-unsigned] | remove <name> | update [<name>] | index <folder> [--out <file>] [--archives <url>] [--checkouts <dir>] [--commit <sha>] [--previous <file>] | sign <index.json> --key <private key file> [--out <file>] | search [<words>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `list|add|remove|update|index|sign|search` | **required** | list: the local folders and the repositories added, with the date of their last update. add: record a repository (fetches nothing). remove: forget it (its cache goes to the archive). update: fetch the index of one repository or all, and check its signature with the key given to add. index: build the index of a charts repository folder (for its maintainers). sign: write index.json.sig with the repository's private key (for its maintainers). search: the same as alta search. |
| `name` | *optional* | add, remove, update: the repository's name, lower-case letters, digits and dashes. |
| `url` | *optional* | add: the https address of its index.json (no user name or password in it). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--key` | *string* |  | add: a file holding the repository's Ed25519 public key; every index is checked against it. sign: the file of the private key (or ALTA_SIGNING_KEY_FILE), readable by its owner only. |
| `--insecure-unsigned` | *flag* |  | add: accept its index without a signature; a warning is printed at every use. |
| `--out` | *string* | *Default: `<folder>/index.json`* | index: where to write the index. sign: where to write the signature (default `<index.json>`.sig). |
| `--archives` | *string* |  | index: the https address the archives will be served from; writes them next to the index. |
| `--checkouts` | *string* |  | index: a folder holding, per chart of sources/, its content at the pointed commit. |
| `--commit` | *string* |  | index: the full commit of the repository, for the charts kept in it. |
| `--previous` | *string* |  | index: an earlier index whose older versions are kept. |
| `--locality` | *string* |  | search: local, local-first or cloud. |
| `--kind` | *string* |  | search: one kind of chart. |
| `--tier` | *string* |  | search: official, verified or community. |
| `--free` | *flag* |  | search: free charts only. |
| `--fits` | *flag* |  | search: charts that support this machine only. |
| `--repo` | *string* |  | search: one repository only. |
| `--json` | *flag* |  | Print the result as JSON. |

</div>

## Exit codes {#exit-codes}

<div class="alta-params is-compact">

| Name | Description |
|---|---|
| `0` | ok |
| `1` | problems found |
| `2` | bad usage |
| `3` | not in this version |

</div>

</div>
<div class="alta-api-code">

## Examples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">Where charts come from</p>

```sh [Terminal]
alta repo list
```

```text [Output]
modules         14 charts  this repository: modules/
agents           1 charts  this repository: agents/
engine           1 charts  this repository: engine/
announced        2 charts  this repository: announced/
alta             - charts  https://registry.altasystem.ai/index.json  never updated (alta repo update)
```

<p class="alta-api-caption">Add a repository, with its public key</p>

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

<p class="alta-api-caption">Fetch its index</p>

```sh [Terminal]
alta repo update community
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

<p class="alta-api-caption">Find a chart</p>

```sh [Terminal]
alta repo search brief
```

```text [Output]
CHART                    VERSION    KIND        LOCALITY        REPO           SUMMARY
briefing                 0.2.0      module      cloud           modules        Morning and bedtime A5 briefs and the morning podcast, delivered to the tablet, annotations watched.
people-digest            0.2.0      module      cloud           modules        Daily private people digest from read-only WhatsApp history and an optional social cache, for the brief.
sunrise                  0.1.0      module      local           modules        Sunrise and sunset for the next wake-up at the owner's current place (bedtime brief, wake-up planning).
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Add a repository](/marketplace/add-a-repository)
- [Run a charts repository](/marketplace/run-a-repository)
- [alta search](/reference/cli/search)
- [alta pull](/reference/cli/pull)
