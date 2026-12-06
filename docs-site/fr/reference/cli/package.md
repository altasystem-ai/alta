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
  archive sha256: 3180770d2d942f576bfcc49d3d24f4e96741248bf378ab8daf61974b8912612d
  tree digest (the source.sha256 of a chart): 2b8ec31bea431d90e933d1b57de9da8d070913fbca375c4083fac0413feef9ea
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "2b8ec31bea431d90e933d1b57de9da8d070913fbca375c4083fac0413feef9ea"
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
  "sha256": "3180770d2d942f576bfcc49d3d24f4e96741248bf378ab8daf61974b8912612d",
  "tree": "2b8ec31bea431d90e933d1b57de9da8d070913fbca375c4083fac0413feef9ea",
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
      "size": 2064,
      "sha256": "0ddf04c01a08acd90f7a7e179ffdbf327d08000e41f3f524359e0d1abbfac02f"
    }
  ],
  "source": {
    "git": "https://<your repository>",
    "commit": "<full commit of the push>",
    "sha256": "2b8ec31bea431d90e933d1b57de9da8d070913fbca375c4083fac0413feef9ea"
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
