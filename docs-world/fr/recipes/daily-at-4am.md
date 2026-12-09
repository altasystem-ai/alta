---
title: "Une quête quotidienne qui se remet à zéro à 4 h"
type: guide
description: "Une quête qui revient chaque matin, prouvée par la machine, dans une branche à toi."
---

# Une quête quotidienne qui se remet à zéro à 4 h

Tu veux une petite quête qui revient chaque jour, une fois la nuit passée plutôt qu'à minuit.

## Solution

Donne à la quête `"type": "daily"` et un `reset`, et prouve-la par une vérification :

<!-- example: examples/recipes/daily/early-round/chart.json#/extensions/alta.world/quests/quests/0 -->
```json [early-round/chart.json]
(tiré de l'exemple)
```

La quête vit dans un chart entier : enregistre [le fichier complet](https://github.com/altasystem-ai/alta/blob/main/examples/recipes/daily/early-round/chart.json) sous `early-round/chart.json`, puis vérifie le dossier.

```sh [Terminal]
alta lint early-round
```

```text [Sortie]
ok   early-round (chart)
1 checked, 0 errors, 0 warnings
```

## Comment ça marche

`reset.at` est une heure locale, heures et minutes : à 04:00 à l'horloge du joueur, la quête s'ouvre à nouveau, quel que soit son fuseau (04:00 est aussi la valeur par défaut si tu omets `at`). Une quête quotidienne doit être prouvée par la machine (ici, une [vérification world](https://docs.altasystem.ai/fr/reference/standards/checks#world) qu'au moins une automatisation tourne), parce que personne ne veut cliquer « J'ai fait » chaque matin. Sa récompense compte dans un plafond : les quêtes quotidiennes d'une branche donnent au plus 60 xp par jour, ensemble.

C'est pour ce plafond que cette quête vit dans sa propre branche, portée par un [chart](/fr/guides/quest-pack) : les quêtes quotidiennes du jeu utilisent déjà les 60 xp de la branche `core`, donc une quête quotidienne ajoutée à `core` est refusée avec <ErrorRef id="branch.daily-xp-cap" />.

## Variantes

- **Une fois par semaine.** `"reset": { "every": "week", "at": "10:00", "weekday": 7 }` (1 est lundi, 7 dimanche).
- **Encore et encore.** Une quête que le joueur peut refaire après une pause est `"type": "repeatable"` avec `"repeat": { "cooldownS": 3600 }`.
- **Mauvaise heure.** `"at": "4am"` est refusé avec <ErrorRef id="quest.reset" /> : écris `"04:00"`.

<NextSteps :items="[
  { title: 'Quêtes quotidiennes et répétables', text: 'Une quête qui revient à heure fixe.', link: '/fr/guides/quests/daily-repeatable', kind: 'guide' },
  { title: 'Standard des quêtes', text: 'Chaque champ d’un fichier de quêtes.', link: '/fr/reference/standards/quests', kind: 'reference' },
]" />
