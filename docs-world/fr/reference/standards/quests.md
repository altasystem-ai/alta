---
title: "Quêtes"
type: reference
outline: [2, 3]
description: "Le standard des quêtes : un pack ajoute des quêtes à une branche du jeu ; chaque champ, chaque règle, chaque version."
---

# Quêtes {#top}

Un pack de quêtes ajoute des quêtes à une branche du jeu : chaque quête a des étapes, et chaque étape est faite par le joueur, choisie, ou faite par le jeu et prouvée par la machine. Un fichier de jeu complet contient les mêmes quêtes, rangées en branches.

| | |
|---|---|
| **Standard** | `alta.quests/0.3` (un pack) · `alta.game/0.3` (un jeu entier) |
| **Fichier** | n'importe quel `.json` d'un dossier de pack, par exemple `quests.json` |
| **Le créer** | `alta world new quest-pack my-pack` |
| **Le vérifier** | `alta lint my-pack` |
| **Schéma JSON** | [alta.quests.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.quests.schema.json) · [alta.game.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.game.schema.json) |

## Exemple minimal

Le plus petit pack qui passe `alta lint` : une quête, une étape, prouvée par la machine quand Codex est installé.

<!-- example: examples/minimal/quests.fragment.json -->
```json [quests.json]
(tiré de l'exemple)
```

## Champs

<p class="alta-lang-note">Référence en anglais : les descriptions des champs sont celles du schéma JSON, que ton éditeur affiche aussi.</p>

### Pack de quêtes {#fragment}

Le fichier lui-même.

<FieldTable schema="alta.quests" object="fragment" />

### Quête {#quest}

<FieldTable schema="alta.quests" object="quest" />

### Étape {#step}

`kind` dit ce qu'est l'étape ; les autres champs en dépendent. Une étape que le jeu fait a `run`, `inputs` et `check` ; une étape manuelle dit pourquoi avec `human`. Les [listes fermées](https://docs.altasystem.ai/fr/reference/standards/closed-lists) donnent chaque sorte, les [exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors) chaque `run.do`, et les [types de vérification](https://docs.altasystem.ai/fr/reference/standards/checks) chaque `check.type`.

<FieldTable schema="alta.quests" object="step" />

### Champ {#input}

Un champ de la carte de plan, demandé avant que l'étape tourne. Voir [Faire une étape qui le fait](/fr/guides/quests/do-it-step).

<FieldTable schema="alta.quests" object="input" />

### Ressources {#resources}

Ce qu'une étape ou un choix demande à la machine, écrit comme les ressources de Kubernetes. Voir [Ce qu'une étape demande à la machine](/fr/guides/quests/resources).

<FieldTable schema="alta.quests" object="resources" />

### Valeur d'argument {#argvalue}

<FieldTable schema="alta.quests" object="argValue" />

### Acte {#act}

<FieldTable schema="alta.quests" object="act" />

### Compétence {#skill}

<FieldTable schema="alta.quests" object="skill" />

### Branche {#branch}

Une branche entière, dans un fichier de jeu ou un article du store.

<FieldTable schema="alta.quests" object="branch" />

### Fichier de jeu {#game}

<FieldTable schema="alta.game" object="game" />

## Règles et erreurs

Chaque règle que `alta lint` applique aux quêtes, avec sa section sur la [page des erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-quests).

<StandardRules standard="quests,steps" />

## Exemple complet

<details class="alta-full-example">
<summary>Un pack avec une vérification, un choix, une commande et une quête quotidienne</summary>

<!-- example: examples/quest-pack/core.fragment.json -->
```json [quests.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.quests/0.3`, `alta.game/0.3` | Les étapes qui le font : `inputs`, secrets, `human`, `provenBy` ; une étape manuelle doit dire pourquoi | actuelle |
| `alta.quests/0.2`, `alta.game/0.2` | Types et cycles de quête (`daily`, `repeatable`…), `run`, `support`, étapes par système | oui, telle quelle |
| `alta.game/0.1` | Branches, actes, quêtes et étapes | oui, telle quelle |

Un fichier dit sa version dans `schema` ; un champ d'une version plus récente dans un fichier plus ancien est refusé (<ErrorRef id="game.v3-field" />).

## Guides qui l'utilisent

- [Créer un pack de quêtes](/fr/guides/quests/create-pack)
- [Prouver une étape par la machine](/fr/guides/quests/prove-with-checks)
- [Faire une étape qui le fait](/fr/guides/quests/do-it-step)
- [Quêtes quotidiennes et répétables](/fr/guides/quests/daily-repeatable)
