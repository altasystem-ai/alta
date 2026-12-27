---
title: "alta-chart-catalog"
type: "reference"
description: ""
---


# `<alta-chart-catalog>`



[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-section` | `section` | `suggested` |
| `data-chart` | `mac` | libre |
| `data-health` | `mac-word` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-chart` | `hero` | libre |
| `data-size` | `tile` | `large` |
| `data-category` | `filter` | `assistant`, `writing`, `research`, `media`, `home`, `work`, `developer`, `system` |
| `data-chart` | `card` | libre |
| `data-soon` | `card` | présent ou absent |
| `data-off` | `card` | présent ou absent |
| `data-line` | `line` | `off`, `signins`, `size`, `service`, `local` |
| `data-tab` | l'élément | `discover`, `added`, `updates` |
| `data-tab` | `tab` | `discover`, `added`, `updates` |
| `data-connected` | `chip` | présent ou absent |
| `data-update` | `update` | `due`, `asks`, `pinned`, `left` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-chart-add"></span>`alta-chart-add`
- <span id="event-alta-chart-open"></span>`alta-chart-open`
- <span id="event-alta-chart-system"></span>`alta-chart-system`
- <span id="event-alta-chart-filter"></span>`alta-chart-filter`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`loading` · `error` · `retry` · `section` · `section-title` · `mac-list` · `mac-item` · `mac` · `tile` · `mac-words` · `mac-name` · `mac-word` · `see-system` · `hero` · `hero-body` · `badge` · `hero-name` · `hero-why` · `hero-act` · `add` · `line` · `bar` · `filters` · `filter` · `search` · `search-icon` · `search-input` · `cards` · `card-item` · `card` · `card-words` · `card-name` · `card-summary` · `soon` · `empty` · `tabs-bar` · `tabs` · `tab` · `tab-word` · `tab-n` · `uses` · `uses-label` · `uses-all` · `chip` · `chip-tick` · `chip-name` · `legend` · `legend-on` · `legend-dot` · `legend-words` · `update`

## Le styliser

```css
[data-aui="chart-catalog"][data-state="error"] [data-part="loading"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`charts.`

## Fichiers

`packages/ui/src/elements/chart-catalog.ts` · `packages/ui/src/elements/charts-common.ts` · `packages/ui/styles/components/charts.css`
