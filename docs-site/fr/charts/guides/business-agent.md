---
title: "Construire un agent métier"
type: guide
split: true
aside: false
description: "Lire l'exemple du monteur vidéo champ par champ : où il marche, son agent, ses parties et ses preuves, ses données pour les apps. La vente n'est pas ouverte."
---

# Construire un agent métier

À la fin de cette page, un chart d'agent métier complet, le monteur vidéo, a été lu champ par champ et vérifié avec `alta lint`. Une personne dépose des rushes dans un dossier et récupère un teaser monté. Chacun de ses éléments est un champ du standard : un autre agent s'écrit de la même façon.

<Callout type="soon">

**Les charts payants ne sont pas encore ouverts.** L'exemple dit `"price": "paid"` : le standard a ce champ, et `alta lint` l'accepte. Vendre un chart n'est pas possible. Chaque chart du store est gratuit, et un dépôt communautaire refuse une version payante (<ErrorRef id="index.price" />). Voir [ce qui marche aujourd'hui](#today).

</Callout>

<Prereqs time="25 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta chart new`, `alta lint` et `alta template`.
- Un clone du dépôt (`git clone https://github.com/altasystem-ai/alta.git`) : l'exemple est dans `examples/chart-agent/teaser-editor/`, et les commandes de cette page se lancent depuis le dossier du dépôt.

</Prereqs>

<Steps>

<Step title="Dire où il marche" id="support">

Cet agent marche sur un Mac à puce Apple, macOS 14 ou plus récent, et sur Linux. Sur une machine hébergée, il est `limited` : la note dit ce qui change, avec des mots que le propriétaire lit à l'étape d'accord.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/support -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Déclarer l'agent et son automatisation" id="agent">

`agents` déclare l'agent lui-même : son nom, les fichiers de ses instructions (dans `agents/editor/`) et les outils qu'il peut utiliser. Il réfléchit avec le modèle que le propriétaire a choisi. `automations` déclare ce qui le réveille : ici, toutes les 15 minutes, un prompt tiré d'un fichier du chart.

Le moteur déduit le reste : l'étape qui crée l'agent, celle qui allume l'automatisation, la façon d'annuler chacune, et les vérifications qui prouvent qu'elles tiennent.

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

<Step title="Dire quoi surveiller, et ce que seul Alta OS connaît" id="parts">

`checks` dit ce que le chart surveille une fois installé : ici, que l'automatisation a bien tourné, avec une heure de retard au plus. Voir [Preuves](/fr/charts/concepts/proofs).

Ce que seul Alta OS connaît va dans son extension, `ai.altasystem.engine` : ici, le `role` de l'agent, qu'une app peut montrer.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/agents -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

<!-- example: examples/chart-agent/teaser-editor/chart.json#/checks -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Porter des données pour une app" id="extensions">

`extensions` contient des données pour les apps qui les lisent, sous l'id de chaque app : ici, ce qu'une app montre du monteur une fois le chart installé. Le protocole ne vérifie que leur enveloppe ; l'app qui les lit dit ce qu'elles contiennent et les vérifie.

Ce sont des données : rien n'y est exécuté, et elles ne changent jamais ce que le chart fait sur la machine.

<template #code>

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/alta.world/spawn -->
```json [teaser-editor/chart.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Le vérifier" id="verify">

Lancer la vérification depuis le dossier du dépôt. Elle vérifie les fichiers du dossier, les parties contre la liste fermée, les preuves, et chaque extension contre les vérifications de l'app qui la lit.

La première ligne commence par `ok`, et la dernière ne compte ni erreur ni avertissement. Un chart qui échoue affiche `FAIL`, puis une ligne par problème avec sa règle et sa correction : [Erreurs](/fr/reference/errors#standard-chart).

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

La commande affiche le plan qu'un propriétaire lit avant d'installer : le runtime, le besoin et sa connexion, la valeur `rushes`, trois parties et la façon d'annuler chacune, et les preuves. Rien n'est installé.

</TryIt>

## Ce qui marche aujourd'hui, et ce qui ne marche pas {#today}

| Aujourd'hui | Pas encore ouvert |
|---|---|
| Écrire un chart comme celui-ci et le vérifier avec `alta lint` | Vendre un chart : aucun paiement n'existe pour les charts |
| Lire son plan avec `alta template` | Une version payante dans le store : chaque chart y est gratuit |
| L'empaqueter avec `alta package`, et [le partager](/fr/charts/guides/share) | Une version payante dans un dépôt communautaire : son index la refuse |
| [Le publier](/fr/marketplace/publish) avec `"price": "free"` | |

Pour publier un chart aujourd'hui, écrire `"price": "free"`. Le champ prend `free` ou `paid`, jamais un montant : un montant relève d'un catalogue. Ce qu'un propriétaire voit de la provenance d'un chart : [Badges](/fr/marketplace/badges).

## Pièges

| À faire | À éviter |
|---|---|
| Une preuve qui lit un résultat que la machine montre | Une preuve qui croit ce que l'agent dit avoir fait |
| Un `support` qui dit `limited`, avec une note, là où un chemin diffère | Un chart qui annonce tous les systèmes et échoue sur l'un |
| Une preuve pour chaque partie qui écrit | Une partie sans preuve : refusée (<ErrorRef id="chart.part-proof" />) |
| Le prix en `free` ou `paid` | Un montant dans le chart (<ErrorRef id="chart.price" />) |

<NextSteps :items="[
  { title: 'Déclarer les réparations', text: 'Une preuve alive, et ce qui peut être réparé sans demander.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Publier un chart', text: 'Lister un chart gratuit dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Agent Chart', text: 'Chaque champ, les parties et les preuves.', link: '/fr/reference/standards/chart', kind: 'reference' },
]" />
