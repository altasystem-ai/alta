# Alta OS and Agent Charts

Alta OS is an engine that installs, proves and repairs what runs on a person's own machine: AI agents, their skills,
automations and sign-ins, on a runtime such as OpenClaw or Hermes. What it installs is described in **Agent Charts**,
an open package format: one folder with a `chart.json` that says what an agent needs, checked by the same rules
everywhere. Package an agent once and it runs anywhere: the same folder installs on a Mac or a server, on any runtime the
engine knows. Once installed, it keeps running: every part is proven by a read-only check, and what breaks is
repaired and reported. A chart is data, never code.

- Docs: [docs.altasystem.ai](https://docs.altasystem.ai)
- The Agent Charts standard: [docs/standards/alta-chart-0.1.md](docs/standards/alta-chart-0.1.md) and its
  [JSON Schemas](docs/standards/schemas/)
- Chart catalogue: [registry.altasystem.ai](https://registry.altasystem.ai) (its sources: [altasystem-ai/registry](https://github.com/altasystem-ai/registry))
- Code: [github.com/altasystem-ai/alta](https://github.com/altasystem-ai/alta)

> Status: **alpha**, early and moving fast. The formats are versioned (`alta.chart/0.1`, `alta.runtime/0.1`, ...) and
> may still change through the [RFC process](rfcs/README.md). Read [What is real today](#what-is-real-today) before
> you rely on anything.

## Quickstart: your first chart

You need Node 20 or later. The `alta` command is on npm as [`@altasystem/cli`](https://www.npmjs.com/package/@altasystem/cli).

```sh
npm install --global @altasystem/cli   # puts `alta` on your path; or run each command with `npx @altasystem/cli`

alta chart new morning-brief --kind agent   # one folder: chart.json, a README, the agent's files
alta lint morning-brief                     # the engine's rules, each problem with its fix and a link
alta template morning-brief                 # what installing it would do: parts, sign-ins, proofs, repairs
alta package morning-brief                  # a deterministic archive and its tree digest
```

None of these changes your machine. On a machine running Alta OS, `alta install morning-brief` asks the machine's
server for the plan and prints it; with `--yes` each part runs in order, as planned, and nothing else. `alta status`
then shows each release, in sync or not, working or not. The [chart quickstart](docs-site/start/quickstart.md)
walks through every step with its real output.

## The Alta OS app

One desktop app for the Mac (`desktop/`, `npm run app -- --demo` from a checkout, `npm run dist` for the DMG). It
starts the local server and shows its page: **Setup** (the install of Alta OS, step by step, each step after the
owner agrees), **System** (what runs on the machine, as installed or not, working or not) and **Flows** (the flows of
the machine and their runs). Each app for Alta OS built into it adds its own pages to the left bar, in a frame of the
same origin ([`alta.app/0.1`](docs/standards/alta-app-0.1.md)).

## The layers

| Layer | What it holds | Where |
|---|---|---|
| **The protocol** (Agent Charts) | the chart, steps and checks, choices, proofs, executors, needs, the repository index, attestation, the runtime interface | `core/charts`, `core/steps`, `core/runs`, `core/platform`, `core/runtimes`, `docs/standards/` |
| **The engine** (Alta OS) | install, prove, repair, the machine's state document (`alta.system/1`), the CLI, the server | `engine/`, `server/`, `tools/cli`, `core/system`, `core/install` |
| **Apps for Alta OS** | a manifest and a page shown in the Alta OS app ([`alta.app/0.1`](docs/standards/alta-app-0.1.md)); their own formats, routes and commands, registered in code; the engine never names them | `apps/`, and their own folders |

A file knows only its own layer and the ones below it: [`tests/layers.test.ts`](tests/layers.test.ts) lists the
folders of each layer and fails on an import that goes up. The protocol knows no app; an app registers what is its own.

## Where the specs are

[`docs/standards/`](docs/standards/README.md) holds one page per contract, with the code that implements it; the
code is the reference. The Agent Charts standard is `alta-chart-0.1` with `alta-index-0.1`, `alta-attestation-0.1`
and `alta-runtime-0.1`; [`scripts/export-agent-charts.mjs`](scripts/export-agent-charts.mjs) exports exactly those
pages, their schemas and the runtime conformance charts as a standalone copy. The engine's contracts are next to them:
the machine's document (`alta-system-1`), the run engine, routes and checks (`runs-routes-checks`), the install
script, the server, platforms and resources.

| Package | What it is |
|---|---|
| [`@altasystem/sdk`](packages/sdk) | the validators and types as a library: no disk, no network |
| [`@altasystem/ui-core`](packages/ui-core), [`@altasystem/ui`](packages/ui) | the plan card, the agreement, the run, the proof, sign-ins and secret fields, for any page served by the owner's server |
| [`@altasystem/cli`](tools/cli) | the `alta` command, and the author MCP server (`alta mcp --author`) |

## Repository layout

```
docs/standards/   the formats, one page per contract; the code is the reference
core/             the validators and types of every layer; pure TypeScript, reads no disk
engine/           the Alta OS engine (shell and Python): install steps, hooks, the system map
server/           the local server (Node, no dependency): 127.0.0.1, token, Host and Origin checks
tools/            the alta CLI and the author MCP server
packages/         @altasystem/sdk, @altasystem/ui-core, @altasystem/ui
runtimes/         the runtime adapters (OpenClaw, Hermes) and the conformance charts
modules/          Alta's own module charts (voice, Google, reMarkable, ...)
agents/           the core agents and their chart
examples/         valid examples of every format; examples/_wanted: forms the formats cannot say yet
desktop/          the Alta OS desktop app (Electron shell, and its page: Setup, System, Flows, the apps in their frames)
apps/             the apps for Alta OS built into it: each an alta-app.json and its page
docs-site/        the documentation (VitePress): the protocol and the engine; each app's space sits next to it
tests/            vitest, Playwright (tests/e2e) and the fake programs the tests run against (tests/fakes)
rfcs/             proposals to change a format
```

Apps built on the engine live in their own folders; `tests/layers.test.ts` names them.

## What is real today

- Real: the formats and their validators, `alta lint`, `alta template`, `alta package`, `alta install` printing its
  plan, the read-only proofs, the machine's state document, two runtime adapters and their conformance tests.
- Real but off by default: executors that write (install, setup, sign-in). They are tested against fake programs;
  each is turned on by a server flag (`--allow-<capability>`) and still asks before it runs.
- Where: the Alta OS app installs charts on a Mac with Apple silicon; a Linux server is a hosted machine, in alpha.
  Flows run on both, with the `alta-flow` command and Inngest.
- Not there yet: a signed public chart index and marketplace, paid charts. Designs are
  in [`docs/oss/`](docs/oss/) and [`ROADMAP.md`](ROADMAP.md).

## Checks

```sh
npm run build && npx tsc --noEmit && npx vitest run && npm run check:content && npm run docs:build
zsh engine/tests/run.sh
npx playwright test --trace off      # demo and write servers on a temporary home, with fake programs
```

`npm run docs:dev` serves the documentation locally; `npm run docs:build` then `npm run docs:preview` serves every
space as one site, as docs.altasystem.ai does.

## Contributing, security, conduct

- [CONTRIBUTING.md](CONTRIBUTING.md): how a change gets in, the "standard first" rule, the CLA ([CLA.md](CLA.md)).
- [SECURITY.md](SECURITY.md): report a vulnerability privately, never in a public issue.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [GOVERNANCE.md](GOVERNANCE.md), [SUPPORT.md](SUPPORT.md).

## Licence

Two licences, by folder ([LICENSE](LICENSE) has the map): the standard (`docs/standards/`), `core/`, the SDK, the
CLI, the UI kit and the runtime conformance charts (`runtimes/conformance/`) are under **Apache-2.0**; the engine
(Alta OS), its modules and agents, the server, the apps built on it and the desktop app are under the **Functional
Source License** (FSL-1.1-ALv2): free for any use but offering them as a competing commercial product or service, and
each version becomes Apache-2.0 two years after its release. Why: [docs/oss/LICENSING.md](docs/oss/LICENSING.md). The
names and logos are not licensed by the code licence: [TRADEMARKS.md](TRADEMARKS.md).

Copyright Cervantes Technology (Alta System). The hosted service that runs Alta OS for its users (its control plane,
billing and gateway) is not part of this repository.
