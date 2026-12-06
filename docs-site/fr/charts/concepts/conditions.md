---
title: Conditions
type: concept
description: "Un seul vocabulaire pour l'état d'une partie, d'une connexion, d'une preuve et d'une release : dix états et les raisons derrière eux."
---

# Conditions

Une partie, une connexion, une preuve et une release entière disent leur état avec les mêmes mots. Une release prend le pire état de ce qu'elle contient.

<!--@include: @/.generated/charts/conditions.fr.txt-->

Le jeu montre les mots du propriétaire ; `alta status` montre l'état de chaque release de la machine :

```sh [Terminal]
alta status
alta status --json
```

<NextSteps :items="[
  { title: 'Preuves', text: 'Ce qui rend une release Ready, ou Drifted.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta status', text: 'La commande et ses options.', link: '/fr/reference/cli/status', kind: 'reference' },
]" />
