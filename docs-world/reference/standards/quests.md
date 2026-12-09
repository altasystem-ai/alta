---
title: "Quests"
type: reference
outline: [2, 3]
description: "The quest standard: a quest pack adds quests to a branch of the game; every field, rule and version."
---

# Quests {#top}

A quest pack adds quests to a branch of the game: each quest has steps, and each step is done by the player, chosen, or done by the game and proven by the machine. A whole game file has the same quests, grouped in branches.

| | |
|---|---|
| **Standard** | `alta.quests/0.3` (a pack) · `alta.game/0.3` (a whole game) |
| **File** | any `.json` file of a pack folder, e.g. `quests.json` |
| **Create it** | `alta world new quest-pack my-pack` |
| **Check it** | `alta lint my-pack` |
| **JSON Schema** | [alta.quests.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.quests.schema.json) · [alta.game.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.game.schema.json) |

## Minimal example

The smallest pack that passes `alta lint`: one quest, one step, proven by the machine when Codex is installed.

<!-- example: examples/minimal/quests.fragment.json -->
```json [quests.json]
(drawn from the example)
```

## Fields

### Quest pack {#fragment}

The file itself.

<FieldTable schema="alta.quests" object="fragment" />

### Quest {#quest}

<FieldTable schema="alta.quests" object="quest" />

### Step {#step}

`kind` says what the step is; the other fields depend on it. A step the game does has `run`, `inputs` and `check`; a manual step says why with `human`. The [closed lists](https://docs.altasystem.ai/reference/standards/closed-lists) give every kind, the [executors](https://docs.altasystem.ai/reference/standards/executors) every `run.do`, and the [check types](https://docs.altasystem.ai/reference/standards/checks) every `check.type`.

<FieldTable schema="alta.quests" object="step" />

### Input {#input}

A field of the plan card, asked before the step runs. See [Make a step that does it](/guides/quests/do-it-step).

<FieldTable schema="alta.quests" object="input" />

### Resources {#resources}

What a step or a choice needs of the machine, written like Kubernetes resources. See [What a step needs of the machine](/guides/quests/resources).

<FieldTable schema="alta.quests" object="resources" />

### Argument value {#argvalue}

<FieldTable schema="alta.quests" object="argValue" />

### Act {#act}

<FieldTable schema="alta.quests" object="act" />

### Skill {#skill}

<FieldTable schema="alta.quests" object="skill" />

### Branch {#branch}

A whole branch, in a game file or a store item.

<FieldTable schema="alta.quests" object="branch" />

### Game file {#game}

<FieldTable schema="alta.game" object="game" />

## Rules and errors

Each rule `alta lint` applies to quests, with its section on the [errors page](https://docs.altasystem.ai/reference/errors#standard-quests).

<StandardRules standard="quests,steps" />

## Full example

<details class="alta-full-example">
<summary>A pack with a check step, a choice, a command and a daily quest</summary>

<!-- example: examples/quest-pack/core.fragment.json -->
```json [quests.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta.quests/0.3`, `alta.game/0.3` | Steps that do it: `inputs`, secrets, `human`, `provenBy`; a manual step must say why | current |
| `alta.quests/0.2`, `alta.game/0.2` | Quest types and cycles (`daily`, `repeatable`…), `run`, `support`, per-system steps | yes, as written |
| `alta.game/0.1` | Branches, acts, quests and steps | yes, as written |

A file declares its version in `schema`; a field of a later version in an earlier file is refused (<ErrorRef id="game.v3-field" />).

## Guides that use it

- [Create a quest pack](/guides/quests/create-pack)
- [Prove a step with a check](/guides/quests/prove-with-checks)
- [Make a step that does it](/guides/quests/do-it-step)
- [Daily and repeatable quests](/guides/quests/daily-repeatable)
