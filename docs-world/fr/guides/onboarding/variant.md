---
title: "Créer une variante d'onboarding"
type: guide
split: true
aside: false
description: "Change la première session pour un public, avec ses propres mots : les mêmes vraies quêtes, racontées autrement."
---

# Créer une variante d'onboarding

Tu écris le guide qui mène un nouveau joueur de « bonjour » à sa première vraie quête, avec la voix d'un public : un long récit pour les joueurs, trois répliques et un chrono pour qui veut un agent tout de suite. Les quêtes ne changent jamais ; ton guide change ce qui est dit, dans quel ordre, et quelle quête vient ensuite.

<Prereqs time="20 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle vérifie et joue tes fichiers avec le jeu qui s'y trouve.
- Le [démarrage rapide](/fr/quickstart), pour savoir ce que sont une quête et une étape.

</Prereqs>

<Steps>

<Step title="Crée le guide" id="create">

`alta world new onboarding` écrit un guide qui passe déjà `alta lint`. Un guide est une liste de temps (`beats`) joués dans l'ordre. Un temps est de l'une de trois sortes : `say` (le narrateur parle), `quest` (une quête du jeu, jouée dans le guide) ou `tour` (la caméra visite la carte).

<template #code>

```sh [Terminal]
alta world new onboarding my-guide
```

```text [Sortie]
created my-guide/onboarding.json (onboarding, id my-guide)
next: edit the texts, then `alta lint my-guide`, then `alta world dev my-guide`
```

</template>
</Step>

<Step title="Dis bonjour avec ta voix" id="say">

Un temps `say` contient une réplique ou une liste de répliques, chacune en anglais et en français. Celle-ci ouvre un guide court, pour les gens pressés.

<template #code>

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/0 -->
```json [my-guide/onboarding.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Garde les deux entrées" id="doors">

Un joueur arrive de l'une de deux façons : il télécharge Alta sur sa machine, ou il ouvre un monde hébergé pour lui. Le jeu prouve chacune lui-même. Écris les deux : l'entrée locale, ce sont les quêtes `core.get`, `core.install` et `core.launch` avec `"auto": "app-open"` ; l'entrée hébergée, c'est `core.arrive` avec `"auto": "hosted"`. Le guide ne joue que les temps de l'entrée par laquelle le joueur est venu : un seul fichier sert aux deux.

<template #code>

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/1 -->
```json [my-guide/onboarding.json]
(tiré de l'exemple)
```

<!-- example: examples/axes/agent/onboarding.agent.json#/beats/4 -->
```json [my-guide/onboarding.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Raconte une quête avec tes mots" id="quest">

Un temps `quest` joue une quête du jeu. Sous `steps`, donne une réplique par étape, avec l'`id` de l'étape pour clé. Une quête qui installe un chart (`from`) nomme ses étapes avec les ids que le chart leur donne (`value-name`, `part-main`) : une étape peut répondre une fois faite avec `sayDone`, où `{name}` est le nom donné. Dans toute réplique, `{owner}` est le nom du propriétaire, la réponse de `value-display-name` (vide tant qu'elle n'est pas donnée) ; les deux sont relus à chaque réplique, donc une réponse changée est celle qui est dite.

<template #code>

<!-- example: examples/axes/play/onboarding.play.json#/beats/5/steps/part-main -->
```json [my-guide/onboarding.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Montre l'équipe, puis indique la suite" id="tour">

Un temps `tour` mène la caméra d'une chose à la suivante (`walk`) ; chaque arrêt peut cocher une étape de sa quête (`tick`). Le dernier temps nomme la quête que le joueur suit ensuite, avec `track`.

<template #code>

<!-- example: examples/axes/play/onboarding.play.json#/beats/6/stops/0 -->
```json [my-guide/onboarding.json]
(tiré de l'exemple)
```

<!-- example: examples/axes/play/onboarding.play.json#/beats/7 -->
```json [my-guide/onboarding.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-le" id="verify">

`alta lint` vérifie ton guide contre les quêtes du jeu : une quête, une étape ou un `track` qui n'existe pas est refusé, comme un temps qui ne peut pas se jouer par l'entrée du joueur.

<template #code>

```sh [Terminal]
alta lint my-guide
```

```text [Sortie]
ok   my-guide/onboarding.json (onboarding)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-guide">

Ouvre l'adresse affichée : ton guide se joue dans chaque monde, dès la première réplique. Rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Les deux entrées : les quêtes locales et `core.arrive` | La seule entrée locale : un joueur d'un monde hébergé n'a pas de guide |
| Une réplique par étape, avec le vrai `id` de l'étape | Une clé qui n'est pas une étape de la quête : refusée |
| Un `track` jouable partout où le temps se joue | Suivre une quête qui demande une machine depuis un temps hébergé |
| `"schema": "alta.onboarding/0.2"` ou plus récent | `alta.onboarding/0.1` : elle n'a pas `auto` |

Limites connues, dites simplement : le jeu ne choisit pas encore un guide selon le public. `alta world dev` joue ton fichier comme le guide de chaque monde : c'est ainsi qu'on essaie une variante aujourd'hui. La vérification ne voit pas une réplique vide ni un `walk` vers rien : relis ton guide. Les titres des quêtes qu'un guide joue gardent leurs propres mots.

## Aller plus loin

- [Onboarding](/fr/reference/standards/onboarding) : chaque temps et chaque champ.
- [Quêtes et preuves](/fr/concepts/quests-and-proof) : pourquoi le guide joue de vraies quêtes.
- [Erreurs](/fr/reference/errors#standard-onboarding) : chaque règle de `alta lint` pour un guide.

<NextSteps :items="[
  { title: 'Créer une cinématique', text: 'Une scène qu’une étape de ton guide peut jouer.', link: '/fr/guides/cinematics/scene', kind: 'guide' },
  { title: 'Créer un univers', text: 'Tes mots et ton dessin pour tout le jeu.', link: '/fr/guides/universes/create', kind: 'guide' },
  { title: 'Onboarding', text: 'Chaque temps et chaque champ.', link: '/fr/reference/standards/onboarding', kind: 'reference' },
]" />
