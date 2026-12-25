---
title: Anatomy of a chart
type: concept
description: "A chart is a folder: chart.json, the instructions of its agent and its plugins. What each field of chart.json is for, and where the rest goes."
---

# Anatomy of a chart

A chart is a folder named after its `name`: `chart.json`, the instructions of its agent, and the [Agent Plugins](https://agent-plugins.org) that hold its skills and its MCP servers. `chart.json` is the file the engine reads first.

```text [hello-agent/]
chart.json
AGENTS.md
plugins/greet/plugin.json
plugins/greet/skills/greet/SKILL.md
```

<!-- example: examples/chart-agent/hello-agent/chart.json -->
```json [hello-agent/chart.json]
(drawn from the example)
```

That is a complete chart. Alta OS creates the agent, gives it the skill, runs it at nine every morning, checks that it does, and puts back what goes missing. None of it has to be written.

## The fields

Only `schema`, `name`, `version` and `description` are required, with at least one agent, one automation or one plugin.

| Field | What it says | Page |
|---|---|---|
| `schema`, `name`, `version`, `description` | Which format, which chart, which version (semver), and what it does in a sentence | |
| `displayName`, `author`, `license`, `homepage`, `repository`, `keywords` | What a person reads before anything else | |
| `agent`, or `agents` when there are several | Its instructions, and the tools it may use | [Package an agent](/charts/guides/agent) |
| `plugins` | What there is to add about a plugin: the version of a package, the key to ask for | [Give an agent MCP tools](/charts/guides/mcp-servers) |
| `needs` | A model or a channel, without naming a product | [needs](/charts/concepts/needs) |
| `questions` | What the owner chooses | [questions](/charts/concepts/values) |
| `automations` | The work done on a schedule | [Schedule an agent](/charts/guides/automations) |
| `checks` | How to tell it works, beyond what the engine checks alone | [proofs](/charts/concepts/proofs) |
| `platforms` | The only systems it works on; without it, all | |
| `requires`, `extensions` | What goes beyond these fields | [below](#extensions) |

Every field, with its rules, is on one page: [the standard](/reference/advanced/specs/alta-chart-0.2).

## A fuller one

This morning brief asks for the hour, writes on the owner's channel, and says so when it is late. Its last part is an extension: what a chart asks of Alta OS beyond the short format.

<!-- example: examples/chart-agent/morning-brief/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## Extensions {#extensions}

What the short format does not say goes in `extensions`, under the name of the program that reads it. Most charts need none.

| Extension | What it adds |
|---|---|
| `ai.altasystem.engine` | What Alta OS does beyond the format: [steps](/charts/concepts/parts), [proofs](/charts/concepts/proofs) and [repairs](/charts/concepts/repairs) of its own, [sign-ins](/charts/concepts/sign-ins), [flows and events](/charts/guides/ship-flows), other [needs](/charts/concepts/needs), [required charts](/charts/concepts/dependencies) |
| `ai.altasystem.output` | [A document the agent makes](/charts/guides/output), laid out by the engine |
| `ai.altasystem.store` | Its page in a library: categories, pictures, price, what changed |
| the id of an app | Data for that app, checked by the app and never run |

`requires` lists the extensions the chart cannot work without. A program that does not know one of them refuses the chart and says which; an extension that is not listed is left out, and the rest is installed.

## Kinds {#kinds}

The kind of a chart is worked out from what it holds: one agent makes an `agent`, two or more a `team`, plugins alone a `skill`, the rest a `module`. The others are written, in `extensions["ai.altasystem.engine"].kind` (<ErrorRef id="chart.kind" />).

| Kind | What it installs | Must have | Must not have |
|---|---|---|---|
| `agent` | one agent | one agent | |
| `team` | several agents that work together | two agents or more | |
| `skill` | skills and MCP tools, given to the main agent | a plugin | agents, services |
| `module` | a capability around the agents: automations, services | an automation or a step | |
| `package` | a standalone tool a module uses: a command or an MCP server | `package`, a proof `installed` | agents, automations |
| `content` | data for one app or several, and nothing else | the extension of an app | anything that acts on the machine (<ErrorRef id="chart.data-only" />) |
| `bundle` | several published charts, each as its own instance, after one consent | `requires.charts` with 2 to 12 entries | anything of its own (<ErrorRef id="chart.bundle" />) |
| `system`, `runtime` | a layer of Alta OS itself, and the program the agents run on; Alta's own charts only | | |

A `bundle` carries only the list of its members, and what it asks for is what they ask for: [Bundle a whole service](/charts/guides/bundle).

## The rules of the folder

- **The folder has the name of the chart.** Paths start from the chart's folder and never leave it (<ErrorRef id="chart.path" />).
- **JSON, no comments.** A field the format does not name is refused, so that a typing mistake is seen (<ErrorRef id="chart.core" />).
- **A text is a string, or one string per language**: `{ "en": "At what time?", "fr": "À quelle heure ?" }`.
- **The icon is `assets/icon.png`**, with no field for it.
- **Size limits**: `chart.json` 256 KB, a text file 256 KB, the whole chart 20 MB (<ErrorRef id="chart.size" />).

Installing a chart from the community runs none of its files. What runs afterwards is on the plan the owner reads first: the MCP servers of its plugins, at one exact version, and the scripts of a flow, listed file by file with their digests.

## Systems and resources

`platforms` lists the systems the chart works on (`macos`, `linux`, `windows`). In the engine's extension, `resources` asks for cores, memory, disk or a GPU. These are requests, not limits: the engine does not isolate processes.

The owner's machine is measured, never guessed. A chart or a choice too big for it is shown greyed, with the reason; a resource that could not be measured is never refused.

<!-- example: examples/chart-agent/morning-brief/chart.json#/extensions/ai.altasystem.engine/resources -->
```json [chart.json: extensions → ai.altasystem.engine → resources]
(drawn from the example)
```

<NextSteps :items="[
  { title: 'Questions', text: 'What the owner chooses, and how a chart uses the answer.', link: '/charts/concepts/values', kind: 'concept' },
  { title: 'Package an agent', text: 'Write these fields for one agent, from an empty folder.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'Every field of chart.json', text: 'The generated field reference.', link: '/reference/standards/chart', kind: 'reference' },
]" />
