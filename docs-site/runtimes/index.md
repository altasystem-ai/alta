---
title: Runtimes
type: concept
description: "The runtime is the program that keeps agents alive on the machine. A chart never names it: it says what it needs, and the adapter of the owner's runtime turns that into the runtime's own commands."
---

# Runtimes

A **runtime** is the program that keeps agents alive on the machine: it holds their workspaces, runs their schedules, talks on their channels and enforces their tools. An Agent Chart never names one. It says what it needs (agents, automations, a channel, a browser), and the **adapter** of the runtime the owner chose turns that into the runtime's own commands. Today the registry has two adapters, `openclaw` and `hermes`. Every other adapter plugs in the same way, with no change to any chart.

```sh [Terminal]
alta runtime list
```

<!-- example: docs-site/.generated/runtimes/list.txt -->
```text [Output]
(drawn from the CLI)
```

## The adapter

An adapter is code of the Alta OS repository, one folder per runtime under `runtimes/<id>/`, reviewed like every closed list and never downloaded. It holds:

- its **manifest**, `runtime.json`: what the runtime is, the versions it speaks to, where it runs, the level of each capability, the providers it can use, the repairs it carries out, and which of its own tools give each Alta tool;
- its code, `adapter.mjs`, which answers twelve **verbs** (`describe`, `detect`, `runtime.install`, `agent.render`, `locate`, `automation.set`, `check`, `send`…), and a thirteenth it may leave out, `observe`,, every input and output in JSON;
- its tests, and its **runtime chart** `runtime-<id>`, the chart of kind `runtime` that installs the runtime and proves it alive.

The executors and checks a chart names stay the same closed lists. Those that act on the runtime (`agent.create`, `automation.enable`, `channel.connect`, `runtime.recover`…) are sent to the adapter of the runtime the chart is bound to. The server resolves everything an adapter needs (the agent's files, its model, its tools, its skills) and sends it in the verb's input: an adapter never reads Alta's own files. The whole contract is on the [reference page](/runtimes/reference).

## Capabilities

A capability is one thing a chart may ask of a runtime, from a closed list of twelve: `agent.persistent`, `agent.files`, `skills`, `schedule`, `channel`, `browser`, `mcp`, `multi-agent`, `permissions.tools`, `exec.allowlist`, `mind.choice`, `mind.local`. A runtime offers each one at a **level**:

| Level | Meaning |
|---|---|
| `native` | the runtime does it itself |
| `assisted` | the adapter does it for the runtime (the consent step says "done by Alta for …") |
| `none` | it cannot |

You never declare what your chart needs of the runtime: it is **computed** from what the chart names, as the locality floor is. An agent needs `agent.persistent` and `permissions.tools`; its files, `agent.files`; an automation, `schedule` (optional when the automation is); two agents, `multi-agent`; a channel need, `channel`; an agent that may drive a browser (`web.browse`), `browser`; an exec allowlist, `exec.allowlist`. `alta chart plan` prints the list:

```sh [Terminal]
alta chart new my-agent
alta lint my-agent
```

<!-- example: docs-site/.generated/runtimes/lint.txt -->
```text [Output]
(drawn from the CLI)
```

`alta lint` says, for each chart, the runtimes of the registry it runs on ("runs on: none", with the reason, when none can).

## Degradation

When the bound runtime lacks a capability the chart asks for, the install does not guess:

| The runtime offers it | The install |
|---|---|
| `native` | installs it as written |
| `assisted` | installs it; the consent step says the adapter does it |
| `none`, and every source is optional | installs the chart **without** that part (an optional automation, an optional need); the release's state says `RuntimeDegraded` and the consent step lists what is left out |
| `none`, and a source is required | blocks the chart: `RuntimeLacks`, with the sentence ("Needs schedules; … cannot run them.") |

Two capabilities never degrade: `permissions.tools` and `exec.allowlist`. A runtime that cannot refuse a denied tool, or hold an agent to its list of programs, is refused for that chart. A degradation never widens a permission: what cannot be enforced is left out, never loosened.

```sh [Terminal]
alta chart plan my-agent --runtime openclaw
```

<!-- example: docs-site/.generated/runtimes/plan.txt -->
```text [Output]
(drawn from the CLI)
```

## How the runtime is chosen {#how-the-runtime-is-chosen}

There is **one runtime per machine**, reused like the owner's mind. For each chart, the first rule that applies:

1. **Candidates**: the runtimes of the registry the chart accepts (`needs.runtime.accept`, all of them when it says nothing), that run on this machine, in the version range of `requires.runtime`, and that degradation does not block.
2. **None**: the chart is blocked, `RuntimeLacks` (a runtime exists but lacks a capability) or `RuntimeMissing`.
3. **The machine's runtime**, the one already installed, is a candidate: it is bound, no question asked. If it is not a candidate, the chart is blocked with its reason: a chart never brings a second runtime.
4. **Otherwise** the first by the chart's `needs.runtime.prefer`, then by the registry's order; its runtime chart is installed first.

The consent step says the result in one line: "Morning brief will run on OpenClaw". Changing runtime is never a repair or an upgrade: it is a new install of each chart, with its consent step.

## What a chart writes

Nothing, most of the time. When it must:

- `needs.runtime` narrows the choice: `{ "accept": ["openclaw"], "prefer": ["openclaw"], "why": {…} }`.
- `requires.runtime` gives the versions it works with: `{ "openclaw": ">=2026.11.0" }`.
- `automations[].optional: true` lets the chart install without that automation on a runtime that cannot run schedules.
- An agent's `permissions.tools` names **Alta tools** (`fs.read`, `shell.run`, `web.browse`…), the same words on every runtime. Each adapter turns them into its own tools. A tool the runtime can only give together with a denied one is left out, never widened.
- A block named after one runtime, `x-<id>`, holds what only that runtime can do (today an automation started from a trigger file, for Alta's own charts). Every other adapter ignores it, so an object that only works through it must be optional.

<NextSteps :items="[
  { title: 'The alta.runtime/0.1 reference', text: 'The manifest, the twelve verbs, the Alta tools, the routing.', link: '/runtimes/reference', kind: 'reference' },
  { title: 'Write your adapter', text: 'alta runtime new, then alta runtime test.', link: '/runtimes/write-an-adapter', kind: 'guide' },
  { title: 'Needs', text: 'The mind and the channel, bound once and reused.', link: '/charts/concepts/needs', kind: 'concept' },
]" />
