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

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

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

| Nom | | Description |
|---|---|---|
| `chart\|folder` | **requis** | The id of an installed chart, or its folder (the id its chart.json says). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--space` | *string* |  | The space of the release to remove (its id). Absent: the chart installed once per machine, else the one of default. Refused while another chart of the space requires the role it holds (RoleNeeded). |
| `--project` | *string* |  | The project of the release to remove, for a chart installed once per project. |
| `--yes` | *flag* |  | The owner's yes. Without it, nothing changes. |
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

<p class="alta-api-caption">Uninstall a release</p>

```sh [Terminal]
alta uninstall morning-brief --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine : affiche le plan et ne change rien sans <code>--yes</code> ; avec, les changements sont lancés et affichés.</p>

<p class="alta-api-caption">Uninstall it from one space</p>

```sh [Terminal]
alta uninstall social-posts --space atelier-nord --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine : affiche le plan et ne change rien sans <code>--yes</code> ; avec, les changements sont lancés et affichés.</p>

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta install](/fr/reference/cli/install)
- [alta status](/fr/reference/cli/status)
