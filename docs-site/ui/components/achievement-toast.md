---
title: "alta-achievement-toast"
type: "reference"
description: "A short message when something is proved or finished."
---


# `<alta-achievement-toast>`

A short message when something is proved or finished.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-hidden"></span>`hidden`
- <span id="state-entering"></span>`entering`
- <span id="state-shown"></span>`shown`
- <span id="state-leaving"></span>`leaving`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-kind` | the element | `proof`, `quest`, `chart` |

## Events

Dispatched on the element, bubbling. Listen with `addEventListener`.

- <span id="event-alta-toast-shown"></span>`alta-toast-shown`
- <span id="event-alta-toast-closed"></span>`alta-toast-closed`

## Parts

Every node you can style, as `[data-part="…"]`.

`icon` · `body` · `heading` · `text` · `close`

## Style it

```css
[data-aui="achievement-toast"][data-state="leaving"] [data-part="icon"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`toast.` · `ui.close`

## Files

`packages/ui/src/elements/achievement-toast.ts` · `packages/ui/styles/components/chain.css`
