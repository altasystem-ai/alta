# Standards (posed in phase P0b, tag `v2-base`)

Status: **alpha**, every format below (decided on 2026-12-06): it can still change before its 1.0.

One page per contract. Each page says where the types and the validator live and the rules the validator enforces.
The code is the reference: a page that disagrees with its file is wrong, fix the page. Changing a contract means a
new schema version, agreed by every lot that uses it.

| Page | Schema | Code |
|---|---|---|
| [alta-game-0.3](alta-game-0.3.md) | `alta.game/0.3`, `alta.quests/0.3`: inputs, secrets, `human`, `provenBy`, new checks | `core/quests/standard.ts`, `core/runs/inputs.ts` |
| [alta-game-0.2](alta-game-0.2.md) | `alta.game/0.2`, `alta.quests/0.2` (read by 0.3) | `core/quests/standard.ts` |
| [alta-onboarding-0.3](alta-onboarding-0.3.md) | `alta.onboarding/0.3`: `only`, the steps of a quest a guide shows | `core/onboarding/onboarding.ts` |
| [alta-onboarding-0.2](alta-onboarding-0.2.md) | `alta.onboarding/0.2` (read by 0.3) | `core/onboarding/onboarding.ts` |
| [alta-cinematics-0.1](alta-cinematics-0.1.md) | `alta.cinematics/0.1` | `core/cinematics/cinematics.ts` |
| [alta-universe-0.1](alta-universe-0.1.md) | `alta.universe/0.1`, `alta.art/0.1` | `core/universe/pack.ts` |
| [alta-chart-0.1](alta-chart-0.1.md) | `alta.chart/0.1` (Agent Charts), `alta.catalog/0.2`, `alta.license/0.2` | `core/charts/` |
| [alta-world-extension-0.1](alta-world-extension-0.1.md) | `extensions["alta.world"]` of an `alta.chart/0.1`: what Alta World shows of a chart (its entity, quests, universe, scene, the game's words for its install) | `core/world/extension.ts`, `core/quests/from-chart.ts` |
| [alta-runtime-0.1](alta-runtime-0.1.md) | `alta.runtime/0.1`: the manifest of a runtime adapter, its eleven verbs, required capabilities, degradation, the runtime chart | `core/runtimes/`, `server/runtimes/`, `runtimes/<id>/` |
| [alta-index-0.1](alta-index-0.1.md) | `alta.index/0.1` (a chart repository's index), `alta.repos/0.1` (the repositories a machine reads) | `core/charts/index-format.ts`, `core/charts/repos.ts` |
| [alta-attestation-0.1](alta-attestation-0.1.md) | `alta.attestation/0.1`: DSSE envelopes and in-toto statements that say who signed which files of a chart, the index signature, the computed risk level | `core/charts/attest.ts`, `core/charts/risk.ts`, `tools/cli/src/{attest,verify}.ts` |
| [alta-system-1](alta-system-1.md) | `alta.system/1`: the state of a machine, per installed chart and per object, on two axes (sync and health), and what is left to do | `core/system/document.ts` |
| [alta-flow-0.1](alta-flow-0.1.md) | `alta.flow/0.1`: a flow of work (steps done by agents, scripts and people, loops back, retries); `alta.run/0.1`: its runs and the rules every engine follows | `core/flows/flow.ts`, `core/flows/run.ts`, `server/flows/`, `runners/inngest/` |
| [platform](platform.md) | `Support`, `Host`, `PerOS` | `core/platform/platform.ts` |
| [resources](resources.md) | `Resources`: what a step, a choice or an executor needs of the machine | `core/platform/resources.ts`, `server/lib/mode.mjs` |
| [missions](missions.md) | mission request and states | `core/missions/missions.ts` |
| [runs-routes-checks](runs-routes-checks.md) | executors, run engine, routes, checks | `core/runs/executors.ts`, `server/runs/`, `server/routes/index.mjs`, `server/checks/index.mjs` |
| [hosted-mode](hosted-mode.md) | local and hosted modes, capabilities, sandbox | `server/lib/{mode,caps,sandbox}.mjs` |
| [client-extension-points](client-extension-points.md) | registry and bus | `client/app/{registry,bus}.ts` |
| [alta-control-0.1](alta-control-0.1.md) | what the open server expects from a host: signed header, world agent | `server/lib/mode.mjs`, `server/routes/host.mjs` |
| [alta-install-0.1](alta-install-0.1.md) | the single Alta OS install script | `core/install/alta-os.ts` |
| [alta-server-0.1](alta-server-0.1.md) | `alta.server/0.1`: the file by which the `alta` CLI finds the open app's server | `server/lib/handshake.mjs`, `tools/cli/src/net.ts` |
| [test-fakes](test-fakes.md) | fake programs, e2e servers | `tests/fakes/`, `tests/e2e/fixtures.ts`, `playwright.config.ts` |
| UI components (`docs/ui/DESIGN.md`, internal) | `@altasystem/ui-core`, `@altasystem/ui`: renders `alta.chart/0.1` and the quest standard; adds no field, no executor, no route | `packages/ui-core/`, `packages/ui/` |

Common rules: neutral words only in `core/`, `content/`, `client/`, `universes/_kit/` and
`tests/fakes/` (say `entity`, never a word of one universe; `tests/purity.test.ts`); nothing downloaded adds to a
closed list (executors, actions, check types, routes); nothing is run as code from a file.
