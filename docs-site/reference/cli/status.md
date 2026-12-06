---
title: "alta status"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta status: the releases of this machine: version, revision, state and pin; --history: each revision of one release (read only)."
---


# `alta status`

The releases of this machine: version, revision, state and pin; --history: each revision of one release (read only).

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta status [<chart>] [--history <chart>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `chart` | *optional* | One release only. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--history` | *string* |  | Each revision of this release: its version, date, why it was made (install, upgrade, rollback), its digest, and whether its files are kept for a rollback. |
| `--json` | *flag* |  | Print the releases (alta.status/1), or the history (alta.history/1) as JSON. |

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

<p class="alta-api-caption">The releases here</p>

```sh [Terminal]
alta status
```

```text [Output]
no release on this machine
```

<p class="alta-api-caption">The revisions of one release</p>

```sh [Terminal]
alta status --history morning-brief
```

<p class="alta-api-caption is-note">Talks to the machine's server (WORLD_TOKEN set): it prints the plan, then each change and the proofs.</p>

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta status --json
```

```json [Output]
{
  "schema": "alta.status/1",
  "releases": []
}
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [alta install](/reference/cli/install)
