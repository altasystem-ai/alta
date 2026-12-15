---
title: "Calculer l'empreinte d'un chart"
type: guide
description: "Obtenir le sha256 qui prouve que le store installe exactement les fichiers écrits par l'auteur."
---

# Calculer l'empreinte d'un chart

À la fin de cette recette, la valeur de `source.sha256` est connue : l'empreinte du dossier du chart, la même valeur qu'un dépôt de charts recalcule à partir des fichiers. Il faut la commande `alta` ([Installer la CLI](/fr/start/install)).

## Solution

Lancer `alta package` sur le dossier du chart. Pour le chart d'agent que crée `alta chart new` :

```sh [Terminal]
alta chart new morning-brief --kind agent
alta package morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/package.txt -->
```text [Sortie]
(drawn from the CLI)
```

Copier le **tree digest** dans `source.sha256`. L'archive `morning-brief.alta.tar` est écrite dans le dossier où la commande est lancée.

Quand le dossier a un problème, `alta package` affiche ce qu'affiche `alta lint`, puis `not packaged: fix the problems first`, et sort avec 1. Aucune archive n'est écrite : corriger les problèmes, puis relancer la commande.

## Comment ça marche

`alta package` vérifie le dossier avec les règles d'`alta lint`, puis calcule deux valeurs :

- Le **tree digest** couvre le chemin et les octets de chaque fichier, dans un ordre fixe. Il change quand un fichier change et ne dépend jamais des dates, des droits ou de la machine. C'est la valeur que le store recalcule après avoir cloné le dépôt : un chart dont les fichiers diffèrent est refusé.
- L'**archive sha256** est l'empreinte du fichier `.alta.tar` lui-même, pour le cas où l'archive est partagée.

## Variantes

- **Pour un script.** `alta package morning-brief --json` affiche les mêmes valeurs en JSON (`alta.pack/1`).
- **Ailleurs.** `--out dist/morning-brief.alta.tar` écrit l'archive à l'endroit voulu.
- **Tout le bloc source.** L'empreinte du dossier tel qu'il est commité, avec l'adresse et le commit, vient de `alta publish` : voir [Épingler un commit et remplir source](/fr/recipes/pin-commit).

<NextSteps :items="[
  { title: 'Épingler un commit et remplir source', text: 'Le bloc source, depuis git.', link: '/fr/recipes/pin-commit', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit et lister le chart dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta package', text: 'Chaque option de la commande.', link: '/fr/reference/cli/package', kind: 'reference' },
]" />
