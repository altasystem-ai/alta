---
title: Ajouter un dépôt
type: guide
description: "Choisis d'où ta machine installe des charts : ajoute un dépôt de charts, récupère son index, liste ce que tu as, et retire-en un sans rien perdre."
---

# Ajouter un dépôt

Ta machine installe des charts depuis ses propres dossiers et depuis les dépôts que tu ajoutes. Tu en ajoutes un par un nom et une adresse, tu récupères son index quand tu veux, et tu le retires quand tu ne lui fais plus confiance. Un dépôt que tu n'as pas ajouté n'est jamais contacté.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="3 minutes">

- La commande `alta` : [installe la CLI](/fr/start/install).
- L'adresse du `index.json` du dépôt, donnée par ceux qui le tiennent. Elle doit être en `https://`, sans nom d'utilisateur ni mot de passe.

</Prereqs>

<Steps>

<Step title="Ajoute-le" id="add">

Le nom est à toi : lettres minuscules, chiffres et tirets. `--key` est la clé publique du dépôt, un fichier que ceux qui le tiennent publient (ici enregistré sous `community.pub`) : chaque index est vérifié avec elle. Ajouter écrit une ligne dans la liste des dépôts de cette machine et ne télécharge rien.

```sh [Terminal]
alta repo add community https://charts.example.org/index.json --key community.pub
```

<!-- example: docs-site/.generated/marketplace/repo-add.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Vois ce que cette machine utilise" id="list">

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-before.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Récupère les index" id="update">

`alta repo update` récupère l'index de chaque dépôt, ou de celui que tu nommes (ici, celui que tu viens d'ajouter). Ta machine connaît aussi dès le départ le catalogue que tient Alta, `alta` (`https://registry.altasystem.ai/index.json`) : `alta repo remove alta` l'enlève. Il n'envoie rien sur toi ni sur ta machine : une requête par index, avec seulement `alta-cli/<version>` comme user agent, et il ne redemande l'index que s'il a changé.

```sh [Terminal]
alta repo update community
```

<!-- example: docs-site/.generated/marketplace/repo-update.txt -->
```text [Sortie]
(drawn from the CLI)
```

```sh [Terminal]
alta repo list
```

<!-- example: docs-site/.generated/marketplace/repo-list-after.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Retire-le" id="remove">

Retirer oublie l'adresse et range l'index en cache dans l'archive : rien n'est supprimé, et les charts que tu as déjà récupérés depuis ce dépôt restent où ils sont.

```sh [Terminal]
alta repo remove community
```

<!-- example: docs-site/.generated/marketplace/repo-remove.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

</Steps>

## Un dépôt sans signature

`alta repo update` refuse un index qui n'a pas de signature à côté, et un index signé d'un dépôt ajouté sans `--key` : rien ne pourrait vérifier cette signature. Pour un dépôt que tu tiens toi-même et auquel tu fais confiance, ajoute-le avec `--insecure-unsigned` : son index est accepté, et chaque usage affiche un avertissement. Ne t'en sers jamais pour une adresse que quelqu'un t'a envoyée.

## Où les choses sont gardées

| Quoi | Où |
|---|---|
| Les dépôts que tu as ajoutés | `~/.config/alta/repos.json`, lisible par toi seul |
| Leurs index, tels que récupérés la dernière fois | `~/.cache/alta/repos/<nom>/` |
| Les charts que tu as récupérés | `~/.local/share/alta/charts/<nom>/<chart>/` |

<NextSteps :items="[
  { title: 'Trouver et installer un chart', text: 'Chercher dans les index, récupérer un chart, lire son plan.', link: '/fr/marketplace/find-and-install', kind: 'guide' },
  { title: 'Tenir un dépôt de charts', text: 'Publier un index pour ton équipe.', link: '/fr/marketplace/run-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Chaque sous-commande et option.', link: '/fr/reference/cli/repo', kind: 'reference' },
]" />
