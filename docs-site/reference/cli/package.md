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
  archive sha256: d55b4ce7e299554895fcff23df1f7ef07c53962cc7496ddfea9714f66b760b4d
  tree digest (the source.sha256 of a chart): 5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df"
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
  "sha256": "d55b4ce7e299554895fcff23df1f7ef07c53962cc7496ddfea9714f66b760b4d",
  "tree": "5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df",
  "files": [
    {
      "path": "README.md",
      "size": 184,
      "sha256": "310cd55acbf3cd9c8a5a150ae89288d3fdcf0932e3f11dc7aa105c154e4b4370"
    },
    {
      "path": "agents/my-agent/AGENTS.md",
      "size": 96,
      "sha256": "fd3bd50964a08bf8bb9e3ff9cb32446c2baf2293b66c67ee0080fa48cf5bc450"
    },
    {
      "path": "agents/my-agent/SOUL.md",
      "size": 134,
      "sha256": "9dec2143f83387f464e0a8f797cb44ec00e0de5a3661a32f92fe9c88ecf9b518"
    },
    {
      "path": "chart.json",
      "size": 2074,
      "sha256": "63cc1b684db28aed4282c14d7fdee4b468f8d607a5dd05697bcc56cc3018a12b"
    }
  ],
  "source": {
    "git": "https://<your repository>",
    "commit": "<full commit of the push>",
    "sha256": "5af8c0443e0762e28c793ff63e3905b3b9475c7b77ba5cd89a562b21e4bec1df"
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
