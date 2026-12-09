---
title: Agent Charts
type: index
description: "The package format for personal agents. One folder says what an agent needs; the owner installs it step by step, and agrees to each one."
---

# Agent Charts

**Package an agent once. Anyone installs it, with a yes.**

An Agent Chart is one folder that says what your agent needs: a model, accounts, memory, a machine big enough. Alta OS turns it into steps the owner follows. Nothing is written until they agree, and every step is proven by the machine.

```sh [Terminal]
alta chart new morning-brief --kind agent
alta lint morning-brief
alta install morning-brief
```

## A package, your values, a running agent

A package plus your values gives a running system: package managers made that ordinary. Agent Charts bring it to agents that live on a person's own machine, and change two things.

| | |
|---|---|
| **No templates** | A chart is typed data. Values are referenced by name (`"$hour"`), never pasted into text. There are no loops and no conditions to debug. |
| **Nothing runs by itself** | Every change shows a plan first. The owner says yes, or it does not happen. |
| **Proof, not promises** | A step is done when a read-only check passes. "Installed", "ready" and "still alive" are three different proofs. |

## One file to read

This is a whole chart, as `alta chart new` writes it. It asks for one choice, connects one account, and creates one agent.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

[Every section, explained →](/charts/concepts/anatomy)

## What a chart declares

| Section | What it is |
|---|---|
| [Values](/charts/concepts/values) | What the owner chooses: a model, an hour, a folder. Never a secret. |
| [Sign-ins](/charts/concepts/sign-ins) | Accounts to connect, in the owner's own browser. Works on a server with no screen. |
| [Parts](/charts/concepts/parts) | The changes, in order. Each names an action from a closed list, and waits for a yes. |
| [Proofs](/charts/concepts/proofs) | Installed, ready, alive. Read only; they never return a secret. |
| [Repairs](/charts/concepts/repairs) | Fixes the owner may allow in advance, one by one. Everything else asks. |
| [Dependencies](/charts/concepts/dependencies) | The charts it builds on, and the services it owns. |

## Safe to install from a stranger

- **No code from a file.** A chart names actions from a closed list that ships with Alta OS. It cannot add one.
- **Pinned.** A community chart points at one full commit and its digest. Never a moving branch.
- **Everything it asks for is on the first screen.** Accounts, what each agent may do, what the server must allow.
- **A new version that asks for more asks again.** It is never applied in the background.
- **Secrets stay on the owner's machine.** A chart names accounts, never values.

[How trust works →](/charts/concepts/trust)

## Start here

- [Your first chart in 5 minutes](/charts/quickstart): create a chart, lint it, see its install plan.
- [Package an agent](/charts/guides/agent): end to end, with a sign-in and a schedule.
- [Coming from Helm](/charts/guides/from-helm): the same ideas, side by side.
- [How the game renders a chart](https://world.altasystem.ai/docs/concepts/from-chart-to-quests): the install, as the owner plays it.

Reference: [chart reference](/charts/reference) · [every field of chart.json](/reference/standards/chart) · [errors](/reference/errors) · [specification](/reference/advanced/specs/alta-chart-0.1) · [the `alta` commands](/reference/cli/)
