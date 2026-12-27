---
title: Trouver et installer un chart
type: tutorial
description: "Récupérer l'index d'un dépôt de charts, y chercher hors ligne, récupérer un chart avec son empreinte vérifiée, et lire son plan avant tout changement."
---

# Trouver et installer un chart

À la fin de cette page, un chart venu d'un dépôt de charts est sur la machine, son empreinte vérifiée, et son plan d'installation a été lu. Rien n'est installé tant que la dernière commande n'est pas relancée avec `--yes`.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="5 minutes">

- La commande `alta`, sur Node 20 ou plus récent : [installer la CLI](/fr/start/install).
- Pour la dernière étape, Alta OS qui tourne sur la machine : `alta install` passe par son serveur ([Installer un chart sur un Mac](/fr/start/first-install)).

</Prereqs>

## Avec le store, commencer à l'étape 2

Les étapes ci-dessous utilisent un dépôt d'exemple de trois charts, `https://charts.example.org/index.json`, pour que chaque lecteur voie les mêmes sorties. C'est une adresse d'exemple, pas un dépôt en service. Pour dérouler les étapes en vrai, utiliser le store : `alta` le connaît déjà sous le nom de dépôt `alta`, avec sa clé.

| Étape | Sur cette page | Avec le store |
|---|---|---|
| 1 | `alta repo add community … --key community.pub` | rien à faire |
| 2 | `alta repo update community` | `alta repo update alta` |
| 3 | `alta search notes` | la même |
| 4 | `alta pull sky-notes` | `alta pull note-keeper` |
| 5 | `alta install sky-notes` | `alta install note-keeper` |

Sans la commande `alta`, la page de la machine fait les étapes 2 et 4 pour chaque chart du store : dans Alta OS, **Équipe**, onglet **Ajouter**, puis **Mettre à jour le catalogue**. Elle montre ce qu'elle télécharge et où elle écrit avant que rien ne se passe, et n'ajoute aucun chart. Les charts apparaissent alors dans le catalogue, chacun ajouté avec son propre accord.

Un chart déjà ajouté ne demande rien de tout cela : la machine lit le store d'elle-même, peu après son démarrage puis toutes les six heures, et le chart prend sa nouvelle version. Une version qui demande plus que celle installée attend un appui sur **Mettre à jour** dans la page du chart. Après `alta rollback`, la version quittée ne revient pas d'elle-même : une plus récente s'installe, ou **Mettre à jour** la remet.

<Steps>

<Step title="Ajouter le dépôt" id="add">

Enregistrer d'abord la clé publique du dépôt. Ceux qui le tiennent la publient à côté de l'index (ici `https://charts.example.org/repo-key.pub`) ou sur la page du dépôt. La garder sous le nom `community.pub` dans le dossier d'où partent les commandes.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/add.txt -->
```text [Sortie]
(drawn from the CLI)
```

`nothing was downloaded` : la commande retient seulement le nom, l'adresse et la clé. Chaque index de ce dépôt est désormais vérifié avec cette clé.

</Step>

<Step title="Récupérer son index" id="update">

`alta repo update` télécharge l'index et la signature servie à côté, puis vérifie la signature avec la clé du dépôt. Cette commande et `alta pull` sont les deux seules qui utilisent le réseau.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/update.txt -->
```text [Sortie]
(drawn from the CLI)
```

`signature verified` veut dire que l'index est bien celui que le dépôt a signé. Avec une signature fausse, faite avec une autre clé, ou absente, l'index est refusé et celui récupéré avant est gardé.

</Step>

<Step title="Chercher" id="search">

`alta search` lit les index déjà récupérés, hors ligne. Chaque mot doit se trouver dans l'id, le titre, le résumé ou les mots-clés.

```sh [Terminal]
alta search notes
```

<!-- example: docs-site/.generated/marketplace/search.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la colonne **LOCALITY**. Elle dit à quel point le chart a besoin du réseau une fois installé : `local` marche réseau coupé, `local-first` ne s'en sert que pour des extras, `cloud` a besoin des services qu'il liste. Pour ne voir que ce qui marche hors ligne :

```sh [Terminal]
alta search --locality local
```

<!-- example: docs-site/.generated/marketplace/search-local.txt -->
```text [Sortie]
(drawn from the CLI)
```

| Filtre | Garde |
|---|---|
| `--kind agent` | un seul genre de chart |
| `--tier verified` | les charts des éditeurs de ce niveau : `official`, `verified` ou `community` |
| `--free` | les charts gratuits |
| `--fits` | les charts qui supportent cette machine |
| `--repo community` | un seul dépôt |

Ajouter `--json` pour un script : la sortie donne aussi le niveau de l'éditeur et pourquoi une version n'est pas installable. Voir [Localité et services en ligne](/fr/charts/concepts/locality).

</Step>

<Step title="Récupérer le chart" id="pull">

`alta pull` télécharge l'archive du chart, vérifie son sha256 et l'empreinte de ses fichiers d'après l'index, applique les vérifications de `alta lint`, et garde le dossier pour `alta install`.

```sh [Terminal]
alta pull sky-notes
```

<!-- example: docs-site/.generated/marketplace/pull.txt -->
```text [Sortie]
(drawn from the CLI)
```

La deuxième ligne est la preuve que les fichiers sont ceux qui ont été relus : les empreintes sont celles de l'index. Si une vérification échoue, rien n'est gardé. Pour lire un chart récupéré avant de l'installer, lancer `alta chart inspect sky-notes` : la commande affiche l'éditeur, la licence, le niveau de risque et ce que chaque agent peut faire.

Une version dont la relecture n'est pas finie ne peut pas être récupérée. Récupérer `tea-timer` du même dépôt affiche :

<!-- example: docs-site/.generated/marketplace/pull-pending.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Lire le plan, puis installer" id="install">

`alta install` demande le plan au serveur d'Alta OS : ce dont le chart a besoin, son niveau de risque avec les raisons, ce qui part en ligne, ses connexions, chaque partie avec la façon de l'annuler, ses preuves et ses réparations.

```sh [Terminal]
alta install sky-notes
```

<!-- example: docs-site/.generated/marketplace/install.txt -->
```text [Sortie]
(drawn from the CLI)
```

La dernière ligne dit `Nothing changed` : sans `--yes`, la commande affiche seulement le plan. Lire d'abord `risk:` et `network:`. Quand le plan est celui attendu, lancer `alta install sky-notes --yes` : chaque partie s'exécute dans l'ordre, puis ses preuves s'affichent.

</Step>

</Steps>

## Si quelque chose échoue

| Message | Cause | Correction |
|---|---|---|
| `--key: community.pub is not an Ed25519 public key` | Le fichier de clé manque, ou n'est pas la clé publique du dépôt. | Enregistrer la clé publiée par ceux qui tiennent le dépôt, puis relancer la commande. |
| `not updated: … no signature; an unsigned index is refused` | Le dépôt ne sert pas de `index.json.sig`. | Demander à ceux qui le tiennent de signer l'index. |
| `not updated: … the signature does not hold` | L'index n'a pas été signé avec la clé donnée. | Obtenir la bonne clé, retirer le dépôt et l'ajouter à nouveau. |
| `no chart <id> in the cached indexes` | L'index n'a jamais été récupéré, ou l'id est faux. | Lancer `alta repo update`, puis `alta search <id>`. |
| `<id> is in <one> and <other>: say which with --repo` | Deux dépôts listent le même id. | Ajouter `--repo <nom>`. |
| `is not installable: its review is not finished` | Le statut de relecture de la version est `pending`. | Attendre la relecture, ou récupérer une version antérieure : `alta pull <id>@<version>`. |
| `no server of this machine is running` | Alta OS ne tourne pas. | Ouvrir Alta OS, puis relancer `alta install`. |

## Ce qui a été fait

- L'index d'un dépôt de charts a été récupéré une fois, sa signature vérifiée.
- Un chart a été trouvé hors ligne, par mots et par ce dont il a besoin en ligne.
- Les fichiers téléchargés sont exactement ceux qui ont été relus, vérifiés sur la machine, et leur plan a été lu.

<NextSteps :items="[
  { title: 'Badges', text: 'Ce que disent officiel, vérifié et communauté.', link: '/fr/marketplace/badges', kind: 'concept' },
  { title: 'Ajouter un dépôt', text: 'Lister, mettre à jour et retirer les dépôts de cette machine.', link: '/fr/marketplace/add-a-repository', kind: 'guide' },
  { title: 'alta install', text: 'Chaque option, et les codes de sortie.', link: '/fr/reference/cli/install', kind: 'reference' },
]" />
