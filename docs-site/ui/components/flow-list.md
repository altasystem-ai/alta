---
title: "alta-flow-list"
type: "reference"
description: "The flows installed on a machine: what waits for an answer first, then each flow with its steps, its last run and a start button."
---


# `<alta-flow-list>`

The flows installed on a machine: what waits for an answer first, then each flow with its steps, its last run and a start button.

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
| `data-readonly` | the element | present or absent |
| `data-note` | `note` | `demo`, `readonly` |
| `data-run` | `asking-row` | any |
| `data-key` | `asking-row` | any |
| `data-flow` | `row` | any |
| `data-flow` | `row-item` | any |
| `data-state` | `mark` | `running`, `asking`, `done`, `failed`, `cancelled` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-flow-open"></span>`alta-flow-open`
- <span id="event-alta-run-open"></span>`alta-run-open`
- <span id="event-alta-flow-start"></span>`alta-flow-start`

## Parts

Every node you can style, as `[data-part="…"]`.

`title` · `lead` · `note` · `loading` · `error` · `retry` · `empty` · `asking` · `asking-title` · `asking-count` · `asking-rows` · `asking-item` · `asking-row` · `asking-mark` · `asking-step` · `asking-run` · `asking-ask` · `asking-since` · `asking-answer` · `flows` · `columns` · `column` · `rows` · `row-item` · `row` · `row-name` · `row-title` · `row-space` · `row-summary` · `row-steps` · `row-last` · `row-last-state` · `row-last-when` · `mark` · `row-runs` · `start` · `add` · `add-command`

## Style it

```css
[data-aui="flow-list"][data-state="error"] [data-part="title"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`flows.`

## Files

`packages/ui/src/elements/flow-list.ts` · `packages/ui/styles/components/flows.css`
