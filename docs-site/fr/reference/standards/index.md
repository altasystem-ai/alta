---
title: "Quel fichier pour quoi"
type: index
---

# Quel fichier pour quoi

Chaque fichier nomme son standard dans son champ `schema`. `alta lint` y trouve le bon validateur ; un `runtime.json` est vérifié par [`alta runtime test`](/fr/reference/cli/runtime).

| Standard | `schema` | Fichier | Le créer |
|---|---|---|---|
| [Agent Chart](/fr/reference/standards/chart) | `alta.chart/0.1` | `chart.json` (un dossier) | [`alta chart new`](/fr/reference/cli/chart) |
| [Support](/fr/reference/standards/support) |  | dans `chart.json` |  |
| [Adaptateur de runtime](/fr/runtimes/reference) | `alta.runtime/0.1` | `runtime.json` | [`alta runtime new`](/fr/reference/cli/runtime) |
| [Flow](/reference/advanced/specs/alta-flow-0.1) | `alta.flow/0.1` | `flow.json` (un dossier, `flows/<id>/` dans un chart) |  |
| [App pour Alta OS](/reference/advanced/specs/alta-app-0.1) | `alta.app/0.1` | `alta-app.json` (un dossier) |  |
| [Tableau de bord](/reference/advanced/specs/alta-dashboard-0.1) | `alta.dashboard/0.1` | `dashboards/<name>.json`, écrit par un agent |  |
| [Index d'un dépôt](/reference/advanced/specs/alta-index-0.1) | `alta.index/0.1` | `index.json` | [`alta repo index`](/fr/reference/cli/repo) |
| [Listes fermées](/fr/reference/standards/closed-lists) |  | sortes d'étape, vérifications, exécuteurs |  |

Une app construite sur Alta OS peut inscrire ses propres standards : `alta lint` lit alors aussi ses fichiers, avec le même rapport.

Les schémas JSON des standards sont dans le dépôt, dans [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
