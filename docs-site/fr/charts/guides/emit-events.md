---
title: Dire ce qui se passe dans ton chart avec des événements
type: guide
description: "Déclare les événements que disent les agents et les programmes de ton chart, émets-les depuis la machine, et laisse un flow démarrer dessus."
---

# Dire ce qui se passe dans ton chart avec des événements

Un **événement** dit que quelque chose est arrivé : une commande a été payée, un brouillon est prêt, un rapport est parti. Ton chart déclare les événements que disent ses agents et ses programmes. Sur la machine du propriétaire, chacun est gardé dans un journal et donné à Inngest, et un flow peut démarrer dessus. Un événement porte des faits (un identifiant, un nombre, un chemin), jamais les mots d'un message, le contenu d'un fichier ou un secret.

## 1. Déclare les événements

Dans `chart.json`, liste chaque événement avec un nom, un titre en anglais et en français, et les faits qu'il porte : `needs` pour les faits que chaque événement a, `may` pour ceux qu'il peut avoir.

```json [chart.json : events]
"events": [
  { "name": "draft.ready",
    "title": { "en": "A draft is ready to review", "fr": "Un brouillon est prêt à relire" },
    "needs": ["draft"], "may": ["file", "words"] }
]
```

Un nom fait un à trois mots en minuscules, joints par des points. Un fait est un mot court (`draft`, `file`, `wordCount`). Sur la machine, le nom complet de l'événement porte l'id de ton chart : pour le chart `studio`, c'est `chart.studio.draft.ready`. Deux charts ne partagent jamais un nom.

```sh [Terminal]
alta lint ./studio
```

`alta lint` vérifie les noms et les faits (`chart.events`).

## 2. Émets un événement

Une fois le chart installé, un agent, un automatisme ou un programme du chart dit l'événement avec la commande des événements, sur une machine où le moteur de flows est installé :

```sh [Terminal]
flows-inngest event emit chart.studio.draft.ready draft=fire-safety file=/Users/me/drafts/fire-safety.md words=612 --source studio
```

Une valeur qui se lit comme un nombre, `true` ou `false` en est un ; tout le reste est un texte de 500 caractères au plus. La commande refuse un événement que ton chart ne déclare pas et un fait qu'il ne liste pas : ce que tu as déclaré est ce que reçoivent ceux qui écoutent. `--id <id>` fait qu'un même fait dit deux fois compte une fois.

Pour qu'un agent l'émette, écris la commande dans les instructions de l'agent (un fichier de `agents/<id>/`), et autorise-lui l'outil `shell.run`.

```sh [Terminal]
flows-inngest event list chart.studio     # les derniers événements du chart
flows-inngest event names                 # chaque événement de cette machine, avec ses faits
```

## 3. Démarre un flow dessus

Un flow nomme l'événement dans `on` et prend ses entrées dans les faits de l'événement :

```json [flow.json : on]
"on": [
  { "event": "chart.studio.draft.ready",
    "inputs": { "draft": { "from": "file" } } }
]
```

Le propriétaire approuve un flow qui démarre tout seul avant qu'il tourne (`flows-inngest flow approve <id>`). Chaque `draft.ready` démarre alors un run, avec le fichier comme entrée `draft`. Avec `"batch": { "max": 10, "wait": "60s" }`, les événements arrivés ensemble démarrent un seul run.

## 4. Ce qui reste hors d'un événement

- Les mots d'un message, la réponse d'un agent, le contenu d'un fichier : donne un chemin (`file`) à la place, et celui qui écoute le lit.
- Un secret, un jeton, un mot de passe.
- Les données privées d'une personne. Un identifiant suffit.

<NextSteps :items="[
  { title: 'alta.event/0.1', text: 'Le format, les événements du moteur, le journal et l\'envoi à Inngest (en anglais).', link: '/reference/advanced/specs/alta-event-0.1', kind: 'reference' },
  { title: 'alta.flow/0.1', text: 'Les flows, et comment l\'un démarre sur un événement (en anglais).', link: '/reference/advanced/specs/alta-flow-0.1', kind: 'reference' },
]" />
