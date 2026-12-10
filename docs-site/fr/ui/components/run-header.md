---
title: "alta-run-header"
type: "reference"
description: "L'en-tête de la page d'un run : le chemin de retour, son titre et son état, une ligne de faits, la page du moteur et l'annulation, les étapes faites."
---


# `<alta-run-header>`

L'en-tête de la page d'un run : le chemin de retour, son titre et son état, une ligne de faits, la page du moteur et l'annulation, les étapes faites.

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
| `data-readonly` | l'élément | présent ou absent |
| `data-run-state` | l'élément | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-state` | `state` | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-state` | `mark` | `running`, `asking`, `done`, `failed`, `cancelled` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-run-update"></span>`alta-run-update`
- <span id="event-alta-flow-open"></span>`alta-flow-open`
- <span id="event-alta-flows-home"></span>`alta-flows-home`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`crumbs` · `crumb` · `crumb-sep` · `crumb-here` · `loading` · `error` · `retry` · `top` · `words` · `title` · `state` · `mark` · `facts` · `run-id` · `acts` · `open-engine` · `cancel` · `meta` · `progress` · `waiting` · `waiting-mark` · `run-error`

## Le styliser

```css
[data-aui="run-header"][data-state="error"] [data-part="crumbs"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`flows.`

## Fichiers

`packages/ui/src/elements/run-header.ts` · `packages/ui/styles/components/flows.css`
