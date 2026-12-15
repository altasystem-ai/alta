---
title: "alta-proof-badge"
type: "reference"
description: "Ce que la machine prouve d'une étape : en vérification, prouvée, en échec, ou confirmée à la main."
---


# `<alta-proof-badge>`

Ce que la machine prouve d'une étape : en vérification, prouvée, en échec, ou confirmée à la main.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-unread"></span>`unread`
- <span id="state-checking"></span>`checking`
- <span id="state-pass"></span>`pass`
- <span id="state-fail"></span>`fail`
- <span id="state-unverifiable"></span>`unverifiable`
- <span id="state-word"></span>`word`
- <span id="state-late"></span>`late`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-role` | l'élément | `installed`, `ready`, `alive` |
| `data-fresh` | l'élément | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-proof"></span>`alta-proof`
- <span id="event-alta-check"></span>`alta-check`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`seal` · `mark` · `label` · `detail` · `recheck`

## Le styliser

```css
[data-aui="proof-badge"][data-state="late"] [data-part="seal"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`proof.`

## Fichiers

`packages/ui/src/elements/proof-badge.ts` · `packages/ui/styles/components/step.css`
