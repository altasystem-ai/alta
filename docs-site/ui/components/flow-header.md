---
title: "alta-flow-header"
type: "reference"
description: "The head of a flow's page: the way back, its title and version, its summary, the start button, its problems and scripts to approve."
---


# `<alta-flow-header>`

The head of a flow's page: the way back, its title and version, its summary, the start button, its problems and scripts to approve.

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

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-flow-start"></span>`alta-flow-start`
- <span id="event-alta-flows-home"></span>`alta-flows-home`

## Parts

Every node you can style, as `[data-part="…"]`.

`crumbs` · `crumb` · `crumb-sep` · `crumb-here` · `error` · `retry` · `top` · `words` · `title` · `version` · `summary` · `action` · `problems` · `notice-lead` · `problem-list` · `problem` · `unapproved` · `approve`

## Style it

```css
[data-aui="flow-header"][data-state="error"] [data-part="crumbs"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`flows.`

## Files

`packages/ui/src/elements/flow-header.ts` · `packages/ui/styles/components/flows.css`
