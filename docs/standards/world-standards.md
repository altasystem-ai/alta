# The World app's standards

Status: **alpha**, every format below: it can still change before its 1.0.

The game's own formats and the parts of the server that serve the game alone. They build on the protocol and the
engine ([README](README.md): Agent Charts, the runtime, the machine's document, the run engine and its routes), and add
nothing to a closed list of the engine. How to play the game, from a clone of the repository:
[WORLD.md](https://github.com/altasystem-ai/alta/blob/main/WORLD.md).

| Page | Schema | Code |
|---|---|---|
| [alta-game-0.3](alta-game-0.3.md) | `alta.game/0.3`, `alta.quests/0.3`: inputs, secrets, `human`, `provenBy`, new checks | `core/quests/standard.ts`, `core/runs/inputs.ts` |
| [alta-game-0.2](alta-game-0.2.md) | `alta.game/0.2`, `alta.quests/0.2` (read by 0.3) | `core/quests/standard.ts` |
| [alta-onboarding-0.3](alta-onboarding-0.3.md) | `alta.onboarding/0.3`: `only`, the steps of a quest a guide shows | `core/onboarding/onboarding.ts` |
| [alta-onboarding-0.2](alta-onboarding-0.2.md) | `alta.onboarding/0.2` (read by 0.3) | `core/onboarding/onboarding.ts` |
| [alta-cinematics-0.1](alta-cinematics-0.1.md) | `alta.cinematics/0.1` | `core/cinematics/cinematics.ts` |
| [alta-universe-0.1](alta-universe-0.1.md) | `alta.universe/0.1`, `alta.art/0.1` | `core/universe/pack.ts` |
| [alta-world-extension-0.1](alta-world-extension-0.1.md) | `extensions["alta.world"]` of an `alta.chart/0.1`: what its app shows of a chart (its entity on the map, its content, its words for the install plan) | `core/world/extension.ts`, `core/quests/from-chart.ts` |
| [missions](missions.md) | mission request and states | `core/missions/missions.ts` |
| [client-extension-points](client-extension-points.md) | registry and bus | `client/app/{registry,bus}.ts` |
| [world-routes](world-routes.md) | the game's routes, and a quest step as the target of a plan | `server/routes/{world,game,save,missions,universes,forge,media}.mjs`, `server/game.mjs` |
| [world-resources](world-resources.md) | `resources` in the game's formats | `core/quests/standard.ts` |
| [world-test-fixtures](world-test-fixtures.md) | the game's browser tests: content and fixtures | `tests/e2e/fixtures.ts` |

Common rules: neutral words only in `core/`, `content/`, `client/`, `universes/_kit/` and
`tests/fakes/` (say `entity`, never a word of one universe; `tests/purity.test.ts`).
