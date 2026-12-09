---
title: "Chart extension"
type: reference
outline: [2, 3]
description: "What the game reads of a chart: its extension alta.world, every field and rule."
---

# Chart extension {#top}

A chart says how something is installed on a machine, proven and repaired; it knows nothing of the game. What the game shows of a chart, beyond its install plan, is the chart's extension `alta.world`: the thing that appears on the map, the quests it adds, a universe, a cutscene, the skills it waits for, and the game's words for the steps of its install. The extension is data: nothing in it is run, and it never changes what the chart does on the machine. An app that does not read it leaves it out and installs the chart the same way.

| | |
|---|---|
| **Standard** | `extensions["alta.world"]` of an `alta.chart/0.1` chart ([specification](/reference/specs/alta-world-extension-0.1)) |
| **File** | `chart.json`, its files under `extensions/alta.world/` |
| **Create it** | `alta chart new my-pack --kind content` |
| **Check it** | `alta lint my-pack` |
| **JSON Schema** | [alta.world-extension.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.world-extension.schema.json) |

A chart that carries only game data is of kind `content`: no part, no capability, nothing run on the machine. The envelope (the id, a JSON object, its size, the folder of its files) is checked by the chart standard, in the [Alta OS reference](https://docs.altasystem.ai/reference/standards/chart).

## Minimal example

A content chart that adds one quest and gives the game's words to its consent step.

<!-- example: examples/chart-content/evening-words/chart.json#/extensions -->
```json [evening-words/chart.json]
(drawn from the example)
```

## Fields

### Extension {#worldextension}

<FieldTable schema="alta.world-extension" object="worldExtension" />

The quests follow the [quests standard](/reference/standards/quests), the universe the [universe standard](/reference/standards/universe), and the cutscene the [cinematics standard](/reference/standards/cinematics).

## Rules and errors

Each rule `alta lint` applies to the extension, with its section on the [errors page](https://docs.altasystem.ai/reference/errors#standard-world).

<StandardRules standard="world" />

## Versions

| Version | What it adds | Read by the game |
|---|---|---|
| `alta-world-extension 0.1` | `spawn`, `quests`, `universe`, `scene`, `requires.skills`, `words` | current |

## Guides that use it

- [Package a quest pack](/guides/quest-pack)
- [A daily quest that resets at 4 am](/recipes/daily-at-4am)
