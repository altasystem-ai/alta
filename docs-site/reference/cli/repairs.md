---
title: "alta repairs"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta repairs: what is repaired when a release's proof fails."
---


# `alta repairs`

What is repaired when a release's proof fails: the machine's policy (auto: a safe repair runs by itself and is reported; ask: every repair is asked), and the repairs you allow under ask.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta repairs policy [auto|ask] | list [<chart>] | grant <chart> <repair> | revoke <chart> <repair> | again <chart> <repair> | pause | resume | log [--json] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `policy|list|grant|revoke|again|pause|resume|log` | **required** | policy: the machine's repair policy, auto (the default) or ask, and what is wrong with the value in ~/.config/alta/system.toml if it is neither (then every repair is asked, exit 1); with auto or ask, set it (only that line of system.toml changes). It also shows the machine switch, allow_repair = true in system.toml, without which every repair is asked. list: each repair of the installed releases, its class (safe, person, money, data), the policy that applies to it (ask under a part that says so) and its state. grant: under ask, allow one repair of one release until you revoke it (only a safe one: a service restart, a model download or a gateway recovery). revoke: take it back. pause and resume: stop every automatic repair at once, or let them run again. log: what was repaired, asked or given up. |
| `auto|ask` | *optional* | policy: the policy to set. |
| `chart` | *optional* | list: one release only. grant, revoke: the release. |
| `repair` | *optional* | grant, revoke, again: the repair's id (from alta repairs list). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the answer as JSON. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |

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

<p class="alta-api-caption">The machine's repair policy</p>

```sh [Terminal]
alta repairs policy
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Ask before every repair</p>

```sh [Terminal]
alta repairs policy ask
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">What may be repaired here</p>

```sh [Terminal]
alta repairs list
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Allow Ollama to be restarted when it stops</p>

```sh [Terminal]
alta repairs grant alta-os restart-ollama
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Take it back</p>

```sh [Terminal]
alta repairs revoke alta-os restart-ollama
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Try again a repair that stopped</p>

```sh [Terminal]
alta repairs again alta-os restart-ollama
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

</template>
</ToolTabs>

</div>
</div>
