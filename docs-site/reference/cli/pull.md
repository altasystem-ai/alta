---
title: "alta pull"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta pull: downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install."
---


# `alta pull`

Downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta pull <id>[@<version>] [--repo <name>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `id[@version]` | **required** | The chart's id, and a version of the index (default: the newest installable one). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--repo` | *string* |  | The repository, when two list the same id. |
| `--json` | *flag* |  | Print the result (alta.pull/1) as JSON. |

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

<p class="alta-api-caption">Download a chart, then install it</p>

```sh [Terminal]
alta pull reading-log
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

<p class="alta-api-caption">One version of one repository</p>

```sh [Terminal]
alta pull reading-log@0.2.0 --repo community
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

</template>
</ToolTabs>

</div>
</div>

## See also

- [Find and install a chart](/marketplace/find-and-install)
- [alta install](/reference/cli/install)
- [alta search](/reference/cli/search)
