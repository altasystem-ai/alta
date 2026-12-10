---
title: "alta-flow-header"
type: "reference"
description: "L'en-tête de la page d'un flow : le chemin de retour, son titre et sa version, son résumé, le bouton pour le lancer, ses problèmes et fichiers à approuver."
---


# `<alta-flow-header>`

L'en-tête de la page d'un flow : le chemin de retour, son titre et sa version, son résumé, le bouton pour le lancer, ses problèmes et fichiers à approuver.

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

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-flow-start"></span>`alta-flow-start`
- <span id="event-alta-flows-home"></span>`alta-flows-home`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`crumbs` · `crumb` · `crumb-sep` · `crumb-here` · `error` · `retry` · `top` · `words` · `title` · `version` · `summary` · `action` · `problems` · `notice-lead` · `problem-list` · `problem` · `unapproved` · `approve`

## Le styliser

```css
[data-aui="flow-header"][data-state="error"] [data-part="crumbs"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`flows.`

## Fichiers

`packages/ui/src/elements/flow-header.ts` · `packages/ui/styles/components/flows.css`
