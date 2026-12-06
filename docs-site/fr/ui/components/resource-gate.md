---
title: "alta-resource-gate"
type: "reference"
description: "Ce qu'une étape demande à la machine (mémoire, disque, puce), en phrase ou en pastilles."
---


# `<alta-resource-gate>`

Ce qu'une étape demande à la machine (mémoire, disque, puce), en phrase ou en pastilles.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-ok"></span>`ok`
- <span id="state-short"></span>`short`
- <span id="state-unmeasured"></span>`unmeasured`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-as` | l'élément | `sentence`, `chips` |
| `data-key` | `chip` | `cpu`, `memory`, `disk`, `gpu`, `arch` |
| `data-short` | `chip` | présent ou absent |

## Événements

Aucun événement.

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`sentence` · `chip`

## Le styliser

```css
[data-aui="resource-gate"][data-state="unmeasured"] [data-part="sentence"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`gate.`

## Fichiers

`packages/ui/src/elements/resource-gate.ts` · `packages/ui/styles/components/forms.css`
