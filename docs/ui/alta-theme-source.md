# The `alta` theme: where its values come from

Source: the Alta System design system, `tokens.json` version 2 and its `README.md` (the design project "Alta
System", copied on 5 December 2026). Values are copied by hand into `packages/ui/styles/themes/alta.css`; that file
names this page in its header. When the design system changes, change this page first, then the theme, then run
`npx vitest run tests/ui-contrast.test.ts`.

## Colours (two schemes: Jour = light, Nuit = dark)

| Design token | Jour | Nuit | `--aui-*` it feeds |
|---|---|---|---|
| `canvas` | `#f5f1e8` | `#0a0a09` | `--aui-color-canvas` (page) |
| `surface` | `#ffffff` | `#141412` | `--aui-color-surface` (sheets, fields, the rail) |
| `well` | `#ebe4d6` | `#1f1e1b` | `--aui-color-surface-2` (tags, selected row, disabled) |
| `line` | `#dcd5c7` | `#2a2925` | `--aui-color-line` (hairlines, separators) |
| `line-control` | `#847e74` | `#77726a` | `--aui-color-line-strong` (field underline, outlined step mark; 3:1) |
| `ink` | `#0a0a0a` | `#f5f1e8` | `--aui-color-ink`, `--aui-color-accent`, `--aui-action-bg` |
| `ink-secondary` | `#48443e` | `#bdb7ac` | `--aui-color-ink-soft` |
| `ink-tertiary` | `#67625a` | `#918c82` | `--aui-color-muted` (eyebrows, meta; 4.5:1) |
| `on-ink` | `#f5f1e8` | `#0a0a09` | `--aui-color-accent-ink`, `--aui-action-ink` |
| `focus` | `#0a0a0a` | `#f5f1e8` | `--aui-color-focus` |
| `critical` | `#a3261b` | `#f08a7e` | `--aui-color-bad`, `--aui-condition-failed` |
| `scrim` | `rgba(10,10,10,.4)` | `rgba(0,0,0,.64)` | `--aui-color-scrim` |

Statuses are monochrome in Alta: a word and a mark in `ink`; only an error takes `critical`. So in the `alta` theme
`--aui-color-ok`, `-warn`, `-info` and every condition colour except `failed` are inks (`ink` or `ink-secondary`), and
the state is carried by the mark's shape (filled, outlined, crossed, pulsing) and its word.

## Type

| | Value |
|---|---|
| Interface | `"Hanken Grotesk", "SF Pro Text", -apple-system, system-ui, sans-serif`. Large sizes light (200–300) and tight, small sizes 400–600 |
| Voice (Alta's own sentences only) | `Newsreader, "Iowan Old Style", Georgia, serif`: the narrator line |
| Scale used | eyebrow 11/16 600 +0.16em caps; caption 12/16 500; body-sm 14/20; body 16/24; title-3 19/26 500; title-2 26/32 400; title-1 36/42 400; voice 20/30 |
| Rule | no reading text under 14 px in the rail (the design system says 16 for reading text; the rail's secondary lines are `body-sm`) |

The fonts are named, never bundled or fetched: the theme must look right with the fallbacks.

## Space, shape, motion

- 4 px grid: 4, 8, 12, 16, 24, 32, 48, 64 (`space-1` … `space-8`). Sheet padding 32, group gap 48.
- `radius-0` everywhere (marks, buttons, tags, fields, the rail), but the cards of a choice and the setup: the theme
  rounds them (`--aui-choice-radius`, `--aui-choice-icon-radius`, `--aui-setup-*`).
- No shadow, no gradient, no blur. Surfaces are separated by a 1 px hairline; 2 px only for focus and error.
- Focus: 2 px solid `focus`, offset 2 px.
- Targets: 48 px (`target-min`), never under 44 px.
- Motion: slow, sure, no bounce. Durations of the design system: instant 120 ms, swift 200 ms, calm 360 ms, slow
  640 ms. The library keeps its own token names (`DESIGN.md` §5) and the `alta` theme sets `--aui-ease-emphasis` to
  the standard curve (no overshoot) and removes glow and pulse amplitude.

## What the library does not take from it

- The voice rules (no exclamation mark) are Alta's product voice. The library's built-in French says "tu", as the
  game does (`AGENTS.md` §5); an interface that is not the game addresses nobody (`register: "impersonal"`).
- The Point (Alta's animated square presence) is not a component of this library.
