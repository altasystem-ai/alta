---
title: "alta-flow-step"
type: "reference"
description: "The panel of one step: who does it and its code, or with a run each item's state, comments, files and the answer form."
---


# `<alta-flow-step>`

The panel of one step: who does it and its code, or with a run each item's state, comments, files and the answer form.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-closed"></span>`closed`
- <span id="state-loading"></span>`loading`
- <span id="state-ready"></span>`ready`
- <span id="state-error"></span>`error`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-facts` | `facts` | any |
| `data-fact` | `fact-value` | any |
| `data-selected` | `tab` | present or absent |
| `data-state` | `tab` | `waiting`, `running`, `asking`, `done`, `skipped`, `failed`, `stopped` |
| `data-key` | `instance` | any |
| `data-state` | `instance` | `waiting`, `running`, `asking`, `done`, `skipped`, `failed`, `stopped` |
| `data-state` | `mark` | `waiting`, `running`, `asking`, `done`, `skipped`, `failed`, `stopped` |
| `data-ask` | `answer` | `review`, `text`, `files` |
| `data-empty` | `file-chosen` | present or absent |
| `data-files` | `files` | `read`, `written` |
| `data-key` | `answer` | any |
| `data-value` | `decide` | `yes`, `no` |
| `data-selected` | `decide` | present or absent |
| `data-approved` | `approval` | present or absent |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-flow-answer"></span>`alta-flow-answer`
- <span id="event-alta-flow-pick"></span>`alta-flow-pick`
- <span id="event-alta-flow-step-close"></span>`alta-flow-step-close`
- <span id="event-alta-flow-step-item"></span>`alta-flow-step-item`

## Parts

Every node you can style, as `[data-part="…"]`.

`head` · `eyebrow` · `close` · `title` · `loading` · `error` · `facts` · `fact-label` · `fact-value` · `code` · `code-head` · `code-label` · `code-path` · `approval` · `code-view` · `code-text-block` · `code-line` · `code-num` · `code-text` · `file-note` · `inputs` · `section-title` · `tabs` · `tab` · `tab-word` · `tab-state` · `instance` · `instance-state` · `mark` · `comments` · `comment-list` · `comment` · `comment-from` · `comment-text` · `answer` · `answer-title` · `answer-lead` · `decision` · `decide` · `field-label` · `field` · `field-error` · `file-input` · `file-row` · `file-pick` · `file-chosen` · `pick-open` · `answer-sent` · `files` · `file-list` · `file` · `engine-note` · `engine-link` · `step-toggle`

## Style it

```css
[data-aui="flow-step"][data-state="error"] [data-part="head"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`flows.`

## Files

`packages/ui/src/elements/flow-step.ts` · `packages/ui/styles/components/flows.css`
