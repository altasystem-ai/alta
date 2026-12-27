---
title: "Faire agir une étape"
type: guide
split: true
aside: false
description: "Installer un programme, une compétence ou une automatisation depuis une étape : l'exécuteur, la carte de plan, l'annulation, et ce que le propriétaire permet."
---

# Faire agir une étape

Tu donnes à une étape un bouton qui change la machine du joueur : installer un programme, ajouter une compétence, allumer une automatisation. L'étape nomme une action que le jeu connaît ; le jeu montre le plan, le lance après l'accord du joueur, et prouve le résultat par une vérification.

<Prereqs time="10 minutes">

- Un pack de quêtes qui passe `alta lint` : le [démarrage rapide](/fr/quickstart) en crée un, `my-pack`.
- Une étape prouvée par une vérification : voir [Prouver une étape par la machine](/fr/guides/quests/prove-with-checks).

</Prereqs>

<Steps>

<Step title="Nomme un exécuteur" id="run">

`run.do` nomme un exécuteur de la [liste fermée](https://docs.altasystem.ai/fr/reference/standards/executors), et `run.args` donne ses arguments. Un exécuteur est une commande fixe que le jeu connaît : ton fichier ne contient jamais de ligne de commande, seulement le nom de l'exécuteur et des valeurs qu'il accepte.

Donne aussi une vérification (`check`) à l'étape : elle est faite quand la vérification passe, jamais quand l'exécution se termine.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/0 -->
```json [my-pack/actions.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Laisse parler la carte de plan" id="card">

Quand vient le tour de l'étape dans le panneau de quête, le jeu montre une carte de plan : ce qui va tourner, ce que ça change, et comment l'annuler. Son bouton nomme l'action (**Installe-le**, **Connecte-toi**…) ; rien ne tourne avant que le joueur appuie dessus.

Chaque exécuteur déclare son annulation. Certains sont annulés par le jeu (une automatisation éteinte à nouveau, un réglage remis) ; d'autres montrent la commande qui les annule ; quelques-uns ne s'annulent pas, et la carte le dit.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/1 -->
```json [my-pack/actions.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Sache ce que le propriétaire permet" id="caps">

Un exécuteur ne tourne que si le propriétaire de la machine a lancé le jeu avec sa capacité. Sans elle, l'étape ne tourne pas sur cette machine, quoi que dise le pack : l'étape dit au joueur quelle option il faut au jeu.

| Capacité | Lancé avec | Par exemple |
|---|---|---|
| `install` | `--allow-install` | programmes, compétences, automatisations |
| `setup` | `--allow-setup` | réglages, connexions, canaux |
| `ask` | `--allow-ask` | un message à un agent |

Certains exécuteurs ont aussi besoin du Mac du joueur (une fenêtre, un son) et ne tournent pas dans un monde hébergé ; la page des exécuteurs dit lesquels.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/2 -->
```json [my-pack/actions.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Ou montre une commande à copier" id="command">

Quand aucun exécuteur ne fait ce qu'il te faut, une étape `command` montre une commande que le joueur copie dans son terminal. Le jeu ne la lance pas. Ajoute une vérification si la machine peut montrer le résultat ; sinon le joueur dit que c'est fait.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json#/quests/0/steps/3 -->
```json [my-pack/actions.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie le pack" id="check">

Enregistre l'exemple complet sous `my-pack/actions.json` et vérifie le dossier. Un exécuteur hors de la liste, ou un argument qu'il ne prend pas, est refusé : <ErrorRef id="step.run-executor" />, <ErrorRef id="step.run-args" />.

<template #code>

<!-- example: examples/quest-pack/actions.fragment.json -->
```json [my-pack/actions.json]
(tiré de l'exemple)
```

```sh [Terminal]
alta lint my-pack
```

```text [Sortie]
ok   my-pack/actions.json (quests)
ok   my-pack/quests.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse affichée, appuie sur <kbd>L</kbd> pour les quêtes, puis ouvre **Donne des outils à ton agent**. Appuie sur **Le faire dans le panneau de quête** : chaque action montre sa carte de plan, et dit que le jeu a été lancé sans ce droit. `alta world dev` ne change jamais ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Un exécuteur par étape, et une vérification qui prouve son résultat | Une étape faite quand l'exécution se termine |
| Des valeurs de la liste de l'exécuteur (`pkg`, `pane`, `path`…) | Une ligne de commande, ou une valeur que l'exécuteur ne prend pas |
| Un `hint` qui dit pourquoi le joueur le veut | Un bouton sans raison à l'écran |
| Une étape `command` seulement quand aucun exécuteur ne va | Demander au joueur de taper ce que le jeu peut faire |

Limites connues : certains exécuteurs de la liste sont déclarés mais pas encore dans cette version du jeu ; leur carte le dit, et l'étape reste ouverte. Pour demander une valeur au joueur (un nom, un jeton) avant de lancer, ou pour laisser une étape au joueur tout en l'aidant, voir [Faire une étape qui le fait](/fr/guides/quests/do-it-step).

## Aller plus loin

- [Exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors) : ce que chacun lance, ses arguments, son annulation.
- [L'accord du joueur](/fr/concepts/consent) : ce que montre la carte de plan, et qui peut l'accepter.
- [Le jeu le fait, le joueur accepte](/fr/concepts/do-it) : champs, secrets et preuve.

<NextSteps :items="[
  { title: 'Faire une étape qui le fait', text: 'Champs, secrets, et ce qui reste au joueur.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Exécuteurs', text: 'Toutes les actions possibles pour une étape.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors', kind: 'reference' },
  { title: 'Une étape de connexion', text: 'Claude ou ChatGPT, prouvé par la machine.', link: '/fr/guides/quests/sign-in-step', kind: 'guide' },
]" />
