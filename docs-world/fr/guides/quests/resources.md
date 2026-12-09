---
title: "Ce qu'une étape demande à la machine"
type: guide
split: true
aside: false
description: "Dire qu'une étape ou une option demande des cœurs, de la mémoire, du disque libre, un GPU ou une famille de processeur, écrit comme les ressources de Kubernetes."
---

# Ce qu'une étape demande à la machine

Tu écris une étape qui demande de la place (un téléchargement de 4 Go), ou une option que seule une grande machine fait tourner (un modèle local). Tu dis ce qu'il lui faut avec `resources` ; sur une machine qui a moins, le joueur voit ce qui manque en une ligne, comme « Il faut 16 Go de mémoire (cette machine : 8 Go). », au lieu d'une étape qui échoue à mi-chemin.

<Prereqs time="5 minutes">

- Un pack de quêtes qui passe `alta lint` : le [démarrage rapide](/fr/quickstart) en fait un, `my-pack`.

</Prereqs>

<Steps>

<Step title="Dis ce que l'étape demande" id="step">

`resources` liste ce qu'il faut à l'étape, n'importe quel sous-ensemble, écrit comme les ressources de Kubernetes :

| Champ | Valeur | Mesuré sur la machine |
|---|---|---|
| `cpu` | des cœurs : `4`, `"4"`, ou `"500m"` pour un demi-cœur | les cœurs que le système offre |
| `memory` | `"16Gi"`, `"512Mi"` (ou `"16G"`, décimal) | la mémoire totale |
| `disk` | `"20Gi"` | l'espace libre sur le volume du dossier du joueur |
| `gpu` | `true` | un GPU que les modèles peuvent utiliser (Apple Silicon compte) |
| `arch` | `["arm64"]`, `["x64"]` | la famille de processeur |

Sur une étape pas encore faite, là où la machine a moins, l'étape dit ce qui manque et ne montre pas de « Fais-le ». Elle reste visible : elle n'est pas cachée comme une étape d'un autre système (`os`). Une étape qui lance un exécuteur demande aussi ce que cet exécuteur demande (le plus grand des deux est gardé).

<template #code>

<!-- example: examples/quest-pack/resources.fragment.json#/quests/0/steps/0 -->
```json [my-pack/resources.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Grise une option" id="choice">

Sur un choix, `resources` grise l'option là où la machine a moins, avec la même ligne. Garde au moins une option que toute machine peut prendre, et ne mets jamais « Recommandé » sur une option qui peut être grisée : `alta lint` essaie chaque étape de choix sur la plus petite machine (un cœur, 1 Go de mémoire, pas de disque libre, pas de GPU) et dans chaque sorte de monde.

<template #code>

<!-- example: examples/quest-pack/resources.fragment.json#/quests/0/steps/1 -->
```json [my-pack/resources.json]
(drawn from the example)
```

</template>
</Step>

<Step title="Vérifie le pack" id="check">

Une quantité mal écrite, une ressource inconnue, ou une option recommandée qui peut être grisée, est refusée : <ErrorRef id="resources.memory" />, <ErrorRef id="resources.field" />, <ErrorRef id="choice.recommended" />.

<template #code>

<!-- example: examples/quest-pack/resources.fragment.json -->
```json [my-pack/resources.json]
(drawn from the example)
```

```sh [Terminal]
alta lint my-pack
```

```text [Output]
ok   my-pack/quests.json (quests)
ok   my-pack/resources.json (quests)
2 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse qu'il affiche avec `&machine=memory:8Gi,disk:2Gi` à la fin, appuie sur <kbd>L</kbd>, puis ouvre **Des cartes sans réseau** : le téléchargement dit qu'il lui faut 5 Go libres sur le disque, et l'option du modèle local est grisée. Une machine que le jeu n'a pas mesurée n'est jamais refusée au jugé.

</TryIt>

<NextSteps :items="[
  { title: 'Une étape par système', text: 'macOS, Linux, un monde hébergé : une étape chacun.', link: '/fr/guides/quests/per-os', kind: 'guide' },
  { title: 'Systèmes', text: 'Où ton contenu tourne, et comment le dire.', link: '/fr/concepts/platforms', kind: 'concept' },
  { title: 'Support', text: 'Le bloc support, champ par champ.', link: 'https://docs.altasystem.ai/fr/reference/standards/support', kind: 'reference' },
]" />
