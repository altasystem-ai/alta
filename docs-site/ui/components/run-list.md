---
title: "alta-run-list"
type: "reference"
description: "A flow's runs, one row each: state, title, started, duration, steps done, who it waits for, engine."
---


# `<alta-run-list>`

A flow's runs, one row each: state, title, started, duration, steps done, who it waits for, engine.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-empty"></span>`empty`
- <span id="state-error"></span>`error`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-run` | `row` | any |
| `data-state` | `row` | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-selected` | `row` | present or absent |
| `data-col` | `cell` | `state`, `run`, `started`, `duration`, `progress`, `waiting`, `engine` |
| `data-col` | `column` | `state`, `run`, `started`, `duration`, `progress`, `waiting`, `engine` |
| `data-state` | `mark` | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-state` | `bar` | `running`, `asking`, `done`, `failed`, `cancelled` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-run-open"></span>`alta-run-open`

## Parts

Every node you can style, as `[data-part="…"]`.

`loading` · `error` · `retry` · `empty` · `columns` · `column` · `rows` · `row-item` · `row` · `cell` · `mark` · `state-word` · `run-title` · `run-id` · `bar` · `bar-fill` · `progress-count` · `waiting` · `waiting-mark` · `none`

## Style it

```css
[data-aui="run-list"][data-state="error"] [data-part="loading"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`flows.`

## Files

`packages/ui/src/elements/run-list.ts` · `packages/ui/styles/components/flows.css`
