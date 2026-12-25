---
title: "alta-setup"
type: "reference"
description: "The whole setup of a machine as a few screens: its questions, what will be installed and the one agreement, the install with its progress, then the end."
---


# `<alta-setup>`

The whole setup of a machine as a few screens: its questions, what will be installed and the one agreement, the install with its progress, then the end. Beside them, a card of the agent fills in with each answer. It plays the `screens` of a guide.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-loading"></span>`loading`
- <span id="state-start"></span>`start`
- <span id="state-questions"></span>`questions`
- <span id="state-review"></span>`review`
- <span id="state-install"></span>`install`
- <span id="state-done"></span>`done`
- <span id="state-error"></span>`error`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-screen` | `drawer` | `question`, `review`, `install`, `signin` |
| `data-on` | `segment` | present or absent |
| `data-state` | `row` | `done`, `now`, `todo`, `bad` |
| `data-row` | `row` | any |
| `data-empty` | `card-icon` | present or absent |
| `data-empty` | `card-name` | present or absent |
| `data-empty` | `fact-words` | present or absent |
| `data-bad` | `field-hint` | present or absent |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-setup-change"></span>`alta-setup-change`
- <span id="event-alta-setup-need"></span>`alta-setup-need`
- <span id="event-alta-setup-rest"></span>`alta-setup-rest`

## Parts

Every node you can style, as `[data-part="…"]`.

`note` · `retry` · `made` · `heading` · `card` · `card-icon` · `card-name` · `card-kind` · `facts` · `fact` · `fact-label` · `fact-value` · `fact-words` · `fact-icon` · `machine` · `machine-name` · `machine-size` · `sizer` · `drawer` · `segments` · `segment` · `count` · `title` · `lead` · `body` · `foot` · `next` · `back` · `subhead` · `choices` · `field` · `field-switch` · `field-words` · `time-hour` · `time-minutes` · `field-label` · `field-input` · `field-hint` · `ideas` · `idea` · `rows` · `row` · `row-icon` · `row-words` · `row-title` · `row-why` · `row-bar` · `row-fill` · `row-state` · `switch` · `asked` · `asked-title` · `asked-line` · `asked-talks` · `getting` · `getting-bar` · `getting-fill` · `refused` · `install` · `weight` · `meter` · `percent` · `left` · `bar` · `fill` · `wait` · `trouble` · `trouble-title` · `trouble-why` · `trouble-text` · `try` · `settle` · `details` · `log` · `signin` · `after` · `uses` · `use-side` · `change` · `keep` · `other` · `without` · `signin-play`

## Slots

Children with `data-slot="…"` replace or add to these places.

`made`

## Draws inside itself

[`<alta-choice-group>`](/ui/components/choice-group) · [`<alta-signin>`](/ui/components/signin) · [`<alta-step-chain>`](/ui/components/step-chain)

## Style it

```css
[data-aui="setup"][data-state="error"] [data-part="note"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`setup.` · `journey.loading` · `journey.error` · `journey.retry` · `run.percent`

## Files

`packages/ui/src/elements/setup.ts` · `packages/ui/styles/components/setup.css`
