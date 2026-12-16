---
title: "alta-connection-list"
type: "reference"
description: "Les connexions d'une machine d'un type (provisoire) : ses canaux, ses sources ou ses comptes, connectés puis disponibles, chacun avec ce à quoi il sert."
---


# `<alta-connection-list>`

Les connexions d'une machine d'un type (provisoire) : ses canaux, ses sources ou ses comptes, connectés puis disponibles, chacun avec ce à quoi il sert, son état, qui l'a réglé, qui s'en sert et son unique action.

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
| `data-kind` | l'élément | `channel`, `source`, `account` |
| `data-group` | `group` | `connected`, `available` |
| `data-group` | `row` | `connected`, `available` |
| `data-status` | `row` | `connected`, `available`, `soon` |
| `data-id` | `row` | libre |
| `data-dir` | `legend-dir` | `talk`, `read`, `send` |
| `data-dir` | `dir` | `talk`, `read`, `send` |
| `data-used` | `dir` | présent ou absent |
| `data-health` | `state-word` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-do` | `row-action` | `step`, `open`, `add` |
| `data-state` | `signin` | `ok`, `expiring`, `expired`, `missing`, `unknown` |
| `data-state` | `signin-state` | `ok`, `expiring`, `expired`, `missing`, `unknown` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-connection-action"></span>`alta-connection-action`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`legend` · `legend-dir` · `legend-note` · `panel` · `loading` · `error` · `retry` · `empty` · `unread` · `group` · `group-title` · `rows` · `row` · `icon` · `row-words` · `row-name` · `row-detail` · `dirs` · `dir` · `state` · `mark` · `state-word` · `state-todo` · `who` · `more` · `from` · `used` · `user` · `act` · `row-action` · `tag` · `signins` · `signin` · `signin-name` · `signin-state` · `signin-when` · `signin-action`

## Dessine en lui-même

[`<alta-condition>`](/fr/ui/components/condition)

## Le styliser

```css
[data-aui="connection-list"][data-state="error"] [data-part="legend"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`connection.`

## Fichiers

`packages/ui/src/elements/connection-list.ts` · `packages/ui/styles/components/connection.css`
