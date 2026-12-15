---
title: "Standards"
type: "reference"
---

# Standards

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/README.md"><code>docs/standards/README.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**, every format below (decided on 2026-12-06): it can still change before its 1.0.

One page per contract. Each page says where the types and the validator live and the rules the validator enforces.
The code is the reference: a page that disagrees with its file is wrong, fix the page. Changing a contract means a
new schema version, agreed by every part of the code that uses it.

## The protocol and the engine

| Page | Schema | Code |
|---|---|---|
| [alta-chart-0.1](alta-chart-0.1) | `alta.chart/0.1` (Agent Charts), `alta.catalog/0.2`, `alta.license/0.2` | [`core/charts/`](https://github.com/altasystem-ai/alta/tree/main/core/charts) |
| [alta-runtime-0.1](alta-runtime-0.1) | `alta.runtime/0.1`: the manifest of a runtime adapter, its eleven verbs, required capabilities, degradation, the runtime chart | [`core/runtimes/`](https://github.com/altasystem-ai/alta/tree/main/core/runtimes), [`server/runtimes/`](https://github.com/altasystem-ai/alta/tree/main/server/runtimes), `runtimes/<id>/` |
| [alta-index-0.1](alta-index-0.1) | `alta.index/0.1` (a chart repository's index), `alta.repos/0.1` (the repositories a machine reads) | [`core/charts/index-format.ts`](/reference/advanced/core-api/charts-index-format), [`core/charts/repos.ts`](/reference/advanced/core-api/charts-repos) |
| [alta-attestation-0.1](alta-attestation-0.1) | `alta.attestation/0.1`: DSSE envelopes and in-toto statements that say who signed which files of a chart, the index signature, the computed risk level | [`core/charts/attest.ts`](/reference/advanced/core-api/charts-attest), [`core/charts/risk.ts`](/reference/advanced/core-api/charts-risk), `tools/cli/src/{attest,verify}.ts` |
| [alta-system-1](alta-system-1) | `alta.system/1`: the state of a machine, per installed chart and per object, on two axes (sync and health), and what is left to do | [`core/system/document.ts`](/reference/advanced/core-api/system-document) |
| [alta-spaces-0.1](alta-spaces-0.1) | `alta.spaces/0.1`: the spaces of a machine (named partitions, each with its chart instances, its connections and its place to talk), a chart's scope and roles, the names of an instance's objects in the runtime | [`core/spaces/`](https://github.com/altasystem-ai/alta/tree/main/core/spaces) |
| [alta-flow-0.1](alta-flow-0.1) | `alta.flow/0.1`: a flow of work (steps done by agents, scripts and people, loops back, retries); `alta.run/0.1`: its runs and the rules every engine follows | [`core/flows/flow.ts`](/reference/advanced/core-api/flows-flow), [`core/flows/run.ts`](/reference/advanced/core-api/flows-run), [`server/flows/`](https://github.com/altasystem-ai/alta/tree/main/server/flows), `runners/inngest/` |
| [alta-skill-0.1](alta-skill-0.1) | `alta.skill/0.1`: the skills made on a machine (a flow's `skills`), their revisions, the agents that have them; the executor `skill.give` | [`core/skills/store.ts`](/reference/advanced/core-api/skills-store), [`server/skills/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/skills/store.mjs), [`server/exec/skill-give.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/skill-give.mjs) |
| [alta-event-0.1](alta-event-0.1) | `alta.event/0.1`: the events of a machine (an agent answered or refused, a person is asked, a run ended, a recording came in), their journal, the send to Inngest; a flow may start on one | [`core/events/events.ts`](/reference/advanced/core-api/events-events), [`core/events/run-events.ts`](/reference/advanced/core-api/events-run-events), [`server/events/`](https://github.com/altasystem-ai/alta/tree/main/server/events) |
| [alta-knowledge-0.1](alta-knowledge-0.1) | `alta.profile/0.1` (the profile of a space: blocks an agent proposes and the owner confirms), `alta.document/0.1` (a document of a space and its header); the chart's `knowledge`, a flow's `requires`, the four `knowledge.*` tools and events | [`core/knowledge/`](https://github.com/altasystem-ai/alta/tree/main/core/knowledge), [`core/charts/knowledge.ts`](/reference/advanced/core-api/charts-knowledge) |
| [alta-activity-0.1](alta-activity-0.1) | `alta.activity/0.1`: what the agents of a space did on a day of the owner, built from the events; the cap of messages to the agents, held by the engine | [`core/activity/`](https://github.com/altasystem-ai/alta/tree/main/core/activity) |
| [alta-decisions-0.1](alta-decisions-0.1) | `alta.decisions/0.1`: the owner's queue of decisions, every space together; `alta.agreements/0.1`: standing agreements, a yes with limits to one review; the budget of messages to the owner | [`core/decisions/`](https://github.com/altasystem-ai/alta/tree/main/core/decisions), [`core/flows/pick.ts`](/reference/advanced/core-api/flows-pick) |
| [alta-thread-0.1](alta-thread-0.1) | `alta.thread/0.1`: a thread between two agents of different charts of one space, relayed by the engine; the chart field `agents[].threads`, the tools `thread.open` and `thread.read`, the `thread.*` events | [`core/threads/thread.ts`](/reference/advanced/core-api/threads-thread), [`core/charts/threads.ts`](/reference/advanced/core-api/charts-threads), [`core/spaces/space-id.ts`](/reference/advanced/core-api/spaces-space-id) |
| [alta-app-0.1](alta-app-0.1) | `alta.app/0.1`: an app for Alta OS, its folder, its manifest, how the server lists and serves it, the frame and its messages | [`core/apps/app.ts`](/reference/advanced/core-api/apps-app), [`server/lib/apps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/apps.mjs), [`server/routes/apps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/apps.mjs), `desktop/src/apps/` |
| [alta-os-extension-0.1](alta-os-extension-0.1) | `extensions["alta.os"]` of a chart: the tabs of the page of an instance (views of sections drawn from the routes: documents, flows, decisions, values) | [`core/os/extension.ts`](/reference/advanced/core-api/os-extension), [`server/lib/releases.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/releases.mjs), `desktop/src/spaces/InstancePage.tsx` |
| [platform](platform) | `Support`, `Host`, `PerOS` | [`core/platform/platform.ts`](/reference/advanced/core-api/platform-platform) |
| [resources](resources) | `Resources`: what a step, a choice or an executor needs of the machine | [`core/platform/resources.ts`](/reference/advanced/core-api/platform-resources), [`server/lib/mode.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/mode.mjs) |
| [runs-routes-checks](runs-routes-checks) | executors, run engine, routes, checks | [`core/runs/executors.ts`](/reference/advanced/core-api/runs-executors), [`server/runs/`](https://github.com/altasystem-ai/alta/tree/main/server/runs), [`server/routes/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/index.mjs), [`server/checks/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/index.mjs) |
| [hosted-mode](hosted-mode) | local and hosted modes, capabilities, sandbox | `server/lib/{mode,caps,sandbox}.mjs` |
| [alta-control-0.1](alta-control-0.1) | what the open server expects from a host: signed header, host agent | [`server/lib/mode.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/mode.mjs), [`server/routes/host.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/host.mjs) |
| [alta-install-0.1](alta-install-0.1) | the single Alta OS install script | [`core/install/alta-os.ts`](/reference/advanced/core-api/install-alta-os) |
| [alta-server-0.1](alta-server-0.1) | `alta.server/0.1`: the file by which the `alta` CLI finds the open app's server | [`server/lib/handshake.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/handshake.mjs), `tools/cli/src/net.ts` |
| [test-fakes](test-fakes) | fake programs, e2e servers | [`tests/fakes/`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes), [`tests/e2e/fixtures.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/fixtures.ts), `playwright.config.ts` |
| UI components ([`docs/ui/DESIGN.md`](https://github.com/altasystem-ai/alta/blob/main/docs/ui/DESIGN.md), internal) | `@altasystem/ui-core`, `@altasystem/ui`: renders `alta.chart/0.1` and the steps an app gives it; adds no field, no executor, no route | `packages/ui-core/`, `packages/ui/` |

## The formats of an app

An app built on Alta OS keeps its own formats on pages of their own in this folder, and lists them on an index of its
own: [world-standards](/world/reference/specs/world-standards).

Common rules: nothing downloaded adds to a closed list (executors, actions, check types, routes); nothing is run as
code from a file.
