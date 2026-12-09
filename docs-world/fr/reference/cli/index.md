---
title: "CLI"
type: "index"
---


# Les commandes `alta world`

Les commandes de `alta` qui écrivent et prévisualisent du contenu d'Alta World : `alta world new`, `alta world dev` et `alta world template`. Les autres commandes, et `alta lint` lui-même, sont dans la [référence de la CLI](https://docs.altasystem.ai/fr/reference/cli/).

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

| Commande | Ce qu'elle fait |
|---|---|
| [`alta world new`](/fr/reference/cli/world-new) | creates Alta World content from a skeleton; genres: quest-pack, onboarding, cinematics, universe, mission, signin, content-chart |
| [`alta world dev`](/fr/reference/cli/world-dev) | plays the game in demo with this content, in a temporary copy, read only |
| [`alta world template`](/fr/reference/cli/world-template) | what installing the chart does, as the game shows it: its quests, steps and achievements (read only; the same plan as alta template) |

## Options qu'ajoute World à `alta lint` {#lint}

`alta lint` vérifie aussi les fichiers d'Alta World (il choisit par `schema`), avec ces options :

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--game` | *string* | *Défaut: the repository's game* | The game file to check quest packs against. |

</div>

## Standards lus {#standards}

| Sorte | Actuel | Acceptés |
|---|---|---|
| game | `alta.game/0.3` | `alta.game/0.1`, `alta.game/0.2`, `alta.game/0.3` |
| quests | `alta.quests/0.3` | `alta.quests/0.2`, `alta.quests/0.3` |
| onboarding | `alta.onboarding/0.3` | `alta.onboarding/0.1`, `alta.onboarding/0.2`, `alta.onboarding/0.3` |
| cinematics | `alta.cinematics/0.1` | `alta.cinematics/0.1` |
| universe | `alta.universe/0.1` | `alta.universe/0.1` |
