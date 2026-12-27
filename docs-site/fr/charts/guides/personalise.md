---
title: Personnaliser un chart
type: guide
description: "Laisser un agent demander ce qui est attendu d'un chart, dans une conversation qui s'ouvre une fois l'installation finie, et faire suivre la réponse par ses automatisations."
---

# Personnaliser un chart

À la fin de cette page, le chart ouvre une conversation une fois installé : un agent demande au propriétaire ce qu'il en attend, garde la réponse, et chaque automatisation du chart la suit.

Un chart se règle en deux temps. **Avant l'installation**, un formulaire demande le peu qui doit être fixé : quoi connecter (`needs`), à quelle heure (`questions`). **Après**, un agent pose les questions sur le travail lui-même : de quoi parle un brief, ce qu'il laisse de côté, sa manière d'écrire. Il est plus facile d'y répondre dans une conversation, quand il y a quelque chose à essayer.

<Prereqs time="10 minutes">

- La commande `alta` : [Installer la CLI](/fr/start/install).
- Un chart avec une automatisation : [Automatisations](/fr/charts/guides/automations). Ici, c'est `reading-digest`.

</Prereqs>

<Steps>

<Step title="Écrire ce que l'agent doit apprendre" id="about">

Créer un fichier texte dans le chart. Il est écrit pour l'agent, en anglais, 4 000 caractères au plus, et dit trois choses : ce que le chart fait par défaut, ce qu'il faut apprendre du propriétaire, ce qu'il peut proposer d'essayer.

<!-- example: examples/chart-module/reading-digest/personalize/about.md -->
```md [personalize/about.md]
(drawn from the example)
```

Ce n'est pas une liste de questions à lire : l'agent en pose deux ou trois avec ses mots, et passe ce qu'il sait déjà.

</Step>

<Step title="Nommer le fichier dans le chart" id="declare">

<!-- example: examples/chart-module/reading-digest/chart.json#/extensions/ai.altasystem.output/personalize -->
```json [chart.json : extensions → ai.altasystem.output → personalize]
(drawn from the example)
```

L'agent principal de la machine mène la conversation. Pour la confier à un agent du chart, ajouter `"agent": "<son id>"` ; ses outils doivent autoriser `fs.read` et `fs.write`.

```sh [Terminal]
alta lint reading-digest
```

</Step>

<Step title="Retirer les questions que la conversation remplace" id="one-source">

Ce que dit le propriétaire est gardé dans un seul fichier, les **préférences** du chart : `~/.local/share/alta/preferences/reading-digest.md`. L'agent écrit un brouillon, et Alta le vérifie après sa réponse : il est gardé, ou rendu à l'agent avec ce qui ne va pas. Chaque automatisation du chart reçoit la consigne de suivre ce fichier d'abord : son prompt n'a pas à changer. Retirer toute question qui demande la même chose : deux sources finissent par dire deux choses.

Garder la question qui fixe l'heure (`"schedule": { "daily": "$at" }`). Une autre heure peut aussi être demandée dans la conversation : Alta change en même temps la réponse à cette question et l'automatisation.

Un chart qui fait une page, un message ou un texte à dire déclare aussi ses rubriques, pour que le propriétaire puisse en ajouter, en retirer et les déplacer : [Ce que fait un chart](/fr/charts/guides/output).

</Step>

</Steps>

## Ce que voit le propriétaire

- La conversation s'ouvre dès que le chart est installé, une seule fois. Sans réponse, le chart marche avec ses réglages par défaut.
- La page du chart montre ce qu'il fait et ce qui lui est demandé, à changer à la main ou en en reparlant, et de quoi revenir aux réglages par défaut.
- Sur un runtime sans conversations, aucune ne s'ouvre. Les réglages par défaut, le fichier et la page marchent pareil.

Toutes les règles : [Personalisation](/reference/advanced/specs/alta-chart-extensions-0.2#_9a-personalisation) dans le standard.

<NextSteps :items="[
  { title: 'Ce que fait un chart', text: 'Les rubriques d’une page, d’un message ou d’un texte à dire, que le propriétaire peut changer.', link: '/fr/charts/guides/output', kind: 'guide' },
  { title: 'Automatisations', text: 'Le travail planifié qui suit les préférences.', link: '/fr/charts/guides/automations', kind: 'guide' },
]" />
