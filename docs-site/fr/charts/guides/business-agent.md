---
title: "Un agent métier payant, de bout en bout"
type: guide
split: true
aside: false
description: "L'exemple du monteur vidéo : un chart d'agent payant qui ajoute un agent et son automatisation, prouve chaque part et termine sa première quête sur un vrai résultat."
---

# Un agent métier payant, de bout en bout

Tu suis un chart payant complet, le monteur vidéo : le joueur dépose des rushes dans un dossier et récupère un teaser monté. Le chart ajoute un agent, allume une automatisation qui surveille le dossier, prouve chaque part en lisant la machine, et sa première quête se termine sur un fichier que la machine voit. Chaque partie est un champ du standard : ton propre agent s'écrit de la même façon.

<Prereqs time="25 minutes">

- [Empaqueter un pack de quêtes](/world/fr/guides/quest-pack) : la fiche, `support` et `branch` marchent pareil.
- Le dépôt cloné (voir [Installer la CLI](/fr/start/install)) : l'exemple est dans `examples/chart-agent/video-editor/`.

</Prereqs>

<Steps>

<Step title="Dis où elle marche" id="support">

Cet agent marche sur les Mac récents à puce Apple et sur Linux. Dans un monde hébergé, il est `limited` : la note dit ce qui change, avec des mots que le joueur lit avant de donner son accord.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/support -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Déclare l'agent et son automatisation" id="agent">

`agents` déclare l'agent lui-même : son nom, les fichiers de son dossier (`agents/editor/`), son modèle et les outils qu'il peut ou ne peut pas utiliser. `automations` déclare ce qui le réveille : ici, toutes les 15 minutes, un message tiré d'un fichier du chart. Rien n'est encore créé ; ce sont des déclarations que les parts utilisent.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/agents -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-agent/video-editor/chart.json#/automations -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Parts, retour en arrière, preuve" id="parts">

`parts` liste les étapes du plan, chacune un exécuteur de la liste fermée, lancé après l'accord du joueur : créer l'agent, puis allumer l'automatisation. Chaque part dit comment elle se défait (`archive` garde le dossier de l'agent ; rien n'est supprimé) et les vérifications en lecture seule qui prouvent qu'elle tient. `proofs` dit quand le chart est installé, prêt et toujours en vie.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/parts -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-agent/video-editor/chart.json#/proofs -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Termine la première quête sur un vrai résultat" id="quest">

La première quête s'ajoute à la branche principale du jeu. Le joueur dépose un clip (une vérification `file` sur le dossier), envoie un agent monter un teaser, puis le regarde : une vérification `file` sur le teaser termine la quête. Les dossiers diffèrent entre macOS et Linux, donc chaque preuve s'écrit deux fois, une étape par système avec `os`.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/extensions/alta.world/quests/quests/0/steps/2 -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-agent/video-editor/chart.json#/extensions/alta.world/quests/quests/0/steps/3 -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Fais-la apparaître" id="scene">

Dans l'extension World du chart (`extensions["alta.world"]`), `spawn` pose une chose nouvelle sur la carte, et `scene` se joue quand le chart arrive : la caméra va au bord, le monteur apparaît, l'opérateur parle. Chaque univers nomme la chose nouvelle avec ses propres mots.

<template #code>

<!-- example: examples/chart-agent/video-editor/chart.json#/extensions/alta.world/scene -->
```json [video-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-la" id="verify">

Lance la vérification depuis le dossier du dépôt. Elle vérifie les fichiers du dossier, les parts contre la liste fermée, les preuves et les quêtes contre le jeu.

<template #code>

```sh [Terminal]
alta lint examples/chart-agent/video-editor
```

```text [Sortie]
ok   examples/chart-agent/video-editor (chart)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta dev examples/chart-agent/video-editor">

Ouvre l'adresse affichée, puis la quête **Ton premier montage** dans le journal. Dans la démo, rien ne s'installe sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Une première quête qui finit sur un résultat que la machine voit | Une première quête qui finit sur « J'ai fait » |
| Une étape par système quand un chemin diffère | Une preuve qui ne tient que sur un système, proposée sur les deux |
| Une preuve pour chaque part qui écrit | Une part sans preuve : refusée |
| Le prix en `free` ou `paid` | Un montant dans le chart : c'est le catalogue qui le porte |

Limites connues, dites simplement : un agent ajouté par un chart ne peut pas encore recevoir lui-même une mission ; elle part vers un des agents du jeu (ici, l'opérateur). Une vérification ne s'écrit pas encore par système, d'où les deux étapes.

## Aller plus loin

- [Agent Chart](/fr/reference/standards/chart) : chaque champ, les parts et les preuves.
- [Badges](/fr/marketplace/badges) : d'où vient un chart, et ce que le joueur voit.
- [Erreurs](/fr/reference/errors#standard-chart) : chaque règle de `alta lint` pour un chart.

<NextSteps :items="[
  { title: 'Envoyer un agent en mission', text: 'Comment marche l’étape du teaser.', link: '/world/fr/guides/missions/send-agent', kind: 'guide' },
  { title: 'Publier un chart', text: 'Partage un chart depuis ton propre dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Exécuteurs', text: 'Ce qu’une étape et un chart peuvent lancer.', link: '/fr/reference/standards/executors', kind: 'reference' },
]" />
