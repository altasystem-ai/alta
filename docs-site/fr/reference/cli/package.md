---
title: "alta package"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta package: lints, then writes a deterministic archive; prints its sha256 and the tree digest (source.sha256)."
---


# `alta package`

Lints, then writes a deterministic archive; prints its sha256 and the tree digest (source.sha256).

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
packaged 4 files into my-agent.alta.tar (7168 bytes)
  archive sha256: 65b109a8091787ef92544a0e0a0c9a035725595d36aad915991695556fe806ab
  tree digest (the source.sha256 of a chart): 8ee3b587f7bcf981b6308d93b7f9e6b0adc16a95b114d1ef1b0f18de4511079c
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "8ee3b587f7bcf981b6308d93b7f9e6b0adc16a95b114d1ef1b0f18de4511079c"
    }
```

<p class="alta-api-caption">For a public repository (a shareable chart only)</p>

```sh [Terminal]
alta package my-agent --public
```

```text [Sortie · exit 1]
not packaged: this chart is personal (privacy: "personal"); set "privacy": "shareable" in chart.json to package it for a public repository — see https://docs.altasystem.ai/charts/guides/share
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
  "bytes": 7168,
  "sha256": "65b109a8091787ef92544a0e0a0c9a035725595d36aad915991695556fe806ab",
  "tree": "8ee3b587f7bcf981b6308d93b7f9e6b0adc16a95b114d1ef1b0f18de4511079c",
  "files": [
    {
      "path": "README.md",
      "size": 138,
      "sha256": "cf99df079af0717642e94ab0ea0b15a5cc9a9102a7444872a474710908a52626"
    },
    {
      "path": "agents/helper/AGENTS.md",
      "size": 94,
      "sha256": "ebdf78bbcf13f0569cc20475efc124aedb5f409558b9b8b2e4ad501d497d2250"
    },
    {
      "path": "agents/helper/SOUL.md",
      "size": 132,
      "sha256": "e076ab815e8e39ea266f295a0282c7861558c3eb529764e4a6cede59e1b3e6f1"
    },
    {
      "path": "chart.json",
      "size": 2079,
      "sha256": "4d5fa40a274ec9f7d29028a9f7bf231dbdbec43ea7f89809dcf10bc11c67fde8"
    }
  ],
  "source": {
    "git": "https://<your repository>",
    "commit": "<full commit of the push>",
    "sha256": "8ee3b587f7bcf981b6308d93b7f9e6b0adc16a95b114d1ef1b0f18de4511079c"
  }
}
```

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>pack</code> de <code>@altasystem/sdk</code> ; lance-le avec <code>node example.mjs</code>.</p>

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
