---
title: "alta dev"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta dev: plays the game in demo with this content, in a temporary copy, read only."
---


# `alta dev`

Plays the game in demo with this content, in a temporary copy, read only.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta dev <dir> [--port <n>] [--prepare-only] [--keep]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `dir` | **required** | The folder (or file) of content to play with. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--port` | *number* | *Default: a free port* | The port of the game server, 1024 to 65535. |
| `--prepare-only` | *flag* |  | Stage the game and stop, without starting the server. |
| `--keep` | *flag* |  | Keep the temporary copy when the server stops. |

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

<p class="alta-api-caption">Play your content in the game</p>

```sh [Terminal]
alta dev my-pack
```

<p class="alta-api-caption is-note">Starts the game server and prints the address to open; stop it with Ctrl+C. The [quickstart](https://world.altasystem.ai/docs/quickstart) shows it.</p>

<p class="alta-api-caption">Stage the game only (for a test)</p>

```sh [Terminal]
alta dev my-pack --prepare-only
```

```text [Output]
staged in <temporary folder>
  + content/quests/dev-quests.json
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Quickstart](https://world.altasystem.ai/docs/quickstart)
- [alta lint](/reference/cli/lint)
