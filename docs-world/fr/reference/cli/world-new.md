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

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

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

| Nom | | Description |
|---|---|---|
| `genre` | **requis** | What to create: quest-pack, onboarding, cinematics, universe, mission, signin, content-chart. |
| `dir` | **requis** | The folder to write the files into (created if missing). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--id` | *string* | *Défaut: the folder's name* | The content's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. |
| `--branch` | *string* | *Défaut: core* | The branch a quest pack or a mission adds its quests to. |
| `--template` | *string* | *Défaut: link-code* | signin: the sign-in template, one of link-code, page-code, device-code, email-link, secret, tool-browser. |
| `--tool` | *string* | *Défaut: the template's own* | signin: the tool, one of claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice that offers the template. |
| `--carry` | *string* | *Défaut: quests* | content-chart: what its alta.world extension carries, one of quests, universe. |
| `--force` | *flag* |  | Overwrite files that already exist. |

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

<p class="alta-api-caption">A quest pack, with a step that does it (inputs, run, check)</p>

```sh [Terminal]
alta world new quest-pack my-pack
```

```text [Sortie]
created my-pack/quests.json (quest-pack, id my-pack)
next: edit the texts, then `alta lint my-pack`, then `alta world dev my-pack`
```

<p class="alta-api-caption">A universe, as a folder of data</p>

```sh [Terminal]
alta world new universe my-world
```

```text [Sortie]
created my-world/universe.json, my-world/vocabulary.json, my-world/palette.json, my-world/copy/en.json, my-world/art.json, my-world/onboarding.json, my-world/copy/fr.json, my-world/cinematics.json (universe, id my-world)
next: edit the texts, then `alta lint my-world`, then `alta world dev my-world`
```

<p class="alta-api-caption">A sign-in step: a device code shown to the player</p>

```sh [Terminal]
alta world new signin my-login --template device-code --tool gh
```

```text [Sortie]
created my-login/quests.json (signin, id my-login)
next: edit the texts, then `alta lint my-login`, then `alta world dev my-login`
```

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>scaffold</code> de <code>@altasystem/sdk/world</code> ; à lancer avec <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/world/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/world/scaffold.txt -->
```text [Sortie]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Démarrage rapide](/fr/quickstart)
- [alta lint](https://docs.altasystem.ai/fr/reference/cli/lint)
- [`scaffold` (SDK)](/fr/reference/sdk/scaffold)
