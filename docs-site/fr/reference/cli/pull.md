---
title: "alta pull"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta pull: downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install."
---


# `alta pull`

Downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta pull <id>[@<version>] [--repo <name>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `id[@version]` | **requis** | The chart's id, and a version of the index (default: the newest installable one). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--repo` | *string* |  | The repository, when two list the same id. |
| `--json` | *flag* |  | Print the result (alta.pull/1) as JSON. |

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

<p class="alta-api-caption">Download a chart, then install it</p>

```sh [Terminal]
alta pull reading-log
```

<p class="alta-api-caption is-note">Contacte l'adresse du dépôt (les seules commandes qui utilisent le réseau) : affiche ce qu'elle a récupéré et vérifié.</p>

<p class="alta-api-caption">One version of one repository</p>

```sh [Terminal]
alta pull reading-log@0.2.0 --repo community
```

<p class="alta-api-caption is-note">Contacte l'adresse du dépôt (les seules commandes qui utilisent le réseau) : affiche ce qu'elle a récupéré et vérifié.</p>

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Trouver et installer un chart](/fr/marketplace/find-and-install)
- [alta install](/fr/reference/cli/install)
- [alta search](/fr/reference/cli/search)
