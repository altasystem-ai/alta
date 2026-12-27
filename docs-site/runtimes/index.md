---
title: Runtimes
type: concept
description: "A runtime keeps agents alive on the machine. A chart never names one: it says what it needs, and the adapter of the owner's runtime turns that into commands."
---

# Runtimes

A **runtime** is the program that keeps agents alive on the machine: it holds their workspaces, runs their schedules, talks on their channels and enforces their tools. By the end of this page, you know why a chart never names one, how what it asks of a runtime is computed, and what an install does when the runtime cannot do it.

An Agent Chart says what it needs (agents, automations, a channel, a browser), and the **adapter** of the runtime the owner chose turns that into the runtime's own commands. The adapters form a closed list, the registry of adapters. Today it has two, `openclaw` and `hermes`:

```sh [Terminal]
alta runtime list
```

<!-- example: docs-site/.generated/runtimes/list.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the three lines `native`, `assisted` and `none` of each adapter: OpenClaw does everything itself, Hermes Agent cannot do four things. Every other adapter plugs in the same way, with no change to any chart.

## The adapter

An adapter is code of the Alta OS repository, one folder per runtime under `runtimes/<id>/`, reviewed like every closed list and never downloaded. It holds:

- its **manifest**, `runtime.json`: what the runtime is, the versions it speaks to, where it runs, the level of each capability, the providers it can use, the repairs it carries out, and which of its own tools give each Alta tool;
- its code, `adapter.mjs`, which answers twelve **verbs** (`describe`, `detect`, `runtime.install`, `agent.render`, `locate`, `automation.set`, `check`, `send`…) and may answer twenty-four more (`observe`, `mcp.set`, the three verbs of phones, the two of accounts, the seven session verbs, the four automation verbs, the three that listen to the runtime, the two that search the public skills and `runtime.keep`), every input and output in JSON;
- its tests, and its **runtime chart** `runtime-<id>`, the chart of kind `runtime` that installs the runtime and proves it alive.

The executors and checks a chart names stay the same closed lists. Those that act on the runtime (`agent.create`, `automation.enable`, `channel.connect`, `runtime.recover`…) are sent to the adapter of the runtime the chart is bound to. The server resolves everything an adapter needs (the agent's files, its model, its tools, its skills) and sends it in the verb's input: an adapter never reads Alta's own files. The whole contract is on the [reference page](/runtimes/reference).

## Capabilities

A capability is one thing a chart may ask of a runtime, from a closed list of fifteen: `agent.persistent`, `agent.files`, `skills`, `schedule`, `channel`, `browser`, `mcp`, `multi-agent`, `permissions.tools`, `exec.allowlist`, `mind.choice`, `mind.local`, `transcription`, `phones`, `accounts`. A runtime offers each one at a **level**:

| Level | Meaning |
|---|---|
| `native` | The runtime does it itself |
| `assisted` | The adapter does it for the runtime (the consent step says "done by Alta for …") |
| `none` | It cannot |

You never declare what your chart needs of the runtime: it is **computed** from what the chart names, as the locality floor is.

| The chart names | It needs |
|---|---|
| An agent | `agent.persistent` and `permissions.tools` |
| An agent's files | `agent.files` |
| An automation | `schedule` (optional when the automation is) |
| Two agents | `multi-agent` |
| A channel need | `channel` |
| An agent that may drive a browser (`web.browse`) | `browser` |
| An exec allowlist | `exec.allowlist` |
| An MCP server | `mcp` |

The whole table is in the [reference](/runtimes/reference#capabilities). `alta lint` says which runtimes of the registry a chart runs on:

```sh [Terminal]
alta chart new my-agent
alta lint my-agent
```

<!-- example: docs-site/.generated/runtimes/lint.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the `runs on:` line. The words in parentheses after a runtime name what the chart would be installed without on that one. Here, two allowed tools: `fs.read`, which Hermes Agent only gives together with tools the chart denies, and `channel.send`, which it does not have. When no runtime can run the chart, the line says `runs on: none`, with the reason.

## Degradation

When the bound runtime lacks a capability the chart asks for, the install does not guess:

| The runtime offers it | The install |
|---|---|
| `native` | Installs it as written |
| `assisted` | Installs it; the consent step says the adapter does it |
| `none`, and every source is optional | Installs the chart **without** that part (an optional automation, an optional need); the release's state says `RuntimeDegraded` and the consent step lists what is left out |
| `none`, and a source is required | Blocks the chart: `RuntimeLacks`, with the sentence ("Needs schedules; … cannot run them.") |

Two capabilities never degrade: `permissions.tools` and `exec.allowlist`. A runtime that cannot refuse a denied tool, or hold an agent to its list of programs, is refused for that chart. A degradation never widens a permission: what cannot be enforced is left out, never loosened.

`alta chart plan` prints the install plan on one runtime:

```sh [Terminal]
alta chart plan my-agent --runtime openclaw
```

<!-- example: docs-site/.generated/runtimes/plan.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the `runtime:` block at the top: the runtime the chart would run on, the capabilities it `requires`, and the `result` (`ok`, `degraded` or `blocked`).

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
- `requires.runtime`, in the engine's extension, gives the versions it works with: `{ "openclaw": ">=2026.11.0" }`.
- `automations.<id>.optional: true`, in the same extension, lets the chart install without that automation on a runtime that cannot run schedules.
- An agent's `tools` and `deny` name **Alta tools** (`fs.read`, `shell.run`, `web.browse`…), the same words on every runtime. Each adapter turns them into its own tools. A tool the runtime can only give together with a denied one is left out, never widened.
- A block named after one runtime, `x-<id>`, holds what only that runtime can do (today an automation started from a trigger file, for Alta's own charts). Every other adapter ignores it, so an object that only works through it must be optional.

<NextSteps :items="[
  { title: 'Adapter reference', text: 'The manifest, the verbs, the Alta tools, the routing.', link: '/runtimes/reference', kind: 'reference' },
  { title: 'Write an adapter', text: 'alta runtime new, then alta runtime test.', link: '/runtimes/write-an-adapter', kind: 'guide' },
  { title: 'Needs', text: 'The model and the channel, bound once and reused.', link: '/charts/concepts/needs', kind: 'concept' },
]" />
