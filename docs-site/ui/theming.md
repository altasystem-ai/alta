---
title: "Theming"
type: guide
description: "Change the look of the UI components: tokens, parts and states, classes per part, slots, Tailwind."
---

# Theming

By the end of this page, the UI components wear your own look, changed at the lightest level that does the job:
tokens, then parts and states, then classes per part, then slots.

The elements draw no colour, corner or font of their own: they read [tokens](/ui/tokens) (`--aui-*` custom
properties). Their CSS sits in the layers `aui.tokens`, `aui.base`, `aui.motion`, `aui.theme`, with selectors inside
`:where()`: any CSS of yours, outside these layers, wins with one class.

## The files

| Import | What it gives |
|---|---|
| `@altasystem/ui/styles.css` | The tokens with neutral values, the structure of every element, the motion |
| `@altasystem/ui/themes/galaxy.css` | A dark look: warm accent, round corners, the system's font |
| `@altasystem/ui/themes/alta.css` | Alta's look, square corners, Hanken Grotesk when the page has it, light and dark (`scheme="light"`, `"dark"` or `"auto"`) |
| Nothing | Unstyled: the elements still render their parts, states, focus and ARIA |

A theme applies inside `<alta-provider theme="…">` (or any element with `data-aui-theme`).

## Four levels, from the lightest

**1. Tokens.** Most pages stop here.

```css
alta-provider { --aui-color-accent: #6d28d9; --aui-radius-md: 4px; }
```

Set a token where the theme is set (on the provider, or `[data-aui-theme]`): a token that reads another is computed
where it is declared.

**2. Parts and states.** Every element writes `data-aui` (its name), `data-state` (a closed list) and `data-part` on
each node: the [reference](/ui/components/) lists them all.

```css
[data-aui="run-progress"][data-state="failed"] [data-part="line"] { font-weight: 600; }
```

**3. Classes per part**, for utility-first projects: `configure({ classes })` for the page, or the `classes`
property of a provider. The classes are added to the part on every render. A part belongs to
the element that draws it: the card's button is the `action` of the `agreement` inside it.

```js
configure({ classes: { "plan-card": { root: "border border-black" }, agreement: { action: "bg-black text-white px-4 py-2" } } });
```

**4. Slots.** A child with `data-slot="…"` replaces a place of the element (the plan card's `actions`, for instance) without
copying it.

## Tailwind

- v4: `@import "@altasystem/ui/tailwind.css";` declares the layer order, maps the tokens (`bg-aui-accent`,
  `rounded-aui-md`, `duration-aui-base`, `font-aui-display`) and adds a variant per state and part
  (`aui-running:opacity-80`, `aui-part-action:rounded-none`).
- v3: `presets: [require("@altasystem/ui/tailwind-preset.cjs")]` gives the same names.

```html
<alta-plan-card class="aui-planned:ring-2 aui-part-action:rounded-none"></alta-plan-card>
```

## Motion

Motion follows `prefers-reduced-motion`. `motion="off"` on a provider stops it for everything inside.

<NextSteps :items="[
  { title: 'Tokens', text: 'Every --aui-* custom property and its neutral default.', link: '/ui/tokens', kind: 'reference' },
  { title: 'Every component', text: 'The states and parts of each element, to style them.', link: '/ui/components/', kind: 'reference' },
  { title: 'Secrets', text: 'The one element whose inside a page cannot style or read.', link: '/ui/secrets', kind: 'concept' },
]" />
