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

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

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

| Nom | | Description |
|---|---|---|
| `action` | *facultatif* | on, off or status (the default). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the status (alta.telemetry-status/0.1) as JSON. |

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

<p class="alta-api-caption">See whether anything is sent</p>

```sh [Terminal]
alta telemetry status
```

<p class="alta-api-caption is-note">Contacte l'adresse du dépôt (les seules commandes qui utilisent le réseau) : affiche ce qu'elle a récupéré et vérifié.</p>

<p class="alta-api-caption">Turn it off</p>

```sh [Terminal]
alta telemetry off
```

<p class="alta-api-caption is-note">Contacte l'adresse du dépôt (les seules commandes qui utilisent le réseau) : affiche ce qu'elle a récupéré et vérifié.</p>

</template>
</ToolTabs>

</div>
</div>
