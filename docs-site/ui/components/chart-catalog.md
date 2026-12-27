---
title: "alta-chart-catalog"
type: "reference"
description: ""
---


# `<alta-chart-catalog>`



[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-error"></span>`error`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-section` | `section` | `suggested` |
| `data-chart` | `mac` | any |
| `data-health` | `mac-word` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-chart` | `hero` | any |
| `data-size` | `tile` | `large` |
| `data-category` | `filter` | `assistant`, `writing`, `research`, `media`, `home`, `work`, `developer`, `system` |
| `data-chart` | `card` | any |
| `data-soon` | `card` | present or absent |
| `data-off` | `card` | present or absent |
| `data-line` | `line` | `off`, `signins`, `size`, `service`, `local` |
| `data-tab` | the element | `discover`, `added`, `updates` |
| `data-tab` | `tab` | `discover`, `added`, `updates` |
| `data-connected` | `chip` | present or absent |
| `data-update` | `update` | `due`, `asks`, `pinned`, `left` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-chart-add"></span>`alta-chart-add`
- <span id="event-alta-chart-open"></span>`alta-chart-open`
- <span id="event-alta-chart-system"></span>`alta-chart-system`
- <span id="event-alta-chart-filter"></span>`alta-chart-filter`

## Parts

Every node you can style, as `[data-part="…"]`.

`loading` · `error` · `retry` · `section` · `section-title` · `mac-list` · `mac-item` · `mac` · `tile` · `mac-words` · `mac-name` · `mac-word` · `see-system` · `hero` · `hero-body` · `badge` · `hero-name` · `hero-why` · `hero-act` · `add` · `line` · `bar` · `filters` · `filter` · `search` · `search-icon` · `search-input` · `cards` · `card-item` · `card` · `card-words` · `card-name` · `card-summary` · `soon` · `empty` · `tabs-bar` · `tabs` · `tab` · `tab-word` · `tab-n` · `uses` · `uses-label` · `uses-all` · `chip` · `chip-tick` · `chip-name` · `legend` · `legend-on` · `legend-dot` · `legend-words` · `update`

## Style it

```css
[data-aui="chart-catalog"][data-state="error"] [data-part="loading"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`charts.`

## Files

`packages/ui/src/elements/chart-catalog.ts` · `packages/ui/src/elements/charts-common.ts` · `packages/ui/styles/components/charts.css`
