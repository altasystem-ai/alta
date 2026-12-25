---
title: "How Alta works"
type: concept
description: "From a folder on a disk to an agent on an owner's machine: what an author writes, what the engine checks, and what happens at install and after."
---

# How Alta works

You write an Agent Chart: one folder whose `chart.json` says what an agent needs. `alta lint` checks it with the engine's rules, `alta package` and `alta publish` pin it to a commit and a digest, and any machine with Alta OS installs it from that one folder. From then on, the engine proves that each part works and repairs what breaks, within what it is allowed to do.

<svg class="alta-diagram" viewBox="0 0 480 300" role="img" aria-labelledby="hw-title-en">
  <title id="hw-title-en">From the folder to the machine: a chart is checked by alta lint, its install is previewed with alta template, or it is packaged and published, and an owner installs it after reading the plan.</title>
  <defs><marker id="hw-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="20" y="8" width="440" height="60" rx="10"/>
  <text x="40" y="34">Your chart</text><text class="dim" x="40" y="54">one folder: chart.json and the agent's files</text>
  <path class="line" d="M240 68V84" marker-end="url(#hw-arrow-en)"/>
  <rect class="box" x="20" y="88" width="440" height="60" rx="10"/>
  <text x="40" y="114">alta lint</text><text class="dim" x="40" y="134">the same rules as the engine, with how to fix each problem</text>
  <path class="line" d="M125 148V168" marker-end="url(#hw-arrow-en)"/>
  <path class="line" d="M355 148V168" marker-end="url(#hw-arrow-en)"/>
  <rect class="box" x="20" y="172" width="210" height="60" rx="10"/>
  <text x="36" y="198">alta template</text><text class="dim" x="36" y="218">the install plan, read only</text>
  <rect class="box" x="250" y="172" width="210" height="60" rx="10"/>
  <text x="266" y="198">package, publish</text><text class="dim" x="266" y="218">pinned, with a digest</text>
  <path class="line" d="M355 232V248" marker-end="url(#hw-arrow-en)"/>
  <rect class="box owner" x="250" y="252" width="210" height="44" rx="10"/>
  <text x="266" y="279">An owner's machine</text>
</svg>

## The engine installs, checks and repairs

Alta OS is the engine that runs on the owner's machine. On a Mac it is one desktop app, Alta OS, with its server inside: see [Install Alta OS](/start/alta-os). Its server knows the machine: its runtimes, agents, modules and automations. A chart is data: it names executors, checks and repair kinds from closed lists that live in the engine's code. Installing a chart runs none of its files: the engine carries out the plan it printed, then checks each part and repairs what stops. What a chart brings that runs afterwards (the scripts of a flow, an MCP server it names) is on that plan. That is why a stranger's chart can be safe to read, lint and plan.

## What you write

A chart has a kind, from a closed list of nine. `alta chart new` creates five of them: `agent`, `team`, `module`, `skill` and `content`. Its `chart.json` says who its agents are, what it asks the owner (questions), what it needs (a model, a channel), what it does on its own (automations) and what to watch (checks). The engine works out the rest: the steps of the install, how each is undone and proven, and what may be fixed without asking again. See [Anatomy of a chart](/charts/concepts/anatomy).

## The author's loop

1. `alta chart new` writes a chart that already passes.
2. You edit it in any editor; the JSON Schemas that `alta schemas` writes give your editor completion.
3. `alta lint` applies the same rules as the engine, and links each problem to its fix.
4. `alta template` prints what an install would do: the runtime, the questions, the sign-ins, each part with its undo, the proofs and the repairs. It needs no server and writes nothing.
5. `alta package` writes a deterministic archive and prints its tree digest; `alta publish` checks that the folder is committed and pushed, and prints the pointer that pins the chart to that commit.

Your coding agent can do the same loop through the author MCP: it scaffolds, writes and lints inside one folder, and nothing else.

## On the owner's machine

1. `alta install <chart>` asks the machine's server for the plan and prints it. Nothing changes.
2. With `--yes`, or from the plan card of an app built on Alta OS, each part runs in order, as planned, and nothing else.
3. Each part is then proven by a read-only check. `alta status` shows each release, in sync or not, working or not.
4. When a proof fails later, the engine repairs what is safe and reports it; everything else is asked. `alta repairs` shows and changes that policy.
5. `alta uninstall` runs each part's undo, in reverse order.

## What it means for you

- Start with the [Quickstart](/start/quickstart): a first chart in 5 minutes, with the CLI alone. Then [install it on a Mac](/start/first-install).
- Read [Proofs](/charts/concepts/proofs) and [Repairs](/charts/concepts/repairs) before your first real chart.
- Keep `alta lint` green: what it accepts, the engine installs.

<NextSteps :items="[
  { title: 'Quickstart', text: 'A first chart in 5 minutes, on any machine.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'If you know Kubernetes', text: 'Nodes, probes, operators, Helm: what each one is here.', link: '/start/kubernetes', kind: 'concept' },
  { title: 'Use with an AI agent', text: 'Give your coding agent the docs and the tools.', link: '/start/agents', kind: 'guide' },
]" />
