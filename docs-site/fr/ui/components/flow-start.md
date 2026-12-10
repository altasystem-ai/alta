---
title: "alta-flow-start"
type: "reference"
description: "Le formulaire qui lance un run à partir des entrées du flow, avec les fichiers à lire et approuver d'abord."
---


# `<alta-flow-start>`

Le formulaire qui lance un run à partir des entrées du flow, avec les fichiers à lire et approuver d'abord.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-starting"></span>`starting`
- <span id="state-blocked"></span>`blocked`
- <span id="state-readonly"></span>`readonly`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-input` | `input` | libre |
| `data-kind` | `input` | `file`, `files`, `text`, `choice`, `choices` |
| `data-empty` | `file-chosen` | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.

- <span id="event-alta-run-open"></span>`alta-run-open`
- <span id="event-alta-flow-start-cancel"></span>`alta-flow-start-cancel`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`title` · `loading` · `error` · `form` · `input` · `field-label` · `optional` · `hint` · `options` · `option` · `field` · `file-input` · `file-row` · `file-pick` · `file-chosen` · `unapproved` · `notice-lead` · `unapproved-list` · `unapproved-file` · `file-path` · `read` · `code-text-block` · `code-line` · `code-num` · `code-text` · `file-note` · `blocked` · `problem-list` · `problem` · `refused` · `acts` · `cancel`

## Le styliser

```css
[data-aui="flow-start"][data-state="error"] [data-part="title"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`flows.`

## Fichiers

`packages/ui/src/elements/flow-start.ts` · `packages/ui/styles/components/flows.css`
