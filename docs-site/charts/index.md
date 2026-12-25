---
title: Agent Charts
type: index
description: "An Agent Chart is one folder that says what an agent needs. The kinds of chart, what a chart declares, and the page to start with for each task."
---

# Agent Charts

An Agent Chart is one folder with a `chart.json` that says what an agent needs: who it is, when it works, its tools, what to ask its owner. Alta OS reads it, installs it, proves that it works, and repairs what breaks.

A chart is data, and it is short: four fields and an agent are enough. The format is an open standard, `alta.chart/0.2` (Apache-2.0), in alpha. It sits on top of [Agent Plugins](https://agent-plugins.org), the open format for skills and tools.

```sh [Terminal]
alta chart new morning-brief --kind agent
alta lint morning-brief
alta template morning-brief
```

The first command writes the folder, the second checks it with the rules of the engine, the third prints what installing it would do. None of them changes the machine or needs Alta OS: the [Quickstart](/start/quickstart) runs them in five minutes.

## Where to start

| You want to… | Start with |
|---|---|
| Write a first chart and check it, on any machine with Node 20 | [Quickstart](/start/quickstart) |
| Install a chart on a Mac and see it work | [Install a chart on a Mac](/start/first-install) |
| See how charts, agents, skills, automations and flows fit | [How it fits together](/charts/concepts/overview) |
| Read `chart.json` field by field | [Anatomy of a chart](/charts/concepts/anatomy) |
| Package one agent, with a sign-in and a schedule | [Package an agent](/charts/guides/agent) |
| Give an agent a skill of its own | [Package a skill](/charts/guides/skill) |
| Make an agent act at a set time | [Schedule an agent](/charts/guides/automations) |
| Build a team with MCP tools, events and flows | [Deploy a team chart](/charts/tour) |
| Come from Helm | [Migrate from Helm](/charts/guides/from-helm) |
| Find a chart someone published | [Find and install a chart](/marketplace/find-and-install) |
| Publish a chart | [Publish a chart](/marketplace/publish) |
| Find out why an installed chart does not work | [Find out why a chart does not work](/charts/guides/diagnose) |
| Look up a field, a command or a lint rule | [Chart reference](/charts/reference) |
| Look up a word | [Glossary](/reference/glossary) |

## The kinds of chart

The kind is worked out from what the chart holds. `alta chart new --kind` writes a skeleton for five of them.

| Kind | What it installs | Skeleton |
|---|---|---|
| `agent` | one agent | yes (the default) |
| `team` | several agents that work together | yes |
| `module` | a capability around the agents: automations, services | yes |
| `skill` | skills and MCP tools for an agent that is already there | yes |
| `content` | data for an app and nothing else: nothing run on the machine | yes |
| `bundle` | several published charts in one install, each as its own instance: a whole service | no |
| `package` | a standalone tool a module uses: a command or an MCP server | no |
| `system`, `runtime` | a layer of Alta OS itself, and the program the agents run on; Alta's own charts only | no |

What each kind must and must not hold: [Anatomy of a chart](/charts/concepts/anatomy#kinds). A bundle, step by step: [Bundle a whole service](/charts/guides/bundle).

## One file to read

This is the whole `chart.json` that `alta chart new` writes: a name, a sentence, and one agent with its instructions. The steps that create the agent, the proof that it is there and what puts it back are worked out by the engine.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

[Every field, explained →](/charts/concepts/anatomy)

## What a chart declares

Questions and needs are part of the short format. The rest goes in the [engine's extension](/charts/concepts/anatomy#extensions), for the charts that need more.

| Section | What it is |
|---|---|
| [Questions](/charts/concepts/values) | What the owner chooses: an hour, a folder. Never a secret, never a provider. |
| [Needs](/charts/concepts/needs) | A model, a channel, a browser: the chart names the kind, the owner binds the provider once. |
| [Sign-ins](/charts/concepts/sign-ins) | The accounts that are the chart's own, connected in the owner's browser. |
| [Parts](/charts/concepts/parts) | The steps of the install. The engine works them out; a chart may add its own, from a closed list. |
| [Dependencies](/charts/concepts/dependencies) | The charts it builds on, and the services it owns. |
| [Locality](/charts/concepts/locality) | How much it needs the network once installed, and which online services. |

## How a chart stays working

| Page | What it explains |
|---|---|
| [Proofs](/charts/concepts/proofs) | Installed, ready, alive: read-only checks that never return a secret. |
| [Repairs and standing grants](/charts/concepts/repairs) | The fixes a chart may offer, which run without asking and which are asked. |
| [Conditions](/charts/concepts/conditions) | The ten states of a part, a proof and a release. |
| [Trust](/charts/concepts/trust) | What a chart may ask of a machine, and what it never can. |

## What a chart may do on a machine

- **Actions come from a closed list.** A chart names actions that ship with Alta OS and cannot add one. The only code it may carry is the scripts of a flow, which run once the owner approved them, file by file.
- **A plan before each change.** `alta install` prints the plan and installs nothing; with `--yes`, each part runs in order, then its proof is read.
- **Pinned.** The library installs a community chart at one full commit, with the digest of its folder.
- **Everything it asks for is on the first step.** The accounts, what each agent may do, the online services and the computed risk level.
- **A new version that asks for more asks again.** It is never applied in the background.
- **Secrets stay on the owner's machine.** A chart names accounts, never their keys.

[How trust works →](/charts/concepts/trust)

Reference: [chart reference](/charts/reference) · [every field of chart.json](/reference/standards/chart) · [errors](/reference/errors) · [specification](/reference/advanced/specs/alta-chart-0.2) · [the `alta` commands](/reference/cli/)
