---
title: "Quêtes quotidiennes et répétables"
type: guide
split: true
aside: false
description: "Des quêtes qui reviennent : chaque jour, chaque semaine, ou quand le joueur veut, avec une petite récompense à chaque fois."
---

# Quêtes quotidiennes et répétables

Tu écris des quêtes qui reviennent : un bilan du soir, un plan de la semaine, un tri de la boîte que le joueur lance quand il veut. Chacune a un `type`, un rythme et une petite récompense ; la machine prouve chaque tour, donc un tour ne se gagne jamais d'un clic.

<Prereqs time="15 minutes">

- Un pack de quêtes qui passe `alta lint` : le [démarrage rapide](/fr/quickstart) en crée un.
- Une étape prouvée par la machine : voir [Prouver une étape par la machine](/fr/guides/quests/prove-with-checks).

</Prereqs>

<Steps>

<Step title="Choisis le type" id="type">

`type` dit comment vit une quête. Sans lui, une quête est une `campaign` : faite une fois.

| `type` | Revient | Récompense |
|---|---|---|
| `campaign` | jamais | sa `reward`, plus 10 par étape |
| `instant` | jamais ; une étape | 10 à 30 |
| `daily` | chaque jour ou chaque semaine, à une heure locale | jusqu'à 60 par jour pour toute la branche |
| `repeatable` | quand le joueur la rend à nouveau | jusqu'à 30 |

Une quête `instant` est une étape et une petite récompense : une victoire rapide.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/5 -->
```json [focus.game.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Remets-la à zéro chaque jour" id="daily">

Une quête `daily` a besoin de `reset` : `every` vaut `day` ou `week`, et `at` est l'heure locale du joueur, `HH:MM` (04:00 si absent). À cette heure, la quête recommence, vide. Un jour sauté ne coûte rien : ni série, ni pénalité.

Au moins une étape doit être prouvée par la machine : une vérification (pas `answer`) ou une mission.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/2 -->
```json [focus.game.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Ou chaque semaine" id="weekly">

Une quête de la semaine est une `daily` avec `every: "week"` et un `weekday`, de 1 (lundi) à 7 (dimanche). Ici une mission la prouve : l'étape est faite quand l'agent revient avec les priorités de la semaine.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/3 -->
```json [focus.game.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Laisse le joueur la refaire" id="repeatable">

Une quête `repeatable` est rendue par le joueur, puis attend `repeat.cooldownS` secondes avant le tour suivant ; `repeat.max` est le nombre de tours en tout, pas par jour. Sa récompense est de 30 au plus, et une étape est prouvée par la machine.

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/quests/4 -->
```json [focus.game.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Donne-leur une branche à elles" id="branch">

Les quêtes quotidiennes d'une branche donnent 60 points d'expérience par jour en tout, et la branche principale utilise déjà sa part. Mets tes quêtes quotidiennes dans ta propre branche : un fichier de jeu (`alta.game`) avec ses actes, ses compétences et ses quêtes, qui arrive aux joueurs par une [chart](/fr/guides/quest-pack).

<template #code>

<!-- example: examples/quest-pack/focus.game.json#/branches/0/acts -->
```json [focus.game.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-le" id="check">

Vérifie le fichier. Une quête quotidienne sans `reset`, une sans preuve de la machine, ou une branche dont les quêtes quotidiennes donnent plus de 60 par jour est refusée : <ErrorRef id="quest.daily-reset" />, <ErrorRef id="quest.machine-proof" />, <ErrorRef id="branch.daily-xp-cap" />. Une quête répétable au-dessus de 30 l'est aussi : <ErrorRef id="quest.repeatable-xp" />.

<template #code>

```sh [Terminal]
alta lint examples/quest-pack/focus.game.json
```

```text [Sortie]
ok   examples/quest-pack/focus.game.json (game)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev examples/chart-data/evening-pack">

Ce chart ajoute une branche avec une quête quotidienne. Ouvre l'adresse affichée, appuie sur <kbd>L</kbd>, puis sur l'onglet de la branche (**Routine du soir**, ou **Evening routine** si le jeu est en anglais) : sa quête quotidienne dit quand elle revient. La liste **Du jour** réunit les quêtes quotidiennes de toutes les branches.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Une étape prouvée par la machine dans chaque quête quotidienne et répétable | Une `answer` ou une étape manuelle comme seule preuve |
| Une petite récompense qui compte sur des semaines | Une quête quotidienne qui donne plus qu'une étape de campagne |
| `reset.at` à l'heure locale du joueur | Une heure pensée pour un seul fuseau |
| Un délai qui va avec la tâche (une heure pour une boîte) | Une répétable que le joueur refait en une minute |

Trois autres types sont écrits par le jeu ou par les outils du joueur, rarement à la main : `repair` (une entité de la carte en erreur, prouvée par une vérification `entity`), `system` (une mesure de la machine) et `personal` (une tâche du propriétaire). Leurs règles sont sur la page [quêtes](/fr/reference/standards/quests).

## Aller plus loin

- [Quêtes](/fr/reference/standards/quests) : `type`, `reset` et `repeat`, champ par champ.
- [Listes fermées](https://docs.altasystem.ai/fr/reference/standards/closed-lists#quest-types) : chaque type de quête.
- [Erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-quests) : chaque règle des quêtes.

<NextSteps :items="[
  { title: 'Empaqueter un pack de quêtes', text: 'Livrer ta propre branche.', link: '/fr/guides/quest-pack', kind: 'guide' },
  { title: 'Envoyer un agent en mission', text: 'Une étape prouvée par un agent.', link: '/fr/guides/missions/send-agent', kind: 'guide' },
  { title: 'Une étape par système', text: 'macOS, Linux, hébergé.', link: '/fr/guides/quests/per-os', kind: 'guide' },
]" />
