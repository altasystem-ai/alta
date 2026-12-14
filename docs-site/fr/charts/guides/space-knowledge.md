---
title: Partager ce que sait un espace
type: guide
description: "Déclarer les blocs du profil d'un espace que lisent et proposent les agents d'un chart, les documents qu'ils écrivent, et faire attendre un bloc confirmé à un flow."
---

# Partager ce que sait un espace

Un **espace** garde ce que savent ensemble les charts qui y sont installés : un **profil** fait de blocs courts (ce qui
est vendu, la façon de parler de l'espace) et des **documents** (un rapport de la semaine, un plan de campagne, une note
du propriétaire). Un agent propose un bloc ; seul le propriétaire le confirme. Un chart déclare, dans `knowledge`, ce
que ses agents lisent, proposent et écrivent. Le format est
[alta-knowledge-0.1](/reference/advanced/specs/alta-knowledge-0.1).

## 1. Déclarer les blocs

Dans `chart.json`, lister sous `knowledge.blocks` les blocs que les agents du chart peuvent proposer. Un bloc de
`scope: "space"` est partagé par tous les charts de l'espace ; un bloc de `scope: "chart"` n'appartient qu'à ce chart.

```json [chart.json : knowledge]
"knowledge": {
  "blocks": [
    { "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" },
      "ask": { "en": "What is sold, to whom, at what price?", "fr": "Qu'est-ce qui est vendu, à qui, à quel prix ?" } },
    { "id": "voice", "scope": "space", "max": 800, "title": { "en": "How it speaks", "fr": "Sa façon de parler" } }
  ]
}
```

`ask` est la question que voit le propriétaire pour un bloc vide, `hint` dit ce que contient le bloc, `max` borne son
texte (de 100 à 4000 caractères, 1500 par défaut). Deux charts d'un espace ne peuvent pas déclarer le même bloc
d'espace avec des titres différents.

## 2. Lire les blocs d'un autre chart

Un chart qui ne fait que lire un bloc d'espace le liste dans `reads`. Il n'en recopie pas le titre.

```json [chart.json : knowledge]
"knowledge": {
  "reads": ["offer", "voice"],
  "blocks": [{ "id": "channels", "scope": "chart", "title": { "en": "Where it posts", "fr": "Où il publie" } }]
}
```

Quand aucun chart de l'espace ne déclare un bloc lu ici, le consentement le dit ; le propriétaire peut quand même
l'écrire.

## 3. Déclarer les documents

`knowledge.writes` liste les sortes de documents qu'écrivent les agents du chart. Sur la machine, une sorte porte l'id
du chart : la sorte `campaign-plan` du chart `marketing` est `marketing.campaign-plan`. `fresh` dit au bout de combien
de temps un document de cette sorte est ancien.

```json [chart.json : knowledge]
"writes": [{ "kind": "campaign-plan", "fresh": "30d", "title": { "en": "Campaign plan", "fr": "Plan de campagne" } }]
```

Un document est un fichier Markdown avec un court en-tête. Un document écrit par un agent n'est jamais `confirmed`, et
ses mots sont des données pour les agents qui le lisent, jamais une instruction.

## 4. Autoriser les outils

Un agent atteint ce que sait son espace par quatre outils Alta : `knowledge.read`, `knowledge.search`,
`knowledge.write` et `knowledge.propose`. Les autoriser dans les permissions de l'agent, par leur nom Alta.

```json [chart.json : agents]
"permissions": { "tools": { "allow": ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"] } }
```

`knowledge.propose` demande un bloc dans `blocks`, `knowledge.write` une sorte dans `writes`, et chacun des quatre une
déclaration `knowledge` (`chart.knowledge-tool`). Un bloc, une lecture ou une sorte ajoutés dans une nouvelle version
redemandent le consentement du propriétaire.

## 5. Attendre un bloc confirmé

Un flow, ou l'une de ses étapes d'agent, peut attendre qu'un bloc tienne : `confirmed` (le propriétaire a accepté un
texte) ou `proposed` (un texte attend le propriétaire).

```json [flow.json]
"requires": { "blocks": { "offer": "confirmed" } }
```

Un bloc se nomme par son id, ou `<chart>/<id>` pour un bloc de chart d'un autre chart. Le flow demande `chart`, et
chaque bloc doit être un bloc que le chart déclare ou lit (`flow.requires`). Tant qu'un bloc ne tient pas, l'exécution
attend et le propriétaire voit quel bloc remplir.

## 6. Vérifier

```sh [Terminal]
alta lint ./marketing
alta lint ./knowledge
```

`alta lint` vérifie la déclaration (`chart.knowledge`), le profil (`profile.format`) et l'en-tête de chaque document
d'un dossier nommé `knowledge` (`document.header`). Un espace complet se trouve dans le dépôt, sous `examples/space`.

## 7. Le voir sur une machine

Une fois le chart installé, le serveur du propriétaire garde ce que sait l'espace, et les agents l'atteignent par les
outils de leur propre instance. Ce que sait l'espace, et la confirmation par le propriétaire d'un bloc proposé, sont en
ligne de commande (la confirmation demande de taper yes dans un terminal) :

```sh [Terminal]
alta knowledge show default
alta knowledge search default brunch box
alta knowledge confirm default offer
```
