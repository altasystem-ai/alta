---
title: États
type: concept
description: "Un seul vocabulaire pour l'état d'une partie, d'une connexion, d'une preuve et d'une release : dix états et les raisons derrière eux."
---

# États

Un état (`condition`) dit où en est une chose sur la machine, avec l'un de dix mots. Une partie, une connexion, une preuve et une release entière utilisent les mêmes dix : une app, la CLI et un agent lisent donc une machine de la même façon. Chaque état vient avec une raison, prise elle aussi dans une liste fermée.

<!--@include: @/.generated/charts/conditions.fr.txt-->

## L'état d'une release

Une release prend le pire état de ce qu'elle contient, dans cet ordre : `Failed`, `Drifted`, `Repairing`, `Blocked`, `NeedsInput`, `Planned`, `Running`, `Unknown`, `Ready`. Une seule partie en échec rend la release `Failed`, et une release n'est `Ready` que lorsque tout ce qu'elle contient l'est.

## Lire les états d'une machine

Une app montre les mots du propriétaire. Le document d'état de la machine ([alta.system/1](/reference/advanced/specs/alta-system-1), en anglais) en tire la santé, à côté de la conformité (ce qui tourne est-il ce qui a été installé ?). `alta status` l'affiche, par release, par objet d'une release, ou ce qui reste à faire :

```sh [Terminal]
alta status
alta status morning-brief
alta status --todo
alta status --json
```

Ces commandes lisent une machine où Alta OS tourne : [Installer un chart sur un Mac](/fr/start/first-install) montre leur sortie sur une vraie installation.

<NextSteps :items="[
  { title: 'Preuves', text: 'Ce qui rend une release Ready, ou Drifted.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'Réparations et accords permanents', text: 'Ce que la garde essaie quand une preuve échoue.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'alta status', text: 'La commande et ses options.', link: '/fr/reference/cli/status', kind: 'reference' },
]" />
