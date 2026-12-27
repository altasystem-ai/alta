---
title: "Agent Chart"
type: reference
outline: [2, 3]
description: "Le standard Agent Chart : qui est l'agent, ce dont il a besoin, ce qu'il demande et ce qu'il fait tout seul. Chaque champ, chaque extension, chaque règle."
---

# Agent Chart {#top}

Un Agent Chart est ce qu'une personne ajoute à sa machine : un agent, une équipe, un module, un skill, du contenu pour une app, ou un bundle de plusieurs charts. C'est un dossier : `chart.json` et les fichiers qu'il nomme. `chart.json` a un noyau court, le même pour tous les moteurs, et des `extensions`, pour ce que seul un moteur, un store ou une app lit. Le moteur déduit le reste : les étapes de l'installation, leur ordre, comment chacune s'annule et se prouve. Un chart est une donnée : l'installer ne lance aucun de ses fichiers. Ce qu'il apporte et qui tourne ensuite (les scripts d'un flow, un serveur MCP d'un plugin) figure sur le plan que le propriétaire accepte.

| | |
|---|---|
| **Standard** | `alta.chart/0.2` (l'index d'un dépôt : `alta.index/0.1` ; la liste depuis laquelle une machine installe : `alta.catalog/0.2` ; le droit d'utiliser un chart payant : `alta.license/0.2`) |
| **Fichier** | `chart.json`, dans un dossier qui porte le `name` du chart |
| **Le créer** | `alta chart new morning-brief --kind agent` |
| **Le vérifier** | `alta lint morning-brief` |
| **Le partager** | `alta package morning-brief` (une archive et son empreinte) · `alta publish morning-brief` (le pointeur vers son commit, depuis git) |
| **Schéma JSON** | [alta.chart.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.chart.schema.json) |
| **Spécification complète** | [alta.chart/0.2](/reference/advanced/specs/alta-chart-0.2) · [ses extensions](/reference/advanced/specs/alta-chart-extensions-0.2) |

## Exemple minimal

Le chart qu'écrit `alta chart new morning-brief --kind agent` : un agent, ses instructions, un outil. Il passe `alta lint`.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(tiré de l'exemple)
```

## Le noyau {#core}

### Chart {#chart}

Seuls `schema`, `name`, `version`, `description`, `author` et `license` sont demandés à tous les charts. Un seul agent s'écrit `agent` ; plusieurs, `agents`, chacun sous son id. Un champ inconnu est refusé : ce qui n'est pas dans ce tableau va dans une extension.

<FieldTable schema="alta.chart" object="chart" />

### Agent {#core-agent}

Qui est l'agent et ce qu'il peut utiliser. `instructions` nomme un fichier, ou plusieurs, réunis dans l'ordre. Voir [Anatomie d'un chart](/fr/charts/concepts/anatomy).

<FieldTable schema="alta.chart" object="core-agent" />

### Plugin {#core-plugin}

Un plugin du dossier `plugins/<nom>/` est trouvé du seul fait d'être là. Une entrée ici ne fait qu'y ajouter, comme la version d'un paquet. Voir [Mettre un plugin dans un chart](/fr/marketplace/install-a-plugin#chart).

<FieldTable schema="alta.chart" object="core-plugin" />

### Besoin {#core-need}

Ce que le propriétaire lie à un fournisseur : un `model` ou un `channel`. La sorte vient de l'id (`model`, `channel`, `model-<nom>`). Voir [Besoins](/fr/charts/concepts/needs).

<FieldTable schema="alta.chart" object="core-need" />

### Question {#core-question}

Ce que le chart demande à l'installation, utilisé comme `$nom`. Jamais un secret. Voir [Questions](/fr/charts/concepts/values).

<FieldTable schema="alta.chart" object="core-question" />

### Automatisation {#core-automation}

Quand l'agent travaille tout seul, et ce qui lui est dit alors. Voir [Lancer à heure fixe](/fr/charts/guides/automations).

<FieldTable schema="alta.chart" object="core-automation" />

### Vérification {#core-check}

Ce qu'il faut surveiller après l'installation, en lecture seule. Voir [Preuves](/fr/charts/concepts/proofs).

<FieldTable schema="alta.chart" object="core-check" />

## L'extension du moteur {#engine}

Ce que seul Alta OS fait va dans `extensions["ai.altasystem.engine"]`, avec son nom dans `requires` quand le chart ne peut pas s'en passer. Ses mots sont ceux du moteur : un modèle est un besoin `mind`, une étape est une partie (`part`). Ce que le noyau dit déjà (le nom d'un agent, ses instructions, ses outils) ne s'y écrit pas de nouveau : `agents.<id>`, `automations.<id>` et `values.<question>` ne font qu'y ajouter. Tous les champs : [les extensions](/reference/advanced/specs/alta-chart-extensions-0.2).

### Services en ligne {#online-services}

Le moteur lit tout seul les services du modèle, du canal et des serveurs MCP, et déduit à quel point le chart est local (`local`, `local-first`, `cloud`). `external.services` nomme ceux que seul l'auteur connaît : pourquoi le chart parle à chacun, ses hôtes, quand (`install`, `run`), s'il faut un compte, et ce qui sort de la machine. Un chart peut promettre un niveau dans `locality` ; `alta lint` refuse une promesse que le chart ne tient pas.

<!-- example: docs-site/.generated/services/external.json -->
```json [chart.json : extensions → ai.altasystem.engine]
(tiré de l'exemple)
```

Les niveaux, le plancher et ce qui n'est pas vérifié : [Localité et services en ligne](/fr/charts/concepts/locality). Pas à pas : [Déclarer les services en ligne](/fr/charts/guides/declare-services).

### Partie {#part}

Une étape que le moteur ne peut pas déduire, avec son exécuteur, son annulation et sa preuve. Les étapes courantes ne s'écrivent jamais : créer un agent, activer une automatisation, enregistrer un serveur.

<FieldTable schema="alta.chart" object="part" />

### Agent {#agent}

<FieldTable schema="alta.chart" object="agent" />

### Valeur {#value}

Ce que `values.<question>` peut ajouter à une question : d'où vient sa réponse, une icône par choix, une condition.

<FieldTable schema="alta.chart" object="value" />

### Besoin {#need}

Les besoins pour lesquels le noyau n'a pas de mot (un navigateur, une base de données, des embeddings…), et ce qui peut s'ajouter à un modèle ou à un canal ; nommés ailleurs `"need:<id>"`. Voir [Besoins](/fr/charts/concepts/needs).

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

## L'extension du store {#store}

Ce qu'une bibliothèque montre va dans `extensions["ai.altasystem.store"]` : `why`, `icon`, `categories` (une liste fermée), `previews`, `changes`, `price`, `privacy`, et `"status": "soon"` pour un chart annoncé avant d'être prêt. Un chart ne dit jamais qui le publie, d'où il vient ni qu'il a été relu : un [dépôt de charts](/fr/marketplace/) le dit, et donne son [badge](/fr/marketplace/badges). L'id de l'éditeur est fait du nom de l'auteur.

## À côté du chart {#beside}

### Catalogue {#catalog}

La liste des charts qu'une machine peut installer, telle que le moteur la lit. Les prix sont ici, jamais dans le chart.

<FieldTable schema="alta.catalog" object="catalog" />

### Licence {#license}

<FieldTable schema="alta.license" object="license" />

Ce qu'un chart de contenu porte dans ses `extensions` est spécifié et vérifié par l'app qui le lit ; le protocole ne vérifie que l'enveloppe. Les règles derrière chaque champ sont dans la [spécification complète](/reference/advanced/specs/alta-chart-0.2).

## Règles et erreurs

Chaque règle qu'`alta lint` applique aux charts, avec sa section sur la [page des erreurs](/fr/reference/errors#standard-chart).

<StandardRules standard="chart" />

## Exemple complet

<details class="alta-full-example">
<summary>Un chart de contenu pour une app</summary>

<!-- example: examples/chart-community/reading-log/chart.json -->
```json [reading-log/chart.json]
(tiré de l'exemple)
```

</details>

## Versions

| Version | Ce qu'elle ajoute | Lue par le moteur |
|---|---|---|
| `alta.chart/0.2` | Un noyau court et des `extensions` ; les étapes, leur ordre, leur annulation et les preuves courantes sont déduits | actuelle |
| `alta.catalog/0.2`, `alta.license/0.2` | Le catalogue par dossier de chart et le droit d'utilisation | actuelle |

## Guides qui l'utilisent

- [Démarrage rapide](/fr/start/quickstart)
- [Construire un agent métier](/fr/charts/guides/business-agent)
- [Réunir un service entier en un bundle](/fr/charts/guides/bundle)
- [Déclarer les services en ligne](/fr/charts/guides/declare-services)
- [Publier un chart](/fr/marketplace/publish)
