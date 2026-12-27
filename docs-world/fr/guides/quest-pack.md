---
title: "Empaqueter un pack de quêtes"
type: guide
split: true
aside: false
description: "Empaquette des quêtes en un chart que tout le monde peut installer : ce qu'il ajoute à un monde, sur quels systèmes, et comment le jeu prouve qu'il est arrivé. Rien que des données, le chart le plus simple à partager."
---

# Empaqueter un pack de quêtes

Tu empaquettes un pack de quêtes en Agent Chart, prêt pour la marketplace : ce qu'il est, les systèmes qu'il couvre, ce qu'il ajoute au monde du joueur et comment le jeu prouve qu'il est arrivé. Un chart déclare ; il ne contient jamais de code qui s'exécute. Un pack de quêtes n'est fait que de données : la sorte de chart la plus simple, celle que tout le monde peut partager.

<Prereqs time="20 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : elle vérifie et joue tes fichiers avec le jeu qui s'y trouve.
- Le [démarrage rapide](/fr/quickstart) : les quêtes d'un chart s'écrivent de la même façon.
- Lis [Badges](https://docs.altasystem.ai/fr/marketplace/badges) pour voir ce que le joueur voit avant de donner son accord.

</Prereqs>

<Steps>

<Step title="Crée le chart" id="create">

`alta world new content-chart` écrit un dossier de chart qui contient un pack de quêtes, prêt à vérifier.

<template #code>

```sh [Terminal]
alta world new content-chart my-chart
```

```text [Sortie]
created my-chart/chart.json, my-chart/README.md (content-chart, id my-chart)
next: edit the texts, then `alta lint my-chart`, then `alta world dev my-chart`
```

</template>
</Step>

<Step title="Dis ce qu'il est" id="card">

La fiche est ce que montrent la marketplace et le jeu : `name` (en minuscules, le nom du dossier), `version`, `displayName` et `description` dans chaque langue, `author` et `license`. Un pack de quêtes n'a pas d'agent, donc l'extension du moteur donne son `kind` : `content`. L'extension du store porte `why`, la raison pour laquelle un joueur le voudrait, et `price` : `free` ou `paid`. Le montant n'est jamais dans le chart ; c'est le catalogue qui le porte.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/description -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-data/evening-pack/chart.json#/extensions/ai.altasystem.store/why -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Déclare les systèmes" id="support">

`platforms` liste les systèmes sur lesquels le chart marche : `macos`, `linux`, `windows`. Pour en dire plus (une version minimale, une note, ou s'il marche dans un monde hébergé), l'extension du moteur prend `support` à la place. Le jeu le montre avant l'accord, et un joueur sur un autre système le lit clairement.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/extensions/ai.altasystem.engine/support -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Ajoute les quêtes" id="quests">

`extensions["alta.world"].quests` contient les quêtes : ce qu'Alta World lit du chart est dans son extension World. C'est soit une branche entière, au nom du chart, soit un fragment qui ajoute des quêtes à une branche du jeu. Dans les deux cas, l'`uid` de chaque quête porte l'id du chart : deux charts ne se marchent jamais dessus. Écris la première quête pour qu'elle donne un premier résultat que la machine peut prouver. L'exemple vient d'un chart complet, `evening-pack`, dont les quêtes forment une branche entière (`evening-pack.…`) ; dans le chart écrit par `alta world new`, un fragment qui ajoute à `core`, l'`uid` d'une quête est `core.my-chart.<nom>`, comme dans sa première quête.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/extensions/alta.world/quests/quests/0 -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Dis comment il arrive, et la preuve" id="install">

Un chart de contenu ne lance rien sur la machine : aucun agent, aucun programme à télécharger, aucune étape. Le jeu lit son extension World, donc il ne demande aucune permission. `spawn`, dans la même extension, est la chose qui apparaît sur la carte.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/extensions/alta.world/spawn -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-le" id="verify">

`alta lint` vérifie la fiche, les systèmes, les étapes contre la liste fermée et les quêtes contre le jeu. Pour le partager, voir [Publier un chart](https://docs.altasystem.ai/fr/marketplace/publish).

<template #code>

```sh [Terminal]
alta lint my-chart
```

```text [Sortie]
ok   my-chart (chart)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-chart">

Ouvre l'adresse affichée : les quêtes du chart sont dans le journal, comme si le joueur l'avait ajouté. Rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Le kind `content`, les quêtes dans `extensions["alta.world"]` | Une partie, un package ou une capacité dans un chart de contenu : refusé |
| Des parts de la liste fermée, chacune avec sa carte de plan et sa preuve | Une commande à toi : un chart n'exécute jamais de code |
| Un dossier qui porte l'`id` du chart | Un dossier d'un autre nom : refusé |
| Un `undo` que l'exécuteur sait vraiment faire | Un retour en arrière qui promet plus que l'exécuteur ne sait défaire : refusé |

## Aller plus loin

- [Agent Chart](https://docs.altasystem.ai/fr/reference/standards/chart) : chaque champ d'un chart et du catalogue.
- [Badges](https://docs.altasystem.ai/fr/marketplace/badges) : ce que le joueur voit et accepte.
- [Erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-chart) : chaque règle de `alta lint` pour un chart.

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingle ton chart sur un commit et liste-le dans un dépôt.', link: 'https://docs.altasystem.ai/fr/marketplace/publish', kind: 'guide' },
  { title: 'Construire un agent métier', text: 'Un chart qui ajoute un agent et prouve son premier résultat.', link: 'https://docs.altasystem.ai/fr/charts/guides/business-agent', kind: 'guide' },
  { title: 'Agent Chart', text: 'Chaque champ d’un chart.', link: 'https://docs.altasystem.ai/fr/reference/standards/chart', kind: 'reference' },
]" />
