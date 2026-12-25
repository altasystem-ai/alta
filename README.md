<div align="center">

# Alta OS

**Build an agent once. It runs everywhere.**

Package an agent as an Agent Chart. Alta OS installs it, proves that every part works, and repairs what stops.

Alpha · Mac app for Apple silicon (macOS 13 or later) · Linux server in alpha · Cloud coming soon

[Download for Mac](https://github.com/altasystem-ai/alta/releases/tag/v0.2.24) ·
[Docs](https://docs.altasystem.ai) ·
[Quickstart](https://docs.altasystem.ai/start/quickstart) ·
[Store](https://registry.altasystem.ai)

[![@altasystem/cli on npm](https://img.shields.io/npm/v/@altasystem/cli?label=%40altasystem%2Fcli)](https://www.npmjs.com/package/@altasystem/cli)

<img src="docs/media/alta-os-setup.gif" alt="The Alta OS setup on a Mac: pick the agent, pick Claude and sign in, pick a memory, name the agent, install. The agent is ready." width="900">

<sub>The setup of Alta OS 0.2.24, in demo mode: nothing is installed.</sub>

</div>

## What Alta is

An agent is more than a model: it needs a runtime, an AI to think with, a memory, sign-ins, automations and the tools
they call. Alta is three things that take care of that:

| | What it is | State |
|---|---|---|
| **Agent Charts** | An open standard (`alta.chart/0.2`, Apache-2.0). A chart is one folder with a `chart.json` that says what an agent needs: values, needs, sign-ins, parts, proofs and repairs. | Alpha: the format can still change before its 1.0. |
| **Alta OS** | The engine that installs a chart on a machine, proves each part with a read-only check, and repairs what stops. Its source is available under FSL-1.1-ALv2. | A Mac app with its server inside. A Linux server is in alpha. The cloud is coming soon. |
| **The store** | The public listing of charts at [registry.altasystem.ai](https://registry.altasystem.ai). The `alta` command knows it by default. | Live. Every chart there is free; paid charts are not open. |

A chart folder can carry files the agent uses: skills, flows and their scripts, MCP servers. The install itself is
data. `chart.json` describes each part with no install script and no templating: it names executors, check types and
repair kinds from closed lists that live in the engine, so the same rules check a chart on every machine.

There are two ways in: [run an agent](#run-an-agent) with the Mac app, or
[build for it](#build-for-it-a-first-chart-in-two-minutes) with Agent Charts and the `alta` command.

## Run an agent

For a person who wants an agent on a Mac. It needs Apple silicon (M1 or later) and macOS 13 or later, and no terminal.

1. Download the `.dmg` of the [Alta OS 0.2.24 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.24).
2. Move **Alta OS** to Applications and open it.
3. Answer the Setup: the agent (OpenClaw today), the AI it thinks with (a Claude or ChatGPT subscription, or a model
   that runs on the Mac), its memory and its name. The last screen lists every program the install adds, and
   **Install** starts it.

Once the agent runs, a check-up runs every 5 minutes: a part that stops is repaired or reported. The **Charts** page
of the app lists what can be added next.

Every screen of the Setup, and what to do when macOS refuses to open the app:
[Install Alta OS](https://docs.altasystem.ai/start/alta-os).

## Build for it: a first chart in two minutes

For a developer who packages an agent, a team, a skill or a module. You need Node 20 or later and nothing else: these
four commands read and write one folder, and change nothing else on the machine.

```sh
npm install --global @altasystem/cli

alta chart new morning-brief --kind agent   # a folder: chart.json, a README, the agent's files
alta lint morning-brief                     # the engine's rules, each problem with its fix
alta template morning-brief                 # what an install would do: sign-ins, parts, proofs
alta package morning-brief                  # a deterministic archive and its digests
```

Below is what `alta` 0.13.0 prints for each, with some lines left out.

**`alta chart new`** writes the folder:

```text
created morning-brief/chart.json, morning-brief/README.md, morning-brief/agents/morning-brief/SOUL.md, morning-brief/agents/morning-brief/AGENTS.md (chart, id morning-brief)
```

**`alta lint`** checks it with the rules the engine applies at install:

```text
ok   morning-brief (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
1 checked, 0 errors, 1 warning
```

`0 errors` is the line to look for. The warning is expected: `source` holds placeholders until the chart is published.

**`alta template`** prints what an install would do, and installs nothing:

```text
morning-brief 0.1.0 (agent) on local: installable
sign-ins:
  need-claude          signin.cli
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"claude"}   no undo
  agent                agent.create {"agent":"morning-brief","chart":"morning-brief"}   undo: agent.archive
proofs:
  model
  agent morning-brief
```

`installable` on the first line is the verdict for this machine. Each part names an executor from the engine's closed
list, and each proof is a read-only check.

**`alta package`** writes `morning-brief.alta.tar` and prints two digests:

```text
  archive sha256: 07204c8d7ca16689bdee428fb7cf62c247542a1a63d8984489ccc9ad67a6228a
  tree digest (the source.sha256 of a chart): 8fe9a59505cf1e87372f9a4403485c66760870d7be2e37dfc674d12743e5e3d9
```

The archive is deterministic: the same files give the same two digests on any machine.

### Then install it and publish it

- **Install.** With the Alta OS app open, `alta install ./morning-brief` prints the plan and installs nothing. With
  `--yes`, each part runs in order and shows its proofs. `alta status` then reads the state of every release.
- **Publish.** `alta publish ./morning-brief` is a dry run: it checks that the folder is committed and pushed, and
  prints the `source` block that pins the chart to a commit and a digest. A pull request to the
  [community registry](https://github.com/altasystem-ai/registry) then lists the chart on the store:
  [Publish a chart](https://docs.altasystem.ai/marketplace/publish).

### If something fails

| What you see | What to do |
|---|---|
| `alta: command not found` | The npm folder of global commands is not on the path. Write `npx @altasystem/cli` in place of `alta`. |
| A line that starts with `not overwriting` | The folder exists. Choose another name, or add `--force` to write over it. |
| `FAIL` and `1 error` from `alta lint` | Each problem prints a `fix:` line and a `docs:` link to its rule on the [errors page](https://docs.altasystem.ai/reference/errors). |
| `no server of this machine is running` | `alta install` talks to the Alta OS app. Open the app, then run the command again. |

## Where to go next

| You want to | Go to |
|---|---|
| Follow every step with its output, through to an installed chart | [Quickstart](https://docs.altasystem.ai/start/quickstart) |
| Install a chart on a Mac, then upgrade, roll back and uninstall it | [Install a chart on a Mac](https://docs.altasystem.ai/start/first-install) |
| Understand what a chart declares | [Agent Charts](https://docs.altasystem.ai/charts/) |
| Find a chart, publish one, or host a charts repository | [The store](https://docs.altasystem.ai/marketplace/) |
| Look up a command, a field of `chart.json` or an error of `alta lint` | [Reference](https://docs.altasystem.ai/reference/) |
| Check what a word means | [Glossary](https://docs.altasystem.ai/reference/glossary) |
| Fix a failure by its message | [Troubleshooting](https://docs.altasystem.ai/troubleshooting) |
| Read the formats themselves | [`docs/standards/`](docs/standards/README.md) and their [JSON Schemas](docs/standards/schemas/) |
| Propose a change to a format | [`rfcs/`](rfcs/README.md) |
| Copy a chart that works | [`examples/`](examples/README.md) |
| Give the docs and the tools to a coding agent | [Use with an AI agent](https://docs.altasystem.ai/start/agents) |

## Status

Alpha. The formats are versioned (`alta.chart/0.2`, `alta.runtime/0.1`, ...) and change only through the
[RFC process](rfcs/README.md).

| Works today | Not yet |
|---|---|
| The Mac app on Apple silicon (macOS 13 or later) | The cloud: coming soon |
| The `alta` command and the SDK, on npm as `@altasystem/cli` and `@altasystem/sdk` | Paid charts |
| The formats, their validators and their JSON Schemas | The UI kit on npm: `@altasystem/ui` and `@altasystem/ui-core` are used from this repository |
| The store, with a signed index that `alta` checks | |
| The read-only proofs and the repairs | |
| The OpenClaw and Hermes runtime adapters | |
| Flows, on the machine or on Inngest | |
| A Linux server, in alpha | |

What comes next, in order: [ROADMAP.md](ROADMAP.md).

## Repository

| Folder | What it holds |
|---|---|
| `docs/standards/` | the formats, one page per contract; the code is the reference |
| `core/` | the validators and types of every layer, pure TypeScript |
| `packages/` | [`@altasystem/sdk`](packages/sdk), [`@altasystem/ui-core`](packages/ui-core), [`@altasystem/ui`](packages/ui) |
| `tools/` | [`@altasystem/cli`](tools/cli), the `alta` command, and the author MCP server (`alta mcp --author`) |
| `runtimes/` | the runtime adapters and their conformance charts |
| `examples/` | charts and files to copy; a docs page or a test uses each one |
| `rfcs/` | how a format changes, and every RFC |
| `engine/`, `server/` | the Alta OS engine and its local server |
| `modules/`, `agents/` | Alta's own module charts and core agents |
| `desktop/` | the Mac app: Setup, Home, Sessions, Charts, Flows, Apps, System |
| `apps/` | the apps built into Alta OS ([`alta.app/0.1`](docs/standards/alta-app-0.1.md)) |
| `registry/` | the template of a charts repository |
| `docs-site/` | the documentation at [docs.altasystem.ai](https://docs.altasystem.ai) |

A layer imports only from the layers below it; [`tests/layers.test.ts`](tests/layers.test.ts) enforces it.

Working on the repository needs Node 22.18 or later (the published `alta` command needs Node 20 or later).

```sh
npm ci
npm run app -- --demo        # the Mac app on demo data; it reads nothing of this Mac
npm run check:changed        # the short loop: the checks of CI, on the files you touched
npm run build && npm run lint && npx vitest run && npm run check:content && npm run docs:build
npx playwright test --trace off
```

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) takes you from a clone to a merged pull request, with the checks to run and the
CLA ([CLA.md](CLA.md)). Report a vulnerability privately: [SECURITY.md](SECURITY.md). See also
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [GOVERNANCE.md](GOVERNANCE.md) and [SUPPORT.md](SUPPORT.md).

## Licence

Two licences, by folder ([LICENSE](LICENSE) has the map):

- **Apache-2.0**: the standard, `core/`, the SDK, the CLI, the UI kit and the runtime conformance charts.
- **FSL-1.1-ALv2**: the engine, its modules and agents, the server, the apps and the desktop app. The source is
  available and free for any use except a competing commercial product or service, and each version becomes
  Apache-2.0 two years after its release ([why](docs/oss/LICENSING.md)).

Names and logos: [TRADEMARKS.md](TRADEMARKS.md).

Copyright Cervantes Technology (Alta System). The hosted service that runs Alta OS for its users is not part of this
repository.
