---
title: Dépendances
type: concept
description: "Les charts sur lesquels un chart s'appuie, avec des plages de versions ; une seule version installée à la fois ; un seul chart possède chaque service."
---

# Dépendances

Une dépendance est un chart qui doit être sur la machine avant celui-ci : le système de base, un module dont un agent se sert. La plupart des charts n'en ont pas : un chart porte ses compétences et ses serveurs MCP dans son propre dossier. Les autres les listent dans l'extension du moteur, dans `requires.charts`, avec des plages de versions : une installation sait ainsi quoi mettre en place d'abord et ce qu'elle ne doit pas remplacer.

Le `requires` à la racine de `chart.json` est autre chose : la liste des extensions sans lesquelles le chart ne peut pas marcher.

<!-- example: examples/chart-agent/morning-brief/chart.json#/extensions/ai.altasystem.engine/requires -->
```json [chart.json : extensions → ai.altasystem.engine → requires]
(drawn from the example)
```

## Les règles de `requires.charts`

- **Une plage** est un comparateur, ou plusieurs séparés par une espace, qui doivent tous tenir : `>=0.1.0 <1.0.0`, `^0.5.0` (même majeure), `~0.5.0` (même mineure). Il n'y a ni `||`, ni `*`, ni `x` (<ErrorRef id="chart.range" />).
- **Ce qui est installé est gardé.** Une version installée qui satisfait la plage reste. Sinon, la plus haute version du catalogue qui la satisfait est proposée d'abord, comme une installation à part avec son propre plan.
- **Aucune version ne satisfait la plage** : la release est `Blocked` avec la raison `RequiresMissing`, qui nomme le chart. Rien n'est écrit.
- **Une version à la fois.** Une machine garde une seule release d'un chart, jamais deux côte à côte. `alta upgrade` en fait une nouvelle révision, et `alta rollback` revient à une révision antérieure.
- **Pas de boucle.** Un chart qui se demande lui-même, directement ou à travers d'autres, est refusé (<ErrorRef id="chart.requires-cycle" />).
- **Les dépendances optionnelles** (`"optional": true`) sont proposées, jamais imposées.
- **Un chart requis ne peut pas être retiré** tant qu'un chart qui le demande est installé.

Le même `requires` a deux autres clés :

| Clé | Ce qu'elle contraint |
|---|---|
| `requires.alta` | La version d'Alta OS |
| `requires.runtime` | Une plage par runtime avec lequel le chart marche, comme `{ "openclaw": ">=2026.11.0" }`. Elle ne choisit pas le runtime : un runtime hors de sa plage n'est jamais candidat ([comment le runtime est choisi](/fr/runtimes/#how-the-runtime-is-chosen)) |

## Un seul propriétaire par service

Un service est un programme qui tourne longtemps sur un port (un serveur de modèles local, par exemple). Un seul chart le **possède**, le déclare dans `services` de l'extension du moteur et peut le redémarrer. Un autre chart qui en a besoin le liste dans `uses` et peut seulement lire sa preuve. Deux programmes qui se disputent un port : c'est ainsi qu'une machine casse en silence, et la règle rend le chart qui possède le service explicite.

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/services -->
```json [chart.json d'alta-os : services]
(drawn from the CLI)
```

Une partie qui démarrerait un service qu'un autre chart possède est `Blocked` avec la raison `ServiceOwned`, qui nomme ce chart.

<NextSteps :items="[
  { title: 'Confiance', text: 'Ce qu\'un chart peut demander, et ce qu\'il ne peut jamais demander.', link: '/fr/charts/concepts/trust', kind: 'concept' },
  { title: 'États', text: 'Blocked, Ready, Drifted : les états et leurs raisons.', link: '/fr/charts/concepts/conditions', kind: 'concept' },
  { title: 'alta upgrade', text: 'Une nouvelle révision d\'une release installée.', link: '/fr/reference/cli/upgrade', kind: 'reference' },
]" />
