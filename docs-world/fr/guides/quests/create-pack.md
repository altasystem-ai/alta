---
title: "Créer un pack de quêtes"
type: guide
split: true
aside: false
description: "Ajouter des quêtes à une branche du jeu : la quête, ses étapes, sa récompense, et la compétence qu'elle apprend."
---

# Créer un pack de quêtes

Tu ajoutes ta propre quête au jeu : qui la donne, ce qu'elle demande, comment le jeu sait qu'elle est faite, et ce que gagne le joueur. Un pack de quêtes est un dossier de fichiers JSON ; chaque fichier ajoute des quêtes à une branche que le jeu a déjà.

<Prereqs time="15 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle vérifie et joue tes fichiers avec le jeu qui s'y trouve.
- Le [démarrage rapide](/fr/quickstart) fait une fois, pour connaître `alta lint` et `alta world dev`.

</Prereqs>

<Steps>

<Step title="Crée le pack" id="create">

`alta world new quest-pack` écrit un dossier avec un fichier, `quests.json`, qui passe déjà `alta lint`. Chaque fichier du dossier dit à quelle branche il ajoute (`"branch": "core"` est l'histoire principale) et quelle version du standard il suit (`alta.quests/0.3`).

<template #code>

```sh [Terminal]
alta world new quest-pack my-pack
```

</template>
</Step>

<Step title="Décris la quête" id="quest">

Une quête a un `id` court et un `uid` qui commence par sa branche (`core.tidy-downloads`) : le `uid` est unique dans tout le jeu. `act` est le chapitre où elle se trouve, `giver` l'agent qui la donne (`daemon`, `architect`, `operator`, `reviewer` ou `guardian`). `title` et `summary` sont ce que lit le joueur, en anglais et en français.

`requires` liste les quêtes (ou les compétences) à finir avant, et `reward.xp` est l'expérience à la fin ; dans une quête de campagne, chaque étape faite donne 10 points de plus.

<template #code>

<!-- example: examples/quest-pack/core.fragment.json#/quests/0 -->
```json [my-pack/tidy.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Donne-lui des étapes" id="steps">

Une quête est une liste d'étapes, chacune d'une sorte (`kind`). Préfère celles que la machine prouve : une étape est faite quand sa vérification (`check`) passe, pas quand le joueur clique.

| `kind` | Le joueur voit | Faite quand |
|---|---|---|
| `check` | une vérification | son `check` passe |
| `choice` | un choix (`choices`, `saves`) | la réponse est gardée |
| `action` | un bouton et une carte de plan (`run`) | son `check` passe |
| `command` | une commande à copier (`cmd`) | son `check` passe, ou le joueur le dit |
| `link` | un lien `https://` (`open`) | le joueur le dit |
| `mission` | un agent à envoyer (`mission`) | l'agent revient |
| `manual` | « J'ai fait » | le joueur le dit ; `human` dit pourquoi |

`when` n'affiche une étape qu'après une réponse donnée.

<template #code>

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/steps/1 -->
```json [my-pack/tidy.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Apprends une compétence" id="skills">

Un fichier peut ajouter des compétences (`skills`) à sa branche : ce que le joueur gagne. Nomme-les dans `reward.skills` de la quête qui les apprend ; `agent` est l'agent à qui la compétence appartient.

<template #code>

<!-- example: examples/quest-pack/core.fragment.json#/skills -->
```json [my-pack/tidy.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie le pack" id="check">

Enregistre la quête sous `my-pack/tidy.json`, à côté de `quests.json`, et vérifie le dossier : chaque fichier est vérifié. Un fichier refusé affiche la règle, l'endroit, et comment réparer, avec un lien vers les [Erreurs](https://docs.altasystem.ai/fr/reference/errors).

<template #code>

```sh [Terminal]
alta lint my-pack
```

```text [Sortie]
ok   my-pack/quests.json (quests)
ok   my-pack/tidy.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse affichée et appuie sur <kbd>L</kbd> : tes quêtes sont dans le journal, avec les autres de leur branche ; le jeu tourne en démo, rien ne touche ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Un `uid` qui commence par la branche, unique dans le jeu | Deux fichiers avec le même `uid` |
| Une vérification sur chaque étape que la machine peut voir | Une quête qui finit sur des clics seulement |
| `title` et `summary` en anglais et en français | Un texte dans une seule langue |
| Recopier `requires`, `giver` et `reward.skills` d'une quête qui marche | Une faute de frappe dedans |

Limites connues : `alta lint` ne vérifie pas encore que `requires`, `act`, `giver` et `reward.skills` nomment des choses qui existent. Un `requires` mal écrit bloque la quête pour toujours, sans erreur : relis ces champs deux fois. Un pack ajoute à une branche qui existe ; ta propre branche arrive aux joueurs par une [chart](/fr/guides/quest-pack).

## Aller plus loin

- [Quêtes](/fr/reference/standards/quests) : chaque champ d'un fichier de quêtes.
- [Quêtes et preuves](/fr/concepts/quests-and-proof) : pourquoi une quête finit sur une preuve.
- [Listes fermées](https://docs.altasystem.ai/fr/reference/standards/closed-lists) : sortes d'étape, types de quête, agents.

<NextSteps :items="[
  { title: 'Prouver une étape par la machine', text: 'La machine dit quand une étape est faite.', link: '/fr/guides/quests/prove-with-checks', kind: 'guide' },
  { title: 'Faire une étape qui le fait', text: 'Demander ce qu’il faut, le lancer, le prouver.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Quêtes quotidiennes et répétables', text: 'Des quêtes qui reviennent.', link: '/fr/guides/quests/daily-repeatable', kind: 'guide' },
]" />
