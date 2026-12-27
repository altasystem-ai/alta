---
title: Quickstart
type: tutorial
split: true
aside: false
description: Ton premier pack de quêtes, visible dans le jeu, en 5 minutes.
---

# Ton premier pack de quêtes, dans le jeu, en 5 minutes

Tu crées un pack de quêtes, tu le vérifies et tu vois ta quête dans le jeu, sur ta machine. Puis tu le casses exprès, pour apprendre à lire une erreur.

<Prereqs time="5 minutes">

- Node 22.18 ou plus, et git.
- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle joue ton pack dans le jeu qui s'y trouve.

</Prereqs>

<details class="alta-agent">
<summary>Prompt pour ton agent</summary>

Colle ceci dans Claude Code ou Cursor, dans un dossier vide :

```text [Prompt]
Lance `alta world new quest-pack my-first-pack`, puis `alta lint my-first-pack`, et dis-moi ce que contient le pack.
Puis lance `alta world dev my-first-pack` et donne-moi l'adresse qu'il affiche. Si `alta` manque, suis d'abord
https://docs.altasystem.ai/fr/start/install#depuis-le-depot
```

</details>

<Steps>

<Step title="Crée le pack" id="create">

Dans un dossier vide, demande un pack de quêtes à `alta`. Il écrit un seul fichier, `my-first-pack/quests.json`.

<template #code>

```sh [Terminal]
alta world new quest-pack my-first-pack
```

<!-- example: docs-site/.generated/quickstart/new.txt -->
```text [Sortie]
(tiré de la CLI)
```

</template>
</Step>

<Step title="Regarde ce qui a été créé" id="look">

Une **quête** a un titre que le joueur lit, une récompense en points d'expérience et des **étapes**. La première étape est `manual` : le joueur dit qu'elle est faite. Le pack contient deux autres quêtes, dont une prouvée par la machine (`kind: "check"`).

<template #code>

<!-- example: docs-site/.generated/quickstart/quests.json -->
```json{11-14,19-21,24-25} [my-first-pack/quests.json]
(tiré de la CLI)
```

</template>
</Step>

<Step title="Vérifie" id="check">

`alta lint` passe les mêmes validateurs que le jeu. Un pack qui passe ici se charge dans le jeu.

<template #code>

```sh [Terminal]
alta lint my-first-pack
```

<!-- example: docs-site/.generated/quickstart/check.txt -->
```text [Sortie]
(tiré de la CLI)
```

</template>
</Step>

<Step title="Vois-le dans le jeu" id="see">

`alta world dev` construit le jeu avec ton pack et le sert sur ta machine. Ouvre l'adresse affichée : ta quête est dans **Tracked quests** (quêtes suivies).

<TryIt cmd="alta world dev my-first-pack" shot="/shots/quickstart-game.png" alt="Les quêtes suivies du jeu, avec My First Pack: first steps, 0/2">

Le terminal affiche `Open: http://127.0.0.1:8797/?t=…` (ou le port libre suivant, si 8797 est pris). Ouvre-la ; laisse le terminal tourner.

</TryIt>
</Step>

<Step title="Change un texte et regarde à nouveau" id="change">

Arrête le serveur avec <kbd>Ctrl</kbd>+<kbd>C</kbd>. Dans `quests.json`, change le titre anglais de la première quête, par exemple en `"My First Pack: hello"`. Relance `alta world dev my-first-pack` et ouvre la nouvelle adresse affichée : le nouveau titre est là.

</Step>

<Step title="Casse-le exprès" id="break">

Écris le premier `"kind"` de travers, `"knd"`, et vérifie à nouveau. `alta lint` nomme le fichier, le champ et la règle, <ErrorRef id="step.kind" />, dit comment réparer et donne le lien vers la page de la règle. Remets `"kind"` et la vérification passe.

<template #code>

<BeforeAfter>
<template #before>

```json [quests.json]
"knd": "manual",
```

</template>
<template #after>

```json [quests.json]
"kind": "manual",
```

</template>
</BeforeAfter>

```sh [Terminal]
alta lint my-first-pack
```

<!-- example: docs-site/.generated/quickstart/check-broken.txt -->
```text [Sortie]
(tiré de la CLI)
```

</template>
</Step>

</Steps>

<NextSteps :items="[
  { title: 'Ton premier Agent Chart', text: 'Empaquette un agent : crée-le, vérifie-le et installe-le en 5 minutes.', link: 'https://docs.altasystem.ai/fr/start/quickstart', kind: 'guide' },
  { title: 'Prouver une étape par la machine', text: 'Une étape qui se valide seule quand la machine montre qu’elle est faite.', link: '/fr/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Publier depuis git', text: 'Partager ton pack depuis un dépôt, épinglé à un commit.', link: 'https://docs.altasystem.ai/fr/marketplace/publish', kind: 'guide' },
]" />
