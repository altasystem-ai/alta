---
title: "alta-connection-list"
type: "reference"
description: "The connections of a machine of one kind (provisional): its channels, sources or accounts, connected then available, each with what it is used for, its state."
---


# `<alta-connection-list>`

The connections of a machine of one kind (provisional): its channels, sources or accounts, connected then available, each with what it is used for, its state, who set it up, who uses it and its one action.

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
| `data-kind` | the element | `channel`, `source`, `account` |
| `data-group` | `group` | `connected`, `available` |
| `data-group` | `row` | `connected`, `available` |
| `data-status` | `row` | `connected`, `available`, `soon` |
| `data-id` | `row` | any |
| `data-dir` | `legend-dir` | `talk`, `read`, `send` |
| `data-dir` | `dir` | `talk`, `read`, `send` |
| `data-used` | `dir` | present or absent |
| `data-health` | `state-word` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-do` | `row-action` | `step`, `open`, `add` |
| `data-state` | `signin` | `ok`, `expiring`, `expired`, `missing`, `unknown` |
| `data-state` | `signin-state` | `ok`, `expiring`, `expired`, `missing`, `unknown` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-connection-action"></span>`alta-connection-action`

## Parts

Every node you can style, as `[data-part="…"]`.

`legend` · `legend-dir` · `legend-note` · `panel` · `loading` · `error` · `retry` · `empty` · `unread` · `group` · `group-title` · `rows` · `row` · `icon` · `row-words` · `row-name` · `row-detail` · `dirs` · `dir` · `state` · `mark` · `state-word` · `state-todo` · `who` · `more` · `from` · `used` · `user` · `act` · `row-action` · `tag` · `signins` · `signin` · `signin-name` · `signin-state` · `signin-when` · `signin-action`

## Draws inside itself

[`<alta-condition>`](/ui/components/condition)

## Style it

```css
[data-aui="connection-list"][data-state="error"] [data-part="legend"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`connection.`

## Files

`packages/ui/src/elements/connection-list.ts` · `packages/ui/styles/components/connection.css`
