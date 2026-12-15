---
title: "Agent Chart"
type: reference
outline: [2, 3]
description: "Le standard Agent Chart : ce qu'un chart dit, ce qu'il ajoute à une machine, comment chaque partie est prouvée et défaite. Chaque champ, règle et version."
---

# Agent Chart {#top}

Un Agent Chart est ce qu'une personne ajoute à sa machine, depuis son propre dossier ou depuis un dépôt de charts : un agent, une équipe, un module, une compétence, du contenu pour une app, ou un bundle de plusieurs charts. Un chart est un dossier : `chart.json` et les fichiers qu'il nomme. Il dit ce qu'il est et qui l'a fait, où il tourne, les parties qu'il ajoute (chacune un exécuteur d'une liste fermée, lancé après l'accord du propriétaire, avec la vérification en lecture seule qui la prouve), comment chaque partie se défait, et comment le moteur voit qu'il est en vie. Un chart est une donnée : un chart de la communauté ne livre jamais de script lancé à l'installation. Ce qu'il apporte et qui tourne ensuite (les scripts d'un flow, un serveur MCP qu'il nomme) figure sur le plan que le propriétaire accepte.

| | |
|---|---|
| **Standard** | `alta.chart/0.1` (l'index d'un dépôt : `alta.index/0.1` ; la liste depuis laquelle une machine installe : `alta.catalog/0.2` ; le droit d'utiliser un chart payant : `alta.license/0.2`) |
| **Fichier** | `chart.json`, dans un dossier qui porte l'`id` du chart |
| **Le créer** | `alta chart new morning-brief --kind agent` |
| **Le vérifier** | `alta lint morning-brief` |
| **Le partager** | `alta package morning-brief` (une archive et son empreinte) · `alta publish morning-brief` (le bloc `source`, depuis git) |
| **Schéma JSON** | [alta.chart.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.chart.schema.json) |
| **Spécification complète** | [alta.chart/0.1](/reference/advanced/specs/alta-chart-0.1) |

## Exemple minimal

Le chart qu'écrit `alta chart new morning-brief --kind agent` : un agent, l'esprit dont il a besoin, la partie qui le crée, ses preuves. Il passe `alta lint`.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(tiré de l'exemple)
```

## Champs

### Chart {#chart}

`kind` et `package` vont ensemble : un chart `content` n'est que des données pour une app, tout dans ses `extensions` (aucune partie, aucune capacité, `package` absent ou `{ "type": "data" }`) ; un `agent`, une `team`, un `module` ou un `skill` ajoute des choses à la machine par ses parties ; un `bundle` n'a aucune partie à lui, seulement les charts publiés qu'il installe ensemble (`requires.charts`, de 2 à 12). Un chart `origin: "community"` vient de n'importe quel dépôt git, a besoin de sa `source`, et n'est jamais `verified`.

<FieldTable schema="alta.chart" object="chart" />

### Services en ligne {#online-services}

Ce dont le chart a besoin hors de la machine, en deux clés : [`locality`](#chart-locality), un mot sur lequel on filtre (`local`, `local-first` ou `cloud`), et [`external.services`](#chart-external-services), les services en ligne derrière ce mot : pourquoi le chart parle à chacun, ses hôtes, quand (`install`, `run`), s'il faut un compte, et ce qui sort de la machine. `alta lint` calcule le plancher d'après ce que le chart nomme, et refuse un chart qui se dit plus local que ça, ou un usage du réseau qu'aucun service ne couvre. Un chart de contenu ne dit ni l'une ni l'autre.

<!-- example: docs-site/.generated/services/telegram.json -->
```json [chart.json : external.services[0]]
(tiré de l'exemple)
```

Les niveaux, le plancher et ce qui n'est pas vérifié : [Localité et services en ligne](/fr/charts/concepts/locality). Pas à pas : [Déclarer les services en ligne](/fr/charts/guides/declare-services).

### Éditeur {#publisher}

Qui publie le chart, tel qu'un [dépôt de charts](/fr/marketplace/) le liste : [`publisher.id`](#chart-publisher-id) (lettres minuscules, chiffres et tirets), un `name` et une `url` en https, jamais une adresse e-mail. L'index donne à chaque éditeur un niveau (`official`, `verified`, `community`), qui devient le [badge](/fr/marketplace/badges) du chart ; un chart ne déclare jamais son propre niveau. Sans `publisher`, l'index prend `author`. `homepage`, `keywords`, `categories` (une liste fermée), `icon` et `changes` aident à trouver un chart et à juger une nouvelle version ; tous sont facultatifs. `previews` montre ce que fait le chart avant son ajout (1 à 6 images ou sons courts du chart, chacun pouvant suivre un choix avec `when`), et `"status": "soon"` annonce un chart avant qu'il soit prêt : il n'est jamais installable.

<!-- example: examples/chart-agent/morning-brief/chart.json#/publisher -->
```json [chart.json : publisher]
(tiré de l'exemple)
```

### Source {#chartsource}

<FieldTable schema="alta.chart" object="chartSource" />

### Partie {#part}

<FieldTable schema="alta.chart" object="part" />

### Agent {#agent}

<FieldTable schema="alta.chart" object="agent" />

### Valeur {#value}

Une valeur que le propriétaire donne à l'installation (un choix, un texte, un nombre), utilisée par les parties sous la forme `$nom`.

<FieldTable schema="alta.chart" object="value" />

### Besoin {#need}

Ce dont le chart a besoin, un esprit ou un canal, lié par le propriétaire à un fournisseur ; nommé ailleurs `"need:<id>"`. La sorte vient de l'id (`mind`, `channel`, `<sorte>-<nom>`) ; `{}` ou `true` prend n'importe quel fournisseur et le choix du propriétaire. Voir [Besoins](/fr/charts/concepts/needs).

<FieldTable schema="alta.chart" object="need" />

### Ressources {#resources}

Ce dont le chart a besoin de la machine (processeur, mémoire, disque, GPU, architecture), écrit comme les requêtes de Kubernetes. La machine du propriétaire est mesurée, jamais devinée, et comparée à ces besoins. Voir [resources](/reference/advanced/specs/resources).

<FieldTable schema="alta.chart" object="resources" />

### Connexion {#signin}

Une connexion dont le chart a besoin, faite par un exécuteur de connexion ; jamais un secret dans le chart.

<FieldTable schema="alta.chart" object="signin" />

### Automatisation {#automation}

Ce qui réveille un agent du chart : un horaire et un message tiré d'un fichier du chart.

<FieldTable schema="alta.chart" object="automation" />

### Événement {#chartevent}

Ce que les agents et les programmes du chart disent être arrivé : un nom et les faits qu'il porte. Voir [Émettre des événements](/fr/charts/guides/emit-events).

<FieldTable schema="alta.chart" object="chartEvent" />

### Pair d'un échange {#threadpeer}

Un agent du même espace que nomme le bloc `threads` d'un agent, sous l'une de trois formes. Voir [Des agents qui se parlent](/fr/charts/guides/agent-threads).

<FieldTable schema="alta.chart" object="threadPeer" />

### Tâche d'un échange {#threadtask}

Un travail qu'un agent accepte dans un échange, des agents auxquels il répond.

<FieldTable schema="alta.chart" object="threadTask" />

### Service {#service}

Un programme du chart qui tourne en continu, et comment le moteur le voit tourner.

<FieldTable schema="alta.chart" object="service" />

### Point d'accroche {#hook}

Un endroit où un autre chart, ou le propriétaire, peut ajouter quelque chose à celui-ci.

<FieldTable schema="alta.chart" object="hook" />

### Preuve de vie {#alive}

Une vérification peu coûteuse, répétée, qui dit que le chart marche encore.

<FieldTable schema="alta.chart" object="alive" />

### Réparation {#repair}

Une réparation d'une liste fermée que le moteur peut proposer quand une preuve de vie échoue.

<FieldTable schema="alta.chart" object="repair" />

### Vérification {#check}

Une vérification en lecture seule de la liste fermée, utilisée par les preuves.

<FieldTable schema="alta.chart" object="check" />

### Condition {#when}

Quand une partie, une connexion ou une valeur s'applique, selon les réponses du propriétaire.

<FieldTable schema="alta.chart" object="when" />

### Texte {#text2}

Un texte en anglais et en français.

<FieldTable schema="alta.chart" object="text2" />

### Catalogue {#catalog}

La liste des charts qu'une machine peut installer, telle que le moteur la lit. Les prix sont ici, jamais dans le chart.

<FieldTable schema="alta.catalog" object="catalog" />

### Licence {#license}

<FieldTable schema="alta.license" object="license" />

Ce qu'un chart de contenu porte dans ses `extensions` est spécifié et vérifié par l'app qui le lit ; le protocole ne vérifie que l'enveloppe. Les règles derrière chaque champ sont dans la [spécification complète](/reference/advanced/specs/alta-chart-0.1).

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

| Version | Ce qu'elle ajoute | Lue par le moteur |
|---|---|---|
| `alta.chart/0.1`, `alta.catalog/0.2`, `alta.license/0.2` | Les charts comme dossiers, la provenance (`origin`, `source`), les parties avec leur preuve et leur annulation, les valeurs, les connexions, les réparations ; le catalogue par dossier de chart et le droit d'utilisation. Ajoutés depuis, facultatifs : `locality`, `external`, `publisher`, `homepage`, `keywords`, `categories`, `icon`, `changes`, `previews`, `status: soon` | actuelle |

## Guides qui l'utilisent

- [Démarrage rapide](/fr/start/quickstart)
- [Construire un agent métier](/fr/charts/guides/business-agent)
- [Réunir un service entier en un bundle](/fr/charts/guides/bundle)
- [Déclarer les services en ligne](/fr/charts/guides/declare-services)
- [Publier un chart](/fr/marketplace/publish)
