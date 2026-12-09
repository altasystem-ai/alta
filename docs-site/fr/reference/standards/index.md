---
title: "Quel fichier pour quoi"
type: index
---

# Quel fichier pour quoi

Chaque fichier nomme son standard dans son champ `schema`. `alta lint` y trouve le bon validateur.

| Standard | Fichier | Le créer |
|---|---|---|
| [Agent Chart](/fr/reference/standards/chart) | `chart.json` (un dossier) | [`alta chart new`](/fr/reference/cli/chart) |
| [Support](/fr/reference/standards/support) | dans `chart.json` |  |
| [Adaptateur de runtime](/fr/runtimes/reference) | `runtime.json` | [`alta runtime new`](/fr/reference/cli/runtime) |
| [Index d'un dépôt](/reference/advanced/specs/alta-index-0.1) | `index.json` | [`alta repo index`](/fr/reference/cli/repo) |
| [Listes fermées](/fr/reference/standards/closed-lists) | genres d'étape, vérifications, exécuteurs |  |

Une app construite sur Alta OS peut inscrire ses propres standards : `alta lint` lit alors aussi ses fichiers, avec le même rapport.

Les schémas JSON de chaque standard sont dans le dépôt, dans [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
