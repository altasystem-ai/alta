---
title: If you know Kubernetes
type: concept
description: "Alta OS in Kubernetes words: what each piece corresponds to, where the comparison stops (one machine by default), and where to start."
---

# If you know Kubernetes

If you know Kubernetes, you already know the shape of Alta OS: a package describes what should run, a runtime runs it, probes say whether it works, and a command line drives it all. What runs here is an agent, on a person's own machine.

Kubernetes and Helm are projects of the Cloud Native Computing Foundation; Alta OS is not affiliated with them.

## The pieces, side by side

| If you know | In Alta OS |
|---|---|
| Kubernetes | Alta OS |
| containerd and the CRI | a [runtime](/runtimes/) (OpenClaw, Hermes) and its adapter, behind the [`alta.runtime/0.1`](/runtimes/reference) contract |
| a container image | an [Agent Plugin](/marketplace/install-a-plugin): skills and MCP servers in an open format, made once, read by several programs, and named by a chart |
| a Helm chart | an [Agent Chart](/charts/) |
| `values.yaml` | the chart's [questions](/charts/concepts/values) (asked once, at install) and its [needs](/charts/concepts/needs) (a model, a channel, a browser, bound once for every chart) |
| readiness and liveness probes | [proofs](/charts/concepts/proofs): `installed`, `ready`, `alive`, read-only checks |
| an operator that repairs | [repairs](/charts/concepts/repairs): named fixes from a closed list, tried by the guard loop when a proof fails |
| Artifact Hub | the [store](/marketplace/): the public listing of charts at `registry.altasystem.ai` (alpha), one charts repository among others, each with its index |
| `kubectl` and `helm` | the [`alta` CLI](/reference/cli/) |
| a node | a machine: the person's own computer, or a hosted machine on a Linux server (alpha) |
| a cluster | several machines for a team: **not built**. Today a release runs on one machine. |

Command by command, Helm against `alta`: [Migrate from Helm](/charts/guides/from-helm).

## Where the comparison stops

- **One machine by default.** Each person has one machine, and every release is installed on it. The runtime contract already names the machine a verb acts on (a target, `local` today), so that one release can later span several machines without changing any chart. Running on several machines is not built: today any target other than `local` is refused.
- **What you install is an agent, not a container.** It needs a model to think with, a channel to write to its owner, and sign-ins to accounts. A chart says so as needs; the owner binds each one once.
- **The owner does not write code.** They answer a few questions, in an app's page or with `alta install`, and the engine does the rest.
- **The engine repairs by itself.** Under the default policy, a repair of the class `safe` runs and is reported; every other repair is asked. The install plan lists both.

## What works today

Every format here is alpha: it works, and it can still change before its 1.0.

- **Works:** Agent Charts and their checks (`alta lint`, `alta template`, `alta package`); installing, upgrading, rolling back and uninstalling a chart on a Mac through the Alta OS app, with its read-only proofs; the runtime contract with its two adapters; the store and its commands (`alta repo`, `alta search`, `alta pull`, `alta publish`).
- **Behind a capability:** the steps that write to a machine run only on a server started with the matching capability. The Mac app starts its server with them; a server run from a checkout does not. Each step still shows its plan first.
- **Alpha:** Alta OS as a server on Linux.
- **Not there yet:** paid charts, several machines, Alta OS in the cloud.

<NextSteps :items="[
  { title: 'Quickstart', text: 'A first chart in 5 minutes, on any machine.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'Migrate from Helm', text: 'Every Helm command and its alta equivalent.', link: '/charts/guides/from-helm', kind: 'guide' },
  { title: 'Runtimes', text: 'The program that keeps agents alive, behind its adapter.', link: '/runtimes/', kind: 'concept' },
]" />
