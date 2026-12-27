---
title: "alta-chart-detail"
type: "reference"
description: ""
---


# `<alta-chart-detail>`



[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-empty"></span>`empty`
- <span id="state-ready"></span>`ready`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-health` | `state` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-health` | `row-words` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-section` | `section` | `settings`, `comes-with`, `lately`, `version` |
| `data-kind` | `late` | `install`, `upgrade`, `change`, `rollback`, `repair` |
| `data-update` | `row` | `due`, `asks`, `pinned`, `left` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-chart-change"></span>`alta-chart-change`
- <span id="event-alta-chart-update"></span>`alta-chart-update`
- <span id="event-alta-chart-updates"></span>`alta-chart-updates`
- <span id="event-alta-chart-remove"></span>`alta-chart-remove`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`head` · `tile` · `head-words` · `title` · `state` · `summary` · `columns` · `column` · `section` · `section-title` · `rows` · `group` · `group-title` · `row` · `row-label` · `row-value` · `row-words` · `change` · `update-now` · `switch` · `none` · `lately` · `late` · `late-icon` · `late-words` · `late-what` · `late-at` · `remove`

## Le styliser

```css
[data-aui="chart-detail"][data-state="ready"] [data-part="head"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`charts.`

## Fichiers

`packages/ui/src/elements/chart-detail.ts` · `packages/ui/src/elements/charts-common.ts` · `packages/ui/styles/components/charts.css`
