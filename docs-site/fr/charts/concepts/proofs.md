---
title: Preuves
type: concept
description: "Comment la machine montre qu'un chart est installé, prêt et toujours en vie : des vérifications en lecture seule qui ne renvoient jamais de secret."
---

# Preuves

Une preuve est une [vérification](/fr/reference/standards/checks) en lecture seule que la machine lance. Un chart en a trois sortes, pour trois questions.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

| | La question | Quand elle est lue |
|---|---|---|
| `installed` | Est-il sur la machine ? | après les parties |
| `ready` | Marche-t-il maintenant ? | à la fin de l'installation ; la release est `Ready` quand toutes passent |
| `alive` | Marche-t-il toujours ? | à intervalles (`every`), par la boucle de garde |

Une preuve `alive` qui échoue `grace` fois de suite ouvre un incident : il nomme les [réparations](/fr/charts/concepts/repairs) qu'on peut essayer. Sans réparation, on demande au propriétaire.

## Ce qu'une vérification peut lire

Une vérification lit : un programme est-il dans le chemin, un agent est-il là, un canal est-il appairé, une automatisation a-t-elle tourné ces dernières heures, un service répond-il sur son port. Elle ne renvoie jamais ce qu'elle a lu, ne lit jamais de secret et ne change rien.

## Pourquoi l'exécution seule ne prouve rien

Un programme peut se terminer avec 0 et ne rien laisser derrière lui. Seule la preuve met une partie au vert, et seule une preuve qui passe termine un incident.

<NextSteps :items="[
  { title: 'Réparations et autorisations', text: 'Ce qui se passe quand une preuve alive échoue.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'Conditions', text: 'Les états où une release peut être.', link: '/fr/charts/concepts/conditions', kind: 'concept' },
]" />
