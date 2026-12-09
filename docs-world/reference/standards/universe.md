---
title: "Universe"
type: reference
outline: [2, 3]
description: "The universe standard: the words, colours, art and texts that dress the same game; every field, rule and version."
---

# Universe {#top}

A universe dresses the same game in its own words, colours, art and texts: a quest stays the same quest, the world around it changes. A universe is data only: no code, no address, nothing that runs.

| | |
|---|---|
| **Standard** | `alta.universe/0.1` (its art: `alta.art/0.1`) |
| **File** | a folder: `universe.json`, `vocabulary.json`, `palette.json`, `art.json`, `copy/en.json`, `copy/fr.json`, `onboarding.json`, `cinematics.json` |
| **Create it** | `alta world new universe my-world` |
| **Check it** | `alta lint my-world` |
| **JSON Schema** | [alta.universe.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.universe.schema.json) |

Each file of the folder is one field of the universe below: `universe.json` is its `manifest`, `vocabulary.json` its `vocabulary`, and so on. A store item carries the same universe as one object, in its `universe` field.

## Minimal example

A universe needs every part to be played: a word for each thing of the map, every colour, a glyph for each kind. The folder starts with its manifest: who the universe is, and the words that are its own.

<!-- example: examples/universe/universe.json -->
```json [my-world/universe.json]
(drawn from the example)
```

The whole folder, every file filled in, is in [examples/universe](https://github.com/altasystem-ai/alta/tree/main/examples/universe); `alta world new universe` writes one you can change.

## Fields

### Universe {#universe}

<FieldTable schema="alta.universe" object="universe" />

### Art direction {#art}

`art.json`: the ground, a glyph for the core, the avatar, each agent and each kind of thing, the links and the light.

<FieldTable schema="alta.universe" object="art" />

### Glyph {#glyph}

<FieldTable schema="alta.universe" object="glyph" />

### Layer {#layer}

<FieldTable schema="alta.universe" object="layer" />

### Link {#link}

<FieldTable schema="alta.universe" object="link" />

The guide of a universe follows the [onboarding standard](/reference/standards/onboarding), and its scenes the [cinematics standard](/reference/standards/cinematics).

## Rules and errors

Each rule `alta lint` applies to a universe, with its section on the [errors page](https://docs.altasystem.ai/reference/errors#standard-universe). The most frequent: a word of its own that is also a word of the game (<ErrorRef id="universe.purity" />), and an address in a text (<ErrorRef id="universe.no-address" />).

<StandardRules standard="universe" />

## Full example

<details class="alta-full-example">
<summary>The art direction of a universe</summary>

<!-- example: examples/universe/art.json -->
```json [my-world/art.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta.universe/0.1`, `alta.art/0.1` | Manifest, vocabulary, palette, texts, art, guide and scenes | current |

## Guides that use it

- [Create a universe](/guides/universes/create)
- [Create an onboarding variant](/guides/onboarding/variant)
