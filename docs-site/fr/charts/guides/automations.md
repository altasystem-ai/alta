---
title: Planifier un agent
type: guide
description: "Faire agir un agent tout seul à une heure donnée : l'horaire, son message, la partie qui l'allume, et la preuve qui dit qu'il a tourné."
---

# Planifier un agent

À la fin de cette page, un agent du chart fait quelque chose tout seul à une heure donnée, le propriétaire peut choisir l'heure, et la machine remarque quand cela s'arrête.

Une **automatisation** est un horaire, un agent et un message : à cette heure, l'agent reçoit le texte et travaille. Pour un travail en plusieurs étapes, ou qui démarre sur un événement, utiliser un [flow](/fr/charts/guides/ship-flows).

<Prereqs time="10 minutes">

- Un chart avec un agent qui passe `alta lint`. Cette page utilise le chart `morning-brief` de [Empaqueter un agent](/fr/charts/guides/agent).

</Prereqs>

<Steps>

<Step title="Déclarer l'automatisation" id="declare">

<!-- example: examples/chart-agent/morning-brief/chart.json#/automations -->
```json [chart.json : automations]
(drawn from the example)
```

| Champ | Ce qu'il dit |
|---|---|
| `key` | son nom sur toute la machine : le commencer par l'id du chart |
| `title` | le nom que lit une personne, en anglais et en français |
| `agent` | l'agent du chart qui fait le travail |
| `schedule` | quand, sous l'une des formes ci-dessous |
| `message` | le fichier qui contient ce qui est demandé à l'agent |
| `spends` | `"model"` quand un passage peut coûter un appel à un modèle, sinon `"none"` |

</Step>

<Step title="Choisir quand" id="when">

| `schedule` | Tourne |
|---|---|
| `{ "daily": "07:30" }` | chaque jour à cette heure, deux chiffres pour l'heure |
| `{ "daily": "$hour" }` | chaque jour à l'heure choisie par le propriétaire, la [valeur](/fr/charts/concepts/values) `hour` |
| `{ "every": "2h" }` | encore et encore, à `5m` d'écart au moins |
| `{ "cron": "30 8 * * 1-5", "tz": "owner" }` | à 8 h 30 du lundi au vendredi, dans le fuseau du propriétaire |
| `{ "cron": "0 17 * * 5", "tz": "Europe/Paris" }` | le vendredi à 17 h, heure de Paris, où que soit le propriétaire |

`tz` va avec `cron`, et `alta lint` refuse un `cron` sans lui (<ErrorRef id="chart.automation" />).

</Step>

<Step title="Écrire le message" id="message">

Mettre la demande dans le fichier que `message` nomme, ici `automations/morning-brief.message.md`. Le passage démarre sans conversation autour : dire quoi faire, où regarder et où va le résultat.

</Step>

<Step title="L'allumer" id="turn-on">

Une automatisation est créée **éteinte**. Une partie l'allume, une fois son agent en place :

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts/1 -->
```json [chart.json : parts]
(drawn from the example)
```

Sans cette partie, `alta lint` passe quand même et l'automatisation reste éteinte. `"undo": "auto"` l'éteint quand le chart est désinstallé.

</Step>

<Step title="Remarquer quand elle s'arrête" id="alive">

Une preuve `alive` lit qu'elle a tourné récemment, et nomme la réparation à tenter :

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs/alive -->
```json [chart.json : proofs.alive]
(drawn from the example)
```

Prendre un peu plus que le temps entre deux passages : 26 heures pour une automatisation quotidienne. Voir [Déclarer les réparations](/fr/charts/guides/repairs).

</Step>

<Step title="Vérifier et installer" id="install">

```sh [Terminal]
alta lint morning-brief
alta install ./morning-brief --yes
alta status morning-brief
```

`alta status` a une ligne de sorte `automation` qui finit par `wanted on, seen on`. Dans l'app, **Automatisations** la liste avec sa prochaine heure et son dernier passage, et **Lancer maintenant** la démarre sans attendre. Si `alta install` s'arrête à une connexion : [L'installer](/fr/charts/guides/agent#install).

</Step>

</Steps>

## Plusieurs fois par jour, ou plusieurs automatisations

Un chart peut contenir plusieurs automatisations, chacune avec sa `key`, son message et sa partie. Mieux vaut donner deux automatisations au même agent qu'un long message avec un « si c'est lundi » dedans.

## Dans un projet {#project}

Un chart installé une fois par [projet](/fr/charts/guides/spaces) n'a pas d'agent à lui. Son automatisation nomme un rôle de l'espace, et l'agent qui le tient fait le travail dans le dossier du projet :

<!-- example: examples/chart-module/project-review/chart.json#/automations -->
```json [chart.json : automations]
(drawn from the example)
```

Le chart liste le rôle dans `space.requires`, ici `lead`. Dans son message, `{{project}}` et `{{project_title}}` sont remplis. Le chart entier : [`examples/chart-module/project-review`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/project-review).

<NextSteps :items="[
  { title: 'Déclarer les réparations', text: 'La relancer toute seule, ou demander d’abord.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Livrer des flows et des déclencheurs', text: 'Un travail en étapes, lancé à la main, à une heure ou sur un événement.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Champs d’une automatisation', text: 'Chaque champ, et ses règles.', link: '/fr/reference/standards/chart#automation', kind: 'reference' },
]" />
