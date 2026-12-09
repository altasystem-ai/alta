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
| [Quests](/reference/standards/quests) | `quests.json`, `*.game.json` | `alta new quest-pack` |
| [Onboarding](/reference/standards/onboarding) | `onboarding.json` | `alta new onboarding` |
| [Cinematics](/reference/standards/cinematics) | `cinematics.json` | `alta new cinematics` |
| [Universe](/reference/standards/universe) | a folder with `universe.json` | `alta new universe` |
| [Mission](/reference/standards/mission) | `mission.json` | `alta new mission` |
| [Chart extension](/reference/standards/chart-extension) | `extensions["alta.world"]` of a `chart.json` | `alta chart new my-pack --kind content` |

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

The command line, the SDK, the errors of `alta lint` and the shared lists (step kinds, checks, executors) are in the [Alta OS reference](https://docs.altasystem.ai/reference/).
