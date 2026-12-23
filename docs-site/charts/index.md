---
title: Agent Charts
type: index
description: "An Agent Chart is one folder that says what an agent needs. The kinds of chart, what a chart declares, and the page to start with for each task."
---

# Agent Charts

An Agent Chart is one folder with a `chart.json` that says what an agent needs: a mind to think with, accounts, a schedule, a machine big enough. Alta OS reads it, installs it part by part, proves that each part works, and repairs what breaks.

A chart is data. It names actions, checks and repairs from closed lists that ship with the engine, and cannot add one. The format is an open standard, `alta.chart/0.1` (Apache-2.0), in alpha.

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
| Read `chart.json` section by section | [Anatomy of a chart](/charts/concepts/anatomy) |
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

`kind` is a closed list of nine values. `alta chart new --kind` writes a skeleton for five of them.

| `kind` | What it installs | Skeleton |
|---|---|---|
| `agent` | one agent | yes (the default) |
| `team` | several agents that work together | yes |
| `module` | a capability around the agents: skills, commands, automations | yes |
| `skill` | one skill or a few | yes |
| `content` | data for an app and nothing else: no part, nothing run on the machine | yes |
| `bundle` | several published charts in one install, each as its own instance: a whole service | no |
| `package` | a standalone tool a module uses: a command or an MCP server | no |
| `system` | a layer of Alta OS itself; Alta's own charts only | no |
| `runtime` | the runtime agents run on, and its adapter; Alta's own charts only | no |

What each kind must and must not hold: [Anatomy of a chart](/charts/concepts/anatomy#kinds). A bundle, step by step: [Bundle a whole service](/charts/guides/bundle).

## One file to read

This is the whole `chart.json` that `alta chart new` writes. It declares one need (a mind), one agent and the tools it may use, the part that creates the agent, and the proofs that the agent is there.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

[Every section, explained →](/charts/concepts/anatomy)

## What a chart declares

| Section | What it is |
|---|---|
| [Values](/charts/concepts/values) | What the owner chooses: an hour, a folder. Never a secret, never a provider. |
| [Needs](/charts/concepts/needs) | A mind, a channel, a browser: the chart names the kind, the owner binds the provider once. |
| [Sign-ins](/charts/concepts/sign-ins) | The accounts that are the chart's own, connected in the owner's browser. |
| [Parts](/charts/concepts/parts) | The changes, in order. Each names an action from a closed list and has a plan card. |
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
- **Pinned.** A community chart points at one full commit and the digest of its folder.
- **Everything it asks for is on the first step.** The accounts, what each agent may do, the online services and the computed risk level.
- **A new version that asks for more asks again.** It is never applied in the background.
- **Secrets stay on the owner's machine.** A chart names accounts, never their keys.

[How trust works →](/charts/concepts/trust)

Reference: [chart reference](/charts/reference) · [every field of chart.json](/reference/standards/chart) · [errors](/reference/errors) · [specification](/reference/advanced/specs/alta-chart-0.1) · [the `alta` commands](/reference/cli/)
