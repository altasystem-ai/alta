---
title: "Agent Chart"
type: reference
outline: [2, 3]
description: "The Agent Chart standard: who the agent is, what it needs, what it asks and what it does on its own. Every field, every extension, every rule."
---

# Agent Chart {#top}

An Agent Chart is what a person adds to their machine: an agent, a team, a module, a skill, content for an app, or a bundle of several charts. It is a folder: `chart.json` and the files it names. `chart.json` has a short core, the same for every engine, and `extensions`, for what only one engine, a store or an app reads. The engine works out the rest: the steps of the install, their order, how each one is undone and proven. A chart is data: installing it runs none of its files. What it brings that runs afterwards (the scripts of a flow, an MCP server of a plugin) is on the plan the owner agrees to.

| | |
|---|---|
| **Standard** | `alta.chart/0.2` (a repository's index: `alta.index/0.1`; the list a machine installs from: `alta.catalog/0.2`; the right to use a paid chart: `alta.license/0.2`) |
| **File** | `chart.json`, in a folder named after the chart's `name` |
| **Create it** | `alta chart new morning-brief --kind agent` |
| **Check it** | `alta lint morning-brief` |
| **Share it** | `alta package morning-brief` (an archive and its digest) · `alta publish morning-brief` (the pointer to its commit, from git) |
| **JSON Schema** | [alta.chart.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.chart.schema.json) |
| **Full specification** | [alta.chart/0.2](/reference/advanced/specs/alta-chart-0.2) · [its extensions](/reference/advanced/specs/alta-chart-extensions-0.2) |

## Minimal example

The chart `alta chart new morning-brief --kind agent` writes: one agent, its instructions, one tool. It passes `alta lint`.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## The core {#core}

### Chart {#chart}

Only `schema`, `name`, `version`, `description`, `author` and `license` are asked of every chart. One agent is written `agent`; several, `agents`, each under its id. An unknown field is refused: what is not in this table goes in an extension.

<FieldTable schema="alta.chart" object="chart" />

### Agent {#core-agent}

Who the agent is and what it may use. `instructions` names one file, or several that are joined in order. See [Anatomy of a chart](/charts/concepts/anatomy).

<FieldTable schema="alta.chart" object="core-agent" />

### Plugin {#core-plugin}

A plugin of the folder `plugins/<name>/` is found by being there. An entry here only adds to it, such as the version of a package. See [Put a plugin in a chart](/marketplace/install-a-plugin#chart).

<FieldTable schema="alta.chart" object="core-plugin" />

### Need {#core-need}

What the owner binds to a provider: a `model` or a `channel`. The kind comes from the id (`model`, `channel`, `model-<name>`). See [Needs](/charts/concepts/needs).

<FieldTable schema="alta.chart" object="core-need" />

### Question {#core-question}

What the chart asks at install, used as `$name`. Never a secret. See [Questions](/charts/concepts/values).

<FieldTable schema="alta.chart" object="core-question" />

### Automation {#core-automation}

When the agent works on its own, and what it is told then. See [Run on a schedule](/charts/guides/automations).

<FieldTable schema="alta.chart" object="core-automation" />

### Check {#core-check}

What to watch after the install, read only. See [Proofs](/charts/concepts/proofs).

<FieldTable schema="alta.chart" object="core-check" />

## The engine's extension {#engine}

What only Alta OS does goes in `extensions["ai.altasystem.engine"]`, with its name in `requires` when the chart cannot work without it. Its words are the engine's: a model is a need `mind`, a step is a part. What the core already says (an agent's name, its instructions, its tools) is not written again here: `agents.<id>`, `automations.<id>` and `values.<question>` only add to it. Every field: [the extensions](/reference/advanced/specs/alta-chart-extensions-0.2).

### Online services {#online-services}

The engine reads the services of the model, the channel and the MCP servers by itself, and works out how local the chart is (`local`, `local-first`, `cloud`). `external.services` names the ones only the author knows: why the chart talks to each, its hosts, when (`install`, `run`), whether an account is needed, and what leaves the machine. A chart may promise a level in `locality`; `alta lint` refuses a promise the chart does not keep.

<!-- example: docs-site/.generated/services/external.json -->
```json [chart.json: extensions → ai.altasystem.engine]
(drawn from the example)
```

The levels, the floor and what is not checked: [Locality and online services](/charts/concepts/locality). Step by step: [Declare online services](/charts/guides/declare-services).

### Part {#part}

A step the engine cannot work out, with its executor, its undo and its proof. The usual ones are never written: creating an agent, turning an automation on, registering a server.

<FieldTable schema="alta.chart" object="part" />

### Agent {#agent}

<FieldTable schema="alta.chart" object="agent" />

### Value {#value}

What `values.<question>` may add to a question: where its answer comes from, an icon per choice, a condition.

<FieldTable schema="alta.chart" object="value" />

### Need {#need}

The needs the core has no word for (a browser, a database, embeddings…), and what may be added to a model or a channel; named elsewhere as `"need:<id>"`. See [Needs](/charts/concepts/needs).

<FieldTable schema="alta.chart" object="need" />

### Resources {#resources}

What the chart needs of the machine (CPU, memory, disk, GPU, architecture), written like Kubernetes requests. The owner's machine is measured, never guessed, and compared with it. See [resources](/reference/advanced/specs/resources).

<FieldTable schema="alta.chart" object="resources" />

### Sign-in {#signin}

A sign-in the chart needs, done through a connection executor; never a secret in the chart.

<FieldTable schema="alta.chart" object="signin" />

### Automation {#automation}

What wakes an agent of the chart: a schedule and a message from a file of the chart.

<FieldTable schema="alta.chart" object="automation" />

### Event {#chartevent}

Something the chart's agents and programs say happened: a name and the facts it carries. See [Emit events](/charts/guides/emit-events).

<FieldTable schema="alta.chart" object="chartEvent" />

### Thread peer {#threadpeer}

An agent of the same space that an agent's `threads` names, in one of three forms. See [Agents that talk to each other](/charts/guides/agent-threads).

<FieldTable schema="alta.chart" object="threadPeer" />

### Thread task {#threadtask}

A piece of work an agent takes in a thread from the agents it answers.

<FieldTable schema="alta.chart" object="threadTask" />

### Service {#service}

A long-running program of the chart, and how the engine sees it run.

<FieldTable schema="alta.chart" object="service" />

### Hook {#hook}

A point where another chart or the owner can add to this one.

<FieldTable schema="alta.chart" object="hook" />

### Alive proof {#alive}

A cheap check, repeated, that says the chart still works.

<FieldTable schema="alta.chart" object="alive" />

### Repair {#repair}

A fix from a closed list that the engine may offer when an alive proof fails.

<FieldTable schema="alta.chart" object="repair" />

### Check {#check}

A read-only check of the closed list, used by proofs.

<FieldTable schema="alta.chart" object="check" />

### Condition {#when}

When a part, a sign-in or a value applies, from the owner's answers.

<FieldTable schema="alta.chart" object="when" />

### Text {#text2}

A text in English and French.

<FieldTable schema="alta.chart" object="text2" />

## The store's extension {#store}

What a library shows goes in `extensions["ai.altasystem.store"]`: `why`, `icon`, `categories` (a closed list), `previews`, `changes`, `price`, `privacy`, and `"status": "soon"` for a chart listed before it is ready. A chart never says who publishes it, where it comes from nor that it was reviewed: a [charts repository](/marketplace/) says it, and gives its [badge](/marketplace/badges). The publisher's id is made from the author's name.

## Beside the chart {#beside}

### Catalog {#catalog}

The list of charts a machine installs from, as the engine reads it. Prices live here, never in the chart.

<FieldTable schema="alta.catalog" object="catalog" />

### License {#license}

<FieldTable schema="alta.license" object="license" />

What a content chart carries in its `extensions` is specified and checked by the app that reads it; the protocol checks only the envelope. The rules behind every field are in the [full specification](/reference/advanced/specs/alta-chart-0.2).

## Rules and errors

Each rule `alta lint` applies to charts, with its section on the [errors page](/reference/errors#standard-chart).

<StandardRules standard="chart" />

## Full example

<details class="alta-full-example">
<summary>A content chart for an app</summary>

<!-- example: examples/chart-community/reading-log/chart.json -->
```json [reading-log/chart.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the engine |
|---|---|---|
| `alta.chart/0.2` | A short core and `extensions`; the steps, their order, their undo and the usual proofs are worked out | current |
| `alta.catalog/0.2`, `alta.license/0.2` | The catalog by chart folder and the right of use | current |

## Guides that use it

- [Quickstart](/start/quickstart)
- [Build a business agent](/charts/guides/business-agent)
- [Bundle a whole service](/charts/guides/bundle)
- [Declare online services](/charts/guides/declare-services)
- [Publish a chart](/marketplace/publish)
