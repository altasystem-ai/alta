---
title: Ce que fait un chart
type: guide
description: "Déclarer les rubriques d'un brief ou d'un rapport. Un modèle les remplit, et Alta en fait une page, un message ou un texte à dire, que le propriétaire adapte."
---

# Ce que fait un chart

À la fin de cette page, le chart fait une sélection toujours bien présentée : ses rubriques sont nommées, un modèle les remplit, et Alta met en page, compte les pages et coupe ce qui dépasse.

Un chart qui envoie un simple message n'a pas besoin de cette page.

<Prereqs time="15 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart avec une automatisation : [Automatisations](/fr/charts/guides/automations). Ici, c'est `reading-digest`.
- Pour l'essayer depuis son dossier : une machine avec Alta OS ([Installer Alta OS](/fr/start/alta-os)), qui a la commande `alta-output`. Écrire le chart et lancer `alta lint` n'en demandent pas.

</Prereqs>

<Steps>

<Step title="Nommer les rubriques" id="declare">

La mise en page est une extension du format, `ai.altasystem.output`. La nommer dans `requires`, à la racine de `chart.json`, avec celle du moteur :

<!-- example: examples/chart-module/reading-digest/chart.json#/requires -->
```json [chart.json : requires]
(drawn from the example)
```

<!-- example: examples/chart-module/reading-digest/chart.json#/extensions/ai.altasystem.output/output -->
```json [chart.json : extensions → ai.altasystem.output → output]
(drawn from the example)
```

- `sections` : ce qu'il peut contenir. Le `type` dit ce que sont les données, et Alta les dessine : `text`, `callout`, `list`, `checklist`, `timeline`, `facts` ou `lines`. `ask` dit au modèle quoi y écrire.
- `editions` : ce qu'il fait, par exemple un matin et un soir. `required` liste ce que le propriétaire ne peut pas retirer.
- `cut` : ce qui raccourcit d'abord quand la page est trop longue.
- `theme` : un petit fichier CSS, pour les couleurs et les polices. Il est facultatif.

</Step>

<Step title="Dire quelle édition fait l'automatisation" id="edition">

<!-- example: examples/chart-module/reading-digest/chart.json#/extensions/ai.altasystem.engine/automations -->
```json [chart.json : extensions → ai.altasystem.engine → automations]
(drawn from the example)
```

L'automatisation elle-même, son heure et son prompt, est dans `automations` à la racine, comme dans tout chart. Le prompt dit quel est le travail et que faire du résultat, et rien de la mise en page. Alta ajoute le reste avant lui.

<!-- example: examples/chart-module/reading-digest/automations/reading-digest.message.md -->
```md [automations/reading-digest.message.md]
(drawn from the example)
```

</Step>

<Step title="L'essayer depuis son dossier" id="try">

```sh [Terminal]
alta lint reading-digest
alta-output start reading-digest daily --from reading-digest
```

La deuxième commande affiche ce qui est dit au modèle : chaque rubrique, la forme de ses données, et le fichier à écrire. Écrire ce fichier à la main une fois, puis faire la sélection :

```sh [Terminal]
alta-output make reading-digest daily --from reading-digest
```

Elle affiche le fichier de chaque rendu, ou chaque chose à corriger.

</Step>

</Steps>

## Ce que le propriétaire peut changer

Tout ce qui n'est pas interdit, en [parlant avec un agent](/fr/charts/guides/personalise) : les rubriques et leur ordre, leurs titres, leur longueur, le nom de l'édition, la langue, le nombre de pages dans la limite fixée, et le choix entre une page, un message ou un texte à dire.

Il peut aussi demander quelque chose d'imprévu, le prix d'une monnaie en haut de la page par exemple. Son agent ajoute une rubrique à lui, ou écrit un petit programme qui en donne les données. Alta lance ce programme une fois avant de le garder. S'il échoue un jour, la sélection arrive sans cette rubrique et l'agent est chargé de le réparer. `custom` limite ces rubriques, et `"custom": { "max": 0 }` les interdit.

## Quand le chart change

Les rubriques changent librement dans une nouvelle version. Pour en renommer une, ajouter `"renamed": { "<ancien id>": "<nouvel id>" }` : ce que les propriétaires ont choisi suit. Ce qui n'existe plus est mis de côté, et la sélection se fait comme d'habitude.

Toutes les règles : [Output](/reference/advanced/specs/alta-chart-extensions-0.2#_9b-output) dans le standard.

<NextSteps :items="[
  { title: 'Personnaliser un chart', text: 'La conversation où le propriétaire dit ce qu’il attend.', link: '/fr/charts/guides/personalise', kind: 'guide' },
  { title: 'Automatisations', text: 'Quand la sélection se fait, et ce qui lui est demandé.', link: '/fr/charts/guides/automations', kind: 'guide' },
]" />
