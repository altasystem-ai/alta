---
title: "alta install"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta install: installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs."
---


# `alta install`

Installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta install <chart> [--values <file>] [--bind <need=provider,…>] [--local-only] [--yes] [--server <url>] [--timeout <s>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `chart` | **required** | The id of a chart of the machine's repos (`alta repo search`). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--values` | *string* |  | A JSON file with the values the owner chooses. |
| `--bind` | *string* |  | The provider of each need, need=provider, comma separated (such as mind=local,channel=world): the player's "change". Absent: the player's own choice. |
| `--local-only` | *flag* |  | 100% local: only providers that keep everything on the machine. |
| `--yes` | *flag* |  | The owner's yes: run the changes planned. Without it, nothing changes. |
| `--replace-edited` | *flag* |  | Go on when files of its agents were edited since they were installed: they go to the archive, then this version's files are written. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs (the Alta World app), found by itself; for another, its token comes from the WORLD_TOKEN environment variable, never from an argument. |
| `--timeout` | *number* | *Default: 600* | Seconds to wait for each change. |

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

<p class="alta-api-caption">The plan, nothing changed</p>

```sh [Terminal]
alta install morning-brief --values values.json
```

<p class="alta-api-caption is-note">Talks to the machine's server (WORLD_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Install it</p>

```sh [Terminal]
alta install morning-brief --values values.json --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server (WORLD_TOKEN set): it prints the plan, then each change and the proofs.</p>

</template>
</ToolTabs>

</div>
</div>

## See also

- [alta template](/reference/cli/template)
- [alta status](/reference/cli/status)
