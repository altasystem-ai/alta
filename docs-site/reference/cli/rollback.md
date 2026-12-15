---
title: "alta rollback"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta rollback: goes back to an earlier revision of a release (the one before by default): a new revision with its version, values and files, kept on this machine when it was installed; prints the plan, runs it with --yes."
---


# `alta rollback`

Goes back to an earlier revision of a release (the one before by default): a new revision with its version, values and files, kept on this machine when it was installed; prints the plan, runs it with --yes.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta rollback <chart> [<revision>] [--space <id>] [--project <id>] [--yes] [--replace-edited] [--server <url>] [--timeout <s>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `chart` | **required** | The id of an installed chart. |
| `revision` | *optional* | The revision to go back to (alta status --history `<chart>`); default: the one before the current. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--space` | *string* |  | The space of the release to roll back (its id). Absent: the chart installed once per machine, else the one of default. |
| `--project` | *string* |  | The project of the release to roll back, for a chart installed once per project. |
| `--yes` | *flag* |  | The owner's yes: run the changes planned. Without it, nothing changes. |
| `--replace-edited` | *flag* |  | Go on when files of its agents were edited since they were installed: they go to the archive, then this version's files are written. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |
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
alta rollback morning-brief
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Go back to revision 1</p>

```sh [Terminal]
alta rollback morning-brief 1 --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

</template>
</ToolTabs>

</div>
</div>
