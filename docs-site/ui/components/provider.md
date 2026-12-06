---
title: "alta-provider"
type: "reference"
description: "Gives everything inside it a client, a language, a theme, a colour scheme and motion. Has no look."
---


# `<alta-provider>`

Gives everything inside it a client, a language, a theme, a colour scheme and motion. Has no look.

[All components](/ui/components/)

## States

No state: it only passes things down.

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-aui-theme` | the element | `galaxy`, `alta` |
| `data-aui-scheme` | the element | `light`, `dark` |
| `data-motion` | the element | `off` |

## Events

No event.

## Style it

```css
[data-aui="provider"] { /* … */ }
```

## Files

`packages/ui/src/elements/provider.ts`
