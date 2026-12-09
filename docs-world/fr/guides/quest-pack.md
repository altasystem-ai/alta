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

- La commande `alta` (voir [Installer la CLI](https://docs.altasystem.ai/fr/start/install)).
- Le [démarrage rapide](/fr/quickstart) : les quêtes d'un chart s'écrivent de la même façon.
- Lis [Badges](https://docs.altasystem.ai/fr/marketplace/badges) pour voir ce que le joueur voit avant de donner son accord.

</Prereqs>

<Steps>

<Step title="Crée le chart" id="create">

`alta chart new --kind quest-pack` écrit un dossier de chart qui contient un pack de quêtes, prêt à vérifier. Sa `source` garde des valeurs à remplacer jusqu'à ce que tu le publies depuis ton dépôt.

<template #code>

```sh [Terminal]
alta chart new my-chart --kind quest-pack
```

```text [Sortie]
created my-chart/chart.json, my-chart/README.md (chart, id my-chart)
next: edit the texts, then `alta lint my-chart`, then `alta template my-chart`
```

</template>
</Step>

<Step title="Dis ce qu'il est" id="card">

La fiche est ce que montrent la marketplace et le jeu : `id` (en minuscules, le nom du dossier), `version`, `kind` (`agent`, `team`, `module`, `skill`, `quest-pack`, `universe`), un `title` et un `summary` dans chaque langue, et `why`, la raison pour laquelle un joueur le voudrait. Puis `author`, `license` et `price` : `free` ou `paid`. Le montant n'est jamais dans le chart ; c'est le catalogue qui le porte.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/summary -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-data/evening-pack/chart.json#/why -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Déclare les systèmes" id="support">

`support` est obligatoire : les systèmes sur lesquels le chart marche, et s'il marche dans un monde hébergé (`hosted` : `ok`, `limited` avec une note pour Linux, ou `no`). Le jeu le montre avant l'accord, et un joueur sur un autre système le lit clairement.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/support -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Ajoute les quêtes" id="quests">

`branch` contient les quêtes. C'est soit une branche entière, au nom du chart, soit un fragment qui ajoute des quêtes à une branche du jeu. Dans les deux cas, l'`uid` de chaque quête porte l'id du chart : deux charts ne se marchent jamais dessus. Écris la première quête pour qu'elle donne un premier résultat que la machine peut prouver. L'exemple vient d'un chart complet, `evening-pack`, dont les quêtes forment une branche entière (`evening-pack.…`) ; dans le chart écrit par `alta new`, un fragment qui ajoute à `core`, l'`uid` d'une quête est `core.my-chart.<nom>`, comme dans sa première quête.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/branch/quests/0 -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Dis comment il arrive, et la preuve" id="install">

`package` dit ce qui s'installe : `data` pour des quêtes ou un univers, rien à télécharger. `parts` liste les étapes du plan, chacune un exécuteur d'une liste fermée (`item.data` ajoute les quêtes), lancé par le jeu après l'accord du joueur, avec ce qui la défait (`undo`) et les vérifications en lecture seule qui prouvent qu'elle tient (`proof`). `spawn` est la chose qui apparaît sur la carte.

<template #code>

<!-- example: examples/chart-data/evening-pack/chart.json#/parts -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-data/evening-pack/chart.json#/spawn -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Vérifie-le" id="verify">

`alta lint` vérifie la fiche, les systèmes, les parts contre la liste fermée et les quêtes contre le jeu. L'avertissement reste jusqu'à la publication : [Publier un chart](https://docs.altasystem.ai/fr/marketplace/publish) remplit la source.

<template #code>

```sh [Terminal]
alta lint my-chart
```

```text [Sortie]
ok   my-chart (chart)
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 0 errors, 1 warning
```

</template>
</Step>

</Steps>

<TryIt cmd="alta dev my-chart">

Ouvre l'adresse affichée : les quêtes du chart sont dans le journal, comme si le joueur l'avait ajouté. Rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| `package: data` et des parts `item.data` pour des quêtes ou un univers | Un autre exécuteur dans un chart de données : refusé |
| Des parts de la liste fermée, chacune avec sa carte de plan et sa preuve | Une commande à toi : un chart n'exécute jamais de code |
| Un dossier qui porte l'`id` du chart | Un dossier d'un autre nom : refusé |
| Un `undo` que l'exécuteur sait vraiment faire | Un retour en arrière qui promet plus que l'exécuteur ne sait défaire : refusé |

## Aller plus loin

- [Agent Chart](https://docs.altasystem.ai/fr/reference/standards/chart) : chaque champ d'un chart et du catalogue.
- [Badges](https://docs.altasystem.ai/fr/marketplace/badges) : ce que le joueur voit et accepte.
- [Erreurs](https://docs.altasystem.ai/fr/reference/errors#standard-chart) : chaque règle de `alta lint` pour un chart.

<NextSteps :items="[
  { title: 'Publier un chart', text: 'Épingle ton chart sur un commit et liste-le dans un dépôt.', link: 'https://docs.altasystem.ai/fr/marketplace/publish', kind: 'guide' },
  { title: 'Un agent métier payant, de bout en bout', text: 'Un chart qui ajoute un agent et prouve son premier résultat.', link: 'https://docs.altasystem.ai/fr/charts/guides/business-agent', kind: 'guide' },
  { title: 'Agent Chart', text: 'Chaque champ d’un chart.', link: 'https://docs.altasystem.ai/fr/reference/standards/chart', kind: 'reference' },
]" />
