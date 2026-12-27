---
title: "alta-flow-step"
type: "reference"
description: "Le panneau d'une étape : qui la fait et son code, ou avec un run l'état de chaque élément, les commentaires, les fichiers et le formulaire de réponse."
---


# `<alta-flow-step>`

Le panneau d'une étape : qui la fait et son code, ou avec un run l'état de chaque élément, les commentaires, les fichiers et le formulaire de réponse.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-closed"></span>`closed`
- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-facts` | `facts` | libre |
| `data-fact` | `fact-value` | libre |
| `data-selected` | `tab` | présent ou absent |
| `data-state` | `tab` | `waiting`, `running`, `asking`, `done`, `skipped`, `failed`, `stopped` |
| `data-key` | `instance` | libre |
| `data-state` | `instance` | `waiting`, `running`, `asking`, `done`, `skipped`, `failed`, `stopped` |
| `data-state` | `mark` | `waiting`, `running`, `asking`, `done`, `skipped`, `failed`, `stopped` |
| `data-ask` | `answer` | `review`, `text`, `files` |
| `data-empty` | `file-chosen` | présent ou absent |
| `data-files` | `files` | `read`, `written` |
| `data-key` | `answer` | libre |
| `data-value` | `decide` | `yes`, `no` |
| `data-selected` | `decide` | présent ou absent |
| `data-approved` | `approval` | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-flow-answer"></span>`alta-flow-answer`
- <span id="event-alta-flow-pick"></span>`alta-flow-pick`
- <span id="event-alta-flow-step-close"></span>`alta-flow-step-close`
- <span id="event-alta-flow-step-item"></span>`alta-flow-step-item`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`head` · `eyebrow` · `close` · `title` · `loading` · `error` · `facts` · `fact-label` · `fact-value` · `code` · `code-head` · `code-label` · `code-path` · `approval` · `code-view` · `code-text-block` · `code-line` · `code-num` · `code-text` · `file-note` · `inputs` · `section-title` · `tabs` · `tab` · `tab-word` · `tab-state` · `instance` · `instance-state` · `mark` · `comments` · `comment-list` · `comment` · `comment-from` · `comment-text` · `answer` · `answer-title` · `answer-lead` · `decision` · `decide` · `field-label` · `field` · `field-error` · `file-input` · `file-row` · `file-pick` · `file-chosen` · `pick-open` · `answer-sent` · `files` · `file-list` · `file` · `engine-note` · `engine-link` · `step-toggle`

## Le styliser

```css
[data-aui="flow-step"][data-state="error"] [data-part="head"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`flows.`

## Fichiers

`packages/ui/src/elements/flow-step.ts` · `packages/ui/styles/components/flows.css`
