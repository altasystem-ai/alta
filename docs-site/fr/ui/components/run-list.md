---
title: "alta-run-list"
type: "reference"
description: "Les runs d'un flow, une ligne chacun : état, titre, début, durée, étapes faites, qui il attend, moteur."
---


# `<alta-run-list>`

Les runs d'un flow, une ligne chacun : état, titre, début, durée, étapes faites, qui il attend, moteur.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-empty"></span>`empty`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-run` | `row` | libre |
| `data-state` | `row` | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-selected` | `row` | présent ou absent |
| `data-col` | `cell` | `state`, `run`, `started`, `duration`, `progress`, `waiting`, `engine` |
| `data-col` | `column` | `state`, `run`, `started`, `duration`, `progress`, `waiting`, `engine` |
| `data-state` | `mark` | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-state` | `bar` | `running`, `asking`, `done`, `failed`, `cancelled` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-run-open"></span>`alta-run-open`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`loading` · `error` · `retry` · `empty` · `columns` · `column` · `rows` · `row-item` · `row` · `cell` · `mark` · `state-word` · `run-title` · `run-id` · `bar` · `bar-fill` · `progress-count` · `waiting` · `waiting-mark` · `none`

## Le styliser

```css
[data-aui="run-list"][data-state="error"] [data-part="loading"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`flows.`

## Fichiers

`packages/ui/src/elements/run-list.ts` · `packages/ui/styles/components/flows.css`
