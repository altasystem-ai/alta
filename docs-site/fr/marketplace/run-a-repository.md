---
title: Tenir un dépôt de charts
type: guide
description: "Héberge une liste de charts pour ton équipe ou ta communauté : les dossiers d'un dépôt de charts, les statuts de relecture, et alta repo index, qui construit l'index et les archives que les machines téléchargent."
---

# Tenir un dépôt de charts

Un dépôt de charts est un dépôt git avec une organisation connue. À partir de lui, `alta repo index` construit `index.json` et l'archive de chaque chart ; tu sers les deux en https, et n'importe qui peut ajouter ton dépôt avec `alta repo add`. Ici tu construis l'index du dépôt d'exemple livré avec Alta OS.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="10 minutes">

- La commande `alta` : [installe la CLI](/fr/start/install).
- Une copie de [`examples/charts-repo`](https://github.com/altasystem-ai/alta/tree/main/examples/charts-repo), ou ton propre dépôt avec les mêmes dossiers.
- Un endroit pour servir des fichiers statiques en https.

</Prereqs>

<Steps>

<Step title="Connais l'organisation" id="layout">

| Chemin | Contient |
|---|---|
| `repo.json` | le dépôt : son id, son titre, l'adresse de son `index.json`, son niveau, où signaler un chart |
| `charts/<id>/` | un chart gardé dans le dépôt lui-même |
| `sources/<id>.json` | un pointeur vers un chart gardé dans le dépôt de son auteur : adresse, commit complet, empreinte |
| `publishers/<id>.json` | qui publie : nom, adresse, niveau, identifiant chez l'hébergeur |
| `moderation.json` | le statut de relecture de chaque version, et les retraits |
| `index.json`, `index.json.sig` | construits à partir de ce qui précède par la tâche propre à ton dépôt, jamais modifiés à la main |

<!-- example: examples/charts-repo/repo.json -->
```json [repo.json]
(drawn from the example)
```

</Step>

<Step title="Fixe les statuts de relecture" id="moderation">

Chaque version est `pending` tant que `moderation.json` ne lui donne pas de statut : rien n'est installable avant une relecture. Ici deux charts sont passés et `tea-timer` est encore en attente.

<!-- example: examples/charts-repo/moderation.json -->
```json [moderation.json]
(drawn from the example)
```

Les statuts et ce qu'ils permettent : [Comment les charts sont relus](/fr/marketplace/review#the-statuses).

</Step>

<Step title="Construis l'index" id="index">

Le chart d'un pointeur est lu dans `--checkouts <dossier>/<id>/` : son contenu au commit pointé, que ta tâche clone d'abord (l'exemple les garde dans `checkouts/` pour se construire hors ligne). Son empreinte doit être celle du pointeur. `--commit` est le commit de ton dépôt, pour les charts gardés dedans. `--archives` écrit l'archive de chaque chart à côté de l'index, avec l'adresse depuis laquelle les machines la téléchargeront.

```sh [Terminal]
alta repo index . --checkouts checkouts --commit 3333333333333333333333333333333333333333 --archives https://charts.example.org/archives --out public/index.json
```

<!-- example: docs-site/.generated/marketplace/repo-index.txt -->
```text [Sortie]
(drawn from the CLI)
```

Un chart de l'index, tel que les machines le lisent : chaque version avec son empreinte, son archive, sa source, ce dont elle a besoin en ligne et son statut de relecture.

<!-- example: docs-site/.generated/marketplace/index-sky-notes.json -->
```json [public/index.json : charts.sky-notes]
(drawn from the CLI)
```

`locality` et les services sont copiés de chaque chart, et `localityCheck: "declared"` le dit. Garde les anciennes versions avec `--previous <ancien index.json>`.

</Step>

<Step title="Signe et sers" id="serve">

Signe l'index avec la clé privée Ed25519 du dépôt. La clé reste dans un fichier que toi seul peux lire (`chmod 600`), hors du dépôt ; `alta` la lit dans ce fichier et ne l'affiche jamais. Crée-la une fois avec OpenSSL 3 ou plus récent (le LibreSSL livré avec macOS n'a pas Ed25519 : prends le `openssl` de Homebrew) : `mkdir -p -m 700 ~/keys`, puis `openssl genpkey -algorithm ed25519 -out ~/keys/charts.key`, et sa moitié publique avec `openssl pkey -in ~/keys/charts.key -pubout -out repo-key.pub`.

```sh [Terminal]
alta repo sign public/index.json --key ~/keys/charts.key
```

<!-- example: docs-site/.generated/marketplace/repo-sign.txt -->
```text [Output]
(drawn from the CLI)
```

Sers `public/` en https : `index.json`, `index.json.sig` à côté, et `archives/`. Publie `repo-key.pub` à côté de l'index et sur la page de ton dépôt : les gens la donnent à `alta repo add --key`, et leurs machines refusent tout index qu'elle n'a pas signé. Construis et signe seulement depuis ta branche par défaut, dans une tâche qu'aucune pull request ne peut déclencher, pour qu'une pull request ne puisse jamais changer ce que les machines téléchargent. Le format : [la spécification de l'index](/reference/advanced/specs/alta-index-0.1#_6-signature).

</Step>

</Steps>

## Les règles que ton index doit suivre

- Chaque adresse est en `https://`, sans nom d'utilisateur ni mot de passe ; `repo.report` aussi.
- Une version après la première d'un chart dit ce qui a changé (`changes`).
- Un dépôt communautaire ne liste que des charts gratuits.
- Le niveau d'un éditeur n'est `official` que dans un dépôt officiel.

Le format complet : [la spécification de l'index](/reference/advanced/specs/alta-index-0.1).

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Les vérifications à lancer sur chaque pull request.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Ajouter un dépôt', text: 'Ce qu’une personne fait de ton adresse.', link: '/fr/marketplace/add-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Chaque option de alta repo index.', link: '/fr/reference/cli/repo', kind: 'reference' },
]" />
