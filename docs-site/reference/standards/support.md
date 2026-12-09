---
title: "Support"
type: reference
outline: [2, 3]
description: "The support block: where a quest, a branch or a chart can be played; every field and rule."
---

# Support {#top}

The `support` block says where something can be played: on which systems, whether in a hosted world, and what it needs from the machine. It goes in a quest, a branch or a chart. Without it, the content is played everywhere; with it, the game hides what cannot be played here and says why.

| | |
|---|---|
| **Standard** | a block of `alta.quests/0.3`, `alta.game/0.3` and `alta.chart/0.1` |
| **Where** | `support` of a quest, a branch or a chart |
| **Check it** | `alta lint` on the file that holds it |

## Minimal example

A quest that needs a microphone: macOS 14 or later, never in a hosted world.

<!-- example: examples/minimal/support.fragment.json#/quests/0/support -->
```json [quests.json]
(drawn from the example)
```

## Fields

### Support {#support}

<FieldTable schema="alta.quests" object="support" />

A hosted world runs on Linux and has no screen, sound, keychain or device of its own: `hosted: "ok"` needs `linux` in the platforms, and a need of that list makes the content local only.

A step that differs from one system to another says so in its own fields: `os` on the step, or one value per system for `run`, `cmd` and `open`. See [One step per system](https://world.altasystem.ai/docs/guides/quests/per-os).

## Rules and errors

Each rule `alta lint` applies to a support block, with its section on the [errors page](/reference/errors#standard-support).

<StandardRules standard="support" />

## Full example

<details class="alta-full-example">
<summary>The quest around it</summary>

<!-- example: examples/minimal/support.fragment.json -->
```json [quests.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta.game/0.2` | The `support` block | yes, and in 0.3 and in `alta.chart/0.1` |

## Guides that use it

- [One step per system](https://world.altasystem.ai/docs/guides/quests/per-os)
- [Create a chart for the store](https://world.altasystem.ai/docs/guides/quest-pack)
