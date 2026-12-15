---
title: "Vérifier un dépôt dans GitHub Actions"
type: guide
description: "Lancer alta lint à chaque push et chaque pull request, et garder le rapport quand la vérification échoue."
---

# Vérifier un dépôt dans GitHub Actions

À la fin de cette recette, chaque push et chaque pull request du dépôt git qui contient les charts est vérifié avec `alta lint` : un fichier cassé se voit avant d'arriver sur la branche principale.

## Solution

Ajouter ce workflow au dépôt sous `.github/workflows/alta-check.yml` :

<!-- example: examples/recipes/github/alta-check.yml -->
```yaml [.github/workflows/alta-check.yml]
(tiré de l'exemple)
```

Le pousser. Chaque exécution montre le même rapport qu'`alta lint` sur la machine de l'auteur, et le job échoue quand un fichier a une erreur.

## Comment ça marche

Le job installe `alta` comme dans [Installer la CLI](/fr/start/install), puis lance `alta lint .`, qui trouve chaque fichier de contenu du dépôt : un dossier de chart, un `.json` avec un champ `schema`, ou un dossier qu'une app reconnaît.

`alta lint` sort avec 1 quand un fichier a une erreur, ce qui fait échouer le job. Dans ce cas, une deuxième exécution écrit le même rapport en JSON (`alta.check/1`) et le garde comme artefact, à télécharger depuis la page de l'exécution.

## Variantes

- **Les avertissements échouent aussi.** Utiliser `alta lint . --strict`.
- **Un seul dossier.** Remplacer `.` par le dossier, par exemple `alta lint charts/`.
- **Une version fixe de la commande.** `npm install --global @altasystem/cli@0.11.0` installe cette version à chaque exécution, quoi qu'il soit publié ensuite.
- **Une autre CI.** La commande de l'étape « Install alta » et `alta lint .` marchent dans toute CI qui a Node 20 ou plus récent.

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingler un commit, lister le chart dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta lint', text: 'Chaque option de la commande.', link: '/fr/reference/cli/lint', kind: 'reference' },
  { title: 'Erreurs', text: 'Chaque problème signalé par alta lint, avec sa correction.', link: '/fr/reference/errors', kind: 'reference' },
]" />
