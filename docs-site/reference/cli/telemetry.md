---
title: "alta telemetry"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta telemetry: turns the anonymous usage counts on or off, or says whether they are sent; off until you answer, DO_NOT_TRACK=1 wins."
---


# `alta telemetry`

Turns the anonymous usage counts on or off, or says whether they are sent; off until you answer, DO_NOT_TRACK=1 wins.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta telemetry [on|off|status] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `action` | *optional* | on, off or status (the default). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the status (alta.telemetry-status/0.1) as JSON. |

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

<p class="alta-api-caption">See whether anything is sent</p>

```sh [Terminal]
alta telemetry status
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

<p class="alta-api-caption">Turn it off</p>

```sh [Terminal]
alta telemetry off
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

</template>
</ToolTabs>

</div>
</div>
