---
title: "Recettes"
type: index
description: "Un problème, une solution à copier : CI, schémas dans l'éditeur, un script, des quêtes générées ou traduites, l'empreinte et la source d'un chart."
---

# Recettes

Un problème, une solution à copier. Chaque recette est courte : la solution d'abord, puis comment ça marche et quelques variantes.

## Écrire et vérifier

| Recette | Ce que tu obtiens |
|---|---|
| [Autocomplétion dans ton éditeur](/fr/recipes/editor-schemas) | Les noms de champs et les valeurs permises pendant que tu tapes, depuis les schémas JSON |
| [Vérifier un dépôt dans GitHub Actions](/fr/recipes/ci-github-actions) | `alta lint` à chaque push et chaque pull request |
| [Vérifier un fichier depuis un script Node](/fr/recipes/validate-from-node) | `validate` du SDK dans ton propre outil |
| [Générer vingt quêtes depuis un tableau](/fr/recipes/generate-quests) | Une quête par ligne, vérifiée avant d'être enregistrée |
| [Traduire un pack](/fr/recipes/translate-pack) | Le français à côté de l'anglais, et les textes oubliés |
| [Faire écrire un pack par un agent](/fr/recipes/agent-writes-pack) | Le MCP auteur dans Claude Code ou tout client MCP |

## Quêtes

| Recette | Ce que tu obtiens |
|---|---|
| [Une quête quotidienne qui se remet à zéro à 4 h](/fr/recipes/daily-at-4am) | Une quête qui revient chaque matin |
| [Une étape différente sur chaque système](/fr/recipes/step-per-system) | Un `run` par système, ou une étape pour un seul système |

## Charts

| Recette | Ce que tu obtiens |
|---|---|
| [Calculer l'empreinte d'un chart](/fr/recipes/chart-digest) | Le `source.sha256` qu'un dépôt recalcule |
| [Épingler un commit et remplir source](/fr/recipes/pin-commit) | Le bloc `source` d'un chart de la communauté, depuis git |

Quelque chose ne marche pas ? Vois [Dépannage](/fr/troubleshooting).
