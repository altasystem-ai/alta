---
title: "alta package"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta package: lints, then writes a deterministic archive; prints its sha256 and the digest of the folder."
---


# `alta package`

Lints, then writes a deterministic archive; prints its sha256 and the digest of the folder.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta package <dir> [--out <file.alta.tar>] [--public] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `dir` | **requis** | The folder to package. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--out` | *string* | *Défaut: `<dir>.alta.tar`* | Where to write the archive. |
| `--public` | *flag* |  | The archive is for a public repository: refused unless the chart says "privacy": "shareable". |
| `--json` | *flag* |  | Print the result (alta.pack/1) as JSON. |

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

<p class="alta-api-caption">Package a chart</p>

```sh [Terminal]
alta package my-agent
```

```text [Sortie]
packaged 3 files into my-agent.alta.tar (4096 bytes)
  archive sha256: c6b9ead896794125250138b61b4eb749d91c3be00424270776c01f9174f394e8
  tree digest (the sha256 of the chart's pointer): f8b96bc64d844eaf631dd6041042b0dfd59def647c76d5b31be24ccf4c9cd2c9
  pointer, sources/<name>.json in a charts repository (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "f8b96bc64d844eaf631dd6041042b0dfd59def647c76d5b31be24ccf4c9cd2c9"
    }
```

<p class="alta-api-caption">For a public repository (a shareable chart only)</p>

```sh [Terminal]
alta package my-agent --public
```

```text [Sortie · exit 1]
not packaged: this chart is personal (privacy: "personal", the default); write "privacy": "shareable" in extensions["ai.altasystem.store"] of chart.json to package it for a public repository — see https://docs.altasystem.ai/charts/guides/share
```

</template>
<template #json>

<p class="alta-api-caption">JSON, to fill a chart's source</p>

```sh [Terminal]
alta package my-agent --json
```

```json [Sortie]
{
  "schema": "alta.pack/1",
  "archive": "my-agent.alta.tar",
  "bytes": 4096,
  "sha256": "c6b9ead896794125250138b61b4eb749d91c3be00424270776c01f9174f394e8",
  "tree": "f8b96bc64d844eaf631dd6041042b0dfd59def647c76d5b31be24ccf4c9cd2c9",
  "files": [
    {
      "path": "AGENTS.md",
      "size": 134,
      "sha256": "e9fcea81e19cdecd0433ab8d38cd8cc43782a388e3f05a35f4a9d797d9b177b4"
    },
    {
      "path": "README.md",
      "size": 184,
      "sha256": "131aa01943341e5d872ed131a6fe9a2447635fc03fc7782b3d298f2ed336a61d"
    },
    {
      "path": "chart.json",
      "size": 375,
      "sha256": "2830b380605692528bd7287f7d2e8aa0c6f12dcdc13784d12a16fb07bb4b2e76"
    }
  ],
  "source": {
    "git": "https://<your repository>",
    "commit": "<full commit of the push>",
    "sha256": "f8b96bc64d844eaf631dd6041042b0dfd59def647c76d5b31be24ccf4c9cd2c9"
  }
}
```

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>pack</code> de <code>@altasystem/sdk</code> ; à lancer avec <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/pack.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/pack.txt -->
```text [Sortie]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Publier un chart](/fr/marketplace/publish)
- [Calculer l'empreinte d'un chart](/fr/recipes/chart-digest)
- [`pack` (SDK)](/fr/reference/sdk/pack)
