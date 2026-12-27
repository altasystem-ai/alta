---
title: Planifier un agent
type: guide
description: "Faire agir un agent seul à une heure donnée : l'horaire, son prompt, ce avec quoi chaque exécution commence, et comment la machine remarque un arrêt."
---

# Planifier un agent

À la fin de cette page, un agent du chart fait quelque chose tout seul à une heure donnée, le propriétaire peut choisir l'heure, et la machine remarque quand il s'arrête.

Une **automatisation** est un horaire et un prompt : à cette heure, l'agent reçoit le texte et travaille. Pour un travail en plusieurs étapes, ou qui démarre sur un événement, utiliser un [flow](/fr/charts/guides/ship-flows).

<Prereqs time="10 minutes">

- Un chart avec un agent que `alta lint` accepte. Cette page utilise le chart `morning-brief` de [Empaqueter un agent](/fr/charts/guides/agent).

</Prereqs>

<Steps>

<Step title="Déclarer l'automatisation" id="declare">

```json [chart.json : automations]
"automations": {
  "morning": {
    "title": { "en": "Morning brief", "fr": "Point du matin" },
    "schedule": { "daily": "$hour" },
    "prompt": "Write today's brief: the weather in {{answers.city}}, then the three main news. Send it on the channel."
  }
}
```

| Champ | Ce qu'il dit |
|---|---|
| `morning` | son id dans le chart. Sur la machine, c'est `morning-brief-morning` |
| `schedule` | quand, dans l'une des formes plus bas |
| `prompt` | ce qui est demandé à l'agent, ou `{ "file": "prompts/morning.md" }` pour un texte long |
| `title` | le nom qu'une personne lit |
| `agent` | qui le fait, quand le chart a plusieurs `agents` ; `main` pour l'agent principal du propriétaire |
| `when` | n'existe que pour cette réponse à une question |

</Step>

<Step title="Choisir quand" id="when">

| `schedule` | Tourne |
|---|---|
| `{ "daily": "07:30" }` | chaque jour à cette heure, deux chiffres pour l'heure |
| `{ "daily": "$hour" }` | chaque jour à l'heure que le propriétaire a choisie, la [question](/fr/charts/concepts/values) `hour` |
| `{ "every": "2h" }` | encore et encore, `5m` d'écart au moins |
| `{ "cron": "30 8 * * 1-5" }` | à 8 h 30 du lundi au vendredi |
| `{ "cron": "0 17 * * 5", "timezone": "Europe/Paris" }` | le vendredi à 17 h, heure de Paris, où que soit le propriétaire |

Les heures sont dans le fuseau du propriétaire. `timezone` ne va qu'avec `cron`.

</Step>

<Step title="Écrire le prompt" id="message">

Chaque exécution est une conversation nouvelle : l'agent a ses instructions, ses compétences, ses outils et ses fichiers, et rien de ce qui a été dit avant. Dire quoi faire, où regarder et où va le résultat. **Rien n'est envoyé tout seul** : pour joindre le propriétaire, dire « Send it on the channel ».

Pour retenir quelque chose d'une exécution à la suivante, demander à l'agent de l'écrire dans un fichier et de le relire. Il lui faut alors `fs.write` dans ses `tools` :

```json [chart.json : automations → morning]
"prompt": "Read notes/last.md if it is there. Suggest one thing to cook that is not in it. Then write today's dish in notes/last.md."
```

</Step>

<Step title="Remarquer quand elle s'arrête" id="alive">

Rien à écrire : le moteur allume l'automatisation, la remet si elle disparaît, et prévient le propriétaire quand une exécution prévue n'a pas démarré dans les deux heures. Une vérification change ce délai :

```json [chart.json : checks]
"checks": {
  "went-out": {
    "title": { "en": "The morning brief went out", "fr": "Le point du matin est parti" },
    "automation": "morning",
    "late": "1h"
  }
}
```

Une exécution peut coûter un appel à un modèle : la relancer est proposé au propriétaire, jamais fait seul.

</Step>

<Step title="Vérifier et installer" id="install">

```sh [Terminal]
alta lint morning-brief
alta install ./morning-brief --values values.json --yes
alta status morning-brief
```

`alta status` a une ligne de sorte `automation` qui se termine par `wanted on, seen on`. Dans l'app, **Automatisations** la liste avec sa prochaine heure et sa dernière exécution, et **Lancer maintenant** la démarre sans attendre.

</Step>

</Steps>

## Plusieurs fois par jour, ou plusieurs automatisations

Un chart peut contenir plusieurs automatisations, chacune avec son id et son prompt. Mieux vaut donner deux automatisations au même agent qu'un long prompt avec un « si c'est lundi » dedans.

## Dans un projet {#project}

Un chart installé une fois par [projet](/fr/charts/guides/spaces) n'a pas d'agent à lui. Son automatisation nomme un rôle de l'espace, et l'agent qui le tient fait le travail dans le dossier du projet :

<!-- example: examples/chart-module/project-review/chart.json#/extensions/ai.altasystem.engine/automations -->
```json [chart.json : extensions → ai.altasystem.engine → automations]
(drawn from the example)
```

Un rôle est une chose que seul Alta OS connaît : toute l'automatisation va donc dans son extension, avec une partie `automation.enable` qui l'allume. Le chart liste le rôle dans `space.requires`, ici `lead`. Dans son message, `{{project}}` et `{{project_title}}` sont remplis. Le chart entier : [`examples/chart-module/project-review`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/project-review).

<NextSteps :items="[
  { title: 'Déclarer les réparations', text: 'Ce qui est réparé sans demander, et ce qui est toujours demandé.', link: '/fr/charts/guides/repairs', kind: 'guide' },
  { title: 'Livrer des flows et des déclencheurs', text: 'Un travail en étapes, lancé à la main, à une heure ou sur un événement.', link: '/fr/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Champs d’une automatisation', text: 'Chaque champ, et ses règles.', link: '/fr/reference/standards/chart#automation', kind: 'reference' },
]" />
