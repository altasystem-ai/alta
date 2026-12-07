---
title: "alta-system-drawer"
type: "reference"
description: "The one drawer of the System view (provisional): a chart or an object, its state and reason, its action, and links to where it comes from and what it holds."
---


# `<alta-system-drawer>`

The one drawer of the System view (provisional): a chart or an object, its state and reason, its action, and links to where it comes from and what it holds.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-closed"></span>`closed`
- <span id="state-open"></span>`open`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-kind` | the element | `chart`, `agent`, `skill`, `automation`, `connection`, `proof` |
| `data-do` | `action` | `step`, `install`, `repair` |
| `data-section` | `section` | `waiting`, `contents`, `details` |
| `data-key` | `link` | any |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-system-open"></span>`alta-system-open`
- <span id="event-alta-system-close"></span>`alta-system-close`
- <span id="event-alta-system-action"></span>`alta-system-action`

## Parts

Every node you can style, as `[data-part="…"]`.

`head` · `eyebrow` · `close` · `title` · `lead` · `condition` · `note` · `act` · `action-note` · `section` · `section-title` · `section-rows` · `section-row` · `row-mark` · `row-label` · `row-value` · `link` · `row-word`

## Draws inside itself

[`<alta-condition>`](/ui/components/condition)

## Style it

```css
[data-aui="system-drawer"][data-state="open"] [data-part="head"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`system.` · `condition.`

## Files

`packages/ui/src/elements/system-drawer.ts` · `packages/ui/styles/components/system.css`
