---
title: "Quel fichier pour quoi"
type: index
---

# Quel fichier pour quoi

Chaque fichier nomme son standard dans son champ `schema`. `alta lint` y trouve le bon validateur.

| Standard | Fichier | Le créer |
|---|---|---|
| [Quêtes](/world/fr/reference/standards/quests) | `quests.json`, `*.game.json` | [`world new quest-pack`](/world/fr/reference/cli/world-new) |
| [Onboarding](/world/fr/reference/standards/onboarding) | `onboarding.json` | [`world new onboarding`](/world/fr/reference/cli/world-new) |
| [Cinématiques](/world/fr/reference/standards/cinematics) | `cinematics.json` | [`world new cinematics`](/world/fr/reference/cli/world-new) |
| [Univers](/world/fr/reference/standards/universe) | un dossier avec `universe.json` | [`world new universe`](/world/fr/reference/cli/world-new) |
| [Agent Chart](/fr/reference/standards/chart) | `chart.json` (un dossier) | `alta chart new` |
| [Mission](/world/fr/reference/standards/mission) | `mission.json` | [`world new mission`](/world/fr/reference/cli/world-new) |
| [Support](/fr/reference/standards/support) | dans les fichiers ci-dessus |  |
| [Listes fermées](/fr/reference/standards/closed-lists) | genres d'étape, vérifications, exécuteurs |  |

Les schémas JSON de chaque standard sont dans le dépôt, dans [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
