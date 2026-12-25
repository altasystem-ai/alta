---
title: "Prouver une étape par la machine"
type: guide
split: true
aside: false
description: "Laisser la machine dire qu'une étape est faite : un fichier, un programme, une réponse, la carte du système du joueur."
---

# Prouver une étape par la machine

Tu donnes à une étape une vérification (`check`) : une question que le jeu pose à la machine, en lecture seule, qui répond oui ou non. Quand elle dit oui, l'étape passe au vert toute seule ; si ce n'est plus vrai plus tard, la quête se rouvre (l'expérience reste gagnée). Le joueur n'a jamais à dire « J'ai fait ».

<Prereqs time="10 minutes">

- Un pack de quêtes qui passe `alta lint` : le [démarrage rapide](/fr/quickstart) en crée un, `my-pack`.

</Prereqs>

<Steps>

<Step title="Prouve un fichier" id="file">

Une étape `check` ne montre que sa vérification. Le type `file` passe quand ce chemin existe sous le dossier du joueur (`~/`). Écris un `hint` qui dit quoi faire : l'étape se met à jour seule quand le fichier apparaît.

Une vérification ne fait que lire, et ne renvoie jamais ce qu'elle a lu : ici, seulement si le dossier existe.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/0 -->
```json [my-pack/checks.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Prouve un programme" id="bin">

Le type `bin` passe quand un programme est installé. Pour un programme que le jeu connaît, il lui demande aussi sa version : une installation cassée ne passe pas.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/1 -->
```json [my-pack/checks.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Prouve une réponse" id="answer">

Une étape `choice` garde la réponse du joueur sous sa clé `saves`. Une vérification `answer` passe dès que cette clé a une réponse : sers-t'en pour qu'une étape suivante, ou une autre quête, attende le choix.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/2 -->
```json [my-pack/checks.json]
(tiré de l'exemple)
```

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/3 -->
```json [my-pack/checks.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Prouve par la carte" id="map">

Le jeu tient une carte du système du joueur : modules, automatisations, agents, appareils. Le type `world` compte les entités d'une sorte (dans certains états) entre `min` et `max` ; `entity` interroge une entité ; `automation`, `module` et `skill` interrogent une chose par son nom.

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json#/quests/0/steps/4 -->
```json [my-pack/checks.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie le pack" id="check">

Enregistre l'exemple complet sous `my-pack/checks.json` et vérifie le dossier. Un `type` de vérification que le jeu ne connaît pas est refusé : <ErrorRef id="check.type" />. Chaque type a les champs qu'il lui faut, listés avec tous les autres sur la page [types de vérification](https://docs.altasystem.ai/fr/reference/standards/checks).

<template #code>

<!-- example: examples/quest-pack/checks.fragment.json -->
```json [my-pack/checks.json]
(tiré de l'exemple)
```

```sh [Terminal]
alta lint my-pack
```

```text [Sortie]
ok   my-pack/checks.json (quests)
ok   my-pack/quests.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse affichée, appuie sur <kbd>L</kbd> pour les quêtes, puis ouvre **Installe ton établi**. En démo, le jeu lit une machine pour de faux : certaines vérifications passent, d'autres attendent. Rien ne lit tes propres fichiers.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Une vérification de ce que l'étape change sur la machine | Une vérification qui passe avant que le joueur ait rien fait |
| Un `hint` qui dit ce qui fait passer l'étape | Une étape `check` sans indice pour le joueur |
| Deux étapes avec `os` quand le chemin change selon le système | Un chemin qui n'existe que sur macOS |
| `answer` pour attendre un choix | `answer` comme seule preuve d'une quête quotidienne |

Une vérification ne renvoie jamais une valeur lue, jamais un secret, jamais le contenu d'un fichier. Une vérification `service` n'interroge que des adresses de la machine du joueur (`http://127.0.0.1:<port>`). Une table de `check` par système est refusée : écris une étape par système, voir [Une étape par système](/fr/guides/quests/per-os).

## Aller plus loin

- [Types de vérification](https://docs.altasystem.ai/fr/reference/standards/checks) : chaque type du protocole, ses champs, qui y répond.
- [Les types de vérification du jeu](/fr/reference/standards/checks) : `entity`, `world`, `mission`, `seen` et `item`, enregistrés par le jeu.
- [Quêtes et preuves](/fr/concepts/quests-and-proof) : pourquoi une quête finit sur une preuve.
- [Faire une étape qui le fait](/fr/guides/quests/do-it-step) : une vérification après une action.

<NextSteps :items="[
  { title: 'Faire une étape qui le fait', text: 'Demander ce qu’il faut, le lancer, le prouver.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Types de vérification', text: 'Chaque vérification, ses champs.', link: 'https://docs.altasystem.ai/fr/reference/standards/checks', kind: 'reference' },
  { title: 'Une étape par système', text: 'macOS, Linux, hébergé.', link: '/fr/guides/quests/per-os', kind: 'guide' },
]" />
