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

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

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

| Nom | | Description |
|---|---|---|
| `chart` | *facultatif* | One release only. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--history` | *string* |  | Each revision of this release: its version, date, why it was made (install, upgrade, rollback), its digest, and whether its files are kept for a rollback. |
| `--json` | *flag* |  | Print the releases (alta.status/1), or the history (alta.history/1) as JSON. |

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

<p class="alta-api-caption">The releases here</p>

```sh [Terminal]
alta status
```

```text [Sortie]
no release on this machine
```

<p class="alta-api-caption">The revisions of one release</p>

```sh [Terminal]
alta status --history morning-brief
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta status --json
```

```json [Sortie]
{
  "schema": "alta.status/1",
  "releases": []
}
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta install](/fr/reference/cli/install)
