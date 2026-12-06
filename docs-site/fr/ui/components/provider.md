---
title: "alta-provider"
type: "reference"
description: "Donne à tout ce qu'il contient un client, une langue, un thème, un mode clair ou sombre et le mouvement. Sans apparence."
---


# `<alta-provider>`

Donne à tout ce qu'il contient un client, une langue, un thème, un mode clair ou sombre et le mouvement. Sans apparence.

[Tous les composants](/fr/ui/components/)

## États

Aucun état : il ne fait que transmettre.

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-aui-theme` | l'élément | `galaxy`, `alta` |
| `data-aui-scheme` | l'élément | `light`, `dark` |
| `data-motion` | l'élément | `off` |

## Événements

Aucun événement.

## Le styliser

```css
[data-aui="provider"] { /* … */ }
```

## Fichiers

`packages/ui/src/elements/provider.ts`
