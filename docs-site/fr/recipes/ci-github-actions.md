---
title: "Vérifier un dépôt dans GitHub Actions"
type: guide
description: "Lancer alta lint à chaque push et chaque pull request, et garder le rapport quand ça échoue."
---

# Vérifier un dépôt dans GitHub Actions

Tu gardes tes packs dans un dépôt git et tu veux vérifier chaque push et chaque pull request, pour qu'un fichier cassé n'arrive jamais sur la branche principale.

## Solution

Ajoute ce workflow à ton dépôt sous `.github/workflows/alta-check.yml` :

<!-- example: examples/recipes/github/alta-check.yml -->
```yaml [.github/workflows/alta-check.yml]
(tiré de l'exemple)
```

Pousse-le. Chaque exécution montre le même rapport que `alta lint` sur ta machine, et le job échoue à la première erreur.

## Comment ça marche

Le job installe `alta` comme [Installer la CLI](/fr/start/install), puis lance `alta lint .`, qui trouve chaque fichier de contenu du dépôt (un dossier de chart, un `.json` avec un champ `schema`, ou un dossier qu'une app reconnaît). `alta lint` sort avec 1 quand un fichier a un problème, ce qui fait échouer le job. Dans ce cas, une deuxième exécution écrit le même rapport en JSON (`alta.check/1`) et le garde comme artefact, à télécharger depuis la page de l'exécution.

## Variantes

- **Les avertissements échouent aussi.** Utilise `alta lint . --strict`.
- **Un seul dossier.** Remplace `.` par le dossier, par exemple `alta lint charts/`.
- **Une autre CI.** Les trois commandes de l'étape « Install alta » et `alta lint .` marchent dans toute CI qui a Node 20 et git.

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingle un commit, liste-le dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta lint', text: 'Chaque option de la commande.', link: '/fr/reference/cli/lint', kind: 'reference' },
  { title: 'Erreurs', text: 'Chaque problème de alta lint, avec sa correction.', link: '/fr/reference/errors', kind: 'reference' },
]" />
