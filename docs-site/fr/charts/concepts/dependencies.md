---
title: Dépendances
type: concept
description: "Les charts sur lesquels un chart s'appuie, avec des plages de versions ; une seule version installée à la fois ; un seul propriétaire par service."
---

# Dépendances

`requires.charts` liste les charts qui doivent être installés avant, chacun avec une plage de versions.

<!-- example: examples/chart-agent/morning-brief/chart.json#/requires -->
```json [chart.json: requires]
(drawn from the example)
```

- **Les plages** sont des plages semver : `>=0.1.0 <1.0.0`, `^0.5.0`. Un chart manquant ou trop ancien arrête l'installation avant que quoi que ce soit soit écrit ; `alta install` dit lequel installer d'abord.
- **Une version à la fois.** Une machine garde une seule release d'un chart. `alta upgrade` en fait une nouvelle révision ; la précédente est archivée.
- **Pas de boucle.** `alta lint --repo` refuse un chart qui se demande lui-même à travers d'autres.
- **Les dépendances optionnelles** (`"optional": true`) sont proposées, jamais imposées.
- **La version du runtime** est `requires.runtime` : une plage par runtime avec lequel le chart marche, comme `"requires": { "runtime": { "openclaw": ">=2026.11.0" } }`. Un runtime hors de sa plage n'est jamais candidat ([comment le runtime est choisi](/fr/runtimes/#how-the-runtime-is-chosen)).

## Un seul propriétaire par service

Un service est un programme qui tourne longtemps sur un port (un serveur de modèles local, par exemple). Un seul chart le **possède**, le déclare dans `services` et peut le redémarrer. Un autre chart qui en a besoin le liste dans `uses` et peut seulement lire sa preuve. Deux programmes qui se battent pour un port, c'est comme ça qu'une machine casse en silence : la règle rend le propriétaire explicite.

<!-- example: docs-site/.generated/charts/alta-os.json#/services -->
```json [chart.json d'alta-os : services]
(drawn from the CLI)
```

<NextSteps :items="[
  { title: 'Confiance', text: 'Ce qu’un chart peut demander, et ce qu’il ne peut jamais.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'alta upgrade', text: 'Une nouvelle révision d’une release installée.', link: '/fr/reference/cli/upgrade', kind: 'reference' },
]" />
