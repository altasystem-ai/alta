---
title: "Reference"
type: index
description: "Every field of the game's formats, and their specifications: quests, onboarding, cinematics, universes and missions."
---

# Reference

Each file names its format in its `schema` field, and `alta lint` checks it against that format. The pages below list every field; the specifications say how the game reads them.

## Formats

| Format | File | Create it |
|---|---|---|
| [Quests](/reference/standards/quests) | `quests.json`, `*.game.json` | `alta world new quest-pack` |
| [Onboarding](/reference/standards/onboarding) | `onboarding.json` | `alta world new onboarding` |
| [Cinematics](/reference/standards/cinematics) | `cinematics.json` | `alta world new cinematics` |
| [Universe](/reference/standards/universe) | a folder with `universe.json` | `alta world new universe` |
| [Mission](/reference/standards/mission) | `mission.json` | `alta world new mission` |
| [Chart extension](/reference/standards/chart-extension) | `extensions["alta.world"]` of a `chart.json` | `alta world new content-chart` |

## Specifications

Generated from the repository, in English.

| Specification | |
|---|---|
| [alta.game/0.3](/reference/specs/alta-game-0.3) | Quests and the game's tree (current) |
| [alta.game/0.2](/reference/specs/alta-game-0.2) | The previous version |
| [alta.onboarding/0.3](/reference/specs/alta-onboarding-0.3) | Onboarding variants (current) |
| [alta.onboarding/0.2](/reference/specs/alta-onboarding-0.2) | The previous version |
| [alta.cinematics/0.1](/reference/specs/alta-cinematics-0.1) | Cutscenes |
| [alta.universe/0.1](/reference/specs/alta-universe-0.1) | Universe packs |
| [Missions](/reference/specs/missions) | Sending an agent on a mission |
| [Client extension points](/reference/specs/client-extension-points) | Where the game's page can be extended |
| [alta.world extension 0.1](/reference/specs/alta-world-extension-0.1) | What the game reads of a chart |

## Tools

| | |
|---|---|
| [The `alta world` commands](/reference/cli/) | Create content from a skeleton, play it in the game, show a chart as the game renders it |
| [`@altasystem/sdk/world`](/reference/sdk/) | The game's formats in TypeScript |
| [Errors](/reference/errors) | Every rule `alta lint` applies to the game's files, with its fix |
| [Author MCP: World tools](/reference/mcp/tools) | What an agent can make of the game's content |

The rest of the command line, the protocol's SDK and errors, and the shared lists (step kinds, checks, executors) are in the [Alta OS reference](https://docs.altasystem.ai/reference/).
