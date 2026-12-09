---
title: "Specifications of Alta World"
type: "reference"
---

# Specifications of Alta World

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/README.md"><code>docs/standards/README.md</code></a> · <code>npm run docs:gen</code></p>

The formats of the game, generated from [`docs/standards/`](https://github.com/altasystem-ai/alta/tree/main/docs/standards). The index of every other specification is in the [global space](https://docs.altasystem.ai/reference/advanced/specs/).

| Page | Schema | Code |
|---|---|---|
| [alta-game-0.3](alta-game-0.3) | `alta.game/0.3`, `alta.quests/0.3`: inputs, secrets, `human`, `provenBy`, new checks | [`core/quests/standard.ts`](/reference/core-api/quests-standard), [`core/runs/inputs.ts`](https://docs.altasystem.ai/reference/advanced/core-api/runs-inputs) |
| [alta-game-0.2](alta-game-0.2) | `alta.game/0.2`, `alta.quests/0.2` (read by 0.3) | [`core/quests/standard.ts`](/reference/core-api/quests-standard) |
| [alta-onboarding-0.3](alta-onboarding-0.3) | `alta.onboarding/0.3`: `only`, the steps of a quest a guide shows | [`core/onboarding/onboarding.ts`](/reference/core-api/onboarding-onboarding) |
| [alta-onboarding-0.2](alta-onboarding-0.2) | `alta.onboarding/0.2` (read by 0.3) | [`core/onboarding/onboarding.ts`](/reference/core-api/onboarding-onboarding) |
| [alta-cinematics-0.1](alta-cinematics-0.1) | `alta.cinematics/0.1` | [`core/cinematics/cinematics.ts`](/reference/core-api/cinematics-cinematics) |
| [alta-universe-0.1](alta-universe-0.1) | `alta.universe/0.1`, `alta.art/0.1` | [`core/universe/pack.ts`](/reference/core-api/universe-pack) |
| [alta-world-extension-0.1](alta-world-extension-0.1) | `extensions["alta.world"]` of an `alta.chart/0.1`: what its app shows of a chart (its entity on the map, its content, its words for the install plan) | [`core/world/extension.ts`](/reference/core-api/world-extension), [`core/quests/from-chart.ts`](/reference/core-api/quests-from-chart) |
| [missions](missions) | mission request and states | [`core/missions/missions.ts`](/reference/core-api/missions-missions) |
| [client-extension-points](client-extension-points) | registry and bus | `client/app/{registry,bus}.ts` |
