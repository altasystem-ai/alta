---
title: Trouver et installer un chart
type: tutorial
description: "Ajoute un dépôt de charts, cherche dedans hors ligne, récupère un chart avec son empreinte vérifiée, et lis son plan d'installation avant de dire oui."
---

# Trouver et installer un chart

Tu ajoutes un dépôt de charts à ta machine, tu y trouves un chart, tu le télécharges avec son empreinte vérifiée, et tu lis ce que ferait son installation. Rien n'est installé tant que tu ne relances pas l'installation avec `--yes`.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="5 minutes">

- La commande `alta` : [installe la CLI](/fr/start/install).
- L'adresse du `index.json` d'un dépôt de charts. Ici : `https://charts.example.org/index.json`, un dépôt d'exemple avec trois charts.
- Pour la dernière étape, le serveur d'Alta OS qui tourne sur ce Mac : `alta install` le trouve tout seul (ou une autre machine qui fait tourner Alta OS, son jeton dans `WORLD_TOKEN`).

</Prereqs>

<Steps>

<Step title="Ajoute le dépôt" id="add">

Enregistre d'abord la clé publique du dépôt : ceux qui le tiennent la publient à côté de l'index (ici `https://charts.example.org/repo-key.pub`) ou sur la page du dépôt. Garde-la sous le nom `community.pub` dans le dossier d'où tu lances les commandes.

`alta repo add` donne au dépôt un nom sur cette machine et retient son adresse et sa clé. Il ne télécharge rien.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/add.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Récupère son index" id="update">

`alta repo update` télécharge l'index et la signature que le dépôt sert à côté, et vérifie la signature avec la clé que tu as donnée. Cette commande et `alta pull` sont les deux seules qui utilisent le réseau.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/update.txt -->
```text [Sortie]
(drawn from the CLI)
```

Une signature fausse, faite avec une autre clé, ou absente : l'index est refusé et celui récupéré avant est gardé.

</Step>

<Step title="Cherche" id="search">

`alta search` lit les index que tu as récupérés, hors ligne. Les mots sont cherchés dans l'id, le titre, le résumé et les mots-clés.

```sh [Terminal]
alta search notes
```

<!-- example: docs-site/.generated/marketplace/search.txt -->
```text [Sortie]
(drawn from the CLI)
```

**LOCALITY** dit à quel point le chart a besoin du réseau une fois installé : `local` marche réseau coupé, `local-first` ne s'en sert que pour des extras, `cloud` a besoin des services qu'il liste. Pour ne voir que ce qui marche hors ligne :

```sh [Terminal]
alta search --locality local
```

<!-- example: docs-site/.generated/marketplace/search-local.txt -->
```text [Sortie]
(drawn from the CLI)
```

Autres filtres : `--kind agent`, `--tier verified`, `--free`, `--fits` (les charts qui supportent cette machine), `--repo community`. Ajoute `--json` pour un script : il donne aussi le niveau de l'éditeur et pourquoi une version n'est pas installable. Vois [Localité et services en ligne](/fr/charts/concepts/locality).

</Step>

<Step title="Récupère le chart" id="pull">

`alta pull` télécharge l'archive du chart, vérifie son sha256 et l'empreinte de ses fichiers d'après l'index, passe les mêmes vérifications que `alta lint`, et garde le dossier pour `alta install`. Si une vérification échoue, rien n'est gardé.

```sh [Terminal]
alta pull sky-notes
```

<!-- example: docs-site/.generated/marketplace/pull.txt -->
```text [Sortie]
(drawn from the CLI)
```

Une version dont la relecture n'est pas finie ne peut pas être récupérée. Récupérer `tea-timer` du même dépôt affiche :

<!-- example: docs-site/.generated/marketplace/pull-pending.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Lis le plan, puis installe" id="install">

`alta install` demande le plan au serveur de ta machine : les valeurs, les connexions, chaque changement avec la façon de l'annuler, et les preuves. Sans `--yes`, il ne change rien.

```sh [Terminal]
alta install sky-notes
```

<!-- example: docs-site/.generated/marketplace/install.txt -->
```text [Sortie]
(drawn from the CLI)
```

Quand le plan est celui que tu attends, relance avec `--yes`. Dans une app construite sur Alta OS, ce même plan s'affiche en étapes : la première dit ce dont le chart a besoin en ligne, et tu l'acceptes.

</Step>

</Steps>

## Ce que tu as fait

- Tu as ajouté un dépôt, et récupéré son index une fois.
- Tu as trouvé un chart hors ligne, par mots et par ce dont il a besoin en ligne.
- Tu as téléchargé exactement les fichiers qui ont été relus, vérifiés sur ta machine.

<NextSteps :items="[
  { title: 'Ajouter un dépôt', text: 'Lister, mettre à jour et retirer les dépôts de cette machine.', link: '/fr/marketplace/add-a-repository', kind: 'guide' },
  { title: 'Badges', text: 'Ce que promettent officiel, vérifié et communauté.', link: '/fr/marketplace/badges', kind: 'concept' },
  { title: 'alta install', text: 'Chaque option, et les codes de sortie.', link: '/fr/reference/cli/install', kind: 'reference' },
]" />
