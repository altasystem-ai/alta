---
title: "Épingler un commit et remplir source"
type: guide
description: "Obtenir l'adresse, le commit et l'empreinte d'un chart de la communauté depuis son dépôt git, sans rien envoyer."
---

# Épingler un commit et remplir source

Ton chart vit dans un dépôt git public, et son bloc `source` doit nommer le commit exact que le store installe.

## Solution

Commite et pousse le dossier du chart, puis lance `alta publish` dessus :

```sh [Terminal]
git add my-chart && git commit -m "my-chart 0.2.0" && git push
alta publish my-chart
```

`alta publish` affiche un bloc `source`. Colle-le dans `chart.json`, commite et pousse à nouveau. Un bloc complet ressemble à ceci :

<!-- example: examples/chart-community/reading-log/chart.json#/source -->
```json [chart.json]
(tiré de l'exemple)
```

## Comment ça marche

`alta publish` est un essai à blanc : il n'envoie rien, et ne lance que des commandes git qui lisent. Il vérifie le dossier avec `alta lint`, puis que le dépôt n'a aucun changement non commité et que le commit courant est sur une branche distante, telle que git l'a vue au dernier fetch. Il affiche l'adresse https du dépôt distant, le commit complet de 40 caractères, l'étiquette quand le commit en a une (`ref`), et le tree digest des fichiers du dossier à ce commit. Épingler le commit veut dire que le store installe exactement ce que tu as vérifié, même si la branche bouge ensuite.

Quand il manque quelque chose, il dit quoi, et sort avec 1 :

```text [Sortie]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

## Variantes

- **Une étiquette.** Étiquette le commit (`git tag v0.2.0 && git push --tags`) avant `alta publish` : le bloc reçoit `"ref": "v0.2.0"`.
- **Un dossier dans un plus grand dépôt.** Lance-le sur le dossier : l'empreinte ne couvre que ce dossier, et la sortie le nomme.
- **Pour un script.** `alta publish my-chart --json` affiche le rapport en JSON (`alta.publish/1`).

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingle un commit et liste-le dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta package', text: 'Chaque option de la commande.', link: '/fr/reference/cli/package', kind: 'reference' },
]" />
