---
title: "Agent Chart"
type: reference
outline: [2, 3]
description: "Le standard des Agent Charts : ce qu'est un chart, qui l'a fait, ce qu'il ajoute à un monde, comment chaque partie est prouvée et défaite ; le catalogue et le droit d'utilisation ; chaque champ, chaque règle, chaque version."
---

# Agent Chart {#top}

Un Agent Chart est ce que tu ajoutes à ton monde, depuis ton propre dossier ou depuis un dépôt de charts : un agent, une équipe, un module, une compétence, un pack de quêtes ou un univers. Un chart est un dossier : `chart.json` et les fichiers qu'il nomme. Il dit ce qu'il est et qui l'a fait, où il tourne, les parties qu'il ajoute (chacune un exécuteur d'une liste fermée, lancé après ton accord, avec la vérification en lecture seule qui la prouve), comment chaque partie se défait, et comment le jeu voit qu'il est en vie. Il ne contient jamais de code exécuté.

| | |
|---|---|
| **Standard** | `alta.chart/0.1` (l'index d'un dépôt : `alta.index/0.1` ; la liste depuis laquelle une machine installe : `alta.catalog/0.2` ; le droit d'utiliser un chart payant : `alta.license/0.2`) |
| **Fichier** | `chart.json`, dans un dossier qui porte l'`id` du chart |
| **Le créer** | `alta chart new my-chart --kind quest-pack` |
| **Le vérifier** | `alta lint my-chart` |
| **Le partager** | `alta package my-chart` (une archive et son empreinte) · `alta publish my-chart` (le bloc `source`, depuis git) |
| **Schéma JSON** | [alta.chart.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.chart.schema.json) |
| **Spécification complète** | [alta.chart/0.1](/reference/advanced/specs/alta-chart-0.1) |

## Exemple minimal

Le plus petit chart qui passe `alta lint` : un pack de quêtes, des données seulement, qui ajoute une quête à la branche `core` et n'installe rien sur la machine.

<!-- example: examples/minimal/my-chart/chart.json -->
```json [my-chart/chart.json]
(tiré de l'exemple)
```

## Champs

### Chart {#chart}

`kind` et `package` vont ensemble : un `quest-pack` ou un `universe` n'est que des données (`package.type: "data"`, des parties `item.data` seulement, aucune capacité) ; un `agent`, une `team`, un `module` ou un `skill` ajoute des choses à la machine par ses parties. Un chart `origin: "community"` vient de n'importe quel dépôt git, a besoin de sa `source`, et n'est jamais `verified`.

<FieldTable schema="alta.chart" object="chart" />

### Services en ligne {#online-services}

Ce dont le chart a besoin hors de la machine, en deux clés : [`locality`](#chart-locality), un mot sur lequel on filtre (`local`, `local-first` ou `cloud`), et [`external.services`](#chart-external-services), les services en ligne derrière ce mot : pourquoi le chart parle à chacun, ses hôtes, quand (`install`, `run`), s'il faut un compte, et ce qui sort de la machine. `alta lint` calcule le plancher d'après ce que le chart nomme, et refuse un chart qui se dit plus local que ça, ou un usage du réseau qu'aucun service ne couvre. Les charts de données (`quest-pack`, `universe`, `cosmetic`) ne disent ni l'une ni l'autre.

<!-- example: docs-site/.generated/services/telegram.json -->
```json [chart.json : external.services[0]]
(drawn from the example)
```

Les niveaux, le plancher et ce qui n'est pas vérifié : [Localité et services en ligne](/fr/charts/concepts/locality). Pas à pas : [Dire ce que ton chart utilise en ligne](/fr/charts/guides/declare-services).

### Éditeur {#publisher}

Qui publie le chart, tel qu'un [dépôt de charts](/fr/marketplace/) le liste : [`publisher.id`](#chart-publisher-id) (lettres minuscules, chiffres et tirets), un `name` et une `url` en https, jamais une adresse e-mail. L'index donne à chaque éditeur un niveau (`official`, `verified`, `community`), qui devient le [badge](/fr/marketplace/badges) du chart ; un chart ne déclare jamais son propre niveau. Sans `publisher`, l'index prend `author`. `homepage`, `keywords`, `categories` (une liste fermée), `icon` et `changes` aident à trouver un chart et à juger une nouvelle version ; tous sont facultatifs.

<!-- example: examples/chart-agent/morning-brief/chart.json#/publisher -->
```json [chart.json : publisher]
(drawn from the example)
```

### Source {#chartsource}

<FieldTable schema="alta.chart" object="chartSource" />

### Partie {#part}

<FieldTable schema="alta.chart" object="part" />

### Agent {#agent}

<FieldTable schema="alta.chart" object="agent" />

### Valeur {#value}

Une valeur que tu donnes à l'installation (un choix, un texte, un nombre), utilisée par les parties sous la forme `$nom`.

<FieldTable schema="alta.chart" object="value" />

### Besoin {#need}

Ce dont le chart a besoin, un esprit ou un canal, lié par le propriétaire à un fournisseur ; nommé ailleurs `"need:<id>"`. La sorte vient de l'id (`mind`, `channel`, `<sorte>-<nom>`) ; `{}` ou `true` prend n'importe quel fournisseur et le choix du propriétaire. Vois [Besoins](/fr/charts/concepts/needs).

<FieldTable schema="alta.chart" object="need" />

### Connexion {#signin}

Une connexion dont le chart a besoin, faite par un exécuteur de connexion ; jamais un secret dans le chart.

<FieldTable schema="alta.chart" object="signin" />

### Automatisation {#automation}

Ce qui réveille un agent du chart : un horaire et un message tiré d'un fichier du chart.

<FieldTable schema="alta.chart" object="automation" />

### Service {#service}

Un programme du chart qui tourne en continu, et comment le jeu le voit tourner.

<FieldTable schema="alta.chart" object="service" />

### Point d'accroche {#hook}

Un endroit où un autre chart, ou toi, peut ajouter quelque chose à celui-ci.

<FieldTable schema="alta.chart" object="hook" />

### Preuve de vie {#alive}

Une vérification peu coûteuse, répétée, qui dit que le chart marche encore.

<FieldTable schema="alta.chart" object="alive" />

### Réparation {#repair}

Une réparation d'une liste fermée que le jeu peut proposer quand une preuve de vie échoue.

<FieldTable schema="alta.chart" object="repair" />

### Vérification {#check}

Une vérification en lecture seule de la liste fermée, utilisée par les preuves.

<FieldTable schema="alta.chart" object="check" />

### Condition {#when}

Quand une part, une connexion ou une valeur s'applique, selon tes réponses.

<FieldTable schema="alta.chart" object="when" />

### Texte {#text2}

Un texte en anglais et en français.

<FieldTable schema="alta.chart" object="text2" />

### Extension Alta World {#worldextension}

Ce qu'Alta World lit d'un chart, sous `extensions["alta.world"]`. Une app qui ne la lit pas la laisse de côté ; elle ne change jamais ce que le chart fait sur la machine.

<FieldTable schema="alta.chart" object="worldExtension" />

### Catalogue {#catalog}

La liste des charts qu'une machine peut installer, telle que le jeu la lit. Les prix sont ici, jamais dans le chart.

<FieldTable schema="alta.catalog" object="catalog" />

### Licence {#license}

<FieldTable schema="alta.license" object="license" />

Les quêtes d'un chart suivent le [standard des quêtes](/world/fr/reference/standards/quests) ; son univers, le [standard des univers](/world/fr/reference/standards/universe) ; sa scène, le [standard des cinématiques](/world/fr/reference/standards/cinematics). Les règles derrière chacun sont dans la [spécification complète](/reference/advanced/specs/alta-chart-0.1).

## Règles et erreurs

Chaque règle qu'`alta lint` applique aux charts, avec sa section sur la [page des erreurs](/fr/reference/errors#standard-chart).

<StandardRules standard="chart" />

## Exemple complet

<details class="alta-full-example">
<summary>Un chart de la communauté venu d'un dépôt git, épinglé sur un commit</summary>

<!-- example: examples/chart-community/reading-log/chart.json -->
```json [reading-log/chart.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le jeu |
|---|---|---|
| `alta.chart/0.1`, `alta.catalog/0.2`, `alta.license/0.2` | Les charts comme dossiers, la provenance (`origin`, `source`), les parties avec leur preuve et leur annulation, les valeurs, les connexions, les réparations ; le catalogue par dossier de chart et le droit d'utilisation. Ajoutés depuis, facultatifs : `locality`, `external`, `publisher`, `homepage`, `keywords`, `categories`, `icon`, `changes` | actuelle |

## Guides qui l'utilisent

- [Empaqueter un pack de quêtes](/world/fr/guides/quest-pack)
- [Un agent métier payant, de bout en bout](/fr/charts/guides/business-agent)
- [Dire ce que ton chart utilise en ligne](/fr/charts/guides/declare-services)
- [Publier un chart](/fr/marketplace/publish)
