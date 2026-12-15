---
title: "alta-flow-list"
type: "reference"
description: "Les flows installés sur une machine : d'abord ce qui attend une réponse, puis chaque flow avec ses étapes, son dernier run et un bouton pour le lancer."
---


# `<alta-flow-list>`

Les flows installés sur une machine : d'abord ce qui attend une réponse, puis chaque flow avec ses étapes, son dernier run et un bouton pour le lancer.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-empty"></span>`empty`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-readonly` | l'élément | présent ou absent |
| `data-note` | `note` | `demo`, `readonly` |
| `data-run` | `asking-row` | libre |
| `data-key` | `asking-row` | libre |
| `data-flow` | `row` | libre |
| `data-flow` | `row-item` | libre |
| `data-state` | `mark` | `running`, `asking`, `done`, `failed`, `cancelled` |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-flow-open"></span>`alta-flow-open`
- <span id="event-alta-run-open"></span>`alta-run-open`
- <span id="event-alta-flow-start"></span>`alta-flow-start`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`title` · `lead` · `note` · `loading` · `error` · `retry` · `empty` · `asking` · `asking-title` · `asking-count` · `asking-rows` · `asking-item` · `asking-row` · `asking-mark` · `asking-step` · `asking-run` · `asking-ask` · `asking-since` · `asking-answer` · `flows` · `columns` · `column` · `rows` · `row-item` · `row` · `row-name` · `row-title` · `row-space` · `row-summary` · `row-steps` · `row-last` · `row-last-state` · `row-last-when` · `mark` · `row-runs` · `start` · `add` · `add-command`

## Le styliser

```css
[data-aui="flow-list"][data-state="error"] [data-part="title"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`flows.`

## Fichiers

`packages/ui/src/elements/flow-list.ts` · `packages/ui/styles/components/flows.css`
