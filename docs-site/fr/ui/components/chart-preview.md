---
title: "alta-chart-preview"
type: "reference"
description: ""
---


# `<alta-chart-preview>`



[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-previews"></span>`previews`
- <span id="state-takes"></span>`takes`
- <span id="state-empty"></span>`empty`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-resource` | `gauge` | `disk`, `memory` |
| `data-short` | `gauge` | présent ou absent |

## Événements

Aucun événement.

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`preview-title` · `stage` · `media` · `caption` · `caption-words` · `pick` · `pick-one` · `takes` · `takes-title` · `gauge` · `gauge-label` · `gauge-amount` · `gauge-track` · `gauge-fill` · `gauge-have` · `online` · `online-item` · `agent-name` · `agent-said`

## Le styliser

```css
[data-aui="chart-preview"][data-state="empty"] [data-part="preview-title"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`charts.preview` · `charts.preview.of` · `charts.preview.contents`

## Fichiers

`packages/ui/src/elements/chart-preview.ts` · `packages/ui/src/elements/charts-common.ts` · `packages/ui/styles/components/charts.css`
