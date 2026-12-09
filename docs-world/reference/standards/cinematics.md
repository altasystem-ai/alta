---
title: "Cinematics"
type: reference
outline: [2, 3]
description: "The cinematics standard: a world's trailer and scenes, and when they play; every field, rule and version."
---

# Cinematics {#top}

A cinematics file holds a world's trailer and its scenes, and says when they play: when a quest starts or ends, after every quest of a type, or when a store item is added. A scene plays its video if it can, else its page, else its shots, and always has a recap for the player who skips it.

| | |
|---|---|
| **Standard** | `alta.cinematics/0.1` |
| **File** | `cinematics.json` (in a universe folder) |
| **Create it** | `alta world new cinematics my-scenes` |
| **Check it** | `alta lint my-scenes` |
| **JSON Schema** | [alta.cinematics.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.cinematics.schema.json) |

## Minimal example

A trailer of two shots: a title card, then the camera moves to the centre of the map.

<!-- example: examples/minimal/cinematics.json -->
```json [cinematics.json]
(drawn from the example)
```

## Fields

### Cinematics {#cinematics}

The file itself.

<FieldTable schema="alta.cinematics" object="cinematics" />

### Scene {#scene}

A scene lasts 120 seconds at most. "Skip" always shows its recap, and a scene the player has seen never plays again by itself.

<FieldTable schema="alta.cinematics" object="scene" />

### Shot {#shot}

`kind` says what the shot is; each kind has its own fields.

<FieldTable schema="alta.cinematics" object="shot" />

## Rules and errors

Each rule `alta lint` applies to cinematics, with its section on the [errors page](https://docs.altasystem.ai/reference/errors#standard-cinematics).

<StandardRules standard="cinematics" />

## Full example

<details class="alta-full-example">
<summary>A trailer, a quest's intro and outro, a type's outro and a store item's scene</summary>

<!-- example: examples/cinematics/cinematics.json -->
```json [cinematics.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta.cinematics/0.1` | Trailer, scenes, shots, and when they play | current |

## Guides that use it

- [Create a cinematic](/guides/cinematics/scene)
- [Create a universe](/guides/universes/create)
