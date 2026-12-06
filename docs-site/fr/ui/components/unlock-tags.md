---
title: "alta-unlock-tags"
type: "reference"
description: "Ce que finir une quête ouvre : compétences, agents, automatisations, charts, quêtes."
---


# `<alta-unlock-tags>`

Ce que finir une quête ouvre : compétences, agents, automatisations, charts, quêtes.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-locked"></span>`locked`
- <span id="state-partial"></span>`partial`
- <span id="state-unlocked"></span>`unlocked`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-state` | `tag` | `locked`, `unlocked` |
| `data-kind` | `tag` | `skill`, `agent`, `automation`, `chart`, `quest` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-unlock-open"></span>`alta-unlock-open`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`label` · `list` · `tag` · `tag-text` · `tag-button` · `tag-mark` · `more`

## Le styliser

```css
[data-aui="unlock-tags"][data-state="unlocked"] [data-part="label"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`unlock.`

## Fichiers

`packages/ui/src/elements/unlock-tags.ts` · `packages/ui/styles/components/chain.css`
