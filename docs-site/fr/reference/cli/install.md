---
title: "alta install"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta install: installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs."
---


# `alta install`

Installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta install <chart> [--values <file>] [--bind <need=provider,…>] [--local-only] [--yes] [--server <url>] [--timeout <s>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `chart` | **requis** | The id of a chart of the machine's repos (`alta repo search`). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--values` | *string* |  | A JSON file with the values the owner chooses. |
| `--bind` | *string* |  | The provider of each need, need=provider, comma separated (such as mind=local,channel=inbox): the player's "change". Absent: the player's own choice. |
| `--local-only` | *flag* |  | 100% local: only providers that keep everything on the machine. |
| `--yes` | *flag* |  | The owner's yes: run the changes planned. Without it, nothing changes. |
| `--replace-edited` | *flag* |  | Go on when files of its agents were edited since they were installed: they go to the archive, then this version's files are written. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs (the Alta World app), found by itself; for another, its token comes from the WORLD_TOKEN environment variable, never from an argument. |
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

<p class="alta-api-caption">The plan, nothing changed</p>

```sh [Terminal]
alta install morning-brief --values values.json
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Install it</p>

```sh [Terminal]
alta install morning-brief --values values.json --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (WORLD_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta template](/fr/reference/cli/template)
- [alta status](/fr/reference/cli/status)
