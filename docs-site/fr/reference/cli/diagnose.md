---
title: "alta diagnose"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta diagnose: what went wrong on this machine: the server's error journal (its answers 500 and its failed runs, with where in the code), with no secret; read only, works when the server is stopped."
---


# `alta diagnose`

What went wrong on this machine: the server's error journal (its answers 500 and its failed runs, with where in the code), with no secret; read only, works when the server is stopped.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta diagnose [--last <n>] [--json]
```

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--last` | *number* | *Défaut: 10* | How many of the last errors to show, 1 to 1000. |
| `--json` | *flag* |  | Print the last errors, whole (alta.diagnose/0.1) as JSON. |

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

<p class="alta-api-caption">What went wrong lately</p>

```sh [Terminal]
alta diagnose
```

```text [Sortie]
error journal: .local/share/alta/world/logs/errors.jsonl
no error written yet (the journal starts with the first one).
```

</template>
<template #json>

<p class="alta-api-caption">The last 50, whole, for a bug report</p>

```sh [Terminal]
alta diagnose --last 50 --json
```

```json [Sortie]
{
  "schema": "alta.diagnose/0.1",
  "file": ".local/share/alta/world/logs/errors.jsonl",
  "total": 0,
  "skipped": 0,
  "errors": []
}
```

</template>
</ToolTabs>

</div>
</div>
