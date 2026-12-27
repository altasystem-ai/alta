---
title: "Core API"
type: "reference"
---

# Core API

Every exported type, constant and function of the protocol's and the engine's files of `core/`, with its comment. The code is the reference.

| Files | Exports | |
|---|---|---|
| [`core/activity/activity.ts`](./activity-activity) | 26 | The activity of a space, alta.activity/0.1 (docs/standards/alta-activity-0.1.md, RFC 0034): |
| [`core/activity/runtime.ts`](./activity-runtime) | 4 | What the engine makes of the facts a runtime tells it (core/runtimes/listen.ts, docs/standards/alta-runtime-0.1.md §3.7, RFC 0048): |
| [`core/agents/conversation.ts`](./agents-conversation) | 11 | The words of the conversation that makes an agent (docs/standards/alta-agent-draft-0.1.md §3): |
| [`core/agents/draft.ts`](./agents-draft) | 27 | An agent made by talking (docs/standards/alta-agent-draft-0.1.md, RFC 0062). |
| [`core/agents/match.ts`](./agents-match) | 2 | The agents and the skills of a machine closest to what its owner says (docs/standards/alta-agent-draft-0.1.md §3). |
| [`core/alerts/modes.ts`](./alerts-modes) | 36 | The owner's alert modes (docs/standards/alta-alerts-0.1.md): |
| [`core/alerts/view.ts`](./alerts-view) | 13 | What a page and `alta alerts` show of the owner's alert modes (docs/standards/alta-alerts-0.1.md §6): |
| [`core/alerts/words.ts`](./alerts-words) | 19 | The words around the alert modes (docs/standards/alta-alerts-0.1.md §5, §6): |
| [`core/apps/app.ts`](./apps-app) | 14 | alta.app/0.1: |
| [`core/automations/automation.ts`](./automations-automation) | 31 | Automations (RFC "Automations": |
| [`core/automations/cron.ts`](./automations-cron) | 4 | The five fields of a cron expression (minute, hour, day of the month, month, day of the week) and the name of a time zone, read the same way for an automation of the runtime (automation.ts) and for a flow's `schedule` (core/flows/flow.ts). |
| [`core/charts/asked.ts`](./charts-asked) | 4 | A need asked by a value of the chart (`needs.&lt;id&gt;.from: |
| [`core/charts/attest.ts`](./charts-attest) | 19 | Attestations of a chart (alta.attestation/0.1, docs/standards/alta-attestation-0.1.md): |
| [`core/charts/bindings.ts`](./charts-bindings) | 14 | A chart with its needs bound (docs/standards/alta-chart-extensions-0.2.md, "Needs"): |
| [`core/charts/bundle.ts`](./charts-bundle) | 14 | A bundle chart (kind `bundle`, RFC 0037, alta-chart-extensions-0.2 §3 "Bundles"): |
| [`core/charts/catalog.ts`](./charts-catalog) | 25 | The catalog a reader offers (alta.catalog/0.2), the right of use of a paid chart (alta.license/0.2) and the pinned git source of a community chart (docs/standards/alta-chart-extensions-0.2.md §16). |
| [`core/charts/chart.ts`](./charts-chart) | 69 | The Agent Chart (alta.chart/0.2, docs/standards/alta-chart-0.2.md): |
| [`core/charts/conditions.ts`](./charts-conditions) | 14 |  |
| [`core/charts/connects.ts`](./charts-connects) | 8 | A chart that is a connector (alta-chart-extensions-0.2 §3c, RFC 0031 §1): |
| [`core/charts/extension-shape.ts`](./charts-extension-shape) | 2 | The shape of what Alta OS reads in the extensions of a chart (`ai.altasystem.engine`, `.output`, `.store`): |
| [`core/charts/extensions.ts`](./charts-extensions) | 12 | Extensions (alta-chart §3a, RFC 0007): |
| [`core/charts/external.ts`](./charts-external) | 38 | What a chart needs outside the machine (docs/standards/alta-chart-extensions-0.2.md §8, "External services and locality"): |
| [`core/charts/index-format.ts`](./charts-index-format) | 38 | The index of a chart repository (alta.index/0.1, docs/standards/alta-index-0.1.md): |
| [`core/charts/knowledge.ts`](./charts-knowledge) | 26 | What a chart says of the knowledge of its space (alta-chart-extensions-0.2 §9b, docs/standards/alta-knowledge-0.1.md §3): |
| [`core/charts/listing.ts`](./charts-listing) | 6 | What a catalog shows of a chart before it is added (RFC 0019): |
| [`core/charts/marks.ts`](./charts-marks) | 4 | The marks the engine fills in the texts of a chart. |
| [`core/charts/mcp.ts`](./charts-mcp) | 41 | The MCP servers of a chart (docs/standards/alta-chart-extensions-0.2.md §10a): |
| [`core/charts/needs.ts`](./charts-needs) | 75 | Needs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md, "Needs"): |
| [`core/charts/output.ts`](./charts-output) | 17 | What a chart makes (`output`, docs/standards/alta-chart-extensions-0.2.md §9b, RFC 0057): |
| [`core/charts/owner-channel.ts`](./charts-owner-channel) | 1 | Who may write to the owner (RFC 0022 §5, `chart.owner-channel`): |
| [`core/charts/owners.ts`](./charts-owners) | 15 | What an installed chart owns on a machine (docs/standards/alta-chart-extensions-0.2.md, "One owner per object"): |
| [`core/charts/personalize.ts`](./charts-personalize) | 18 | The personalisation of a chart (`personalize`, docs/standards/alta-chart-extensions-0.2.md §9a, RFC 0056). |
| [`core/charts/plan-ids.ts`](./charts-plan-ids) | 1 | The ids of the steps an install plan generates (core/charts/plan.ts). |
| [`core/charts/plan-uid.ts`](./charts-plan-uid) | 3 | The uid of an instance's generated plan sections (alta-onboarding-0.3, "A chart's install"; RFC 0020 §3): |
| [`core/charts/plan.ts`](./charts-plan) | 31 |  |
| [`core/charts/repairs.ts`](./charts-repairs) | 43 | Repairs of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §13): |
| [`core/charts/repos.ts`](./charts-repos) | 12 | The repositories a machine reads charts from (alta.repos/0.1, docs/standards/alta-index-0.1.md §7): |
| [`core/charts/requires.ts`](./charts-requires) | 2 | The charts a chart requires (alta-chart-extensions-0.2 §7, `requires.charts`), for the values chosen: |
| [`core/charts/risk.ts`](./charts-risk) | 10 | The risk level of a chart (docs/standards/alta-chart-extensions-0.2.md §8, "Risk level"): |
| [`core/charts/semver.ts`](./charts-semver) | 9 | Versions and ranges of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §7). |
| [`core/charts/short.ts`](./charts-short) | 21 | The Agent Chart an author writes (docs/standards/alta-chart-0.2.md, `alta.chart/0.2`), read and turned into the chart the engine works with (core/charts/chart.ts): |
| [`core/charts/threads.ts`](./charts-threads) | 18 | What a chart says of its agents' threads (alta-chart-extensions-0.2 §9, `agents[].threads`; RFC 0023): |
| [`core/charts/values.ts`](./charts-values) | 35 | Values of alta.chart/0.2 (docs/standards/alta-chart-extensions-0.2.md §4): |
| [`core/dashboards/dashboard.ts`](./dashboards-dashboard) | 17 | Dashboards made by agents (alta.dashboard/0.1, docs/standards/alta-dashboard-0.1.md, RFC 0043). |
| [`core/decisions/agreements.ts`](./decisions-agreements) | 24 | Standing agreements, alta.agreements/0.1 (docs/standards/alta-decisions-0.1.md §3, RFC 0022 §4): |
| [`core/decisions/notify.ts`](./decisions-notify) | 16 | The budget of messages to the owner about decisions (docs/standards/alta-decisions-0.1.md §4, RFC 0022 §5): |
| [`core/decisions/queue.ts`](./decisions-queue) | 47 | The owner's queue of decisions, alta.decisions/0.1 (docs/standards/alta-decisions-0.1.md, RFC 0022 §2): |
| [`core/events/events.ts`](./events-events) | 32 | alta.event/0.1: |
| [`core/events/run-events.ts`](./events-run-events) | 2 | What a run says as it moves (alta-event-0.1 §3): |
| [`core/flows/engine.ts`](./flows-engine) | 6 | alta.flow-engine/0.1: |
| [`core/flows/flow.ts`](./flows-flow) | 63 | alta.flow/0.1: |
| [`core/flows/pick.ts`](./flows-pick) | 16 | A pick (alta-flow-0.1 §5.4): |
| [`core/flows/run.ts`](./flows-run) | 49 | The run of a flow (alta.run/0.1, docs/standards/alta-flow-0.1.md §6): |
| [`core/flows/said.ts`](./flows-said) | 6 | What a step says to people (alta-flow-0.1 §5.3): |
| [`core/install/alta-os.ts`](./install-alta-os) | 13 | The contract of the single Alta OS install script (`alta.install/0.1`), shared by the Mac (native, no Docker) and the cloud image (its Dockerfile runs the same script). |
| [`core/knowledge/document.ts`](./knowledge-document) | 27 | alta.document/0.1: |
| [`core/knowledge/index.ts`](./knowledge-index) | 9 | The index of a space's documents (docs/standards/alta-knowledge-0.1.md §2, §5): |
| [`core/knowledge/profile.ts`](./knowledge-profile) | 33 | alta.profile/0.1: |
| [`core/knowledge/seal.ts`](./knowledge-seal) | 6 | The seal of what the owner confirmed (alta-knowledge-0.1 §6): |
| [`core/knowledge/search.ts`](./knowledge-search) | 19 | Search by words in a space's documents (docs/standards/alta-knowledge-0.1.md §4): |
| [`core/memory/brain.ts`](./memory-brain) | 13 | The pages of the memory as GBrain keeps them (docs/standards/alta-memory-0.2.md §2): |
| [`core/memory/memory.ts`](./memory-memory) | 39 | The memory of a space, as a page can show it (alta.memory/0.2, docs/standards/alta-memory-0.2.md, RFC 0084). |
| [`core/os/extension.ts`](./os-extension) | 27 | Alta OS's extension of a chart (docs/standards/alta-os-extension-0.1.md): |
| [`core/phones/phone.ts`](./phones-phone) | 40 | Phones (RFC 0036): |
| [`core/platform/entities.ts`](./platform-entities) | 4 | What a machine has, by kind, and the roles of its agents: |
| [`core/platform/platform.ts`](./platform-platform) | 32 | Compatibility by operating system: |
| [`core/platform/resources.ts`](./platform-resources) | 13 | What a step, a choice or an executor needs of the machine, written like Kubernetes resources (docs/standards/ resources.md): |
| [`core/platform/sha256.ts`](./platform-sha256) | 2 | sha256 (FIPS 180-4), synchronous and pure: |
| [`core/plugins/chart.ts`](./plugins-chart) | 7 | A plugin installed alone is installed as a chart (docs/standards/alta-plugin-0.1.md §8): |
| [`core/plugins/expand.ts`](./plugins-expand) | 18 | The plugins of a chart (docs/standards/alta-chart-extensions-0.2.md §10b, RFC 0073), turned into what a chart is made of: |
| [`core/plugins/files.ts`](./plugins-files) | 2 | The plugins of a chart, read from the chart's own files (docs/standards/alta-chart-extensions-0.2.md §10b). |
| [`core/plugins/plugin.ts`](./plugins-plugin) | 28 | An Agent Plugin (docs/standards/alta-plugin-0.1.md): |
| [`core/plugins/policy.ts`](./plugins-policy) | 15 | What a plugin may do on the machine (docs/standards/alta-plugin-0.1.md §4 to §6, RFC 0073): |
| [`core/projects/chart.ts`](./projects-chart) | 9 | What a chart of scope `project` may say (RFC 0029 §3, §4; alta-chart-extensions-0.2 §3b, §9): |
| [`core/projects/kits.ts`](./projects-kits) | 20 | The kits a project chart installs into a project's folder (RFC 0029 §4, alta-spaces-0.1 §6): |
| [`core/projects/project.ts`](./projects-project) | 25 | Projects (RFC 0029 §2, alta-spaces-0.1 §6): |
| [`core/runs/card.ts`](./runs-card) | 24 | The plan card an executor's `plan` returns (POST /api/runs/plan → `card`), as the page reads it, and the words of a run's report lines. |
| [`core/runs/executors.ts`](./runs-executors) | 31 | The closed list of executors, as the core knows it: |
| [`core/runs/inputs.ts`](./runs-inputs) | 34 | What a step asks the owner before its executor runs (steps format 0.3, `Step.inputs`), and how the answers become the executor's arguments. |
| [`core/runs/phases.ts`](./runs-phases) | 14 | The phases of the executors that report progress (the `phases` of their row in core/runs/executors.ts): |
| [`core/runs/signin.ts`](./runs-signin) | 20 | Sign-in with a program's own command line, as the standard declares it (docs/standards/runs-routes-checks.md, "Sign-in"). |
| [`core/runtimes/capabilities.ts`](./runtimes-capabilities) | 9 | What a chart asks of a runtime, computed from what it names (alta-runtime §5.2), and what an install does when the bound runtime lacks some of it (§5.3). |
| [`core/runtimes/listen.ts`](./runtimes-listen) | 5 | What a runtime tells Alta as it happens, and the caps Alta gives it (alta.runtime/0.1, docs/standards/ alta-runtime-0.1.md §3.7, RFC 0048): |
| [`core/runtimes/locality.ts`](./runtimes-locality) | 1 | Locality crossed with the runtime (alta-runtime §5.4): |
| [`core/runtimes/observe.ts`](./runtimes-observe) | 14 | The verb `observe` and the owner label (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3.2): |
| [`core/runtimes/registry.gen.ts`](./runtimes-registry.gen) | 1 | Generated by tools/gen-runtimes-registry.mjs (npm run runtimes:gen) from runtimes/*/runtime.json. |
| [`core/runtimes/registry.ts`](./runtimes-registry) | 6 | The registry of runtimes (alta-runtime §2, §6): |
| [`core/runtimes/runtime.ts`](./runtimes-runtime) | 15 | The runtime and its adapter (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md): |
| [`core/runtimes/select.ts`](./runtimes-select) | 7 | Which runtime a chart is installed on (alta-runtime §5.1): |
| [`core/runtimes/tools.ts`](./runtimes-tools) | 21 | The Alta tools (alta-runtime §6): |
| [`core/sessions/goal.ts`](./sessions-goal) | 8 | A conversation the engine opens with an agent, for a purpose: |
| [`core/sessions/session.ts`](./sessions-session) | 51 | Sessions (RFC "Sessions": |
| [`core/skills/store.ts`](./skills-store) | 21 | The skills made on this machine (docs/standards/alta-skill-0.1.md, RFC 0025): |
| [`core/skills/view.ts`](./skills-view) | 5 | The skills made on this machine as one space sees them (docs/standards/alta-skill-0.1.md §5): |
| [`core/spaces/space-id.ts`](./spaces-space-id) | 4 | The id of a space (RFC 0020 §1): |
| [`core/spaces/spaces.ts`](./spaces-spaces) | 83 | alta.spaces/0.1: |
| [`core/steps/checks.ts`](./steps-checks) | 36 | Checks, the proofs of a step or a chart, and the closed list of their types. |
| [`core/steps/step.ts`](./steps-step) | 28 | Steps, what a chart's install plan, or any file that holds steps, asks of the owner, one at a time. |
| [`core/steps/text.ts`](./steps-text) | 3 | The words of a step, a check or a chart, in the reader's language. |
| [`core/system/accounts.ts`](./system-accounts) | 17 | The accounts of a provider (RFC 0039 §1, alta-system-1 §3b): |
| [`core/system/connections.ts`](./system-connections) | 23 | The connections of a machine and its first setup, in alta.system/1 (docs/standards/alta-system-1.md §3b and §3c, RFC 0031 §4 and §5). |
| [`core/system/defaults.ts`](./system-defaults) | 16 | The machine's default provider of each kind of account, in alta.system/1 (docs/standards/alta-system-1.md §3d, RFC 0031 §6): |
| [`core/system/document.ts`](./system-document) | 81 | The state document of a machine, alta.system/1 (RFC 0004 §2 and §4): |
| [`core/system/owner-voice.ts`](./system-owner-voice) | 4 | What a machine knows of its owner's voice (RFC 0082, alta-system-1 §3f): |
| [`core/system/signins.ts`](./system-signins) | 23 | The sign-ins of a machine's connections (RFC 0038 §3, docs/standards/alta-system-1.md §3b): |
| [`core/system/sync.ts`](./system-sync) | 10 | The sync axis of alta.system/1 (RFC 0004 §2, "Sync: |
| [`core/system/titles.ts`](./system-titles) | 13 | Words, not ids (RFC 0004 §7): |
| [`core/system/todo.ts`](./system-todo) | 8 | `todo` of the state document alta.system/1 (RFC 0004 §6, docs/standards/alta-system-1.md §6): |
| [`core/telemetry/telemetry.ts`](./telemetry-telemetry) | 24 | Telemetry (docs/oss/TELEMETRY.md): |
| [`core/threads/thread.ts`](./threads-thread) | 49 | alta.thread/0.1 (docs/standards/alta-thread-0.1.md, RFC 0023): |
