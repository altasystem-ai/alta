# Standards

One page per contract. Each page says where the types and the validator live and the rules the validator enforces.
The code is the reference: a page that disagrees with its file is wrong, fix the page. Changing a contract means a
new schema version, agreed by every part of the code that uses it.

Status: **alpha**, every format below (decided on 2026-12-06): it can still change before its 1.0.

Licence of the pages and of the JSON Schemas: Apache-2.0 (`docs/standards/LICENSE`).

## The protocol and the engine

How to read the table:

- **Schema** is the name and version of the contract, as the documents of a format carry it. "none" marks a
  contract that is a set of types or of rules, with no document of its own.
- **JSON Schema** is the file of `docs/standards/schemas/` that describes the format for an editor or for another
  validator; the validator in the code stays the reference. In the Alta OS repository, `alta schemas` writes these
  files from the code and `alta schemas --check` names the stale ones; anywhere else, `alta schemas --out <dir>`
  writes them to the folder given. "none" marks a contract that only code checks.
- **Code** is where the types and the validator live.

| Page | Schema | What it is the contract of | JSON Schema | Code |
|---|---|---|---|---|
| [alta-chart-0.2](alta-chart-0.2.md) | `alta.chart/0.2` (Agent Charts) | An Agent Chart, the `chart.json` of a chart folder: agents, needs, questions, automations, checks | `alta.chart.schema.json` | `core/charts/short.ts` |
| [alta-chart-extensions-0.2](alta-chart-extensions-0.2.md) | `ai.altasystem.engine`, `ai.altasystem.output`, `ai.altasystem.store` (extensions of a chart), `alta.catalog/0.2`, `alta.license/0.2` | What Alta OS adds to a chart, and how it installs, proves and repairs one; the catalog of charts a reader offers; the right of use of a paid chart | `alta.catalog.schema.json`, `alta.license.schema.json` | `core/charts/` |
| [alta-runtime-0.1](alta-runtime-0.1.md) | `alta.runtime/0.1` | The manifest of a runtime adapter, the verbs it answers, required capabilities, degradation, the runtime chart | `alta.runtime.schema.json` | `core/runtimes/`, `core/sessions/`, `core/automations/`, `server/runtimes/`, `runtimes/<id>/` |
| [alta-index-0.1](alta-index-0.1.md) | `alta.index/0.1`, `alta.repos/0.1` | The index of a charts repository; the repositories a machine reads | `alta.index.schema.json`, `alta.repos.schema.json` | `core/charts/index-format.ts`, `core/charts/repos.ts` |
| [alta-attestation-0.1](alta-attestation-0.1.md) | `alta.attestation/0.1` | DSSE envelopes and in-toto statements that say who signed which files of a chart, the index signature, the computed risk level | none | `core/charts/attest.ts`, `core/charts/risk.ts`, `tools/cli/src/{attest,verify}.ts` |
| [alta-system-1](alta-system-1.md) | `alta.system/1` | The state of a machine, per installed chart and per object, on two axes (sync and health), and what is left to do | `alta.system.schema.json` | `core/system/document.ts` |
| [alta-spaces-0.1](alta-spaces-0.1.md) | `alta.spaces/0.1` | The spaces of a machine (named partitions, each with its chart instances, its connections and its place to talk), a chart's scope and roles, the names of an instance's objects in the runtime | `alta.spaces.schema.json` | `core/spaces/` |
| [alta-flow-0.1](alta-flow-0.1.md) | `alta.flow/0.1`, `alta.run/0.1` | A flow of work (steps done by agents, scripts and people, loops back, retries); its runs and the rules every engine follows | `alta.flow.schema.json` | `core/flows/flow.ts`, `core/flows/run.ts`, `server/flows/`, `runners/inngest/` |
| [alta-skill-0.1](alta-skill-0.1.md) | `alta.skill/0.1` | The skills made on a machine (a flow's `skills`), their revisions, the agents that have them; the executor `skill.give` | none | `core/skills/store.ts`, `server/skills/store.mjs`, `server/exec/skill-give.mjs` |
| [alta-plugin-0.1](alta-plugin-0.1.md) | none (Agent Plugins 1.0.0 and 1.1.0, published by agent-plugins.org) | What Alta takes from an Agent Plugin, a folder of skills and MCP servers in the open format: how it is read, what is left out and said, what it may do | none | `core/plugins/`, `server/lib/plugin-files.mjs`, `server/lib/registry.mjs` |
| [alta-event-0.1](alta-event-0.1.md) | `alta.event/0.1` | The events of a machine (an agent answered or refused, a person is asked, a run ended, a recording came in), their journal, the send to Inngest; a flow may start on one | `alta.event.schema.json` | `core/events/events.ts`, `core/events/run-events.ts`, `server/events/` |
| [alta-knowledge-0.1](alta-knowledge-0.1.md) | `alta.profile/0.1`, `alta.document/0.1` | The profile of a space (blocks an agent proposes and the owner confirms); a document of a space and its header; the chart's `knowledge`, a flow's `requires`, the four `knowledge.*` tools and events | `alta.profile.schema.json`, `alta.document.schema.json` | `core/knowledge/`, `core/charts/knowledge.ts` |
| [alta-activity-0.1](alta-activity-0.1.md) | `alta.activity/0.1` | What the agents of a space did on a day of the owner, built from the events; the cap of messages to the agents, held by the engine | `alta.activity.schema.json` | `core/activity/` |
| [alta-decisions-0.1](alta-decisions-0.1.md) | `alta.decisions/0.1`, `alta.agreements/0.1` | The owner's queue of decisions, every space together; standing agreements, a yes with limits to one review; the budget of messages to the owner | `alta.decisions.schema.json`, `alta.agreements.schema.json` | `core/decisions/`, `core/flows/pick.ts` |
| [alta-alerts-0.1](alta-alerts-0.1.md) | `alta.alerts/0.1` | The owner's alert modes: when a message alerts now, waits for the next brief or is only there to be read | none | `core/alerts/modes.ts` |
| [alta-thread-0.1](alta-thread-0.1.md) | `alta.thread/0.1` | A thread between two agents of different charts of one space, relayed by the engine; the chart field `agents[].threads`, the tools `thread.open` and `thread.read`, the `thread.*` events | `alta.thread.schema.json` | `core/threads/thread.ts`, `core/charts/threads.ts`, `core/spaces/space-id.ts` |
| [alta-dashboard-0.1](alta-dashboard-0.1.md) | `alta.dashboard/0.1` | A dashboard an agent made: its two files (a self-contained page and its manifest) in an agent's working folder or a project's, how the server lists them and serves a page with nothing of the machine | `alta.dashboard.schema.json` | `core/dashboards/`, `server/dashboards/`, `server/routes/dashboards.mjs` |
| [alta-devices-0.1](alta-devices-0.1.md) | `alta.devices/0.1` | The devices paired with a server: the origin they come through, a code used once, a token per device the owner can withdraw | | `server/devices/`, `server/routes/devices.mjs` |
| [alta-memory-0.2](alta-memory-0.2.md) | `alta.memory/0.2` | The memory of a space, in GBrain: how a page and its moments are written there, the state its chart keeps beside it, how the server reads both and what the page Memory of the app shows | `alta.memory.schema.json` | `core/memory/`, `server/memory/`, `server/routes/memory.mjs` |
| [alta-agent-draft-0.1](alta-agent-draft-0.1.md) | `alta.agent-draft/0.1` | An agent made by talking: the draft an agent writes with the owner, what it may name, the chart made from it | none | `core/agents/`, `server/agents/drafts.mjs`, `server/routes/agents.mjs` |
| [alta-app-0.1](alta-app-0.1.md) | `alta.app/0.1` | An app for Alta OS: its folder, its manifest, how the server lists and serves it, the frame and its messages | none | `core/apps/app.ts`, `server/lib/apps.mjs`, `server/routes/apps.mjs`, `desktop/src/apps/` |
| [alta-os-extension-0.1](alta-os-extension-0.1.md) | `extensions["alta.os"]` of a chart | The tabs of the page of an instance (views of sections drawn from the routes: documents, flows, decisions, values) | `alta.os-extension.schema.json` | `core/os/extension.ts`, `server/lib/releases.mjs`, `desktop/src/spaces/InstancePage.tsx` |
| [platform](platform.md) | none | Platform support per operating system, local or hosted: the types `Support`, `Host`, `PerOS` | none | `core/platform/platform.ts` |
| [resources](resources.md) | none | What a step, a choice or an executor needs of the machine: the type `Resources` | none | `core/platform/resources.ts`, `server/lib/mode.mjs` |
| [runs-routes-checks](runs-routes-checks.md) | none | Executors, run engine, routes (the sessions and the automations of the machine's agents among them), checks | none | `core/runs/executors.ts`, `server/runs/`, `server/routes/index.mjs`, `server/sessions/`, `server/automations/`, `server/checks/index.mjs` |
| [hosted-mode](hosted-mode.md) | none | Local and hosted modes, capabilities, sandbox | none | `server/lib/{mode,caps,sandbox}.mjs` |
| [alta-control-0.1](alta-control-0.1.md) | `alta.control/0.1` | What the open server expects from a host: signed header, host agent | none | `server/lib/mode.mjs`, `server/routes/host.mjs` |
| [alta-install-0.1](alta-install-0.1.md) | `alta.install/0.1` | The single Alta OS install script | none | `core/install/alta-os.ts` |
| [alta-server-0.1](alta-server-0.1.md) | `alta.server/0.1` | The file by which the `alta` CLI finds the open app's server | none | `server/lib/handshake.mjs`, `tools/cli/src/net.ts` |
| [test-fakes](test-fakes.md) | none | Fake programs, e2e servers | none | `tests/fakes/`, `tests/e2e/fixtures.ts`, `playwright.config.ts` |
| UI components (`docs/ui/DESIGN.md`, internal) | none | `@altasystem/ui-core` and `@altasystem/ui` render `alta.chart/0.2` and the steps an app gives them; they add no field, no executor, no route | none | `packages/ui-core/`, `packages/ui/` |

## The formats of an app

An app built on Alta OS keeps its own formats on pages of their own in this folder, and lists them on an index of its
own: [world-standards](world-standards.md). The files of `docs/standards/schemas/` that no row above names describe
those formats.

## Common rules

Nothing downloaded adds to a closed list (executors, actions, check types, routes); nothing is run as code from a
file.
