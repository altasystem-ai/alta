---
title: "alta-quest-rail"
type: "reference"
description: "Le panneau qui tient une quête à côté de la page : normal, large, plein écran ou replié ; une feuille du bas sur téléphone ; à la demande, il ne s'ouvre que quand une étape a besoin de toi."
---


# `<alta-quest-rail>`

Le panneau qui tient une quête à côté de la page : normal, large, plein écran ou replié ; une feuille du bas sur téléphone ; à la demande, il ne s'ouvre que quand une étape a besoin de toi.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-collapsed"></span>`collapsed`
- <span id="state-normal"></span>`normal`
- <span id="state-wide"></span>`wide`
- <span id="state-full"></span>`full`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-layout` | l'élément | `side`, `sheet` |
| `data-sheet` | l'élément | `peek`, `half`, `full` |
| `data-dragging` | l'élément | présent ou absent |
| `data-empty` | l'élément | présent ou absent |
| `data-side` | l'élément | `end`, `start` |
| `data-placement` | l'élément | `fixed`, `inline` |
| `data-size` | `size-button` | `normal`, `wide`, `full` |
| `data-mode` | l'élément | `on-demand` |
| `data-panel` | l'élément | `closed`, `open`, `sealing` |
| `data-view` | l'élément | `brief`, `chain` |
| `data-need` | l'élément | `none`, `agree`, `choose`, `input`, `failed`, `running`, `done` |
| `data-state` | `mark` | `done`, `current`, `next`, `skipped` |
| `data-progress` | `chip-bar` | `known`, `unknown` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-rail-size"></span>`alta-rail-size`
- <span id="event-alta-rail-toggle"></span>`alta-rail-toggle`
- <span id="event-alta-panel"></span>`alta-panel`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`handle` · `header` · `top` · `eyebrow` · `progress` · `progress-text` · `progress-bar` · `progress-fill` · `controls` · `sizes` · `size-button` · `collapse` · `title` · `body` · `empty` · `chain` · `footer` · `tags` · `tab` · `tab-ring` · `tab-title` · `sheet-grip` · `marks` · `mark` · `close` · `step-count` · `all-steps` · `run-chip` · `chip-head` · `chip-title` · `chip-percent` · `chip-bar` · `chip-fill` · `chip-line` · `seal` · `seal-head` · `seal-mark` · `seal-title` · `seal-text` · `seal-label` · `seal-tags` · `seal-bar` · `seal-fill` · `seal-note`

## Emplacements

Des enfants avec `slot="…"` remplacent ou complètent ces endroits.

`header-extra` · `body` · `footer` · `empty`

## Dessine en lui-même

[`<alta-step-chain>`](https://docs.altasystem.ai/fr/ui/components/step-chain) · [`<alta-unlock-tags>`](/fr/ui/components/unlock-tags)

## Le styliser

```css
[data-aui="quest-rail"][data-state="full"] [data-part="handle"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`rail.` · `panel.` · `run.percent` · `run.left`

## Fichiers

`packages/ui/src/elements/quest-rail.ts` · `packages/ui/styles/components/rail.css`
