---
title: If you know Kubernetes
type: concept
description: "Alta OS in Kubernetes words: what each piece corresponds to, where the comparison stops (one machine by default), and where to start."
---

# If you know Kubernetes

Kubernetes and Helm are projects of the Cloud Native Computing Foundation; Alta OS is not affiliated with them.

If you know Kubernetes, you already know the shape of Alta OS: a package describes what should run, a runtime runs it, probes say whether it works, and a command line drives it all. What runs here is an agent, on a person's own machine.

## The pieces, side by side

| If you know | In Alta OS |
|---|---|
| Kubernetes | Alta OS |
| containerd and the CRI | a [runtime](/runtimes/) (OpenClaw, Hermes) and its adapter, behind the [`alta.runtime/0.1`](/runtimes/reference) contract |
| a Helm chart | an [Agent Chart](/charts/) |
| `values.yaml` | the chart's [values](/charts/concepts/values) (asked once, at install) and its [needs](/charts/concepts/needs) (a mind, a channel, a browser, bound once for every chart) |
| readiness and liveness probes | [proofs](/charts/concepts/proofs): `installed`, `ready`, `alive`, read-only checks |
| an operator that repairs | [repairs](/charts/concepts/repairs) the owner allowed in advance, tried by the guard loop |
| Artifact Hub | the [registry](/marketplace/): charts repositories with an index, Alta's own catalogue at `registry.altasystem.ai` (alpha) |
| `kubectl` and `helm` | the [`alta` CLI](/reference/cli/) |
| a node | a machine: the person's own computer, or a hosted machine on a Linux server (alpha) |
| a cluster | several machines for a team: an option planned for Alta Company, **not built**. Today a release runs on one machine. |

Command by command, Helm against `alta`: [Coming from Helm](/charts/guides/from-helm).

## Where the comparison stops

- **One machine by default.** Each person has one machine, and every release is installed on it. The runtime contract already names the machine a verb acts on (a target, `local` today), so that one release can later span several machines without changing any chart. Running on several machines is not built: today any target other than `local` is refused.
- **What you install is an agent, not a container.** It needs a mind to think with, a channel to write to its owner, and sign-ins to accounts. A chart says so as needs; the owner binds each one once.
- **The owner does not write code.** They choose values and say yes to each plan, in an app's page or with `alta install`. Nothing changes before that yes.
- **A repair runs on its own only if a person allowed it before.** Without that standing yes, a failed proof asks the owner.

## What works today

Every format here is alpha: it works, and it can still change before its 1.0.

- **Works:** Agent Charts and their checks (`alta lint`, `alta package`), `alta install` printing its plan, the read-only proofs, the runtime contract with its two adapters, and the registry commands (`alta repo`, `alta search`, `alta pull`, `alta publish`).
- **Off by default:** the steps that write to the machine. Each is turned on when the server starts, and still asks before it runs.
- **Not there yet:** the public charts repository, paid charts, several machines.

<NextSteps :items="[
  { title: 'Your first chart in 5 minutes', text: 'Create, lint, package, install.', link: '/charts/quickstart', kind: 'tutorial' },
  { title: 'Coming from Helm', text: 'Every Helm command and its alta equivalent.', link: '/charts/guides/from-helm', kind: 'guide' },
  { title: 'Runtimes', text: 'The program that keeps agents alive, behind its adapter.', link: '/runtimes/', kind: 'concept' },
]" />
