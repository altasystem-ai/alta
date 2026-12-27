---
title: "alta-chart-detail"
type: "reference"
description: ""
---


# `<alta-chart-detail>`



[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-empty"></span>`empty`
- <span id="state-ready"></span>`ready`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-health` | `state` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-health` | `row-words` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-section` | `section` | `settings`, `comes-with`, `lately`, `version` |
| `data-kind` | `late` | `install`, `upgrade`, `change`, `rollback`, `repair` |
| `data-update` | `row` | `due`, `asks`, `pinned`, `left` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-chart-change"></span>`alta-chart-change`
- <span id="event-alta-chart-update"></span>`alta-chart-update`
- <span id="event-alta-chart-updates"></span>`alta-chart-updates`
- <span id="event-alta-chart-remove"></span>`alta-chart-remove`

## Parts

Every node you can style, as `[data-part="…"]`.

`head` · `tile` · `head-words` · `title` · `state` · `summary` · `columns` · `column` · `section` · `section-title` · `rows` · `group` · `group-title` · `row` · `row-label` · `row-value` · `row-words` · `change` · `update-now` · `switch` · `none` · `lately` · `late` · `late-icon` · `late-words` · `late-what` · `late-at` · `remove`

## Style it

```css
[data-aui="chart-detail"][data-state="ready"] [data-part="head"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`charts.`

## Files

`packages/ui/src/elements/chart-detail.ts` · `packages/ui/src/elements/charts-common.ts` · `packages/ui/styles/components/charts.css`
