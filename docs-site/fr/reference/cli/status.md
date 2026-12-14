---
title: "alta status"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta status: this machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?), with the time it was read; --todo: what is left to do; --history: each revision of one release (read only)."
---


# `alta status`

This machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?), with the time it was read; --todo: what is left to do; --history: each revision of one release (read only).

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta status [<chart|folder>] [--space <id>] [--todo] [--json] [--server <url>] | --history <chart> [--space <id>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `chart|folder` | *facultatif* | One release: one line per object, with what differs. A chart folder: the release of the id its chart.json says. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--space` | *string* |  | One space only (its id, or machine for what is installed once per machine). With two spaces or more, the releases are grouped by space. |
| `--todo` | *flag* |  | What is left to do: each todo's title, its reason and why it is not done by itself. |
| `--history` | *string* |  | Each revision of this release: its version, date, why it was made (install, upgrade, rollback), its digest, and whether its files are kept for a rollback. Read from this machine's records, not from the server. |
| `--json` | *flag* |  | Print the state document as the server serves it (alta.system/1), or the history (alta.history/1) as JSON. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |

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

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">One release, object by object</p>

```sh [Terminal]
alta status morning-brief
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">What is left to do</p>

```sh [Terminal]
alta status --todo
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">The revisions of one release</p>

```sh [Terminal]
alta status --history morning-brief
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
<template #json>

<p class="alta-api-caption">For a script</p>

```sh [Terminal]
alta status --json
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [alta install](/fr/reference/cli/install)
