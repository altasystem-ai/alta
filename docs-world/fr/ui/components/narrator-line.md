---
title: "alta-narrator-line"
type: "reference"
description: "Une ligne dite par le guide, tapée lettre à lettre, avec un ton."
---


# `<alta-narrator-line>`

Une ligne dite par le guide, tapée lettre à lettre, avec un ton.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-typing"></span>`typing`
- <span id="state-said"></span>`said`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-tone` | l'élément | `plain`, `good`, `warn` |
| `data-typing` | `text` | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-said"></span>`alta-said`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`avatar` · `main` · `head` · `speaker` · `bubble` · `text` · `caret`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`avatar` · `actions`

## Le styliser

```css
[data-aui="narrator-line"][data-state="said"] [data-part="avatar"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`narrator.`

## Fichiers

`packages/ui/src/elements/narrator-line.ts` · `packages/ui/styles/components/chain.css`
