---
title: "alta world dev"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta world dev: plays the game in demo with this content, in a temporary copy, read only."
---


# `alta world dev`

Plays the game in demo with this content, in a temporary copy, read only.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta world dev <dir> [--port <n>] [--prepare-only] [--keep]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `dir` | **requis** | The folder (or file) of content to play with. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--port` | *number* | *Défaut: a free port* | The port of the game server, 1024 to 65535. |
| `--prepare-only` | *flag* |  | Stage the game and stop, without starting the server. |
| `--keep` | *flag* |  | Keep the temporary copy when the server stops. |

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

<p class="alta-api-caption">Play your content in the game</p>

```sh [Terminal]
alta world dev my-pack
```

<p class="alta-api-caption is-note">Démarre un serveur et affiche l'adresse à ouvrir ; arrête-le avec Ctrl+C. Le [démarrage rapide](/fr/quickstart) le montre.</p>

<p class="alta-api-caption">Stage the game only (for a test)</p>

```sh [Terminal]
alta world dev my-pack --prepare-only
```

```text [Sortie]
staged in <temporary folder>
  + content/quests/dev-quests.json
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Démarrage rapide](/fr/quickstart)
- [alta lint](https://docs.altasystem.ai/fr/reference/cli/lint)
