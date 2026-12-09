---
title: "core/quests/renderable.ts"
type: "reference"
outline: [2,3]
---

# `core/quests/renderable.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/quests/renderable.ts"><code>core/quests/renderable.ts</code></a> · <code>npm run docs:gen</code></p>

The generated steps of a chart's install plan a quest may give words to (RFC 0003 §4): read by a quest's `from` (core/quests/from.ts), a guide's `only` (core/onboarding/) and the game's words of a chart (core/world/extension.ts).

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `renderable` <Badge type="info" text="function" />

The generated step ids a `from` may give words to, on some machine (RFC 0003 §4), and the choice and input ids each takes.

```ts
function renderable(chart: Chart, f: QuestFrom, consent: boolean): Map<string, { choices?: Set<string>; inputs?: Set<string> } | null>
```
