---
title: "alta upgrade"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta upgrade: a new revision of an installed release: the chart's current version, its values kept unless --values changes them; parts already there are kept, an agent whose files change is written again. Skipped when pinned; a lower version is refused (that is a rollback); stops when its agent files were edited by hand."
---


# `alta upgrade`

A new revision of an installed release: the chart's current version, its values kept unless --values changes them; parts already there are kept, an agent whose files change is written again. Skipped when pinned; a lower version is refused (that is a rollback); stops when its agent files were edited by hand.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta upgrade <chart|folder> [--space <id>] [--project <id>] [--values <file>] [--yes] [--replace-edited] [--server <url>] [--timeout <s>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `chart|folder` | **requis** | The id of an installed chart, or its folder: linted and copied again to ~/.local/share/alta/charts/local/`<id>`/ (the copy before goes to the archive), then upgraded. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--values` | *string* |  | A JSON file with the values to change; the others stay as the release has them. |
| `--space` | *string* |  | The space of the release to upgrade (its id). Absent: the chart installed once per machine, else the one of default. |
| `--project` | *string* |  | The project of the release to upgrade, for a chart installed once per project. |
| `--yes` | *flag* |  | The owner's yes: run the changes planned. Without it, nothing changes. |
| `--replace-edited` | *flag* |  | Go on when files of its agents were edited since they were installed: they go to the archive, then this version's files are written. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |
| `--timeout` | *number* | *Défaut: 600* | Seconds to wait for each change. |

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

<p class="alta-api-caption">Upgrade a release</p>

```sh [Terminal]
alta upgrade morning-brief --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Upgrade from the chart's folder, after an edit</p>

```sh [Terminal]
alta upgrade ./morning-brief --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Upgrade it in one project of a space</p>

```sh [Terminal]
alta upgrade alta-architecture --space atelier-nord --project site --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta install](/fr/reference/cli/install)
- [alta status](/fr/reference/cli/status)
