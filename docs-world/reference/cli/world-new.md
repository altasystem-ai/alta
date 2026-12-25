---
title: "alta world new"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta world new: creates Alta World content from a skeleton; genres: quest-pack, onboarding, cinematics, universe, mission, signin, content-chart."
---


# `alta world new`

Creates Alta World content from a skeleton; genres: quest-pack, onboarding, cinematics, universe, mission, signin, content-chart.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta world new <genre> <dir> [--id <id>] [--branch <branch>] [--template <flow>] [--tool <id>] [--carry <what>] [--force]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `genre` | **required** | What to create: quest-pack, onboarding, cinematics, universe, mission, signin, content-chart. |
| `dir` | **required** | The folder to write the files into (created if missing). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--id` | *string* | *Default: the folder's name* | The content's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. |
| `--branch` | *string* | *Default: core* | The branch a quest pack or a mission adds its quests to. |
| `--template` | *string* | *Default: link-code* | signin: the sign-in template, one of link-code, page-code, device-code, email-link, secret, tool-browser. |
| `--tool` | *string* | *Default: the template's own* | signin: the tool, one of claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice that offers the template. |
| `--carry` | *string* | *Default: quests* | content-chart: what its alta.world extension carries, one of quests, universe. |
| `--force` | *flag* |  | Overwrite files that already exist. |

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

<p class="alta-api-caption">A quest pack, with a step that does it (inputs, run, check)</p>

```sh [Terminal]
alta world new quest-pack my-pack
```

```text [Output]
created my-pack/quests.json (quest-pack, id my-pack)
next: edit the texts, then `alta lint my-pack`, then `alta world dev my-pack`
```

<p class="alta-api-caption">A universe, as a folder of data</p>

```sh [Terminal]
alta world new universe my-world
```

```text [Output]
created my-world/universe.json, my-world/vocabulary.json, my-world/palette.json, my-world/copy/en.json, my-world/art.json, my-world/onboarding.json, my-world/copy/fr.json, my-world/cinematics.json (universe, id my-world)
next: edit the texts, then `alta lint my-world`, then `alta world dev my-world`
```

<p class="alta-api-caption">A sign-in step: a device code shown to the player</p>

```sh [Terminal]
alta world new signin my-login --template device-code --tool gh
```

```text [Output]
created my-login/quests.json (signin, id my-login)
next: edit the texts, then `alta lint my-login`, then `alta world dev my-login`
```

</template>
<template #sdk>

<p class="alta-api-caption">The same from TypeScript, with <code>scaffold</code> from <code>@altasystem/sdk/world</code>; run it with <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/world/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/world/scaffold.txt -->
```text [Output]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Quickstart](/quickstart)
- [alta lint](https://docs.altasystem.ai/reference/cli/lint)
- [`scaffold` (SDK)](/reference/sdk/scaffold)
