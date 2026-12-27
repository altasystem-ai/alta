---
title: "Créer une cinématique"
type: guide
split: true
aside: false
description: "Une courte scène jouée à l'ouverture d'un monde, autour d'une quête ou à l'arrivée d'un article ; le joueur peut toujours la passer et lire son récap."
---

# Créer une cinématique

Tu écris une courte scène : la bande-annonce d'un monde, le début ou la fin d'une quête, la fin de chaque quête quotidienne, ou l'arrivée d'un article du store. Le joueur peut toujours la passer ; passer affiche son récap en texte, pour qu'il sache quand même ce qui vient de se faire. Une scène déjà vue ne se rejoue plus d'elle-même.

<Prereqs time="15 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle vérifie et joue tes fichiers avec le jeu qui s'y trouve.
- Une quête à laquelle attacher une scène : une du jeu, ou une de ton [pack de quêtes](/fr/quickstart).

</Prereqs>

<Steps>

<Step title="Crée le fichier" id="create">

`alta world new cinematics` écrit un fichier de scènes qui passe déjà `alta lint` : une bande-annonce, une scène à la fin d'une quête, et une à la fin de chaque quête quotidienne.

<template #code>

```sh [Terminal]
alta world new cinematics my-scenes
```

```text [Sortie]
created my-scenes/cinematics.json (cinematics, id my-scenes)
next: edit the texts, then `alta lint my-scenes`, then `alta world dev my-scenes`
```

</template>
</Step>

<Step title="Écris une scène" id="scene">

Une scène a un `title` et un `recap`, les lignes lues quand on la passe. Elle joue ensuite, par ordre de préférence, sa `video`, sinon sa `page`, sinon ses plans (`shots`), sinon le récap en carte narrée. Les plans sont joués par le jeu lui-même, chacun avec une durée `dur` de 0 à 30 secondes, 120 secondes au plus pour une scène :

| `kind` | Ce qu'il fait |
|---|---|
| `card` | un carton (`title`, `text`) |
| `pan` | mène la caméra (`to`) vers une chose de la carte, `centre`, `edge` ou `wide`, avec un `zoom` |
| `line` | une réplique dite par un agent (`who`, `text`) |
| `fx` | un effet : `burst`, `flash`, `rings`, `letterbox` |
| `reveal` | une chose de la carte apparaît (`entity`) |

<template #code>

<!-- example: examples/cinematics/cinematics.json#/scenes/tidy-intro -->
```json [my-scenes/cinematics.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Attache-la à une quête" id="quest">

Sous `quests`, donne l'`uid` d'une quête et la scène qui l'ouvre (`intro`), qui la ferme (`outro`), ou les deux. La quête doit exister : dans le jeu, ou dans un fichier du même dossier. Les deux quêtes nommées ici viennent des exemples de pack de quêtes : enregistre aussi [`core.fragment.json`](https://github.com/altasystem-ai/alta/blob/main/examples/quest-pack/core.fragment.json) et [`focus.game.json`](https://github.com/altasystem-ai/alta/blob/main/examples/quest-pack/focus.game.json) dans `my-scenes`, ou mets l'`uid` d'une quête à toi.

<template #code>

<!-- example: examples/cinematics/cinematics.json#/quests -->
```json [my-scenes/cinematics.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Joue-la pour un type de quête ou un article" id="types">

`types` donne la scène de fin de chaque quête d'un type (`repair`, `daily`…), utilisée quand la quête n'a pas son propre `outro`. `items` donne la scène jouée quand un article du store apparaît, par l'id de l'article. `trailer` nomme la scène qui ouvre le monde.

<template #code>

<!-- example: examples/cinematics/cinematics.json#/types -->
```json [my-scenes/cinematics.json]
(tiré de l'exemple)
```

<!-- example: examples/cinematics/cinematics.json#/scenes/pack-arrives -->
```json [my-scenes/cinematics.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-la" id="verify">

`alta lint` s'assure que chaque nom désigne une scène, chaque `uid` une quête qu'il connaît, chaque type un type de quête, et que chaque scène a son récap.

<template #code>

```sh [Terminal]
alta lint my-scenes
```

```text [Sortie]
ok   my-scenes/cinematics.json (cinematics)
ok   my-scenes/core.fragment.json (quests)
ok   my-scenes/focus.game.json (game)
3 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-scenes">

Ouvre l'adresse affichée : ta bande-annonce se joue à l'ouverture du monde, dans chaque monde. Passe-la pour lire son récap.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Un récap qui dit ce qui s'est passé, en une ou deux lignes | Un récap qui répète le titre |
| L'`uid` d'une quête du jeu ou du même dossier | Une quête que la vérification ne voit pas : refusée |
| Une vidéo sur un chemin servi par le jeu, ou `https://` | Toute autre adresse : refusée |
| Des plans courts : une scène qu'on regarde jusqu'au bout | Une scène de plus de 120 secondes : refusée |

Limites connues, dites simplement : un `pan` vers une chose qui n'existe pas sur la carte n'est pas vu par la vérification. Un article du store peut nommer sa scène à deux endroits (l'article et les scènes d'un univers) : garde-la à un seul.

## Aller plus loin

- [Cinématiques](/fr/reference/standards/cinematics) : chaque champ d'une scène et d'un plan.
- [Univers](/fr/concepts/universes) : un univers apporte ses propres scènes.
- [Erreurs](/fr/reference/errors#standard-cinematics) : chaque règle de `alta lint` pour les scènes.

<NextSteps :items="[
  { title: 'Envoyer un agent en mission', text: 'Une étape qui envoie un agent et prouve sa réponse.', link: '/fr/guides/missions/send-agent', kind: 'guide' },
  { title: 'Créer un univers', text: 'Scènes, mots et dessin pour ton propre monde.', link: '/fr/guides/universes/create', kind: 'guide' },
  { title: 'Cinématiques', text: 'Chaque champ d’une scène.', link: '/fr/reference/standards/cinematics', kind: 'reference' },
]" />
