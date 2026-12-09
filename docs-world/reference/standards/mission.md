---
title: "Mission"
type: reference
outline: [2, 3]
description: "Missions: a quest step that sends one of the player's agents away with written instructions; every field and rule."
---

# Mission {#top}

A mission sends one of the player's agents away with written instructions, and the step is done when the agent comes back with an answer. A mission is a step of a quest (`kind: "mission"`), so it lives in a quest pack and follows the [quest standard](/reference/standards/quests).

`mission` is a step kind of the game, not of the protocol: the game registers it in its own code, with its field, its rules and its proof (the check `mission`), and `alta lint` knows it because `alta` ships the World commands; a script imports `@altasystem/sdk/world`. A chart's install plan never builds one. The list of the [game's step kinds](/reference/standards/checks#step-kinds) has it.

| | |
|---|---|
| **Standard** | a step of `alta.quests/0.3` |
| **File** | a quest pack, e.g. `mission.json` |
| **Create it** | `alta world new mission my-mission` |
| **Check it** | `alta lint my-mission` |
| **JSON Schema** | [alta.quests.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.quests.schema.json) |

## Minimal example

One quest, one step: the operator lists the three oldest unread emails.

<!-- example: examples/minimal/mission.fragment.json -->
```json [my-mission/mission.json]
(drawn from the example)
```

## Fields

### Mission {#mission}

The `mission` field of a step. It is required on a `mission` step and refused on any other.

<FieldTable schema="alta.quests" object="step" only="mission" />

The agents are the five of the [list of the game's step kinds](/reference/standards/checks#mission-agents). The instructions are sent to the agent as they are written (after the player edits them, when `editable` is true), and its answer comes back in the game. The other fields of the step (`id`, `kind`, `title`…) are those of a [step](/reference/standards/quests#step).

## Rules and errors

Each rule `alta lint` applies to a mission, with its section on the [errors page](https://docs.altasystem.ai/reference/errors#standard-mission). A mission step is also checked as a step: <ErrorRef id="step.mission-brief" />, <ErrorRef id="step.mission-kind" />.

<StandardRules standard="mission" />

## Full example

<details class="alta-full-example">
<summary>A quest whose mission is proven when the agent comes back</summary>

<!-- example: examples/mission/quest.fragment.json -->
```json [mission.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta.quests/0.2` | The `mission` step | yes, and in 0.3 |

## Guides that use it

- [Send an agent on a mission](/guides/missions/send-agent)
