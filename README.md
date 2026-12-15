<div align="center">

# Alta OS

**Build an agent once. It runs everywhere.**

Alta OS runs an agent on this Mac or in the cloud. Add skills and workflows from the store, or build your own to use,
share or sell.

[Download for Mac](https://github.com/altasystem-ai/alta/releases/latest) ·
[Docs](https://docs.altasystem.ai) ·
[Quickstart](https://docs.altasystem.ai/start/quickstart) ·
[Store](https://registry.altasystem.ai)

<img src="docs/media/alta-os-setup.gif" alt="The Alta OS setup on a Mac: pick the agent, pick Claude and sign in, pick a memory, name the agent, install. The agent is ready." width="900">

<sub>The setup of Alta OS 0.2.16, in demo mode: nothing is installed.</sub>

</div>

## What it does

An agent is more than a model: it needs a runtime, an AI to think with, a memory, sign-ins, automations and the tools
they call. Alta OS installs all of it, connects it and keeps it running.

- **One app on the Mac.** A few choices (the agent, the AI, the memory, the names), one sign-in, and the agent runs.
  OpenClaw today, others next. Cloud: coming soon.
- **Checked and repaired.** Every part has a read-only proof. A check-up runs every 5 minutes; what stops is repaired
  or reported.
- **Extensible.** Skills, workflows, agents, teams and modules come from the store, or from a folder of your own.

## For developers: Agent Charts

What Alta OS installs is described in an **Agent Chart**: one folder with a `chart.json` that says what an agent
needs. The same folder installs on any machine and any runtime Alta OS knows.

The folder can carry code the agent runs: skills, flows and their scripts, MCP servers. What is declarative is the
install itself: `chart.json` describes each part as data, with no install script and no templating, and Alta OS
installs it with its own steps. Every file is pinned by its digest and the same rules check the chart everywhere.

```sh
npm install --global @altasystem/cli        # Node 20 or later

alta chart new morning-brief --kind agent   # a folder: chart.json, a README, the agent's files
alta lint morning-brief                     # the engine's rules, each problem with its fix
alta template morning-brief                 # what an install would do: parts, sign-ins, proofs, repairs
alta package morning-brief                  # a deterministic archive and its digest
```

None of these changes the machine. With Alta OS running, `alta install ./morning-brief` shows the plan and
`alta status` proves each part afterwards. `alta publish` puts the chart on the store, pinned to a commit and a digest.

The [quickstart](https://docs.altasystem.ai/start/quickstart) walks through every step with its real output. The
standard itself is [`alta-chart-0.1`](docs/standards/alta-chart-0.1.md), with its
[JSON Schemas](docs/standards/schemas/).

## Status

Alpha, moving fast. The formats are versioned (`alta.chart/0.1`, `alta.runtime/0.1`, ...) and change only through the
[RFC process](rfcs/README.md).

- **Works today:** the Mac app on Apple silicon (macOS 13 or later), the formats and their validators, the `alta` CLI,
  the read-only proofs, the OpenClaw and Hermes runtime adapters, flows on Inngest. A Linux server is in alpha.
- **Not yet:** the cloud, a signed public chart index, paid charts. See [ROADMAP.md](ROADMAP.md).

## Repository

| Folder | What it holds |
|---|---|
| `docs/standards/` | the formats, one page per contract; the code is the reference |
| `core/` | the validators and types of every layer, pure TypeScript |
| `engine/`, `server/` | the Alta OS engine and its local server |
| `tools/cli/` | the `alta` command and the author MCP server (`alta mcp --author`) |
| `packages/` | [`@altasystem/sdk`](packages/sdk), [`@altasystem/ui-core`](packages/ui-core), [`@altasystem/ui`](packages/ui) |
| `runtimes/` | the runtime adapters and their conformance charts |
| `modules/`, `agents/` | Alta's own module charts and core agents |
| `desktop/` | the Mac app: Setup, System, Flows, Apps |
| `apps/` | the apps built into Alta OS ([`alta.app/0.1`](docs/standards/alta-app-0.1.md)) |
| `docs-site/` | the documentation at [docs.altasystem.ai](https://docs.altasystem.ai) |

A layer imports only from the layers below it; [`tests/layers.test.ts`](tests/layers.test.ts) enforces it.

```sh
npm ci
npm run app -- --demo        # the Mac app on demo data; nothing runs on the machine
npm run build && npx tsc --noEmit && npx vitest run && npm run check:content && npm run docs:build
npx playwright test --trace off
```

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how a change gets in and the CLA ([CLA.md](CLA.md)). Report a
vulnerability privately: [SECURITY.md](SECURITY.md). See also [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
[GOVERNANCE.md](GOVERNANCE.md) and [SUPPORT.md](SUPPORT.md).

## Licence

Two licences, by folder ([LICENSE](LICENSE) has the map). The standard, `core/`, the SDK, the CLI, the UI kit and the
runtime conformance charts are **Apache-2.0**. The engine, its modules and agents, the server, the apps and the desktop
app are **FSL-1.1-ALv2**: free for any use except a competing commercial product or service, and each version becomes
Apache-2.0 two years after its release ([why](docs/oss/LICENSING.md)). Names and logos: [TRADEMARKS.md](TRADEMARKS.md).

Copyright Cervantes Technology (Alta System). The hosted service that runs Alta OS for its users is not part of this
repository.
