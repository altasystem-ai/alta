---
title: "alta publish"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta publish: dry run: checks the folder is committed and pushed, prints the pointer a charts repository keeps; sends nothing."
---


# `alta publish`

Dry run: checks the folder is committed and pushed, prints the pointer a charts repository keeps; sends nothing.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta publish <dir> [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `dir` | **requis** | A folder inside a git repository. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the result as JSON. |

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

<p class="alta-api-caption">What a folder still needs before it can be published</p>

```sh [Terminal]
alta publish my-agent
```

```text [Sortie · exit 1]
not ready (dry run: nothing sent)
  problem: my-agent is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Publier un chart](/fr/marketplace/publish)
- [Comment les charts sont relus](/fr/marketplace/review)
- [Épingler un commit et remplir source](/fr/recipes/pin-commit)
