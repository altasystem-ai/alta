---
title: "Calculer l'empreinte d'un chart"
type: guide
description: "Obtenir le sha256 qui prouve que le store installe exactement les fichiers que tu as écrits."
---

# Calculer l'empreinte d'un chart

Ton chart a besoin de `source.sha256`, l'empreinte de son dossier, et tu veux la valeur exacte que le store calculera.

## Solution

Lance `alta package` sur le dossier du chart. Pour le [chart de données d'exemple](https://world.altasystem.ai/docs/fr/guides/quest-pack) enregistré sous `my-chart/` :

```sh [Terminal]
alta package my-chart
```

```text [Sortie]
packaged 2 files into …/my-chart.alta.tar (4608 bytes)
  archive sha256: cdb3bb4f53667b894e8f3003ad27a6831b62398a1c118f1113bf8697f2feb52e
  tree digest (the source.sha256 of a chart): e8e0077522bddce6c1a76fb68fecf15c8a7654fd669c2627855ff7f0a73771a3
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "e8e0077522bddce6c1a76fb68fecf15c8a7654fd669c2627855ff7f0a73771a3"
    }
```

Copie le **tree digest** dans `source.sha256`.

## Comment ça marche

`alta package` vérifie d'abord le dossier et s'arrête sur un problème. Puis il calcule deux valeurs. Le **tree digest** couvre le chemin et les octets de chaque fichier, dans un ordre fixe : il change quand un fichier change et ne dépend jamais des dates, des droits ou de la machine. C'est la valeur que le store recalcule après avoir cloné ton dépôt, et un chart dont les fichiers diffèrent est refusé. L'**archive sha256** est l'empreinte du fichier `.alta.tar` écrit à côté du dossier, pour quand tu partages l'archive elle-même.

## Variantes

- **Pour un script.** `alta package my-chart --json` affiche les mêmes valeurs en JSON.
- **Ailleurs.** `--out dist/my-chart.alta.tar` écrit l'archive où tu veux.
- **Tout le bloc source.** L'empreinte du dossier tel que commité, avec l'adresse et le commit, vient de `alta publish` : vois [Épingler un commit et remplir source](/fr/recipes/pin-commit).

<NextSteps :items="[
  { title: 'Épingler un commit et remplir source', text: 'Le bloc source, depuis git.', link: '/fr/recipes/pin-commit', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingle un commit et liste-le dans un dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'alta package', text: 'Chaque option de la commande.', link: '/fr/reference/cli/package', kind: 'reference' },
]" />
