---
title: Parties
type: concept
description: "Les changements qu'un chart fait, dans l'ordre : chacun nomme une action d'une liste fermée, montre un plan, attend un oui, est prouvé par une vérification et dit comment l'annuler."
---

# Parties

Une partie est un changement sur la machine. Elle nomme une action de la [liste fermée des exécuteurs](/fr/reference/standards/executors), jamais une commande à elle.

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

## Planifier, appliquer, vérifier

| | Ce qui se passe | Qui décide |
|---|---|---|
| **Plan** | L'action dit ce qu'elle écrirait et comment l'annuler ; les valeurs sont résolues en littéraux | lecture seule |
| **Application** | L'action tourne, exactement comme prévu | le oui du propriétaire |
| **Vérification** | La `proof` de la partie est lue sur la machine | la machine |

Une partie est faite quand sa preuve passe, pas quand son programme se termine.

## L'ordre

`requires` nomme ce qui doit être fait avant : une autre partie (`"agent"`) ou une connexion (`"signin:telegram-pairing"`). Les parties tournent dans cet ordre ; `alta lint` refuse une boucle.

## Annuler

`undo` dit comment la partie est reprise : `"auto"` (l'action connaît son inverse), `"archive"` (déplacé dans l'archive, jamais supprimé), `"command"` (une commande que le plan montre) ou `"none"` (le plan dit qu'elle ne peut pas être annulée). `alta uninstall` lance chaque annulation dans l'ordre inverse, puis archive la release.

## Les tâches longues

Certaines actions prennent des minutes (télécharger un modèle). Elles tournent comme une tâche qui survit au rechargement de la page ; après un redémarrage du serveur, une tâche dont on n'a pas vu la fin est signalée comme inconnue, jamais comme faite.

<NextSteps :items="[
  { title: 'Preuves', text: 'Ce qu’une vérification peut lire, et ce qu’elle ne renvoie jamais.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'Exécuteurs', text: 'Chaque action qu’une partie peut nommer.', link: '/fr/reference/standards/executors', kind: 'reference' },
]" />
