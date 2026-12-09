---
title: "Which file for what"
type: index
---

# Which file for what

Each file names its standard in its `schema` field. `alta lint` finds the right validator from it.

| Standard | File | Create it |
|---|---|---|
| [Quests](/world/reference/standards/quests) | `quests.json`, `*.game.json` | [`world new quest-pack`](/world/reference/cli/world-new) |
| [Onboarding](/world/reference/standards/onboarding) | `onboarding.json` | [`world new onboarding`](/world/reference/cli/world-new) |
| [Cinematics](/world/reference/standards/cinematics) | `cinematics.json` | [`world new cinematics`](/world/reference/cli/world-new) |
| [Universe](/world/reference/standards/universe) | a folder with `universe.json` | [`world new universe`](/world/reference/cli/world-new) |
| [Agent Chart](/reference/standards/chart) | `chart.json` (a folder) | `alta chart new` |
| [Mission](/world/reference/standards/mission) | `mission.json` | [`world new mission`](/world/reference/cli/world-new) |
| [Support](/reference/standards/support) | inside the files above |  |
| [Closed lists](/reference/standards/closed-lists) | step kinds, checks, executors |  |

The JSON Schemas of every standard are in the repository, in [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
