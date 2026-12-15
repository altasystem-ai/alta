---
title: "Un agent métier payant, de bout en bout"
type: guide
split: true
aside: false
description: "L'exemple du monteur vidéo : un chart d'agent payant qui ajoute un agent et son automatisation, prouve chaque part et porte des données pour les apps qui le montrent."
---

# Un agent métier payant, de bout en bout

Tu suis un chart payant complet, le monteur vidéo : une personne dépose des rushes dans un dossier et récupère un teaser monté. Le chart ajoute un agent, allume une automatisation qui surveille le dossier, prouve chaque part en lisant la machine, et porte des données pour les apps qui le montrent. Chaque partie est un champ du standard : ton propre agent s'écrit de la même façon.

<Prereqs time="25 minutes">

- [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- Le dépôt cloné (voir [Installer la CLI](/fr/start/install)) : l'exemple est dans `examples/chart-agent/teaser-editor/`.

</Prereqs>

<Steps>

<Step title="Dis où elle marche" id="support">

Cet agent marche sur les Mac récents à puce Apple et sur Linux. Sur une machine hébergée, il est `limited` : la note dit ce qui change, avec des mots que le propriétaire lit avant de donner son accord.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/support -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Déclare l'agent et son automatisation" id="agent">

`agents` déclare l'agent lui-même : son nom, les fichiers de son dossier (`agents/editor/`), son modèle et les outils qu'il peut ou ne peut pas utiliser. `automations` déclare ce qui le réveille : ici, toutes les 15 minutes, un message tiré d'un fichier du chart. Rien n'est encore créé ; ce sont des déclarations que les parts utilisent.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/agents -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-agent/teaser-editor/chart.json#/automations -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Parts, retour en arrière, preuve" id="parts">

`parts` liste les étapes du plan, chacune un exécuteur de la liste fermée, lancé après l'accord du propriétaire : créer l'agent, puis allumer l'automatisation. Chaque part dit comment elle se défait (`archive` garde le dossier de l'agent ; rien n'est supprimé) et les vérifications en lecture seule qui prouvent qu'elle tient. `proofs` dit quand le chart est installé, prêt et toujours en vie.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/parts -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-agent/teaser-editor/chart.json#/proofs -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Porte des données pour une app" id="extensions">

`extensions` contient des données pour les apps qui les lisent, sous l'id de chaque app : ici, ce qu'une app montre du monteur une fois le chart installé, et les étapes qui mènent une personne à un premier teaser. Le protocole ne vérifie que leur enveloppe ; l'app qui les lit dit ce qu'elles contiennent et les vérifie. Ce sont des données : rien n'y est exécuté, et elles ne changent jamais ce que le chart fait sur la machine.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/spawn -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-la" id="verify">

Lance la vérification depuis le dossier du dépôt. Elle vérifie les fichiers du dossier, les parts contre la liste fermée, les preuves, et chaque extension contre les vérifications de l'app qui la lit.

<template #code>

```sh [Terminal]
alta lint examples/chart-agent/teaser-editor
```

```text [Sortie]
ok   examples/chart-agent/teaser-editor (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1], agents[0].permissions.tools.allow[2])
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta template examples/chart-agent/teaser-editor">

Il affiche le plan qu'un propriétaire accepte : le runtime, les valeurs, la connexion, les trois parts avec leur annulation, et les preuves. Rien ne s'installe sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Une preuve qui lit un résultat que la machine montre | Une preuve qui croit ce que l'agent dit avoir fait |
| Un `support` qui dit `limited`, avec une note, là où un chemin diffère | Un chart qui annonce tous les systèmes et échoue sur l'un |
| Une preuve pour chaque part qui écrit | Une part sans preuve : refusée |
| Le prix en `free` ou `paid` | Un montant dans le chart : c'est le catalogue qui le porte |

## Aller plus loin

- [Agent Chart](/fr/reference/standards/chart) : chaque champ, les parts et les preuves.
- [Badges](/fr/marketplace/badges) : d'où vient un chart, et ce que le propriétaire voit.
- [Erreurs](/fr/reference/errors#standard-chart) : chaque règle de `alta lint` pour un chart.

<NextSteps :items="[
  { title: 'Dire comment ton chart se répare', text: 'Une preuve alive, et ce qui peut être réparé sans demander.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Publier un chart', text: 'Partage un chart depuis ton propre dépôt.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Exécuteurs', text: 'Ce qu’une étape et un chart peuvent lancer.', link: '/fr/reference/standards/executors', kind: 'reference' },
]" />
