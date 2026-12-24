---
title: "alta-chart-preview"
type: "reference"
description: ""
---


# `<alta-chart-preview>`



[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-previews"></span>`previews`
- <span id="state-takes"></span>`takes`
- <span id="state-empty"></span>`empty`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-resource` | `gauge` | `disk`, `memory` |
| `data-short` | `gauge` | present or absent |

## Events

No event.

## Parts

Every node you can style, as `[data-part="…"]`.

`preview-title` · `stage` · `media` · `caption` · `caption-words` · `pick` · `pick-one` · `takes` · `takes-title` · `gauge` · `gauge-label` · `gauge-amount` · `gauge-track` · `gauge-fill` · `gauge-have` · `online` · `online-item` · `agent-name` · `agent-said`

## Style it

```css
[data-aui="chart-preview"][data-state="empty"] [data-part="preview-title"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`charts.preview` · `charts.preview.of` · `charts.preview.contents`

## Files

`packages/ui/src/elements/chart-preview.ts` · `packages/ui/src/elements/charts-common.ts` · `packages/ui/styles/components/charts.css`
