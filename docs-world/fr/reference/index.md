---
title: "Référence"
type: index
description: "Chaque champ des formats du jeu, et leurs spécifications : quêtes, onboarding, cinématiques, univers et missions."
---

# Référence

Chaque fichier nomme son format dans son champ `schema`, et `alta lint` le vérifie selon ce format. Les pages ci-dessous listent chaque champ ; les spécifications disent comment le jeu les lit.

## Formats

| Format | Fichier | Le créer |
|---|---|---|
| [Quêtes](/fr/reference/standards/quests) | `quests.json`, `*.game.json` | `alta world new quest-pack` |
| [Onboarding](/fr/reference/standards/onboarding) | `onboarding.json` | `alta world new onboarding` |
| [Cinématiques](/fr/reference/standards/cinematics) | `cinematics.json` | `alta world new cinematics` |
| [Univers](/fr/reference/standards/universe) | un dossier avec `universe.json` | `alta world new universe` |
| [Mission](/fr/reference/standards/mission) | `mission.json` | `alta world new mission` |
| [Extension d'un chart](/fr/reference/standards/chart-extension) | `extensions["alta.world"]` d'un `chart.json` | `alta world new content-chart` |

## Spécifications

Générées depuis le dépôt, en anglais.

| Spécification | |
|---|---|
| [alta.game/0.3](/reference/specs/alta-game-0.3) | Les quêtes et l'arbre du jeu (actuelle) |
| [alta.game/0.2](/reference/specs/alta-game-0.2) | La version précédente |
| [alta.onboarding/0.3](/reference/specs/alta-onboarding-0.3) | Les variantes d'onboarding (actuelle) |
| [alta.onboarding/0.2](/reference/specs/alta-onboarding-0.2) | La version précédente |
| [alta.cinematics/0.1](/reference/specs/alta-cinematics-0.1) | Les cinématiques |
| [alta.universe/0.1](/reference/specs/alta-universe-0.1) | Les packs d'univers |
| [Missions](/reference/specs/missions) | Envoyer un agent en mission |
| [Points d'extension du client](/reference/specs/client-extension-points) | Où la page du jeu peut être étendue |
| [Extension alta.world 0.1](/reference/specs/alta-world-extension-0.1) | Ce que le jeu lit d'un chart |

## Outils

| | |
|---|---|
| [Les commandes `alta world`](/fr/reference/cli/) | Créer un contenu depuis un squelette, y jouer dans le jeu, montrer un chart comme le jeu le rend |
| [`@altasystem/sdk/world`](/fr/reference/sdk/) | Les formats du jeu en TypeScript |
| [Erreurs](/fr/reference/errors) | Chaque règle que `alta lint` applique aux fichiers du jeu, avec sa réparation |
| [MCP auteur : outils World](/fr/reference/mcp/tools) | Ce qu'un agent peut faire du contenu du jeu |

Le reste de la ligne de commande, le SDK et les erreurs du protocole, et les listes communes (types d'étapes, vérifications, exécuteurs) sont dans la [référence d'Alta OS](https://docs.altasystem.ai/fr/reference/).
