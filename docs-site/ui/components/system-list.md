---
title: "alta-system-list"
type: "reference"
description: "What runs on this machine (provisional): tabs by kind with their counts, rows grouped to do, installed, available and outside any chart, each with its sync and health; one drawer on a click."
---


# `<alta-system-list>`

What runs on this machine (provisional): tabs by kind with their counts, rows grouped to do, installed, available and outside any chart, each with its sync and health; one drawer on a click.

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
| `data-drawer` | the element | `open`, `closed` |
| `data-tab` | `tab` | `chart`, `agent`, `skill`, `automation`, `connection`, `proof` |
| `data-selected` | `tab` | present or absent |
| `data-group` | `group` | `todo`, `installed`, `available`, `outside` |
| `data-group` | `row` | `todo`, `installed`, `available`, `outside` |
| `data-key` | `row` | any |
| `data-selected` | `row` | present or absent |
| `data-available` | `mark` | present or absent |
| `data-sync` | `row-word` | `synced`, `out-of-sync`, `unknown` |
| `data-health` | `row-word` | `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-available` | `row-word` | present or absent |
| `data-flag` | `read` | `stale`, `demo` |
| `data-status` | `alert` | `none`, `unusable` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-system-open"></span>`alta-system-open`
- <span id="event-alta-system-tab"></span>`alta-system-tab`

## Parts

Every node you can style, as `[data-part="…"]`.

`tabs` · `tab` · `tab-word` · `tab-count` · `panel` · `loading` · `error` · `retry` · `empty` · `read` · `unread` · `alert` · `group` · `group-title` · `rows` · `row-item` · `row` · `mark` · `row-words` · `row-name` · `row-role` · `row-word` · `drawer`

## Draws inside itself

[`<alta-system-drawer>`](/ui/components/system-drawer) · [`<alta-condition>`](/ui/components/condition)

## Style it

```css
[data-aui="system-list"][data-state="error"] [data-part="tabs"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`system.`

## Files

`packages/ui/src/elements/system-list.ts` · `packages/ui/styles/components/system.css`
