---
title: "Épingler un commit et remplir source"
type: guide
description: "Obtenir l'adresse, le commit et l'empreinte d'un chart de la communauté depuis son dépôt git, sans rien envoyer."
---

# Épingler un commit et remplir source

À la fin de cette recette, le bloc `source` du chart nomme le commit exact que le store installe, avec son adresse et son empreinte, tous trois lus dans git. Il faut la commande `alta` ([Installer la CLI](/fr/start/install)) et le dossier du chart dans un dépôt git dont le dépôt distant a une adresse `https://` publique.

## Solution

Commiter et pousser le dossier du chart, puis lancer `alta publish` dessus. Ici le chart est `morning-brief`, dans le dépôt `~/my-charts` :

```sh [Terminal]
git add morning-brief && git commit -m "Morning brief" && git push
alta publish morning-brief
```

<!-- example: docs-site/.generated/marketplace/publish.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne dit `ready to publish`. Coller le bloc `source` dans `chart.json`, à côté de `"origin": "community"`, puis commiter et pousser à nouveau. Sur un commit étiqueté, le bloc contient aussi `ref` :

<!-- example: examples/chart-community/reading-log/chart.json#/source -->
```json [chart.json]
(tiré de l'exemple)
```

## Comment ça marche

`alta publish` est un essai à blanc : la commande n'envoie rien, et ne lance que des commandes git qui lisent. Elle vérifie le dossier avec les règles d'`alta lint`, puis que le dépôt n'a aucun changement non commité et que le commit courant est sur une branche distante, telle que git l'a vue au dernier fetch.

Elle affiche l'adresse https du dépôt distant, le commit complet de 40 caractères, l'étiquette quand le commit en a une (`ref`), et le tree digest des fichiers du dossier à ce commit. Épingler le commit veut dire que le store installe exactement ce qui a été vérifié, même si la branche bouge ensuite.

## Quand la commande dit not ready

La première ligne est alors `not ready (dry run: nothing sent)`, suivie d'une ligne `problem:` par problème, et la commande sort avec 1.

| Problème | Correction |
|---|---|
| ``the content does not pass `alta lint` `` | Lancer `alta lint morning-brief` et corriger ce qui est signalé. |
| `morning-brief is not in a git repository` | Lancer la commande dans le clone qui contient le dossier. |
| `the repository has uncommitted changes: commit them first` | Commiter chaque changement du dépôt, ou le mettre de côté. |
| `no commit yet` | Faire le premier commit. |
| `this commit is not on any remote branch yet (as last fetched): push it first` | `git push`. Quand le push a été fait depuis un autre clone, `git fetch`. |
| `no remote`, ou `the remote … has no https address the import can clone without credentials` | Donner au dépôt un dépôt distant avec une adresse `https://` publique. |
| `no tracked file in the folder` | `git add` sur le dossier, puis commiter. |

## Variantes

- **Une étiquette.** Étiqueter le commit (`git tag v0.2.0 && git push --tags`) avant `alta publish` : le bloc reçoit `"ref": "v0.2.0"`.
- **Un dossier dans un plus grand dépôt.** Lancer la commande sur le dossier : l'empreinte ne couvre que ce dossier, et la sortie le nomme.
- **Pour un script.** `alta publish morning-brief --json` affiche le rapport en JSON (`alta.publish/1`).

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingler un commit et lister le chart dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Calculer l\'empreinte d\'un chart', text: 'Le tree digest seul, avec alta package.', link: '/fr/recipes/chart-digest', kind: 'guide' },
  { title: 'alta publish', text: 'Chaque option de la commande.', link: '/fr/reference/cli/publish', kind: 'reference' },
]" />
