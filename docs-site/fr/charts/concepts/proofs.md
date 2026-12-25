---
title: Preuves
type: concept
description: "Comment la machine montre qu'un chart est installé, prêt et toujours en vie : des vérifications en lecture seule qui ne renvoient jamais de secret."
---

# Preuves

Une preuve est une [vérification](/fr/reference/standards/checks) en lecture seule que la machine lance. Les preuves existent parce qu'un programme qui se termine sans erreur ne prouve rien : une partie est faite, et un chart marche, seulement quand une vérification lue sur la machine le dit.

**Le moteur en écrit la plupart.** Chaque agent, automatisation, serveur MCP et besoin d'un chart est vérifié sans rien écrire. `checks` ajoute ce que seul l'auteur peut savoir :

<!-- example: examples/chart-agent/morning-brief/chart.json#/checks -->
```json [chart.json : checks]
(drawn from the example)
```

| Une vérification a l'un de | Elle tient quand |
|---|---|
| `automation`, avec `late` | la dernière exécution prévue a démarré, `late` après son heure au plus |
| `file` | ce fichier, `~/…`, est là |
| `url` | cette adresse de la machine, `http://127.0.0.1:<port>/…`, répond |

`run` nomme l'automatisation qui peut arranger les choses : elle est toujours proposée, jamais lancée seule.

## Trois moments

Une preuve est lue à l'un de trois moments, pour trois questions :

| | La question | Quand elle est lue | Ce qu'un échec veut dire |
|---|---|---|---|
| `installed` | Les fichiers et les programmes sont-ils là ? | après l'application de chaque partie | l'installation n'est pas finie |
| `ready` | Marche-t-il une fois, de bout en bout ? | à la fin de l'installation ; la release est `Ready` quand toutes passent | l'installation n'est pas finie |
| `alive` | Marche-t-il toujours ? | à intervalles (`every`), par la boucle de garde | après `grace` échecs de suite : la preuve est `Drifted` et un incident s'ouvre |

## Des preuves propres au chart

`extensions["ai.altasystem.engine"].proofs` prend toute vérification de la [liste fermée](/fr/reference/standards/checks), sous `installed`, `ready` ou `alive`. Celle-ci regarde un service toutes les cinq minutes :

```json [chart.json : extensions → ai.altasystem.engine → proofs]
"proofs": {
  "alive": [
    { "id": "notes-up", "every": "5m", "check": { "type": "service", "id": "notes" }, "repair": ["restart-notes"] }
  ]
}
```

Un incident nomme les [réparations](/fr/charts/concepts/repairs) que la preuve liste dans `repair`. Une preuve qui n'en liste aucune demande au propriétaire.

Les règles qui comptent :

- **`every`** est une durée (`"5m"`, `"1h"`, `"26h"`) : au moins `5m`, `15m` quand il est absent. **`grace`** vaut 2 quand il est absent (<ErrorRef id="chart.alive-every" />).
- **Une vérification `alive` ne coûte rien** : aucun appel à un modèle, et aucun réseau au-delà de `127.0.0.1` et des commandes d'état des outils (<ErrorRef id="chart.alive-cost" />).
- **`part`** nomme la partie qu'une preuve `alive` surveille : un échec que rien ne répare propose alors de nouveau l'étape de cette partie (<ErrorRef id="chart.alive-part" />).
- **Plusieurs vérifications dans une preuve** : `{ "type": "all", "of": [ … ] }` tient quand chacune de ses 1 à 16 vérifications tient.
- **La preuve d'un fournisseur** est `{ "type": "need", "id": "<id du besoin>" }` : Claude connecté, Telegram appairé, selon le fournisseur que le propriétaire a lié.

## Ce qu'une vérification peut lire

Une vérification lit : un programme est-il dans le chemin, un agent est-il là, un canal est-il appairé, une automatisation a-t-elle tourné ces dernières heures, un service répond-il sur son port. Elle ne renvoie jamais ce qu'elle a lu, ne lit jamais de secret et ne change rien. Les types de vérification forment une [liste fermée](/fr/reference/standards/checks) : un chart ne peut pas en ajouter.

## Pourquoi l'exécution seule ne prouve rien

Un programme peut se terminer avec 0 et ne rien laisser derrière lui. Seule la preuve met une partie au vert, et seule une preuve qui passe termine un incident.

<NextSteps :items="[
  { title: 'Réparations et accords permanents', text: 'Ce qui se passe quand une preuve alive échoue.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'États', text: 'Les états où une release peut être.', link: '/fr/charts/concepts/conditions', kind: 'concept' },
  { title: 'Types de vérification', text: 'Chaque vérification qu\'une preuve peut nommer, avec ses arguments.', link: '/fr/reference/standards/checks', kind: 'reference' },
]" />
