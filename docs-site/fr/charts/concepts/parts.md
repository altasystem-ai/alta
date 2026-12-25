---
title: Parties
type: concept
description: "Les changements qu'un chart fait, dans l'ordre : chacun nomme une action d'une liste fermée, montre un plan, est prouvé, et dit comment l'annuler."
---

# Parties

Une partie est un changement sur la machine : créer un agent, activer une automatisation, installer un programme. Les parties existent pour qu'une installation soit une liste de petites étapes que le propriétaire peut lire, chacune prouvée et chacune annulée séparément. Une partie nomme une action de la [liste fermée des exécuteurs](/fr/reference/standards/executors), jamais une commande à elle.

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json : parts]
(drawn from the example)
```

## Planifier, appliquer, vérifier

| | Ce qui se passe | Écrit |
|---|---|---|
| **Plan** | L'action lit l'état réel et dit ce qu'elle écrirait et comment l'annuler ; les valeurs sont résolues en littéraux | rien |
| **Application** | L'action tourne, exactement comme prévu, après le oui du propriétaire sur ce plan | oui |
| **Vérification** | La `proof` de la partie est lue sur la machine | rien |

Une partie est faite quand sa preuve passe, pas quand son programme se termine. Une partie dont l'action écrit demande au moins une preuve (<ErrorRef id="chart.part-proof" />).

## Ce que fait chaque champ

| Champ | Sens |
|---|---|
| `id` | Son nom dans le chart : une minuscule, puis des minuscules, des chiffres ou `-` |
| `do` | L'exécuteur, pris dans la liste fermée (<ErrorRef id="chart.part-executor" />) |
| `args` | Ses arguments : des littéraux, ou `"$<valeur>"` pour une [valeur](/fr/charts/concepts/values). Jamais un secret |
| `requires` | Ce qui doit être fait avant : une partie (`"agent"`), une connexion (`"signin:<id>"`) ou un besoin (`"need:<id>"`) |
| `when` | La partie n'existe que pour certaines réponses à une valeur, ou certains fournisseurs d'un besoin |
| `host` | La partie n'existe que sur certaines machines : `local`, `hosted`, `hosted-free` ou `hosted-paid` |
| `resources` | Ce que cette partie demande à la machine, en plus des `resources` du chart |
| `undo` | Comment la partie est reprise (plus bas) |
| `repair` | `"ask"` : une réparation de ce que cette partie a installé demande toujours d'abord au propriétaire |
| `proof` | Les vérifications en lecture seule qui montrent que la partie est faite |
| `title` | Optionnel : les mots de son étape. Sans lui, l'exécuteur nomme l'étape |

## L'ordre

Les parties tournent avec `requires` d'abord, puis dans l'ordre de la liste, une à la fois sur une machine. `"need:<id>"` attend que le fournisseur lié à ce besoin soit connecté. Une boucle est refusée (<ErrorRef id="chart.part-cycle" />).

## Annuler

`undo` dit comment la partie est reprise. Il ne peut pas promettre plus que ce que son exécuteur sait faire (<ErrorRef id="chart.part-undo" />).

| `undo` | Ce que ça veut dire |
|---|---|
| `"auto"` | l'action connaît son inverse |
| `"archive"` | ce que la partie a créé est déplacé dans `~/.local/share/archive/<date>/alta-charts/<id du chart>/` (sous `spaces/<espace>/` pour un autre espace que `default`) ; rien n'est supprimé |
| `"command"` | une commande que le plan montre |
| `"none"` | le plan dit, avant le oui, qu'elle ne peut pas être annulée |

`alta uninstall` lance chaque annulation dans l'ordre inverse, puis archive la release.

## Les tâches longues

Certaines actions prennent des minutes (télécharger un modèle). Elles tournent comme une tâche qui survit au rechargement de la page. Après un redémarrage du serveur, une tâche dont la fin n'a pas été vue est signalée comme inconnue, jamais comme faite.

<NextSteps :items="[
  { title: 'Preuves', text: 'Ce qu\'une vérification peut lire, et ce qu\'elle ne renvoie jamais.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'Exécuteurs', text: 'Chaque action qu\'une partie peut nommer.', link: '/fr/reference/standards/executors', kind: 'reference' },
  { title: 'Chaque champ d\'une partie', text: 'La référence des champs, générée.', link: '/fr/reference/standards/chart#part', kind: 'reference' },
]" />
