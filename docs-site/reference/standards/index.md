---
title: "Which file for what"
type: index
---

# Which file for what

Each file names its standard in its `schema` field. `alta lint` finds the right validator from it.

| Standard | File | Create it |
|---|---|---|
| [Quests](/world/reference/standards/quests) | `quests.json`, `*.game.json` | `alta world new quest-pack` |
| [Onboarding](/world/reference/standards/onboarding) | `onboarding.json` | `alta world new onboarding` |
| [Cinematics](/world/reference/standards/cinematics) | `cinematics.json` | `alta world new cinematics` |
| [Universe](/world/reference/standards/universe) | a folder with `universe.json` | `alta world new universe` |
| [Agent Chart](/reference/standards/chart) | `chart.json` (a folder) | `alta chart new` |
| [Mission](/world/reference/standards/mission) | `mission.json` | `alta world new mission` |
| [Support](/reference/standards/support) | inside the files above |  |
| [Closed lists](/reference/standards/closed-lists) | step kinds, checks, executors |  |

The JSON Schemas of every standard are in the repository, in [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
