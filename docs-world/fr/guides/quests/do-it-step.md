---
title: "Faire une étape qui le fait"
type: guide
split: true
aside: false
description: "Une étape que le jeu fait pour le joueur, après son accord : elle demande ce qu'il lui faut, lance un exécuteur et prouve le résultat."
---

# Faire une étape qui le fait

Tu écris une étape que le jeu fait lui-même : il demande au joueur ce qu'il lui faut, montre ce qui va tourner, le lance quand il accepte, et vérifie seul que ça a marché. « J'ai fait » ne reste que sur ce que le joueur seul peut faire.

<Prereqs time="15 minutes">

- Un pack de quêtes qui passe `alta lint` : le [démarrage rapide](/fr/quickstart) en crée un, `my-pack`.
- Lis [Le jeu le fait, le joueur accepte](/fr/concepts/do-it) si les mots champ, exécuteur ou preuve sont nouveaux.

</Prereqs>

<Steps>

<Step title="Demande ce qu'il faut à l'étape" id="inputs">

`inputs` est le formulaire de la carte de plan. Chaque champ a un `id`, une sorte (`kind` : text, choice, email, path, time, number, boolean, secret) et un libellé dans chaque langue. `saves` garde la réponse, pour qu'une étape suivante la préremplisse avec `from`.

Le jeu vérifie chaque valeur deux fois, dans la page et sur le serveur du joueur, avec les mêmes règles que `alta lint`.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/0/inputs -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Confie-le à un exécuteur" id="run">

`run.do` nomme un exécuteur de la [liste fermée](https://docs.altasystem.ai/fr/reference/standards/executors) : chacun est une commande fixe que le jeu connaît, jamais une commande écrite dans ton fichier. `run.args` donne ses arguments : une valeur écrite, `{ "input": "<id>" }` pour une valeur du formulaire, ou `{ "answer": "answers.<clé>" }` pour une réponse déjà donnée.

Le joueur voit la carte de plan (ce qui tourne, ce que ça change, comment l'annuler) et dit oui. Rien ne tourne avant.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/0/run -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Prouve-le par une vérification" id="check">

L'étape est faite quand sa vérification (`check`) passe, jamais quand l'exécution se termine. Une vérification ne fait que lire la machine : ici, que l'agent principal a un nom. Choisis-en une parmi les [types de vérification](https://docs.altasystem.ai/fr/reference/standards/checks).

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/0 -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Demande un secret, sans risque" id="secret">

Un jeton, une clé ou un code à usage unique est un champ `secret` : un champ mot de passe, envoyé une fois à la machine du joueur, puis directement au programme. Il n'a ni `default`, ni `from`, ni `saves`, ni `pattern`, et il ne nourrit qu'un argument que l'exécuteur déclare secret, comme `token` de `channel.connect`. N'écris jamais une clé dans ton fichier : `alta lint` la refuse.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/2 -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Ne laisse au joueur que ce qui est à lui" id="human">

Certaines étapes ont besoin du joueur : parler, accepter une fenêtre du système, un autre appareil, un autre site. Une telle étape est `manual` et dit pourquoi, avec `human`. Le jeu aide quand même : un `run` qui ne change rien ouvre le bon réglage, et une vérification prouve le résultat, donc « J'ai fait » disparaît. Sans preuve à elle, `provenBy` nomme l'étape dont la preuve la couvre.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/1/steps/0 -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/0/steps/1 -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Mets-le dans ton pack et vérifie" id="verify">

Enregistre l'exemple complet sous `my-pack/do-it.json`, à côté de `quests.json`, et vérifie le dossier. Chaque fichier du dossier est vérifié.

<template #code>

<!-- example: examples/quest-pack/do-it.fragment.json -->
```json [my-pack/do-it.json]
(tiré de l'exemple)
```

```sh [Terminal]
alta lint my-pack
```

<!-- example: docs-site/.generated/do-it/check.txt -->
```text [Sortie]
(tiré de la CLI)
```

</template>
</Step>

<Step title="Lis ce que dit alta lint" id="errors">

Ajoute `"saves": "answers.do-it.token"` au champ secret et vérifie à nouveau. Sous la règle, <ErrorRef id="step.input-secret" />, `alta lint` dit de quel cas il s'agit (`detail`), où (`in`), et ce que ce fichier peut écrire à la place (`hint`).

<template #code>

```sh [Terminal]
alta lint my-pack
```

<!-- example: docs-site/.generated/do-it/check-broken.txt -->
```text [Sortie]
(tiré de la CLI)
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse affichée, puis la quête **Parle-lui depuis ton téléphone** : appuie sur **Le faire dans le panneau de quête**, et chaque étape que le jeu fait montre sa carte de plan. Elle dit ce qui tournerait ; rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Un exécuteur par étape, et une vérification qui prouve son résultat | Une étape faite quand l'exécution se termine |
| `human` sur chaque étape manuelle, avec une aide et une preuve quand il y en a | « J'ai fait » sur ce que la machine pourrait faire |
| Un champ `secret` pour chaque clé, jeton ou code | Une clé dans `run.args`, ou un secret gardé pour plus tard |
| `os` sur une étape dont l'exécuteur ne tourne que sur un système | Une aide propre à macOS proposée sur Linux |

Un exécuteur ne tourne que si le propriétaire a lancé le jeu avec sa capacité (par exemple `--allow-setup`), et certains ne tournent pas dans un monde hébergé : la carte dit alors pourquoi, en mots.

## Aller plus loin

- [Le jeu le fait, le joueur accepte](/fr/concepts/do-it) : pourquoi les étapes s'écrivent ainsi.
- [Exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors) et [types de vérification](https://docs.altasystem.ai/fr/reference/standards/checks) : chaque action et chaque preuve.
- [Erreurs](/fr/reference/errors#standard-quests) : chaque règle de `alta lint`.

<NextSteps :items="[
  { title: 'Exécuteurs', text: 'Ce que chacun lance, ses arguments, sa carte.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors', kind: 'reference' },
  { title: 'Une étape de connexion', text: 'Claude ou ChatGPT, prouvé par la machine.', link: '/fr/guides/quests/sign-in-step', kind: 'guide' },
  { title: 'Valider en CI', text: 'alta lint --json à chaque push.', link: '/fr/guides/tools/validate-ci', kind: 'guide' },
]" />
