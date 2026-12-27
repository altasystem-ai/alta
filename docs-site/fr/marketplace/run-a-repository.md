---
title: Tenir un dépôt de charts
type: guide
description: "Héberger des charts pour une équipe ou une communauté : les dossiers d'un dépôt de charts, les statuts de relecture, et alta repo index, qui construit l'index."
---

# Tenir un dépôt de charts

À la fin de cette page, l'index d'un dépôt de charts est construit et signé, prêt à être servi en https. Un dépôt de charts est un dépôt git avec une organisation connue : à partir de lui, `alta repo index` construit `index.json` et l'archive de chaque chart, et chacun ajoute l'adresse avec `alta repo add`.

Cette page construit l'index du dépôt de charts d'exemple. Le store est construit de la même façon : [le registre communautaire](https://github.com/altasystem-ai/registry) est un dépôt de charts en service à lire, avec ses vérifications et ses règles.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="10 minutes">

- La commande `alta` : [installer la CLI](/fr/start/install).
- Une copie de [`examples/charts-repo`](https://github.com/altasystem-ai/alta/tree/main/examples/charts-repo), ou un autre dépôt avec les mêmes dossiers.
- Un endroit pour servir des fichiers statiques en https.

</Prereqs>

<Steps>

<Step title="Connaître l'organisation" id="layout">

| Chemin | Contient |
|---|---|
| `repo.json` | Le dépôt : son id, son titre, l'adresse de son `index.json`, son niveau, où signaler un chart |
| `charts/<id>/` | Un chart gardé dans le dépôt lui-même |
| `sources/<id>.json` | Un pointeur vers un chart gardé dans le dépôt de son auteur : adresse, commit complet, empreinte |
| `publishers/<id>.json` | Qui publie : nom, adresse, niveau, identifiant chez l'hébergeur |
| `moderation.json` | Le statut de relecture de chaque version, et les retraits |
| `index.json`, `index.json.sig` | Construits à partir de ce qui précède par la tâche propre au dépôt, jamais modifiés à la main |

<!-- example: examples/charts-repo/repo.json -->
```json [repo.json]
(drawn from the example)
```

</Step>

<Step title="Fixer les statuts de relecture" id="moderation">

Chaque version est `pending` tant que `moderation.json` ne lui donne pas de statut : rien n'est installable avant une relecture. Ici deux charts sont passés ; le troisième chart de l'exemple, `tea-timer`, n'a pas d'entrée et reste en attente.

<!-- example: examples/charts-repo/moderation.json -->
```json [moderation.json]
(drawn from the example)
```

Les statuts et ce qu'ils permettent : [Comment les charts sont relus](/fr/marketplace/review#the-statuses).

</Step>

<Step title="Construire l'index" id="index">

Le chart d'un pointeur est lu dans `--checkouts <dossier>/<id>/` : son contenu au commit pointé, que la tâche du dépôt clone d'abord (l'exemple les garde dans `checkouts/` pour se construire hors ligne). Son empreinte doit être celle du pointeur. `--commit` est le commit du dépôt, pour les charts gardés dedans. `--archives` écrit l'archive de chaque chart à côté de l'index, avec l'adresse depuis laquelle les machines la téléchargeront.

```sh [Terminal]
alta repo index . --checkouts checkouts --commit 3333333333333333333333333333333333333333 --archives https://charts.example.org/archives --out public/index.json
```

<!-- example: docs-site/.generated/marketplace/repo-index.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la première ligne, avec le nombre de charts et d'archives écrits. La commande applique aussi les règles de `alta lint` à chaque chart. Quand un chart, un pointeur ou un fichier d'éditeur a un problème, elle liste chacun après `no index written:` et n'écrit aucun index.

Un chart de l'index, tel que les machines le lisent : chaque version avec son empreinte, son archive, sa source, ce dont elle a besoin en ligne et son statut de relecture.

<!-- example: docs-site/.generated/marketplace/index-sky-notes.json -->
```json [public/index.json : charts.sky-notes]
(drawn from the CLI)
```

Trois champs sont calculés, jamais copiés de l'auteur. `locality` est recalculée d'après ce que le chart nomme (ses services et ses besoins, au pire cas des fournisseurs qu'un besoin peut prendre), et `localityCheck: "linted"` le dit. `risk` est calculé d'après ce que le chart demande. `audit` vient de `moderation.json`. Les anciennes versions se gardent avec `--previous <ancien index.json>`.

Un dossier de `charts/`, ou une copie de travail, peut contenir un Agent Plugin seul : un `plugin.json` et pas de `chart.json`. L'index le liste comme un chart, marqué `plugin`, avec ce qui en est repris et ce qui est laissé de côté. Son dossier ou son pointeur porte le nom du plugin, et son éditeur est l'auteur du plugin. Quand le plugin laisse ouverte la version d'un paquet, écrire cette version dans son pointeur : `"versions": { "npm:un-paquet": "1.2.3" }`. À partir de sa deuxième version, le pointeur dit aussi ce qui a changé, dans `changes`.

</Step>

<Step title="Signer et servir" id="serve">

Signer l'index avec la clé privée Ed25519 du dépôt. La clé reste dans un fichier lisible par son seul propriétaire (`chmod 600`), hors du dépôt ; `alta` la lit dans ce fichier et ne l'affiche jamais. La créer une fois avec OpenSSL 3 ou plus récent (le LibreSSL livré avec macOS n'a pas Ed25519 : prendre le `openssl` de Homebrew) : `mkdir -p -m 700 ~/keys`, puis `openssl genpkey -algorithm ed25519 -out ~/keys/charts.key`, et sa moitié publique avec `openssl pkey -in ~/keys/charts.key -pubout -out repo-key.pub`.

```sh [Terminal]
alta repo sign public/index.json --key ~/keys/charts.key
```

<!-- example: docs-site/.generated/marketplace/repo-sign.txt -->
```text [Sortie]
(drawn from the CLI)
```

À regarder : la ligne `key:`, l'identifiant de la clé qui a signé.

Servir `public/` en https : `index.json`, `index.json.sig` à côté, et `archives/`. Publier `repo-key.pub` à côté de l'index et sur la page du dépôt : les gens la donnent à `alta repo add --key`, et leurs machines refusent tout index qu'elle n'a pas signé.

Construire et signer seulement depuis la branche par défaut, dans une tâche qu'aucune pull request ne peut déclencher, pour qu'une pull request ne puisse jamais changer ce que les machines téléchargent. Le format : [la spécification de l'index](/reference/advanced/specs/alta-index-0.1#_6-signature).

</Step>

</Steps>

## Les règles que l'index doit suivre

- Chaque adresse est en `https://`, sans nom d'utilisateur ni mot de passe ; `repo.report` aussi.
- Une version après la première d'un chart dit ce qui a changé (`changes`).
- Un dépôt communautaire ne liste que des charts gratuits.
- Le niveau d'un éditeur n'est `official` que dans un dépôt officiel.

Le format complet : [la spécification de l'index](/reference/advanced/specs/alta-index-0.1).

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Les vérifications à lancer sur chaque pull request.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Ajouter un dépôt', text: 'Ce qu’une personne fait de l’adresse du dépôt.', link: '/fr/marketplace/add-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Chaque option de alta repo index.', link: '/fr/reference/cli/repo', kind: 'reference' },
]" />
