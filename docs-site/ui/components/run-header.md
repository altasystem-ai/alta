---
title: "alta-run-header"
type: "reference"
description: "The head of a run's page: the way back, its title and state, one line of facts, the engine's page and cancel, the steps done."
---


# `<alta-run-header>`

The head of a run's page: the way back, its title and state, one line of facts, the engine's page and cancel, the steps done.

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
| `data-readonly` | the element | present or absent |
| `data-run-state` | the element | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-state` | `state` | `running`, `asking`, `done`, `failed`, `cancelled` |
| `data-state` | `mark` | `running`, `asking`, `done`, `failed`, `cancelled` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-run-update"></span>`alta-run-update`
- <span id="event-alta-flow-open"></span>`alta-flow-open`
- <span id="event-alta-flows-home"></span>`alta-flows-home`

## Parts

Every node you can style, as `[data-part="…"]`.

`crumbs` · `crumb` · `crumb-sep` · `crumb-here` · `loading` · `error` · `retry` · `top` · `words` · `title` · `state` · `mark` · `facts` · `run-id` · `acts` · `open-engine` · `cancel` · `meta` · `progress` · `waiting` · `waiting-mark` · `run-error`

## Style it

```css
[data-aui="run-header"][data-state="error"] [data-part="crumbs"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`flows.`

## Files

`packages/ui/src/elements/run-header.ts` · `packages/ui/styles/components/flows.css`
