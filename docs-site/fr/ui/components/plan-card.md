---
title: "alta-plan-card"
type: "reference"
description: "Ce qu'un run ferait, avant que rien ne soit écrit : le titre, ce qui s'installe ou change, le coût, les détails repliés."
---


# `<alta-plan-card>`

Ce qu'un run ferait, avant que rien ne soit écrit : le titre, ce qui s'installe ou change, le coût, les détails repliés.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-planning"></span>`planning`
- <span id="state-planned"></span>`planned`
- <span id="state-stale"></span>`stale`
- <span id="state-blocked"></span>`blocked`
- <span id="state-already"></span>`already`
- <span id="state-missing"></span>`missing`
- <span id="state-unavailable"></span>`unavailable`
- <span id="state-off"></span>`off`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-going` | l'élément | présent ou absent |
| `data-density` | l'élément | `brief` |
| `data-done` | `row` | présent ou absent |
| `data-state` | `todo-item` | `done`, `now`, `later` |
| `data-chip` | `chip` | `size`, `duration`, `resource` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-plan"></span>`alta-plan`
- <span id="event-alta-plan-error"></span>`alta-plan-error`
- <span id="event-alta-details-toggle"></span>`alta-details-toggle`
- <span id="event-alta-install-first"></span>`alta-install-first`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`title` · `note` · `skeleton` · `rows` · `row` · `row-mark` · `row-name` · `row-what` · `kept` · `kept-title` · `foot` · `cost` · `chip` · `blocked` · `stale` · `already` · `missing` · `unavailable` · `off` · `error` · `problems` · `problem` · `install-first` · `retry` · `details-toggle` · `details` · `body` · `writes` · `command` · `copy` · `undo` · `lead` · `facts` · `notice` · `other-way` · `terminal` · `todo` · `todo-item` · `todo-title` · `todo-text` · `todo-acts` · `todo-link` · `todo-next` · `todo-back` · `todo-look`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`before-rows` · `after-cost` · `actions`

## Dessine en lui-même

[`<alta-agreement>`](/fr/ui/components/agreement) · [`<alta-terminal>`](/fr/ui/components/terminal)

## Le styliser

```css
[data-aui="plan-card"][data-state="error"] [data-part="title"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`plan.` · `ui.details` · `ui.copy` · `ui.copied`

## Fichiers

`packages/ui/src/elements/plan-card.ts` · `packages/ui/styles/components/step.css`
