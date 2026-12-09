---
title: "Une étape différente sur chaque système"
type: guide
description: "Une étape qui lance une chose sur macOS et une autre sur Linux, ou une étape montrée sur un seul système."
---

# Une étape différente sur chaque système

Ton étape fait le même travail partout, mais pas de la même façon sur macOS et sur Linux, ou elle n'a de sens que sur l'un des deux.

## Solution

Donne à `run` une entrée par système. Chaque entrée est le `run` de ce système :

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/steps/3 -->
```json [quests.json]
(tiré de l'exemple)
```

Quand l'étape n'existe que sur un système, dis-le avec `os`. Cette étape ouvre les réglages du micro de macOS, et rien sur Linux :

<!-- example: examples/quest-pack/do-it.fragment.json#/quests/1/steps/0 -->
```json [quests.json]
(tiré de l'exemple)
```

```sh [Terminal]
alta lint my-pack
```

## Comment ça marche

Le jeu connaît le système du joueur et garde l'entrée qui lui correspond : un `run` avec les clés `macos` et `linux` lance l'exécuteur qui va, et une étape dont `os` ne liste pas le système du joueur ne lui est pas montrée. Une étape `link` marche pareil : `open` peut être une adresse https ou une par système. `alta lint` refuse un exécuteur sur un système où il ne tourne pas (<ErrorRef id="step.run-os" />) : tu l'apprends avant un joueur.

## Variantes

- **Des mots différents.** Les `support.notes` de la quête expliquent une différence au joueur, par système, dans chaque langue.
- **Pas dans un monde hébergé.** Certains exécuteurs ne tournent pas dans un monde hébergé sur un serveur ; la page [Exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors) dit lesquels, et `support.hosted` le dit au joueur.
- **Sur quels systèmes.** `support.platforms` liste où toute la quête marche.

<NextSteps :items="[
  { title: 'Une étape par système', text: 'macOS, Linux, un monde hébergé : une étape chacun.', link: '/fr/guides/quests/per-os', kind: 'guide' },
  { title: 'Systèmes', text: 'Où ton contenu tourne, et comment le dire.', link: '/fr/concepts/platforms', kind: 'concept' },
]" />
