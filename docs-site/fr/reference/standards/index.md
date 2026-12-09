---
title: "Quel fichier pour quoi"
type: index
---

# Quel fichier pour quoi

Chaque fichier nomme son standard dans son champ `schema`. `alta lint` y trouve le bon validateur.

| Standard | Fichier | Le créer |
|---|---|---|
| [Quêtes](https://world.altasystem.ai/docs/fr/reference/standards/quests) | `quests.json`, `*.game.json` | `alta new quest-pack` |
| [Onboarding](https://world.altasystem.ai/docs/fr/reference/standards/onboarding) | `onboarding.json` | `alta new onboarding` |
| [Cinématiques](https://world.altasystem.ai/docs/fr/reference/standards/cinematics) | `cinematics.json` | `alta new cinematics` |
| [Univers](https://world.altasystem.ai/docs/fr/reference/standards/universe) | un dossier avec `universe.json` | `alta new universe` |
| [Agent Chart](/fr/reference/standards/chart) | `chart.json` (un dossier) | `alta chart new` |
| [Mission](https://world.altasystem.ai/docs/fr/reference/standards/mission) | `mission.json` | `alta new mission` |
| [Support](/fr/reference/standards/support) | dans les fichiers ci-dessus |  |
| [Listes fermées](/fr/reference/standards/closed-lists) | genres d'étape, vérifications, exécuteurs |  |

Les schémas JSON de chaque standard sont dans le dépôt, dans [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
