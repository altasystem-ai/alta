---
title: "alta new"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta new: creates content from a skeleton; genres: chart, quest-pack, onboarding, cinematics, universe, mission, signin (`alta new chart` is `alta chart new`)."
---


# `alta new`

Creates content from a skeleton; genres: chart, quest-pack, onboarding, cinematics, universe, mission, signin (`alta new chart` is `alta chart new`).

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta new <genre> <dir> [--id <id>] [--kind <kind>] [--branch <branch>] [--template <flow>] [--tool <id>] [--force]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `genre` | **required** | What to create: chart, quest-pack, onboarding, cinematics, universe, mission, signin. |
| `dir` | **required** | The folder to write the files into (created if missing). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--id` | *string* | *Default: the folder's name* | The content's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. |
| `--kind` | *string* | *Default: agent* | chart: its kind, one of agent, team, module, skill, quest-pack, universe. |
| `--branch` | *string* | *Default: core* | The branch a quest pack adds its quests to. |
| `--template` | *string* | *Default: link-code* | signin: the sign-in template, one of link-code, page-code, device-code, email-link, secret, tool-browser. |
| `--tool` | *string* | *Default: the template's own* | signin: the tool, one of claude, codex, gh, openai, voyage, wacli, rmapi, practice that offers the template. |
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
alta new quest-pack my-pack
```

```text [Output]
created my-pack/quests.json (quest-pack, id my-pack)
next: edit the texts, then `alta lint my-pack`, then `alta dev my-pack`
```

<p class="alta-api-caption">A universe, as a folder of data</p>

```sh [Terminal]
alta new universe my-world
```

```text [Output]
created my-world/universe.json, my-world/vocabulary.json, my-world/palette.json, my-world/copy/en.json, my-world/art.json, my-world/onboarding.json, my-world/copy/fr.json, my-world/cinematics.json (universe, id my-world)
next: edit the texts, then `alta lint my-world`, then `alta dev my-world`
```

<p class="alta-api-caption">A sign-in step: a device code shown to the player</p>

```sh [Terminal]
alta new signin my-login --template device-code --tool gh
```

```text [Output]
created my-login/quests.json (signin, id my-login)
next: edit the texts, then `alta lint my-login`, then `alta dev my-login`
```

</template>
<template #sdk>

<p class="alta-api-caption">The same from TypeScript, with <code>scaffold</code> from <code>@altasystem/sdk</code>; run it with <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
```text [Output]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Quickstart](https://world.altasystem.ai/docs/quickstart)
- [alta lint](/reference/cli/lint)
- [`scaffold` (SDK)](/reference/sdk/scaffold)
