---
title: "alta-system-list"
type: "reference"
description: "Ce qui tourne sur cette machine (provisoire) : onglets par type avec leur nombre, lignes groupées à faire, installé, disponible et hors chart, chacune avec sa conformité et sa santé ; un tiroir au clic."
---


# `<alta-system-list>`

Ce qui tourne sur cette machine (provisoire) : onglets par type avec leur nombre, lignes groupées à faire, installé, disponible et hors chart, chacune avec sa conformité et sa santé ; un tiroir au clic.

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
| `data-drawer` | l'élément | `open`, `closed` |
| `data-tab` | `tab` | `chart`, `agent`, `skill`, `automation`, `connection`, `proof` |
| `data-selected` | `tab` | présent ou absent |
| `data-group` | `group` | `todo`, `installed`, `available`, `outside` |
| `data-group` | `row` | `todo`, `installed`, `available`, `outside` |
| `data-key` | `row` | libre |
| `data-selected` | `row` | présent ou absent |
| `data-available` | `mark` | présent ou absent |
| `data-sync` | `row-word` | `synced`, `out-of-sync`, `unknown` |
| `data-health` | `row-word` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-available` | `row-word` | présent ou absent |
| `data-flag` | `read` | `stale`, `demo` |
| `data-status` | `alert` | `none`, `unusable` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-system-open"></span>`alta-system-open`
- <span id="event-alta-system-tab"></span>`alta-system-tab`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`tabs` · `tab` · `tab-word` · `tab-count` · `panel` · `loading` · `error` · `retry` · `empty` · `read` · `unread` · `alert` · `group` · `group-title` · `rows` · `row-item` · `row` · `mark` · `row-words` · `row-name` · `row-role` · `row-word` · `drawer`

## Dessine en lui-même

[`<alta-system-drawer>`](/fr/ui/components/system-drawer) · [`<alta-condition>`](/fr/ui/components/condition)

## Le styliser

```css
[data-aui="system-list"][data-state="error"] [data-part="tabs"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`system.`

## Fichiers

`packages/ui/src/elements/system-list.ts` · `packages/ui/styles/components/system.css`
