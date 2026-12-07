---
title: "alta-terminal"
type: "reference"
description: "What a run does, as a terminal shows it: the exact command with Copy, then its output as it arrives, secrets masked. Folded by default."
---


# `<alta-terminal>`

What a run does, as a terminal shows it: the exact command with Copy, then its output as it arrives, secrets masked. Folded by default.

[All components](/ui/components/)

## States

The closed list `data-state` takes on the element.

- <span id="state-idle"></span>`idle`
- <span id="state-live"></span>`live`
- <span id="state-ended"></span>`ended`

## Other attributes

On the element, or on a part (`part: attribute`). A list of values is closed.

| Attribute | On | Values |
|---|---|---|
| `data-mark` | `line` | `ok`, `fail`, `warn`, `cmd`, `plain` |

## Events

No event.

## Parts

Every node you can style, as `[data-part="…"]`.

`head` · `prompt` · `command` · `copy` · `output` · `line` · `link` · `empty`

## Style it

```css
[data-aui="terminal"][data-state="ended"] [data-part="head"] { /* … */ }
```

## Words it reads

Keys of the string tables (override them on `<alta-provider>`).

`terminal.` · `ui.copy` · `ui.copied`

## Files

`packages/ui/src/elements/terminal.ts` · `packages/ui/styles/components/panel.css`
