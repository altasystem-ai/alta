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

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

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

| Nom | | Description |
|---|---|---|
| `genre` | **requis** | What to create: chart, quest-pack, onboarding, cinematics, universe, mission, signin. |
| `dir` | **requis** | The folder to write the files into (created if missing). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--id` | *string* | *Défaut: the folder's name* | The content's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. |
| `--kind` | *string* | *Défaut: agent* | chart: its kind, one of agent, team, module, skill, quest-pack, universe. |
| `--branch` | *string* | *Défaut: core* | The branch a quest pack adds its quests to. |
| `--template` | *string* | *Défaut: link-code* | signin: the sign-in template, one of link-code, page-code, device-code, email-link, secret, tool-browser. |
| `--tool` | *string* | *Défaut: the template's own* | signin: the tool, one of claude, codex, gh, openai, voyage, wacli, rmapi, practice that offers the template. |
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
alta new quest-pack my-pack
```

```text [Sortie]
created my-pack/quests.json (quest-pack, id my-pack)
next: edit the texts, then `alta lint my-pack`, then `alta dev my-pack`
```

<p class="alta-api-caption">A universe, as a folder of data</p>

```sh [Terminal]
alta new universe my-world
```

```text [Sortie]
created my-world/universe.json, my-world/vocabulary.json, my-world/palette.json, my-world/copy/en.json, my-world/art.json, my-world/onboarding.json, my-world/copy/fr.json, my-world/cinematics.json (universe, id my-world)
next: edit the texts, then `alta lint my-world`, then `alta dev my-world`
```

<p class="alta-api-caption">A sign-in step: a device code shown to the player</p>

```sh [Terminal]
alta new signin my-login --template device-code --tool gh
```

```text [Sortie]
created my-login/quests.json (signin, id my-login)
next: edit the texts, then `alta lint my-login`, then `alta dev my-login`
```

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>scaffold</code> de <code>@altasystem/sdk</code> ; lance-le avec <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
```text [Sortie]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Démarrage rapide](https://world.altasystem.ai/docs/fr/quickstart)
- [alta lint](/fr/reference/cli/lint)
- [`scaffold` (SDK)](/fr/reference/sdk/scaffold)
