---
title: "alta uninstall"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta uninstall: runs each part's undo in reverse order (an agent's workspace is copied to the archive before the runtime deletes the agent)."
---


# `alta uninstall`

Runs each part's undo in reverse order (an agent's workspace is copied to the archive before the runtime deletes the agent), then moves the release record to the archive.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta uninstall <chart|folder> [--space <id>] [--project <id>] [--yes] [--server <url>] [--timeout <s>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `chart\|folder` | **required** | The id of an installed chart, or its folder (the id its chart.json says). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--space` | *string* |  | The space of the release to remove (its id). Absent: the chart installed once per machine, else the one of default. Refused while another chart of the space requires the role it holds (RoleNeeded). |
| `--project` | *string* |  | The project of the release to remove, for a chart installed once per project. |
| `--yes` | *flag* |  | The owner's yes. Without it, nothing changes. |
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

<p class="alta-api-caption">Uninstall a release</p>

```sh [Terminal]
alta uninstall morning-brief --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

<p class="alta-api-caption">Uninstall it from one space</p>

```sh [Terminal]
alta uninstall social-posts --space atelier-nord --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

</template>
</ToolTabs>

</div>
</div>

## See also

- [alta install](/reference/cli/install)
- [alta status](/reference/cli/status)
