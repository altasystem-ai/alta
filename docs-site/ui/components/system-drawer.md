---
title: "alta-system-drawer"
type: "reference"
description: "The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action, and links to where it comes from and what it holds."
---


# `<alta-system-drawer>`

The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action, and links to where it comes from and what it holds.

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
| `data-group` | the element | `todo`, `installed`, `available`, `outside` |
| `data-axis` | `axis` | `sync`, `health` |
| `data-value` | `axis` | `synced`, `out-of-sync`, `healthy`, `progressing`, `degraded`, `missing`, `unknown` |
| `data-do` | `action` | `step`, `install` |
| `data-section` | `section` | `todo`, `contents`, `details`, `repaired` |
| `data-key` | `link` | any |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-system-open"></span>`alta-system-open`
- <span id="event-alta-system-close"></span>`alta-system-close`
- <span id="event-alta-system-action"></span>`alta-system-action`

## Parts

Every node you can style, as `[data-part="…"]`.

`head` · `eyebrow` · `close` · `title` · `lead` · `axes` · `axis` · `axis-label` · `axis-value` · `axis-mark` · `axis-word` · `condition` · `why` · `why-words` · `why-message` · `since` · `note` · `act` · `action-note` · `section` · `section-title` · `section-rows` · `section-row` · `row-mark` · `row-label` · `row-value` · `row-note` · `link` · `row-word`

## Draws inside itself

[`<alta-condition>`](/ui/components/condition)

## Style it

```css
[data-aui="system-drawer"][data-state="open"] [data-part="head"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`system.` · `condition.` · `reason.`

## Files

`packages/ui/src/elements/system-drawer.ts` · `packages/ui/styles/components/system.css`
