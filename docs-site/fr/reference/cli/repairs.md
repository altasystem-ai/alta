---
title: "alta repairs"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta repairs: the repairs you allow to run without asking when a release's proof fails; every one is asked until you allow it."
---


# `alta repairs`

The repairs you allow to run without asking when a release's proof fails; every one is asked until you allow it.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta repairs list [<chart>] | grant <chart> <repair> | revoke <chart> <repair> | pause | resume | log [--json] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `list|grant|revoke|pause|resume|log` | **requis** | list: each repair of the installed releases and its state. grant: allow one repair of one release until you revoke it (only a service restart, a model download or a gateway recovery). revoke: take it back. pause and resume: stop every automatic repair at once, or let them run again. log: what was repaired, asked or given up. |
| `chart` | *facultatif* | list: one release only. grant, revoke: the release. |
| `repair` | *facultatif* | grant, revoke: the repair's id (from alta repairs list). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the answer as JSON. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs (the Alta World app), found by itself; for another, its token comes from the WORLD_TOKEN environment variable, never from an argument. |

</div>

## Codes de sortie {#exit-codes}

<div class="alta-params is-compact">

| Nom | Description |
|---|---|
| `0` | ok |
| `1` | problèmes trouvés |
| `2` | mauvais usage |
| `3` | pas dans cette version |

</div>

</div>
<div class="alta-api-code">

## Exemples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">What may be repaired here</p>

```sh [Terminal]
alta repairs list
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Allow Ollama to be restarted when it stops</p>

```sh [Terminal]
alta repairs grant alta-os restart-ollama
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Take it back</p>

```sh [Terminal]
alta repairs revoke alta-os restart-ollama
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>
