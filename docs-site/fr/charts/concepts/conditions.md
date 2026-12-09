---
title: Conditions
type: concept
description: "Un seul vocabulaire pour l'état d'une partie, d'une connexion, d'une preuve et d'une release : dix états et les raisons derrière eux."
---

# Conditions

Une partie, une connexion, une preuve et une release entière disent leur état avec les mêmes mots. Une release prend le pire état de ce qu'elle contient.

<!--@include: @/.generated/charts/conditions.fr.txt-->

Une app montre les mots du propriétaire. Le document d'état de la machine ([alta.system/1](/reference/advanced/specs/alta-system-1), en anglais) en tire la santé, à côté de la conformité (ce qui tourne est-il ce qui a été installé ?) ; `alta status` l'affiche, par release, par objet d'une release, ou ce qui reste à faire :

```sh [Terminal]
alta status
alta status morning-brief
alta status --todo
alta status --json
```

<NextSteps :items="[
  { title: 'Preuves', text: 'Ce qui rend une release Ready, ou Drifted.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta status', text: 'La commande et ses options.', link: '/fr/reference/cli/status', kind: 'reference' },
]" />
