---
title: "alta-achievement-toast"
type: "reference"
description: "Un court message quand quelque chose est prouvé ou fini."
---


# `<alta-achievement-toast>`

Un court message quand quelque chose est prouvé ou fini.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-hidden"></span>`hidden`
- <span id="state-entering"></span>`entering`
- <span id="state-shown"></span>`shown`
- <span id="state-leaving"></span>`leaving`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-kind` | l'élément | `proof`, `quest`, `chart` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-toast-shown"></span>`alta-toast-shown`
- <span id="event-alta-toast-closed"></span>`alta-toast-closed`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`icon` · `body` · `heading` · `text` · `close`

## Le styliser

```css
[data-aui="achievement-toast"][data-state="leaving"] [data-part="icon"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`toast.` · `ui.close`

## Fichiers

`packages/ui/src/elements/achievement-toast.ts` · `packages/ui/styles/components/chain.css`
