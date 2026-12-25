---
title: "Publier un chart"
type: guide
description: "Lister un chart dans le store : l'épingler sur un commit et son empreinte avec alta publish, puis ouvrir une pull request sur le registre communautaire."
---

# Publier un chart

À la fin de cette page, une pull request sur le registre communautaire liste le chart dans le store, où chacun le trouve avec `alta search`. Le chart reste dans le dépôt git de son auteur : `alta publish` affiche les deux blocs qui l'épinglent sur un commit et son empreinte. La commande n'envoie rien.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="10 minutes">

- Un chart qui passe `alta lint` : ici `morning-brief`, celui du [Démarrage rapide](/fr/start/quickstart).
- Un dépôt git avec un remote en `https://`, lisible sans mot de passe.
- Un compte GitHub : la pull request part d'un fork du [registre communautaire](https://github.com/altasystem-ai/registry).
- Dans `chart.json` : `"privacy": "shareable"` ([Partager un agent](/fr/charts/guides/share)), une `locality` et chaque service en ligne auquel le chart parle ([Déclarer les services en ligne](/fr/charts/guides/declare-services)).
- Dans `chart.json` aussi : `"publisher": { "id": "<id d'éditeur>", "name": "…" }`, l'identifiant d'éditeur pris dans le registre communautaire (minuscules, chiffres et tirets).
- Un chart gratuit : les charts payants ne sont pas ouverts dans le store.

</Prereqs>

<Steps>

<Step title="Commiter et pousser" id="push">

`alta publish` ne fait que lire le dépôt : la commande ne commite, ne pousse et ne récupère jamais rien. Commiter le dossier du chart et le pousser d'abord, pour que le commit épinglé soit un commit que n'importe qui peut cloner.

```sh [Terminal]
git add morning-brief
git commit -m "Morning brief"
git push
```

</Step>

<Step title="Récupérer la source et le pointeur" id="publish">

`alta publish` vérifie le dossier avec les règles de `alta lint`, vérifie qu'il est commité et poussé, et calcule l'empreinte du dossier à ce commit.

```sh [Terminal]
alta publish morning-brief
```

<!-- example: docs-site/.generated/marketplace/publish.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la première ligne, et `(pushed)` après le commit. La commande est un essai à blanc, et le commit est de ceux qu'un clone atteint. Deux blocs suivent : `source` va dans le chart, le pointeur va au registre communautaire.

</Step>

<Step title="Mettre la source dans le chart" id="source">

Copier le bloc `source` dans `chart.json`, à côté de `"origin": "community"`, à la place des valeurs provisoires écrites par le modèle. Il dit d'où vient le chart : `git` est une adresse `https://` sans nom d'utilisateur ni mot de passe, `commit` le commit complet de 40 caractères (jamais une branche, ni un tag seul), `sha256` l'empreinte. Ne jamais écrire `verified` : un chart de la communauté qui se dit vérifié est refusé.

<!-- example: docs-site/.generated/marketplace/source.json -->
```json [morning-brief/chart.json : source]
(drawn from the CLI)
```

Vérifier le chart à nouveau : l'avertissement sur les valeurs provisoires a disparu.

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/marketplace/lint-sourced.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la dernière ligne, `0 errors, 0 warnings`. Le registre communautaire refuse un chart qui porte un avertissement. Commiter et pousser aussi ce changement.

</Step>

<Step title="Ouvrir une pull request sur le registre communautaire" id="pointer">

Le store liste un chart gardé dans le dépôt de son auteur par un pointeur : un fichier, `sources/<id du chart>.json`, qui contient un commit et l'empreinte du dossier du chart à ce commit.

Le commit poussé à l'étape 3 est celui à pointer : il contient le vrai bloc `source`. Relancer `alta publish morning-brief` et prendre le pointeur affiché cette fois, avec son nouveau commit et sa nouvelle empreinte. Le bloc `source` de `chart.json` reste tel quel, un commit en arrière.

<!-- example: docs-site/.generated/marketplace/pointer.json -->
```json [sources/morning-brief.json]
(drawn from the CLI)
```

Dans un fork du registre communautaire, ajouter :

| Fichier | Ce qu'il contient |
|---|---|
| `sources/morning-brief.json` | Le pointeur. Le nom du fichier est l'`id` du chart. |
| `publishers/<id d'éditeur>.json` | La première fois seulement : l'`id` que le chart nomme dans `publisher`, un `name`, `"tier": "community"` et `github`, l'identifiant GitHub qui ouvre la pull request. |

Ouvrir ensuite la pull request : son modèle demande la sortie de `alta lint --strict` et celle de `alta publish`. Un petit chart peut aussi vivre dans le registre communautaire lui-même, dans `charts/<id du chart>/`, sans pointeur.

</Step>

</Steps>

## Ce qui est vérifié dans la pull request

Les vérifications tournent sur chaque pull request, sans aucun secret. Les quatre premières refusent la pull request ; la dernière donne un statut à la version.

| Vérification | Refuse quand |
|---|---|
| Ce qui peut changer | La pull request touche le chart ou le fichier d'un autre éditeur, l'index ou les fichiers propres au registre ; une version publiée change sans nouvelle `version` ; l'`id` est réservé ou a déjà servi |
| Lint | `alta lint --strict` signale une erreur ou un avertissement |
| Empreinte | Le dossier au `commit` n'a pas l'empreinte du pointeur |
| Types de fichiers | Un fichier n'est ni du texte (`.md`, `.txt`, `.json`, `LICENSE`, `NOTICE`, `COPYING`) ni une image (`.png`, `.webp`, `.jpg`, `.jpeg`), ou il est exécutable, un lien, une archive ou caché |
| Audit du texte | Jamais : il lit chaque fichier texte et donne `pass`, `warn` ou `review` |

Les identifiants réservés commencent par `alta-`, `core-`, `openclaw-`, `claude-` ou `official-`. Avec `review`, un modérateur lit les fichiers avant de fusionner, et la version reste `pending` (listée, pas installable) tant que le modérateur n'a pas inscrit sa décision. [Comment les charts sont relus](/fr/marketplace/review) dit ce que veut dire chaque statut.

Un modérateur fusionne. L'index du store est alors reconstruit et signé. Une version dont le statut est `pass`, `warn` ou `review` devient installable au prochain `alta repo update` de chaque machine. Le guide du registre, [PUBLISHING.md](https://github.com/altasystem-ai/registry/blob/main/PUBLISHING.md) (en anglais), donne le fichier d'éditeur en entier, les formulations qui déclenchent un `review`, et le formulaire « Submit a chart » pour envoyer un chart sans pull request.

## Une nouvelle version

Changer le chart, monter sa `version`, écrire ce qui a changé dans `changes`, commiter, pousser, et relancer `alta publish` : un nouveau commit, c'est une nouvelle empreinte, donc un nouveau pointeur et une nouvelle pull request. Une version publiée ne change jamais. Une nouvelle version qui demande plus (un nouveau service, une nouvelle connexion, plus de permissions) redemande l'accord du propriétaire avant de s'installer.

Pour déprécier, renommer ou retirer un chart, ouvrir dans le registre communautaire une issue ou une pull request qui le dit : un modérateur l'inscrit, et rien n'est supprimé de l'index.

## Pièges

| À faire | À éviter |
|---|---|
| Le commit complet, 40 caractères | Une branche ou un tag : ils bougent |
| Une adresse `https://` que n'importe qui peut cloner | Une adresse avec un nom d'utilisateur, un mot de passe ou un jeton : refusée |
| Le pointeur affiché après la dernière poussée | Le pointeur d'un commit plus ancien : son chart porte encore la `source` provisoire |
| Les mêmes règles que tout chart : liste fermée, une preuve par partie, `support`, `locality` | Attendre d'un chart de la communauté qu'il fasse plus : il ne lance jamais de code, et n'apporte jamais de scripts |
| Dire dans le résumé ce que fait le chart | Le dire vérifié : refusé |

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Les vérifications, les statuts, et qui les fixe.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Vérifier un dépôt dans GitHub Actions', text: 'alta lint à chaque pull request.', link: '/fr/recipes/ci-github-actions', kind: 'guide' },
  { title: 'alta publish', text: 'Chaque option de la commande.', link: '/fr/reference/cli/publish', kind: 'reference' },
]" />
