---
title: Ajouter un dépôt
type: guide
description: "Faire lire à une machine un dépôt de charts de plus : l'ajouter avec sa clé, récupérer son index, lister les dépôts utilisés, en retirer un sans rien perdre."
---

# Ajouter un dépôt

À la fin de cette page, la machine lit les charts d'un dépôt de charts de plus, et les dépôts qu'elle utilise se listent, se rafraîchissent et se retirent. Le store ne demande rien de tout cela : `alta` le connaît dès le départ sous le nom de dépôt `alta`.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="3 minutes">

- La commande `alta`, sur Node 20 ou plus récent : [installer la CLI](/fr/start/install).
- L'adresse du `index.json` du dépôt, donnée par ceux qui le tiennent : en `https://`, sans nom d'utilisateur ni mot de passe. Ici `https://charts.example.org/index.json`, une adresse d'exemple.
- La clé publique du dépôt, un fichier que ceux qui le tiennent publient. Ici elle est enregistrée sous le nom `community.pub`.

</Prereqs>

<Steps>

<Step title="L'ajouter" id="add">

Choisir le nom : minuscules, chiffres et tirets, de 2 à 32 caractères, en commençant par une lettre. `--key` nomme le fichier de la clé publique : chaque index de ce dépôt est vérifié avec elle.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/repo-add.txt -->
```text [Sortie]
(drawn from the CLI)
```

L'ajout écrit une entrée dans la liste des dépôts de cette machine et ne télécharge rien.

</Step>

<Step title="Voir ce que cette machine utilise" id="list">

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-before.txt -->
```text [Sortie]
(drawn from the CLI)
```

Deux dépôts : `alta`, le store, que chaque machine connaît dès le départ, et `community`, celui qui vient d'être ajouté. Les deux disent `never updated` : aucun index n'a encore été récupéré.

</Step>

<Step title="Récupérer les index" id="update">

`alta repo update` récupère l'index du dépôt nommé. Sans nom, la commande récupère l'index de chaque dépôt, store compris.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/repo-update.txt -->
```text [Sortie]
(drawn from the CLI)
```

`signature verified` veut dire que l'index est bien celui que le dépôt a signé avec sa clé. La liste montre maintenant le nombre de charts et la date :

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-after.txt -->
```text [Sortie]
(drawn from the CLI)
```

Une mise à jour n'envoie rien sur la personne ni sur la machine : une requête par index, avec `alta-cli/<version>` pour seul en-tête qui identifie. L'index n'est redemandé que s'il a changé.

</Step>

<Step title="Le retirer" id="remove">

Le retrait oublie l'adresse et déplace l'index en cache dans l'archive. Rien n'est supprimé, et les charts déjà récupérés depuis ce dépôt restent où ils sont.

```sh [Terminal]
alta repo remove community
```

<!-- example: docs-site/.generated/marketplace/repo-remove.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

</Steps>

## Le store, retiré puis remis

Le store se retire comme n'importe quel dépôt : `alta repo remove alta`. Pour le remettre, enregistrer le fichier `index-key.pub` qui se trouve à la racine du [registre communautaire](https://github.com/altasystem-ai/registry), puis lancer `alta repo add alta https://registry.altasystem.ai/index.json --key index-key.pub`.

## Un dépôt sans signature

`alta repo update` refuse deux cas : un index sans signature à côté, et un index signé venu d'un dépôt ajouté sans `--key`, parce que rien ne peut vérifier cette signature.

Pour un dépôt tenu par soi-même, `--insecure-unsigned` sur `alta repo add` accepte quand même son index, et chaque usage affiche un avertissement. Ne jamais s'en servir pour une adresse reçue de quelqu'un.

## Si quelque chose échoue

| Message | Cause | Correction |
|---|---|---|
| `a repository named community is already there` | Le nom est déjà pris sur cette machine. | `alta repo remove community` d'abord, ou choisir un autre nom. |
| `the address must be an https address` | L'adresse est en `http://` ou n'est pas une adresse. | Utiliser l'adresse `https://` du `index.json`. |
| `the address must not carry a user name or a password` | L'adresse contient des identifiants. | Demander une adresse que chacun peut lire. |
| `not updated: … (the previous index is kept)` | L'index n'a pas pu être récupéré ou vérifié ; la phrase dit pourquoi. | Corriger la cause, puis relancer `alta repo update`. Les recherches continuent avec l'index précédent. |

## Où les choses sont gardées

| Quoi | Où |
|---|---|
| Les dépôts de cette machine | `~/.config/alta/repos.json`, lisible par son seul propriétaire. Le fichier existe dès qu'un dépôt est ajouté ou retiré. |
| Leurs index, tels que récupérés la dernière fois | `~/.cache/alta/repos/<nom>/` |
| Les charts récupérés | `~/.local/share/alta/charts/<nom>/<chart>/` |
| L'index en cache d'un dépôt retiré | `~/.local/share/archive/<date>/` |

<NextSteps :items="[
  { title: 'Trouver et installer un chart', text: 'Chercher dans les index, récupérer un chart, lire son plan.', link: '/fr/marketplace/find-and-install', kind: 'tutorial' },
  { title: 'Tenir un dépôt de charts', text: 'Servir un index pour une équipe ou une communauté.', link: '/fr/marketplace/run-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Chaque sous-commande et chaque option.', link: '/fr/reference/cli/repo', kind: 'reference' },
]" />
