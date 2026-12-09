---
title: "alta-flow-start"
type: "reference"
description: "The form that starts a run from the flow's inputs, with the scripts to read and approve first."
---


# `<alta-flow-start>`

The form that starts a run from the flow's inputs, with the scripts to read and approve first.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-starting"></span>`starting`
- <span id="state-blocked"></span>`blocked`
- <span id="state-readonly"></span>`readonly`
- <span id="state-error"></span>`error`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-input` | `input` | any |
| `data-kind` | `input` | `file`, `files`, `text`, `choice`, `choices` |
| `data-empty` | `file-chosen` | present or absent |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-run-open"></span>`alta-run-open`
- <span id="event-alta-flow-start-cancel"></span>`alta-flow-start-cancel`

## Parts

Every node you can style, as `[data-part="…"]`.

`title` · `loading` · `error` · `form` · `input` · `field-label` · `optional` · `hint` · `options` · `option` · `field` · `file-input` · `file-row` · `file-pick` · `file-chosen` · `unapproved` · `notice-lead` · `unapproved-list` · `unapproved-file` · `file-path` · `read` · `code-text-block` · `code-line` · `code-num` · `code-text` · `file-note` · `blocked` · `problem-list` · `problem` · `refused` · `acts` · `cancel`

## Style it

```css
[data-aui="flow-start"][data-state="error"] [data-part="title"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`flows.`

## Files

`packages/ui/src/elements/flow-start.ts` · `packages/ui/styles/components/flows.css`
