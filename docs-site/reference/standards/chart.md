---
title: "Agent Chart"
type: reference
outline: [2, 3]
description: "The Agent Chart standard: what a chart says, what it adds to a machine, how each part is proven and undone. Every field, rule and version."
---

# Agent Chart {#top}

An Agent Chart is what a person adds to their machine, from their own folder or from a charts repository: an agent, a team, a module, a skill, content for an app, or a bundle of several charts. A chart is a folder: `chart.json` and the files it names. It says what it is and who made it, where it runs, the parts it adds (each one an executor from a closed list, run after the owner agrees, with the read-only check that proves it), how each part is undone, and how the engine sees that it is alive. A chart is data: a community chart never ships a script that runs at install. What it brings that runs afterwards (the scripts of a flow, an MCP server it names) is on the plan the owner agrees to.

| | |
|---|---|
| **Standard** | `alta.chart/0.2` (a repository's index: `alta.index/0.1`; the list a machine installs from: `alta.catalog/0.2`; the right to use a paid chart: `alta.license/0.2`) |
| **File** | `chart.json`, in a folder named after the chart's `id` |
| **Create it** | `alta chart new morning-brief --kind agent` |
| **Check it** | `alta lint morning-brief` |
| **Share it** | `alta package morning-brief` (an archive and its digest) · `alta publish morning-brief` (the `source` block, from git) |
| **JSON Schema** | [alta.chart.schema.json](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.chart.schema.json) |
| **Full specification** | [alta.chart/0.2](/reference/advanced/specs/alta-chart-0.2) |

## Minimal example

The chart `alta chart new morning-brief --kind agent` writes: one agent, the mind it needs, the part that creates it, its proofs. It passes `alta lint`.

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## Fields

### Chart {#chart}

`kind` and `package` go together: a `content` chart is data for an app, everything in its `extensions` (no part, no capability, `package` absent or `{ "type": "data" }`); an `agent`, a `team`, a `module` or a `skill` adds things to the machine through its parts; a `bundle` has no part of its own, only the published charts it installs together (`requires.charts`, 2 to 12). An `origin: "community"` chart comes from any git repository, needs its `source`, and is never `verified`.

<FieldTable schema="alta.chart" object="chart" />

### Online services {#online-services}

What the chart needs outside the machine, in two keys: [`locality`](#chart-locality), one word people filter on (`local`, `local-first` or `cloud`), and [`external.services`](#chart-external-services), the online services behind it: why the chart talks to each one, its hosts, when (`install`, `run`), whether an account is needed, and what leaves the machine. `alta lint` computes the floor from what the chart names and refuses a chart that says it is more local than that, or a network use no service covers. A content chart says neither key.

<!-- example: docs-site/.generated/services/telegram.json -->
```json [chart.json: external.services[0]]
(drawn from the example)
```

The levels, the floor and what is not checked: [Locality and online services](/charts/concepts/locality). Step by step: [Declare online services](/charts/guides/declare-services).

### Publisher {#publisher}

Who publishes the chart, as a [charts repository](/marketplace/) lists it: [`publisher.id`](#chart-publisher-id) (lower-case letters, digits and dashes), a `name` and an https `url`, never an e-mail address. The index gives each publisher a tier (`official`, `verified`, `community`), which becomes the chart's [badge](/marketplace/badges); a chart never declares its own tier. Without `publisher`, the index uses `author`. `homepage`, `keywords`, `categories` (a closed list), `icon` and `changes` help people find a chart and judge a new version; all are optional. `previews` shows what the chart makes before it is added (1 to 6 pictures or short sounds of the chart, each following a choice with `when`), and `"status": "soon"` lists a chart before it is ready: it is never installable.

<!-- example: examples/chart-agent/morning-brief/chart.json#/publisher -->
```json [chart.json: publisher]
(drawn from the example)
```

### Source {#chartsource}

<FieldTable schema="alta.chart" object="chartSource" />

### Part {#part}

<FieldTable schema="alta.chart" object="part" />

### Agent {#agent}

<FieldTable schema="alta.chart" object="agent" />

### Value {#value}

A value the owner gives when the chart is installed (a choice, a text, a number), used by the parts as `$name`.

<FieldTable schema="alta.chart" object="value" />

### Need {#need}

Something the chart needs, a mind or a channel, bound by the owner to a provider; named elsewhere as `"need:<id>"`. The kind comes from the id (`mind`, `channel`, `<kind>-<name>`); `{}` or `true` takes any provider and the owner's own choice. See [Needs](/charts/concepts/needs).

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
<summary>A community chart from a git repository, pinned to a commit</summary>

<!-- example: examples/chart-community/reading-log/chart.json -->
```json [reading-log/chart.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the engine |
|---|---|---|
| `alta.chart/0.2`, `alta.catalog/0.2`, `alta.license/0.2` | Charts as folders, provenance (`origin`, `source`), parts with their proof and undo, values, sign-ins, repairs; the catalog by chart folder and the right of use. Added since, optional: `locality`, `external`, `publisher`, `homepage`, `keywords`, `categories`, `icon`, `changes`, `previews`, `status: soon` | current |

## Guides that use it

- [Quickstart](/start/quickstart)
- [Build a business agent](/charts/guides/business-agent)
- [Bundle a whole service](/charts/guides/bundle)
- [Declare online services](/charts/guides/declare-services)
- [Publish a chart](/marketplace/publish)
