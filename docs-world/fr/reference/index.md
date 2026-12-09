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
| [Quêtes](/fr/reference/standards/quests) | `quests.json`, `*.game.json` | `alta new quest-pack` |
| [Onboarding](/fr/reference/standards/onboarding) | `onboarding.json` | `alta new onboarding` |
| [Cinématiques](/fr/reference/standards/cinematics) | `cinematics.json` | `alta new cinematics` |
| [Univers](/fr/reference/standards/universe) | un dossier avec `universe.json` | `alta new universe` |
| [Mission](/fr/reference/standards/mission) | `mission.json` | `alta new mission` |
| [Extension d'un chart](/fr/reference/standards/chart-extension) | `extensions["alta.world"]` d'un `chart.json` | `alta chart new my-pack --kind content` |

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

La ligne de commande, le SDK, les erreurs de `alta lint` et les listes communes (types d'étapes, vérifications, exécuteurs) sont dans la [référence d'Alta OS](https://docs.altasystem.ai/fr/reference/).
