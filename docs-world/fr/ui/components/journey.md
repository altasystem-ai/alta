---
title: "alta-journey"
type: "reference"
description: "Les étapes d'un guide hors du jeu, dans l'ordre : faites, maintenant, à faire, ou pas utiles ici ; avec `play`, l'étape à faire se joue sous la liste (`line=\"plain\"` passe à sa chaîne)."
---


# `<alta-journey>`

Les étapes d'un guide hors du jeu, dans l'ordre : faites, maintenant, à faire, ou pas utiles ici ; avec `play`, l'étape à faire se joue sous la liste (`line="plain"` passe à sa chaîne).

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-complete"></span>`complete`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-state` | `step` | `done`, `current`, `todo`, `locked`, `skipped` |
| `data-kind` | `step` | `consent`, `value`, `signin`, `part`, `proof`, `require` |
| `data-failing` | `step` | présent ou absent |
| `data-off` | `step` | présent ou absent |
| `data-already` | `step` | présent ou absent |
| `data-step` | `step` | libre |
| `data-quest` | `step` | libre |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-journey-change"></span>`alta-journey-change`
- <span id="event-alta-journey-complete"></span>`alta-journey-complete`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`header` · `title` · `progress` · `progress-text` · `progress-bar` · `progress-fill` · `loading` · `error` · `retry` · `list` · `step` · `mark` · `step-words` · `step-title` · `step-note` · `change` · `step-state` · `complete` · `status` · `play` · `panel`

## Dessine en lui-même

[`<alta-step-chain>`](https://docs.altasystem.ai/fr/ui/components/step-chain) · [`<alta-quest-rail>`](/fr/ui/components/quest-rail)

## Le styliser

```css
[data-aui="journey"][data-state="error"] [data-part="header"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`journey.` · `chain.change`

## Fichiers

`packages/ui/src/elements/journey.ts` · `packages/ui/styles/components/journey.css`
