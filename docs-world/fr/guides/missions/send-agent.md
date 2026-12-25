---
title: "Envoyer un agent en mission"
type: guide
split: true
aside: false
description: "Une étape de quête qui envoie un agent du joueur avec des instructions écrites ; sa réponse prouve l'étape."
---

# Envoyer un agent en mission

Tu écris une étape où le joueur choisit un agent, relit ses instructions et l'envoie. L'agent part sur la carte, puis revient avec sa réponse. Cette réponse est la preuve : l'étape est faite quand l'agent revient, pas quand le joueur clique.

<Prereqs time="15 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle vérifie et joue tes fichiers avec le jeu qui s'y trouve.
- Le [démarrage rapide](/fr/quickstart), pour savoir ce que sont une quête et une étape.

</Prereqs>

<Steps>

<Step title="Crée la quête" id="create">

`alta world new mission` écrit une quête avec une étape de mission qui passe déjà `alta lint`.

<template #code>

```sh [Terminal]
alta world new mission my-mission
```

```text [Sortie]
created my-mission/mission.json (mission, id my-mission)
next: edit the texts, then `alta lint my-mission`, then `alta world dev my-mission`
```

</template>
</Step>

<Step title="Écris les instructions" id="brief">

Une étape de sorte `mission` porte `mission.brief`, les instructions dans chaque langue. `agent` dit qui part : `daemon`, `architect`, `operator`, `reviewer` ou `guardian` (par défaut, l'agent qui donne la quête). `target` est la chose de la carte vers laquelle l'agent marche. Avec `editable` (vrai par défaut), le joueur peut réécrire les instructions avant de les envoyer.

<template #code>

<!-- example: examples/mission/quest.fragment.json#/quests/0/steps/0 -->
```json [my-mission/mission.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Demande un second avis" id="second">

Une quête peut envoyer plusieurs agents. Cette étape facultative envoie le vérificateur avec des instructions que le joueur ne peut pas changer (`"editable": false`).

<template #code>

<!-- example: examples/mission/quest.fragment.json#/quests/0/steps/1 -->
```json [my-mission/mission.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Sache ce qui part, et ce qui le prouve" id="proof">

Quand le joueur envoie l'agent, la page demande à sa propre machine de passer le texte à cet agent. Le texte part sur l'entrée standard du programme, jamais dans une ligne de commande ; il fait 4 000 caractères au plus. La réponse est coupée à 8 000 caractères, et une mission sans réponse après dix minutes échoue : le joueur peut la renvoyer. Une étape de mission compte comme prouvée par la machine : elle peut fermer une quête quotidienne ou répétable.

<template #code>

<!-- example: examples/mission/requests.json#/0 -->
```json [Ce que la page envoie]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-la" id="verify">

`alta lint` refuse une étape de mission sans instructions, un champ `mission` sur une autre sorte d'étape, et un agent inconnu.

<template #code>

```sh [Terminal]
alta lint my-mission
```

```text [Sortie]
ok   my-mission/mission.json (quests)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-mission">

Ouvre l'adresse affichée, puis ta quête dans le journal : l'étape de mission montre l'agent et ses instructions. En démo, rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Une demande claire, avec la forme de la réponse (« une ligne chacun ») | Des instructions qui demandent un secret ou un mot de passe |
| `editable` laissé vrai quand le joueur sait mieux | Des instructions verrouillées que le joueur ne peut pas relire avant l'envoi |
| Une `target` qui est une chose de la carte (`module:google`) | Un texte libre comme cible : l'agent n'a nulle part où marcher |
| Une mission sur macOS et Linux | Déclarer Windows pour une quête avec mission : elle n'y tourne pas |

Limites connues, dites simplement : seuls les cinq agents du jeu reçoivent des missions ; un agent acheté au store pas encore. La vérification ne refuse pas encore une cible qui n'est pas une chose de la carte, ni une quête avec mission qui déclare Windows : relis-les.

## Aller plus loin

- [Mission](/fr/reference/standards/mission) : chaque champ d'une étape de mission.
- [Quêtes et preuves](/fr/concepts/quests-and-proof) : pourquoi la réponse, et pas le clic, prouve l'étape.
- [Erreurs](/fr/reference/errors#standard-mission) : chaque règle de `alta lint` pour les missions.

<NextSteps :items="[
  { title: 'Construire un agent métier', text: 'Un chart dont la première quête envoie un agent.', link: 'https://docs.altasystem.ai/fr/charts/guides/business-agent', kind: 'guide' },
  { title: 'Faire une étape qui le fait', text: 'Des étapes que le jeu fait pour le joueur.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Mission', text: 'Chaque champ d’une étape de mission.', link: '/fr/reference/standards/mission', kind: 'reference' },
]" />
