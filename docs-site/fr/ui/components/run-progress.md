---
title: "alta-run-progress"
type: "reference"
description: "Un run en cours, puis sa fin : une barre, la dernière activité en mots, arrêter, le journal replié, les lignes d'échec."
---


# `<alta-run-progress>`

Un run en cours, puis sa fin : une barre, la dernière activité en mots, arrêter, le journal replié, les lignes d'échec.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-idle"></span>`idle`
- <span id="state-starting"></span>`starting`
- <span id="state-running"></span>`running`
- <span id="state-waiting"></span>`waiting`
- <span id="state-stopping"></span>`stopping`
- <span id="state-proving"></span>`proving`
- <span id="state-done"></span>`done`
- <span id="state-failed"></span>`failed`
- <span id="state-cancelled"></span>`cancelled`
- <span id="state-lost"></span>`lost`
- <span id="state-undoing"></span>`undoing`
- <span id="state-undone"></span>`undone`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-progress` | l'élément | `known`, `unknown` |
| `data-job` | l'élément | présent ou absent |
| `data-density` | l'élément | `brief` |
| `data-mark` | `log-line` | `ok`, `warn`, `fail`, `todo`, `note` |
| `data-state` | `part` | `done`, `running`, `todo` |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-run-state"></span>`alta-run-state`
- <span id="event-alta-run-done"></span>`alta-run-done`
- <span id="event-alta-run-failed"></span>`alta-run-failed`
- <span id="event-alta-cancel"></span>`alta-cancel`
- <span id="event-alta-undo"></span>`alta-undo`
- <span id="event-alta-retry"></span>`alta-retry`
- <span id="event-alta-show-dialog"></span>`alta-show-dialog`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`head` · `mark` · `line` · `percent` · `elapsed` · `bar` · `bar-fill` · `live` · `device` · `code` · `copy` · `link` · `qr` · `scan` · `scan-img` · `scan-cap` · `scan-lead` · `scan-renew` · `waiting` · `show` · `fail` · `fail-title` · `fail-line` · `needs` · `note` · `bottom` · `foot` · `stop` · `undo` · `retry` · `log-toggle` · `log` · `log-line` · `meta` · `left` · `parts` · `part` · `close-hint` · `nothing` · `terminal`

## Dessine en lui-même

[`<alta-terminal>`](/fr/ui/components/terminal)

## Le styliser

```css
[data-aui="run-progress"][data-state="undone"] [data-part="head"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`run.` · `signin.link.open` · `signin.device.lead`

## Fichiers

`packages/ui/src/elements/run-progress.ts` · `packages/ui/styles/components/step.css`
