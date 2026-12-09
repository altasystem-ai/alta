---
title: "Core API"
type: "reference"
---

# Core API

Every exported type, constant and function of Alta World's files of `core/` (quests, the onboarding guide, cinematics, universes, missions, the world model, the layout, World's extension of a chart and its check types), with its comment. The code is the reference. The protocol's and the engine's files are in the [core API of the global space](https://docs.altasystem.ai/reference/advanced/core-api/).

| Files | Exports | |
|---|---|---|
| [`core/cinematics/cinematics.ts`](./cinematics-cinematics) | 10 | The cinematics standard (alta.cinematics/0.1, PLAN-V2 §2.3): |
| [`core/layout/layout.ts`](./layout-layout) | 5 | Places the neutral entities in a 2D world, deterministically: |
| [`core/missions/missions.ts`](./missions-missions) | 12 | Missions (PLAN-V2 §3.3, lot M): |
| [`core/onboarding/onboarding.ts`](./onboarding-onboarding) | 29 | The onboarding standard (alta.onboarding/0.2, reads 0.1): |
| [`core/quests/from-chart.ts`](./quests-from-chart) | 11 |  |
| [`core/quests/from.ts`](./quests-from) | 6 |  |
| [`core/quests/renderable.ts`](./quests-renderable) | 1 | The generated steps of a chart's install plan a quest may give words to (RFC 0003 §4): |
| [`core/quests/sources/common.ts`](./quests-sources-common) | 8 | Shared by the quest sources (lot Q2): |
| [`core/quests/sources/index.ts`](./quests-sources-index) | 6 | Generated quests (lot Q2): |
| [`core/quests/sources/personal.ts`](./quests-sources-personal) | 8 | Personal quests generated from the owner's tasks (PLAN-V2 P7, P8; lot Q2). |
| [`core/quests/sources/repair.ts`](./quests-sources-repair) | 9 | Repair quests generated from the map (PLAN-V2 §2.1, lot Q2): |
| [`core/quests/sources/system.ts`](./quests-sources-system) | 6 | System quests generated from the server's probes (lot Q2): |
| [`core/quests/standard.ts`](./quests-standard) | 59 | Quests in the Alta Quest Standard (schema alta.game/0.3, reads 0.1 and 0.2): |
| [`core/universe/contract.ts`](./universe-contract) | 12 | The universe contract: |
| [`core/universe/pack.ts`](./universe-pack) | 15 | The universe pack (alta.universe/0.1, PLAN-V2 §2.4): |
| [`core/world/checks.ts`](./world-checks) | 6 | Alta World's check types (RFC 0008): |
| [`core/world/extension.ts`](./world-extension) | 9 | Alta World's extension of a chart (docs/standards/alta-world-extension-0.1.md): |
| [`core/world/steps.ts`](./world-steps) | 4 | Alta World's step kinds (RFC 0009): |
| [`core/worldmodel/normalize.ts`](./worldmodel-normalize) | 2 | Reads a system map (schema alta.map/1, written by alta-map) into the neutral WorldState. |
| [`core/worldmodel/types.ts`](./worldmodel-types) | 8 | The neutral world model: |
