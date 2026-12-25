---
title: "alta-setup"
type: "reference"
description: "Toute l'installation d'une machine en quelques écrans : ses questions, ce qui sera installé et l'unique accord, l'installation avec son avancée, puis la fin."
---


# `<alta-setup>`

Toute l'installation d'une machine en quelques écrans : ses questions, ce qui sera installé et l'unique accord, l'installation avec son avancée, puis la fin. À côté, une carte de l'agent se remplit à chaque réponse. Il joue les `screens` d'un guide.

[Tous les composants](/fr/ui/components/)

## États

La liste fermée que prend `data-state` sur l'élément.

- <span id="state-loading"></span>`loading`
- <span id="state-start"></span>`start`
- <span id="state-questions"></span>`questions`
- <span id="state-review"></span>`review`
- <span id="state-install"></span>`install`
- <span id="state-done"></span>`done`
- <span id="state-error"></span>`error`

## Autres attributs

Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.

| Attribut | Sur | Valeurs |
|---|---|---|
| `data-screen` | `drawer` | `question`, `review`, `install`, `signin` |
| `data-on` | `segment` | présent ou absent |
| `data-state` | `row` | `done`, `now`, `todo`, `bad` |
| `data-row` | `row` | libre |
| `data-empty` | `card-icon` | présent ou absent |
| `data-empty` | `card-name` | présent ou absent |
| `data-empty` | `fact-words` | présent ou absent |
| `data-bad` | `field-hint` | présent ou absent |

## Événements

Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.

- <span id="event-alta-setup-change"></span>`alta-setup-change`
- <span id="event-alta-setup-need"></span>`alta-setup-need`
- <span id="event-alta-setup-rest"></span>`alta-setup-rest`

## Parties

Chaque nœud stylable, en `[data-part="…"]`.

`note` · `retry` · `made` · `heading` · `card` · `card-icon` · `card-name` · `card-kind` · `facts` · `fact` · `fact-label` · `fact-value` · `fact-words` · `fact-icon` · `machine` · `machine-name` · `machine-size` · `sizer` · `drawer` · `segments` · `segment` · `count` · `title` · `lead` · `body` · `foot` · `next` · `back` · `subhead` · `choices` · `field` · `field-switch` · `field-words` · `time-hour` · `time-minutes` · `field-label` · `field-input` · `field-hint` · `ideas` · `idea` · `rows` · `row` · `row-icon` · `row-words` · `row-title` · `row-why` · `row-bar` · `row-fill` · `row-state` · `switch` · `asked` · `asked-title` · `asked-line` · `asked-talks` · `getting` · `getting-bar` · `getting-fill` · `refused` · `install` · `weight` · `meter` · `percent` · `left` · `bar` · `fill` · `wait` · `trouble` · `trouble-title` · `trouble-why` · `trouble-text` · `try` · `settle` · `details` · `log` · `signin` · `after` · `uses` · `use-side` · `change` · `keep` · `other` · `without` · `signin-play`

## Emplacements

Des enfants avec `data-slot="…"` remplacent ou complètent ces endroits.

`made`

## Dessine en lui-même

[`<alta-choice-group>`](/fr/ui/components/choice-group) · [`<alta-signin>`](/fr/ui/components/signin) · [`<alta-step-chain>`](/fr/ui/components/step-chain)

## Le styliser

```css
[data-aui="setup"][data-state="error"] [data-part="note"] { /* … */ }
```

## Mots qu'il lit

Clés des tables de textes (à surcharger sur `<alta-provider>`).

`setup.` · `journey.loading` · `journey.error` · `journey.retry` · `run.percent`

## Fichiers

`packages/ui/src/elements/setup.ts` · `packages/ui/styles/components/setup.css`
