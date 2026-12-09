---
title: "Core API"
type: "reference"
---

# Core API

Every exported type, constant and function of `core/**`, with its comment. The code is the reference.

| Files | Exports | |
|---|---|---|
| [`core/charts/attest.ts`](./charts-attest) | 21 | Attestations of a chart (alta.attestation/0.1, docs/standards/alta-attestation-0.1.md): |
| [`core/charts/bindings.ts`](./charts-bindings) | 12 | A chart with its needs bound (docs/standards/alta-chart-0.1.md, "Needs"): |
| [`core/charts/catalog.ts`](./charts-catalog) | 20 | The catalog the game reads (alta.catalog/0.2), the right of use of a paid chart (alta.license/0.2) and the pinned git source of a community chart (docs/standards/alta-chart-0.1.md §16). |
| [`core/charts/chart.ts`](./charts-chart) | 54 | The Agent Chart (alta.chart/0.1, docs/standards/alta-chart-0.1.md): |
| [`core/charts/conditions.ts`](./charts-conditions) | 16 |  |
| [`core/charts/extensions.ts`](./charts-extensions) | 14 | Extensions (alta-chart §3a, RFC 0007): |
| [`core/charts/external.ts`](./charts-external) | 36 | What a chart needs outside the machine (docs/standards/alta-chart-0.1.md §8, "External services and locality"): |
| [`core/charts/index-format.ts`](./charts-index-format) | 37 | The index of a chart repository (alta.index/0.1, docs/standards/alta-index-0.1.md): |
| [`core/charts/needs.ts`](./charts-needs) | 48 | Needs of alta.chart/0.1 (docs/standards/alta-chart-0.1.md, "Needs"): |
| [`core/charts/plan-ids.ts`](./charts-plan-ids) | 1 | The ids of the steps an install plan generates (core/charts/plan.ts). |
| [`core/charts/plan.ts`](./charts-plan) | 19 |  |
| [`core/charts/repairs.ts`](./charts-repairs) | 41 | Repairs of alta.chart/0.1 (docs/standards/alta-chart-0.1.md §13): |
| [`core/charts/repos.ts`](./charts-repos) | 12 | The repositories a machine reads charts from (alta.repos/0.1, docs/standards/alta-index-0.1.md §7): |
| [`core/charts/risk.ts`](./charts-risk) | 10 | The risk level of a chart (docs/standards/alta-chart-0.1.md §8, "Risk level"): |
| [`core/charts/semver.ts`](./charts-semver) | 10 | Versions and ranges of alta.chart/0.1 (docs/standards/alta-chart-0.1.md §7). |
| [`core/charts/values.ts`](./charts-values) | 21 | Values of alta.chart/0.1 (docs/standards/alta-chart-0.1.md §4): |
| [`core/cinematics/cinematics.ts`](./cinematics-cinematics) | 10 | The cinematics standard (alta.cinematics/0.1, PLAN-V2 §2.3): |
| [`core/flows/engine.ts`](./flows-engine) | 6 | alta.flow-engine/0.1: |
| [`core/flows/flow.ts`](./flows-flow) | 31 | alta.flow/0.1: |
| [`core/flows/run.ts`](./flows-run) | 25 | The run of a flow (alta.run/0.1, docs/standards/alta-flow-0.1.md §6): |
| [`core/install/alta-os.ts`](./install-alta-os) | 15 | The contract of the single Alta OS install script (`alta.install/0.1`), shared by the Mac (native, no Docker) and the cloud image (its Dockerfile runs the same script): |
| [`core/layout/layout.ts`](./layout-layout) | 5 | Places the neutral entities in a 2D world, deterministically: |
| [`core/missions/missions.ts`](./missions-missions) | 12 | Missions (PLAN-V2 §3.3, lot M): |
| [`core/onboarding/onboarding.ts`](./onboarding-onboarding) | 29 | The onboarding standard (alta.onboarding/0.2, reads 0.1): |
| [`core/platform/entities.ts`](./platform-entities) | 4 | What a machine has, by kind, and the roles of its agents: |
| [`core/platform/platform.ts`](./platform-platform) | 28 | Compatibility by operating system (PLAN-V2 §2.6): |
| [`core/platform/resources.ts`](./platform-resources) | 13 | What a step, a choice or an executor needs of the machine, written like Kubernetes resources (docs/standards/ resources.md): |
| [`core/quests/from-chart.ts`](./quests-from-chart) | 11 |  |
| [`core/quests/from.ts`](./quests-from) | 6 |  |
| [`core/quests/renderable.ts`](./quests-renderable) | 1 | The generated steps of a chart's install plan a quest may give words to (RFC 0003 §4): |
| [`core/quests/sources/common.ts`](./quests-sources-common) | 8 | Shared by the quest sources (lot Q2): |
| [`core/quests/sources/index.ts`](./quests-sources-index) | 6 | Generated quests (lot Q2): |
| [`core/quests/sources/personal.ts`](./quests-sources-personal) | 8 | Personal quests generated from the owner's tasks (PLAN-V2 P7, P8; lot Q2). |
| [`core/quests/sources/repair.ts`](./quests-sources-repair) | 9 | Repair quests generated from the map (PLAN-V2 §2.1, lot Q2): |
| [`core/quests/sources/system.ts`](./quests-sources-system) | 6 | System quests generated from the server's probes (lot Q2): |
| [`core/quests/standard.ts`](./quests-standard) | 57 | Quests in the Alta Quest Standard (schema alta.game/0.3, reads 0.1 and 0.2): |
| [`core/runs/card.ts`](./runs-card) | 23 | The plan card an executor's `plan` returns (POST /api/runs/plan → `card`), as the page reads it, and the words of a run's report lines. |
| [`core/runs/executors.ts`](./runs-executors) | 26 | The closed list of executors (PLAN-V2 §3.3), as the core knows it: |
| [`core/runs/inputs.ts`](./runs-inputs) | 30 | What a step asks the player before its executor runs (alta.game/0.3, `Step.inputs`), and how the answers become the executor's arguments. |
| [`core/runs/phases.ts`](./runs-phases) | 11 | The phases of the executors that report progress (the `phases` of their row in core/runs/executors.ts): |
| [`core/runs/signin.ts`](./runs-signin) | 20 | Sign-in with a program's own command line, as the standard declares it (docs/standards/runs-routes-checks.md, "Sign-in"). |
| [`core/runtimes/capabilities.ts`](./runtimes-capabilities) | 9 | What a chart asks of a runtime, computed from what it names (alta-runtime §5.2), and what an install does when the bound runtime lacks some of it (§5.3). |
| [`core/runtimes/locality.ts`](./runtimes-locality) | 1 | Locality crossed with the runtime (alta-runtime §5.4): |
| [`core/runtimes/observe.ts`](./runtimes-observe) | 14 | The verb `observe` and the owner label (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3.2): |
| [`core/runtimes/registry.gen.ts`](./runtimes-registry.gen) | 1 | Generated by tools/gen-runtimes-registry.mjs (npm run runtimes:gen) from runtimes/*/runtime.json. |
| [`core/runtimes/registry.ts`](./runtimes-registry) | 6 | The registry of runtimes (alta-runtime §2, §6): |
| [`core/runtimes/runtime.ts`](./runtimes-runtime) | 16 | The runtime and its adapter (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md): |
| [`core/runtimes/select.ts`](./runtimes-select) | 7 | Which runtime a chart is installed on (alta-runtime §5.1): |
| [`core/runtimes/tools.ts`](./runtimes-tools) | 17 | The Alta tools (alta-runtime §6): |
| [`core/steps/checks.ts`](./steps-checks) | 18 | Checks, the proofs of a step or a chart, and the closed list of their types. |
| [`core/steps/step.ts`](./steps-step) | 16 | Steps, what a quest, a guide or a chart's install asks of the player, one at a time. |
| [`core/steps/text.ts`](./steps-text) | 3 | The words of a step, a check or a chart, in the reader's language. |
| [`core/system/document.ts`](./system-document) | 63 | The state document of a machine, alta.system/1 (RFC 0004 §2 and §4): |
| [`core/system/sync.ts`](./system-sync) | 8 | The sync axis of alta.system/1 (RFC 0004 §2, "Sync: |
| [`core/system/titles.ts`](./system-titles) | 12 | Words, not ids (RFC 0004 §7): |
| [`core/system/todo.ts`](./system-todo) | 7 | `todo` of the state document alta.system/1 (RFC 0004 §6, docs/standards/alta-system-1.md §6): |
| [`core/telemetry/telemetry.ts`](./telemetry-telemetry) | 24 | Telemetry (docs/oss/TELEMETRY.md): |
| [`core/universe/contract.ts`](./universe-contract) | 12 | The universe contract: |
| [`core/universe/pack.ts`](./universe-pack) | 15 | The universe pack (alta.universe/0.1, PLAN-V2 §2.4): |
| [`core/world/extension.ts`](./world-extension) | 9 | Alta World's extension of a chart (docs/standards/alta-world-extension-0.1.md): |
| [`core/worldmodel/normalize.ts`](./worldmodel-normalize) | 2 | Reads a system map (schema alta.map/1, written by alta-map) into the neutral WorldState. |
| [`core/worldmodel/types.ts`](./worldmodel-types) | 8 | The neutral world model: |
