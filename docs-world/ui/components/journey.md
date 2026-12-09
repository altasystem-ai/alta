---
title: "alta-journey"
type: "reference"
description: "The steps of a guide outside the game, in order: done, now, to do, or not needed here; with `play`, the step to do now is played under the list (`line=\"plain\"` passes to its chain)."
---


# `<alta-journey>`

The steps of a guide outside the game, in order: done, now, to do, or not needed here; with `play`, the step to do now is played under the list (`line="plain"` passes to its chain).

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-complete"></span>`complete`
- <span id="state-error"></span>`error`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-state` | `step` | `done`, `current`, `todo`, `locked`, `skipped` |
| `data-kind` | `step` | `consent`, `value`, `signin`, `part`, `proof`, `require` |
| `data-failing` | `step` | present or absent |
| `data-off` | `step` | present or absent |
| `data-already` | `step` | present or absent |
| `data-step` | `step` | any |
| `data-quest` | `step` | any |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-journey-change"></span>`alta-journey-change`
- <span id="event-alta-journey-complete"></span>`alta-journey-complete`

## Parts

Every node you can style, as `[data-part="…"]`.

`header` · `title` · `progress` · `progress-text` · `progress-bar` · `progress-fill` · `loading` · `error` · `retry` · `list` · `step` · `mark` · `step-words` · `step-title` · `step-note` · `change` · `step-state` · `complete` · `status` · `play` · `panel`

## Draws inside itself

[`<alta-step-chain>`](https://docs.altasystem.ai/ui/components/step-chain) · [`<alta-quest-rail>`](/ui/components/quest-rail)

## Style it

```css
[data-aui="journey"][data-state="error"] [data-part="header"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`journey.` · `chain.change`

## Files

`packages/ui/src/elements/journey.ts` · `packages/ui/styles/components/journey.css`
