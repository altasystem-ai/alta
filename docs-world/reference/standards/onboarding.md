---
title: "Onboarding"
type: reference
outline: [2, 3]
description: "The onboarding standard: the guide a new player follows over the first quests; every field, rule and version."
---

# Onboarding {#top}

The onboarding file is the guide a new player follows: a list of beats, each a few lines from the narrator, a quest the guide walks through, or a tour of the map. A universe ships its own guide in its words; a variant of the guide changes the tone for the people it was made for.

| | |
|---|---|
| **Standard** | `alta.onboarding/0.3` |
| **File** | `onboarding.json` (in a universe folder), or `onboarding.<variant>.json` |
| **Create it** | `alta world new onboarding my-guide` |
| **Check it** | `alta lint my-guide` |
| **JSON Schema** | [alta.onboarding.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.onboarding.schema.json) |

## Minimal example

The smallest guide that passes `alta lint`: one beat, one line.

<!-- example: examples/minimal/onboarding.json -->
```json [onboarding.json]
(drawn from the example)
```

## Fields

### Guide {#onboarding}

The file itself.

<FieldTable schema="alta.onboarding" object="onboarding" />

### Beat {#beat}

`kind` says what the beat is: `say` speaks, `quest` follows a quest step by step (`steps` says what the narrator says on each one), `tour` walks the map (`stops`).

<FieldTable schema="alta.onboarding" object="beat" />

### Screens {#screens}

An app that is not the game can draw the guide as a few screens: the questions first, then one list of what is installed. It is optional, and the game does not read it.

<FieldTable schema="alta.onboarding" object="screens" />

## Rules and errors

Each rule `alta lint` applies to a guide, with its section on the [errors page](/reference/errors#standard-onboarding).

<StandardRules standard="onboarding" />

## Full example

<details class="alta-full-example">
<summary>The guide of a universe: lines, a quest followed step by step, a tour and a scene</summary>

<!-- example: examples/universe/onboarding.json -->
```json [onboarding.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta.onboarding/0.3` | On a quest beat: `only`, the steps of the quest this guide shows; a step's own `title` and `hint` in this guide, and the words of its choices and fields (`choices`, `inputs`) | current |
| `alta.onboarding/0.2` | On a step: `setup` and `cutscene`; on a beat: `auto` (a proof the game gives by itself), `wait` and `host` | yes, as written |
| `alta.onboarding/0.1` | Beats, lines, quests and tours | yes, as written |

A 0.2 field in a file that declares 0.1 is refused (<ErrorRef id="onboarding.v2-field" />), and `only` in a file that declares 0.1 or 0.2 (<ErrorRef id="onboarding.v3-field" />).

## Guides that use it

- [Create an onboarding variant](/guides/onboarding/variant)
- [Create a universe](/guides/universes/create)
