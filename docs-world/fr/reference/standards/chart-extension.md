---
title: "Extension d'un chart"
type: reference
outline: [2, 3]
description: "Ce que le jeu lit d'un chart : son extension alta.world, chaque champ et chaque règle."
---

# Extension d'un chart {#top}

Un chart dit comment quelque chose s'installe sur une machine, se prouve et se répare ; il ne sait rien du jeu. Ce que le jeu montre d'un chart, au-delà de son plan d'installation, c'est l'extension `alta.world` du chart : la chose qui apparaît sur la carte, les quêtes qu'il ajoute, un univers, une cinématique, les talents qu'il attend, et les mots du jeu pour les étapes de son installation. L'extension n'est que des données : rien n'y est exécuté, et elle ne change jamais ce que le chart fait sur la machine. Une app qui ne la lit pas la laisse de côté et installe le chart de la même façon.

| | |
|---|---|
| **Standard** | `extensions["alta.world"]` d'un chart `alta.chart/0.1` ([spécification](/reference/specs/alta-world-extension-0.1)) |
| **Fichier** | `chart.json`, ses fichiers sous `extensions/alta.world/` |
| **Le créer** | `alta chart new my-pack --kind content` |
| **Le vérifier** | `alta lint my-pack` |
| **JSON Schema** | [alta.world-extension.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.world-extension.schema.json) |

Un chart qui ne porte que des données de jeu est de kind `content` : aucune partie, aucune capacité, rien ne tourne sur la machine. L'enveloppe (l'id, un objet JSON, sa taille, le dossier de ses fichiers) est vérifiée par le standard des charts, dans la [référence Alta OS](https://docs.altasystem.ai/fr/reference/standards/chart).

## Exemple minimal

Un chart de contenu qui ajoute une quête et donne les mots du jeu à son étape de consentement.

<!-- example: examples/chart-content/evening-words/chart.json#/extensions -->
```json [evening-words/chart.json]
(tiré de l'exemple)
```

## Champs

### Extension {#worldextension}

<FieldTable schema="alta.world-extension" object="worldExtension" />

Les quêtes suivent le [standard des quêtes](/fr/reference/standards/quests), l'univers le [standard des univers](/fr/reference/standards/universe), et la cinématique le [standard des cinématiques](/fr/reference/standards/cinematics).

## Règles et erreurs

Chaque règle qu'`alta lint` applique à l'extension, avec sa section sur la [page des erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-world).

<StandardRules standard="world" />

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta-world-extension 0.1` | `spawn`, `quests`, `universe`, `scene`, `requires.skills`, `words` | actuelle |

## Guides qui l'utilisent

- [Empaqueter un pack de quêtes](/fr/guides/quest-pack)
- [Une quête quotidienne qui se remet à zéro à 4 h](/fr/recipes/daily-at-4am)
