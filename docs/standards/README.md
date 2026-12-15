# Standards

Status: **alpha**, every format below (decided on 2026-12-06): it can still change before its 1.0.

One page per contract. Each page says where the types and the validator live and the rules the validator enforces.
The code is the reference: a page that disagrees with its file is wrong, fix the page. Changing a contract means a
new schema version, agreed by every part of the code that uses it.

## The protocol and the engine

| Page | Schema | Code |
|---|---|---|
| [alta-chart-0.1](alta-chart-0.1.md) | `alta.chart/0.1` (Agent Charts), `alta.catalog/0.2`, `alta.license/0.2` | `core/charts/` |
| [alta-runtime-0.1](alta-runtime-0.1.md) | `alta.runtime/0.1`: the manifest of a runtime adapter, its eleven verbs, required capabilities, degradation, the runtime chart | `core/runtimes/`, `server/runtimes/`, `runtimes/<id>/` |
| [alta-index-0.1](alta-index-0.1.md) | `alta.index/0.1` (a chart repository's index), `alta.repos/0.1` (the repositories a machine reads) | `core/charts/index-format.ts`, `core/charts/repos.ts` |
| [alta-attestation-0.1](alta-attestation-0.1.md) | `alta.attestation/0.1`: DSSE envelopes and in-toto statements that say who signed which files of a chart, the index signature, the computed risk level | `core/charts/attest.ts`, `core/charts/risk.ts`, `tools/cli/src/{attest,verify}.ts` |
| [alta-system-1](alta-system-1.md) | `alta.system/1`: the state of a machine, per installed chart and per object, on two axes (sync and health), and what is left to do | `core/system/document.ts` |
| [alta-spaces-0.1](alta-spaces-0.1.md) | `alta.spaces/0.1`: the spaces of a machine (named partitions, each with its chart instances, its connections and its place to talk), a chart's scope and roles, the names of an instance's objects in the runtime | `core/spaces/` |
| [alta-flow-0.1](alta-flow-0.1.md) | `alta.flow/0.1`: a flow of work (steps done by agents, scripts and people, loops back, retries); `alta.run/0.1`: its runs and the rules every engine follows | `core/flows/flow.ts`, `core/flows/run.ts`, `server/flows/`, `runners/inngest/` |
| [alta-skill-0.1](alta-skill-0.1.md) | `alta.skill/0.1`: the skills made on a machine (a flow's `skills`), their revisions, the agents that have them; the executor `skill.give` | `core/skills/store.ts`, `server/skills/store.mjs`, `server/exec/skill-give.mjs` |
| [alta-event-0.1](alta-event-0.1.md) | `alta.event/0.1`: the events of a machine (an agent answered or refused, a person is asked, a run ended, a recording came in), their journal, the send to Inngest; a flow may start on one | `core/events/events.ts`, `core/events/run-events.ts`, `server/events/` |
| [alta-knowledge-0.1](alta-knowledge-0.1.md) | `alta.profile/0.1` (the profile of a space: blocks an agent proposes and the owner confirms), `alta.document/0.1` (a document of a space and its header); the chart's `knowledge`, a flow's `requires`, the four `knowledge.*` tools and events | `core/knowledge/`, `core/charts/knowledge.ts` |
| [alta-activity-0.1](alta-activity-0.1.md) | `alta.activity/0.1`: what the agents of a space did on a day of the owner, built from the events; the cap of messages to the agents, held by the engine | `core/activity/` |
| [alta-decisions-0.1](alta-decisions-0.1.md) | `alta.decisions/0.1`: the owner's queue of decisions, every space together; `alta.agreements/0.1`: standing agreements, a yes with limits to one review; the budget of messages to the owner | `core/decisions/`, `core/flows/pick.ts` |
| [alta-thread-0.1](alta-thread-0.1.md) | `alta.thread/0.1`: a thread between two agents of different charts of one space, relayed by the engine; the chart field `agents[].threads`, the tools `thread.open` and `thread.read`, the `thread.*` events | `core/threads/thread.ts`, `core/charts/threads.ts`, `core/spaces/space-id.ts` |
| [alta-app-0.1](alta-app-0.1.md) | `alta.app/0.1`: an app for Alta OS, its folder, its manifest, how the server lists and serves it, the frame and its messages | `core/apps/app.ts`, `server/lib/apps.mjs`, `server/routes/apps.mjs`, `desktop/src/apps/` |
| [alta-os-extension-0.1](alta-os-extension-0.1.md) | `extensions["alta.os"]` of a chart: the tabs of the page of an instance (views of sections drawn from the routes: documents, flows, decisions, values) | `core/os/extension.ts`, `server/lib/releases.mjs`, `desktop/src/spaces/InstancePage.tsx` |
| [platform](platform.md) | `Support`, `Host`, `PerOS` | `core/platform/platform.ts` |
| [resources](resources.md) | `Resources`: what a step, a choice or an executor needs of the machine | `core/platform/resources.ts`, `server/lib/mode.mjs` |
| [runs-routes-checks](runs-routes-checks.md) | executors, run engine, routes, checks | `core/runs/executors.ts`, `server/runs/`, `server/routes/index.mjs`, `server/checks/index.mjs` |
| [hosted-mode](hosted-mode.md) | local and hosted modes, capabilities, sandbox | `server/lib/{mode,caps,sandbox}.mjs` |
| [alta-control-0.1](alta-control-0.1.md) | what the open server expects from a host: signed header, host agent | `server/lib/mode.mjs`, `server/routes/host.mjs` |
| [alta-install-0.1](alta-install-0.1.md) | the single Alta OS install script | `core/install/alta-os.ts` |
| [alta-server-0.1](alta-server-0.1.md) | `alta.server/0.1`: the file by which the `alta` CLI finds the open app's server | `server/lib/handshake.mjs`, `tools/cli/src/net.ts` |
| [test-fakes](test-fakes.md) | fake programs, e2e servers | `tests/fakes/`, `tests/e2e/fixtures.ts`, `playwright.config.ts` |
| UI components (`docs/ui/DESIGN.md`, internal) | `@altasystem/ui-core`, `@altasystem/ui`: renders `alta.chart/0.1` and the steps an app gives it; adds no field, no executor, no route | `packages/ui-core/`, `packages/ui/` |

## The formats of an app

An app built on Alta OS keeps its own formats on pages of their own in this folder, and lists them on an index of its
own: [world-standards](world-standards.md).

Common rules: nothing downloaded adds to a closed list (executors, actions, check types, routes); nothing is run as
code from a file.
