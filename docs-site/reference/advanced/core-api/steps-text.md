---
title: "core/steps/text.ts"
type: "reference"
outline: [2,3]
---

# `core/steps/text.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/steps/text.ts"><code>core/steps/text.ts</code></a> · <code>npm run docs:gen</code></p>

The words of a step, a check or a chart, in the reader's language. A text is an object by language ({ en, fr }), read in English when the reader's language is missing. The base of every other file of core/steps/.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `Lang` <Badge type="info" text="type" />

```ts
type Lang = "en" | "fr";
```

### `Text` <Badge type="info" text="type" />

```ts
type Text = Partial<Record<Lang, string>> | null | undefined;
```

### `t` <Badge type="info" text="const" />

A text in the reader's language, English when that language is missing, empty when there is none.

```ts
const t = (x: Text, lang: Lang): string => …
```
