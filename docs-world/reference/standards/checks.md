---
title: "The game's check types"
type: "reference"
outline: [2,2]
---


# The game's check types

What only the game can prove: the check types Alta World adds to the protocol's (RFC 0008), for the steps of its quests. The game registers them in its own code, and `alta lint` knows them because `alta` ships the World commands; a script imports `@altasystem/sdk/world`. None of them is a chart's proof: a proof reads the machine. The protocol's check types are in the [check types of the protocol](https://docs.altasystem.ai/reference/standards/checks).


## At a glance

| Type | Passes when | Answered by | Since |
|---|---|---|---|
| [`entity`](#entity) | that entity of the map is in one of these states. | the game, from what it holds | 0.1 |
| [`world`](#world) | the map has between `min` and `max` entities of that kind (in those states). | the game, from what it holds | 0.1 |
| [`mission`](#mission) | the agent sent by this mission step came back with an answer. | the game, from what it holds | 0.2 |
| [`seen`](#seen) | the player watched or skipped that scene in the game (or the step's own action succeeded, for a key that is not a scene). | the game, from what it holds | 0.2 |
| [`item`](#item) | that store item is installed. | the game when it knows, else the server | 0.2 |

## `entity` {#entity}

Passes when: that entity of the map is in one of these states.

| Field | What it is | Required |
|---|---|---|
| `id` | an entity of the system map | yes |
| `state` | the states that pass, e.g. `["running"]` | yes |

**Answered by** the game, from what it holds · **Since** alta.game/0.1

```json
"check": { "type": "entity", "id": "agent:daemon", "state": ["running"] }
```

## `world` {#world}

Passes when: the map has between `min` and `max` entities of that kind (in those states).

| Field | What it is | Required |
|---|---|---|
| `kind` | a kind of entity | yes |
| `state` | the states that count | no |
| `min` | at least this many (default 1) | no |
| `max` | at most this many | no |

**Answered by** the game, from what it holds · **Since** alta.game/0.1

```json
"check": { "type": "world", "kind": "automation", "state": ["running"], "min": 1 }
```

## `mission` {#mission}

Passes when: the agent sent by this mission step came back with an answer.

**Answered by** the game, from what it holds · **Since** alta.game/0.2

```json
"check": { "type": "mission" }
```

## `seen` {#seen}

Passes when: the player watched or skipped that scene in the game (or the step's own action succeeded, for a key that is not a scene).

| Field | What it is | Required |
|---|---|---|
| `key` | `trailer`, or a scene key such as `intro:core.wake` | yes |

**Answered by** the game, from what it holds · **Since** alta.game/0.2

```json
"check": { "type": "seen", "key": "trailer" }
```

## `item` {#item}

Passes when: that store item is installed.

| Field | What it is | Required |
|---|---|---|
| `id` | a store item id | yes |

**Answered by** the game when it knows, else the server · **Since** alta.game/0.2

```json
"check": { "type": "item", "id": "evening-routine" }
```

## The game's step kinds {#step-kinds}

`kind` of a step of a quest, next to the protocol's (RFC 0009). The game registers them in its own code, like its check types; a chart's install plan never builds one.

| Kind | Means | Field |
|---|---|---|
| `mission` | Sends one of the player's agents away with written instructions (`mission`); done when it comes back with an answer (the check `mission`). | `mission` |

## Agents of a mission {#mission-agents}

`daemon` · `architect` · `operator` · `reviewer` · `guardian`

## Quest types {#quest-types}

`type` of a quest.

`campaign` · `daily` · `repeatable` · `instant` · `repair` · `system` · `personal`

## See also

- [Check types](https://docs.altasystem.ai/reference/standards/checks)
- [Executors](https://docs.altasystem.ai/reference/standards/executors)
- [Errors](/reference/errors#standard-checks)
