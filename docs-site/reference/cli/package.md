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

| Name | | Description |
|---|---|---|
| `dir` | **required** | The folder to package. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--out` | *string* | *Default: `<dir>.alta.tar`* | Where to write the archive. |
| `--public` | *flag* |  | The archive is for a public repository: refused unless the chart says "privacy": "shareable". |
| `--json` | *flag* |  | Print the result (alta.pack/1) as JSON. |

</div>

## Exit codes {#exit-codes}

<div class="alta-params is-compact">

| Name | Description |
|---|---|
| `0` | ok |
| `1` | problems found |
| `2` | bad usage |
| `3` | not in this version |

</div>

</div>
<div class="alta-api-code">

## Examples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">Package a chart</p>

```sh [Terminal]
alta package my-agent
```

```text [Output]
packaged 4 files into my-agent.alta.tar (7168 bytes)
  archive sha256: 073ef1f63dd70bdf35a9c29240d00a3d428b6fe4abded744cc1dfb8ee9487216
  tree digest (the source.sha256 of a chart): d294278ac54002c69b5ebe07974e5239bacabc4c4ba10f00713055d3b46853a1
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "d294278ac54002c69b5ebe07974e5239bacabc4c4ba10f00713055d3b46853a1"
    }
```

<p class="alta-api-caption">For a public repository (a shareable chart only)</p>

```sh [Terminal]
alta package my-agent --public
```

```text [Output · exit 1]
not packaged: this chart is personal (privacy: "personal"); set "privacy": "shareable" in chart.json to package it for a public repository — see https://docs.altasystem.ai/charts/guides/share
```

</template>
<template #json>

<p class="alta-api-caption">JSON, to fill a chart's source</p>

```sh [Terminal]
alta package my-agent --json
```

```json [Output]
{
  "schema": "alta.pack/1",
  "archive": "my-agent.alta.tar",
  "bytes": 7168,
  "sha256": "073ef1f63dd70bdf35a9c29240d00a3d428b6fe4abded744cc1dfb8ee9487216",
  "tree": "d294278ac54002c69b5ebe07974e5239bacabc4c4ba10f00713055d3b46853a1",
  "files": [
    {
      "path": "README.md",
      "size": 140,
      "sha256": "7af491e07ce27c8fed23270d46a6a45bdb523ae7308be86bce5a20bf8daa1a76"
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
    "sha256": "d294278ac54002c69b5ebe07974e5239bacabc4c4ba10f00713055d3b46853a1"
  }
}
```

</template>
<template #sdk>

<p class="alta-api-caption">The same from TypeScript, with <code>pack</code> from <code>@altasystem/sdk</code>; run it with <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/pack.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/pack.txt -->
```text [Output]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Publish a chart](/marketplace/publish)
- [Compute a chart's digest](/recipes/chart-digest)
- [`pack` (SDK)](/reference/sdk/pack)
