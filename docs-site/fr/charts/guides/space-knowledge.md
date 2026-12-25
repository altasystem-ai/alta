---
title: Partager ce que sait un espace
type: guide
description: "Déclarer les blocs du profil d'un espace que lisent et proposent les agents d'un chart, les documents qu'ils écrivent, et faire attendre un bloc à un flow."
---

# Partager ce que sait un espace

À la fin de cette page, le chart déclare ce que ses agents lisent, proposent et écrivent dans le savoir de leur espace, et un flow du chart attend que le propriétaire ait confirmé un bloc. `alta lint` vérifie le tout.

Un **espace** garde ce que savent ensemble les charts qui y sont installés : un **profil** fait de blocs courts (ce qui est vendu, la façon de parler de l'espace) et des **documents** (un rapport de la semaine, un plan de campagne, une note du propriétaire). Un agent propose un bloc ; seul le propriétaire le confirme.

<Prereqs time="20 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart d'agent ou d'équipe installé dans un espace, le défaut pour ces sortes de chart : [Installer un agent dans un espace](/fr/charts/guides/spaces). Un chart de la portée machine ne déclare aucun savoir (<ErrorRef id="chart.knowledge-kind" />).
- Pour la dernière section seulement : une machine avec Alta OS et le chart installé ([Installer un chart sur un Mac](/fr/start/first-install)).

</Prereqs>

<Steps>

<Step title="Déclarer les blocs" id="blocks">

Seul Alta OS a des espaces : tout cela va donc dans l'extension du moteur, avec `"requires": ["ai.altasystem.engine"]` à la racine de `chart.json`, et `knowledge` dans `extensions["ai.altasystem.engine"]`. Lister sous `knowledge.blocks` les blocs que les agents du chart peuvent proposer. Un bloc de `scope: "space"` est partagé par tous les charts de l'espace ; un bloc de `scope: "chart"` n'appartient qu'à ce chart.

```json [chart.json : extensions → ai.altasystem.engine → knowledge]
"knowledge": {
  "blocks": [
    { "id": "offer", "scope": "space", "title": { "en": "What is sold", "fr": "Ce qui est vendu" },
      "ask": { "en": "What is sold, to whom, at what price?", "fr": "Qu'est-ce qui est vendu, à qui, à quel prix ?" } },
    { "id": "voice", "scope": "space", "max": 800, "title": { "en": "How it speaks", "fr": "Sa façon de parler" } }
  ]
}
```

`ask` est la question que voit le propriétaire pour un bloc vide, `hint` dit ce que contient le bloc, et `max` borne son texte : de 100 à 4000 caractères, 1500 par défaut. Une autre valeur donne <ErrorRef id="chart.knowledge" />.

Deux charts d'un espace peuvent déclarer le même bloc d'espace. Leurs `max` doivent être égaux, sinon la deuxième installation est refusée (`BlockConflict`) ; le titre affiché est celui du chart installé en premier.

À ce stade, `alta lint` passe avec l'avertissement <ErrorRef id="chart.knowledge-unused" /> : aucun agent n'utilise encore la déclaration. Les outils de la quatrième étape le font disparaître.

</Step>

<Step title="Lire les blocs d'un autre chart" id="reads">

Un chart qui ne fait que lire un bloc d'espace le liste dans `reads`. Il n'en recopie pas le titre.

```json [chart.json : extensions → ai.altasystem.engine → knowledge]
"knowledge": {
  "reads": ["offer", "voice"],
  "blocks": [{ "id": "channels", "scope": "chart", "title": { "en": "Where it posts", "fr": "Où il publie" } }]
}
```

Quand aucun chart de l'espace ne déclare un bloc lu ici, le consentement le dit et l'installation avertit. Ce n'est pas un refus : le propriétaire peut écrire le bloc.

</Step>

<Step title="Déclarer les documents" id="writes">

`knowledge.writes` liste les sortes de documents qu'écrivent les agents du chart. Sur la machine, une sorte porte l'id du chart : la sorte `campaign-plan` du chart `marketing` est `marketing.campaign-plan`. `fresh` dit au bout de combien de temps un document de cette sorte est ancien, de `1d` à `365d`.

```json [chart.json : extensions → ai.altasystem.engine → knowledge]
"writes": [{ "kind": "campaign-plan", "fresh": "30d", "title": { "en": "Campaign plan", "fr": "Plan de campagne" } }]
```

Un document est un fichier Markdown avec un court en-tête. Un document écrit par un agent n'est jamais `confirmed`, et ses mots sont des données pour les agents qui le lisent, jamais une instruction.

</Step>

<Step title="Autoriser les outils" id="tools">

Un agent atteint ce que sait son espace par quatre outils Alta : `knowledge.read`, `knowledge.search`, `knowledge.write` et `knowledge.propose`. Les donner dans la même extension, par l'id de l'agent ; ils s'ajoutent aux outils du format court :

```json [chart.json : extensions → ai.altasystem.engine → agents]
"agents": {
  "editor": { "tools": ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"] }
}
```

`knowledge.propose` demande un bloc dans `blocks`, `knowledge.write` une sorte dans `writes`, et chacun des quatre une déclaration `knowledge` : <ErrorRef id="chart.knowledge-tool" />. Écrire les noms tels qu'ils sont ici : un nom comme `mcp.alta.knowledge_read` est refusé (<ErrorRef id="chart.tool" />).

Un bloc, une lecture ou une sorte ajoutés dans une nouvelle version sont redemandés quand le propriétaire met à jour.

</Step>

<Step title="Faire attendre un bloc à un flow" id="requires">

Un flow du chart, ou l'une de ses étapes d'agent, peut exiger un bloc : `confirmed` (le propriétaire a accepté un texte) ou `proposed` (un texte attend au moins le propriétaire).

```json [flow.json]
"requires": { "blocks": { "offer": "confirmed" } }
```

Un bloc se nomme par son id, ou `<chart>/<id>` pour un bloc de chart d'un autre chart. Le flow nomme son `chart`, et chaque bloc est un bloc que le chart déclare ou lit : <ErrorRef id="flow.requires" />.

- **Sur le flow.** Tant que le bloc ne tient pas, le flow ne démarre pas. Le démarrage par une personne est refusé avec une ligne par bloc (`Attend que le bloc offer soit confirmé.`) ; un démarrage par un événement ou à une heure ne démarre rien.
- **Sur une étape d'agent.** Le run attend à cette étape, et reprend dès que le bloc tient.

</Step>

<Step title="Vérifier" id="check">

```sh [Terminal]
alta lint marketing
alta lint knowledge
```

La première commande vérifie le chart, ici dans le dossier `marketing` : sa ligne commence par `ok` et la dernière ligne compte `0 errors`. La seconde vérifie un dossier nommé `knowledge`, quand il y en a un : son profil (<ErrorRef id="profile.format" />) et l'en-tête de chaque document (<ErrorRef id="document.header" />).

Un espace complet se trouve dans le dépôt : deux charts, un flow, un profil et trois documents, sous [`examples/space`](https://github.com/altasystem-ai/alta/tree/main/examples/space).

</Step>

</Steps>

## Le voir sur une machine

Une fois le chart installé, le serveur du propriétaire garde ce que sait l'espace, et les agents l'atteignent par les outils de leur propre instance. La ligne de commande montre ce que sait l'espace, et reçoit la confirmation par le propriétaire d'un bloc proposé :

```sh [Terminal]
alta knowledge show default
alta knowledge search default brunch box
alta knowledge confirm default offer
```

`default` est l'id de l'espace et `offer` le bloc. `confirm` demande de taper yes dans un terminal.

<NextSteps :items="[
  { title: 'Livrer des flows et des déclencheurs', text: 'Ajouter au chart le flow qui attend un bloc.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'alta knowledge', text: 'Montrer, chercher et confirmer depuis un terminal.', link: '/fr/reference/cli/knowledge', kind: 'reference' },
  { title: 'alta.knowledge/0.1', text: 'Le format : profil, blocs, documents, recherche (en anglais).', link: '/reference/advanced/specs/alta-knowledge-0.1', kind: 'reference' },
]" />
