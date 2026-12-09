---
title: "The World app's standards"
type: "reference"
---

# The World app's standards

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/world-standards.md"><code>docs/standards/world-standards.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**, every format below: it can still change before its 1.0.

The game's own formats and the parts of the server that serve the game alone. They build on the protocol and the
engine ([README](https://docs.altasystem.ai/reference/advanced/specs/): Agent Charts, the runtime, the machine's document, the run engine and its routes), and add
nothing to a closed list of the engine. How to play the game, from a clone of the repository:
[WORLD.md](https://github.com/altasystem-ai/alta/blob/main/WORLD.md).

| Page | Schema | Code |
|---|---|---|
| [alta-game-0.3](alta-game-0.3) | `alta.game/0.3`, `alta.quests/0.3`: inputs, secrets, `human`, `provenBy`, new checks | [`core/quests/standard.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-standard), [`core/runs/inputs.ts`](https://docs.altasystem.ai/reference/advanced/core-api/runs-inputs) |
| [alta-game-0.2](alta-game-0.2) | `alta.game/0.2`, `alta.quests/0.2` (read by 0.3) | [`core/quests/standard.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-standard) |
| [alta-onboarding-0.3](alta-onboarding-0.3) | `alta.onboarding/0.3`: `only`, the steps of a quest a guide shows | [`core/onboarding/onboarding.ts`](https://docs.altasystem.ai/reference/advanced/core-api/onboarding-onboarding) |
| [alta-onboarding-0.2](alta-onboarding-0.2) | `alta.onboarding/0.2` (read by 0.3) | [`core/onboarding/onboarding.ts`](https://docs.altasystem.ai/reference/advanced/core-api/onboarding-onboarding) |
| [alta-cinematics-0.1](alta-cinematics-0.1) | `alta.cinematics/0.1` | [`core/cinematics/cinematics.ts`](https://docs.altasystem.ai/reference/advanced/core-api/cinematics-cinematics) |
| [alta-universe-0.1](alta-universe-0.1) | `alta.universe/0.1`, `alta.art/0.1` | [`core/universe/pack.ts`](https://docs.altasystem.ai/reference/advanced/core-api/universe-pack) |
| [alta-world-extension-0.1](alta-world-extension-0.1) | `extensions["alta.world"]` of an `alta.chart/0.1`: what its app shows of a chart (its entity on the map, its content, its words for the install plan) | [`core/world/extension.ts`](https://docs.altasystem.ai/reference/advanced/core-api/world-extension), [`core/quests/from-chart.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-from-chart) |
| [missions](missions) | mission request and states | [`core/missions/missions.ts`](https://docs.altasystem.ai/reference/advanced/core-api/missions-missions) |
| [client-extension-points](client-extension-points) | registry and bus | `client/app/{registry,bus}.ts` |
| [world-routes](world-routes) | the game's routes, and a quest step as the target of a plan | `server/routes/{world,game,save,missions,universes,forge,media}.mjs`, [`server/game.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/game.mjs) |
| [world-resources](world-resources) | `resources` in the game's formats | [`core/quests/standard.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-standard) |
| [world-test-fixtures](world-test-fixtures) | the game's browser tests: content and fixtures | [`tests/e2e/fixtures.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/fixtures.ts) |

Common rules: neutral words only in `core/`, `content/`, `client/`, [`universes/_kit/`](https://github.com/altasystem-ai/alta/tree/main/universes/_kit) and
[`tests/fakes/`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes) (say `entity`, never a word of one universe; [`tests/purity.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/purity.test.ts)).
