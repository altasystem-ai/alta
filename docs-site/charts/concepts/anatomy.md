---
title: Anatomy of a chart
type: concept
description: "A chart is a folder: chart.json and the files it names. What each section of chart.json is for, and what each kind must and must not hold."
---

# Anatomy of a chart

A chart is a folder named after its `id`: `chart.json` and the files it names (an agent's `SOUL.md`, an automation's message, a skill's `SKILL.md`). `chart.json` is the file the engine reads first. The others are text given to an agent, the files of a flow, or data for an app. Installing a chart from the community runs none of them. What a chart brings that runs afterwards is on the plan the owner agrees to: the scripts of a flow it ships, listed file by file with their digests, and the MCP servers it names, pinned packages the runtime starts.

This is a full agent chart: a morning brief that writes to its owner on the channel the owner chose.

<!-- example: examples/chart-agent/morning-brief/chart.json -->
```json [morning-brief/chart.json]
(drawn from the example)
```

## The sections

| Section | What it says | Page |
|---|---|---|
| `schema`, `id`, `version`, `kind` | Which standard, which chart, which version (semver), which kind | [below](#kinds) |
| `title`, `summary`, `why`, `author`, `license`, `price` | What the owner reads before anything else, in English and French | [trust](/charts/concepts/trust) |
| `origin`, `source` | Who made it, and the commit and digest it is pinned to | [trust](/charts/concepts/trust) |
| `publisher`, `homepage`, `keywords`, `categories`, `icon`, `previews`, `changes` | What helps a person find the chart in a catalog; all optional | [field reference](/reference/standards/chart) |
| `locality`, `external` | How much it needs the network once installed, and the online services it talks to | [locality](/charts/concepts/locality) |
| `privacy` | Whether the chart is personal or may be shared | [share](/charts/guides/share) |
| `support`, `resources` | The systems it runs on, and the smallest machine it needs | [below](#support-and-resources) |
| `requires` | The charts it builds on, with version ranges | [dependencies](/charts/concepts/dependencies) |
| `capabilities` | What the owner's server must allow (`install`, `setup`, `ask`) | [trust](/charts/concepts/trust) |
| `needs` | A mind, a channel, a browser: named by kind, bound to a provider by the owner | [needs](/charts/concepts/needs) |
| `values`, `groups` | What the owner chooses, and the questions asked together | [values](/charts/concepts/values) |
| `signins` | The accounts that are the chart's own | [sign-ins](/charts/concepts/sign-ins) |
| `agents`, `skills`, `automations`, `events`, `flows`, `mcp`, `services`, `hooks` | What the chart adds | [how it fits together](/charts/concepts/overview) |
| `space`, `knowledge` | Where the chart is installed, and what it reads of its space | [spaces](/charts/guides/spaces), [knowledge](/charts/guides/space-knowledge) |
| `connects`, `personalize`, `output` | What a connector connects, what an agent asks the owner to fit the chart to them, what the chart makes | [connector](/charts/guides/connector), [personalise](/charts/guides/personalise), [output](/charts/guides/output) |
| `parts` | The changes, in order, each with its undo and its proof | [parts](/charts/concepts/parts) |
| `proofs` | How the machine shows it is installed, ready and still alive | [proofs](/charts/concepts/proofs) |
| `repairs` | The fixes the chart may offer when a proof fails | [repairs](/charts/concepts/repairs) |
| `package`, `runtime`, `main`, `uses`, `models` | What only some charts hold: a tool, a runtime, the main agent, another chart's services, local models | [field reference](/reference/standards/chart) |
| `extensions` | Data for an app, under the app's id; checked by the app, never run | [below](#kinds) |

## Kinds {#kinds}

`kind` is a closed list of nine values (<ErrorRef id="chart.kind" />). Each kind has sections it must hold and sections it must not.

| `kind` | What it installs | Must have | Must not have |
|---|---|---|---|
| `agent` | one agent | `agents` with exactly one entry, `proofs.ready` | |
| `team` | several agents that work together | `agents` with two entries or more, `proofs.ready` | |
| `module` | a capability around the agents: skills, commands, automations | `parts`, `proofs.ready` | |
| `package` | a standalone tool a module uses: a command or an MCP server | `package`, `proofs.installed` | `agents`, `automations` |
| `skill` | one skill or a few | `skills` | `agents`, `services` |
| `system` | a layer of Alta OS itself | origin `alta` | |
| `runtime` | the runtime agents run on, and its adapter | origin `alta`, `runtime`, a part `runtime.install`, a check `runtime` in `proofs.installed`, `ready` and `alive` | `agents`, `automations`, `skills` |
| `content` | data for one app or several, and nothing else | one extension at least | anything that acts on the machine |
| `bundle` | several published charts, each as its own instance, after one consent | `requires.charts` with 2 to 12 entries | anything of its own: agents, parts, values, needs, capabilities (<ErrorRef id="chart.bundle" />) |

A `content` chart carries everything in `extensions["<app id>"]`, which the app documents and checks. Its `parts` are `[]`, its `capabilities` are `[]`, and it has no agents, needs, sign-ins, automations or repairs (<ErrorRef id="chart.data-only" />). An app that does not read an extension leaves it out and says so.

A `bundle` carries only the list of its members, and what it asks for is what they ask for: [Bundle a whole service](/charts/guides/bundle).

## The rules of the folder

- **The folder name equals `id`.** Paths inside the chart are relative and never leave the folder (<ErrorRef id="chart.path" />).
- **JSON, no comments.** Any object may carry a `"$comment"` string, which is ignored. A key the standard does not know is refused (<ErrorRef id="chart.unknown-key" />).
- **Every text exists in English and in French** (<ErrorRef id="chart.texts" />).
- **Size limits**: `chart.json` 256 KB, a text file 256 KB, the whole chart 20 MB (<ErrorRef id="chart.size" />).

## Support and resources

`support.platforms` lists the systems the chart runs on (`macos`, `linux`, `windows`), at least one. `resources` asks for cores, memory, disk or a GPU. These are requests, not limits: the engine does not isolate processes.

The owner's machine is measured, never guessed. A chart or a choice too big for it is shown greyed, with the reason; a resource that could not be measured is never refused.

<!-- example: examples/chart-agent/morning-brief/chart.json#/resources -->
```json [chart.json: resources]
(drawn from the example)
```

<NextSteps :items="[
  { title: 'Values', text: 'What the owner chooses, and how a chart refers to it.', link: '/charts/concepts/values', kind: 'concept' },
  { title: 'Package an agent', text: 'Write these sections for one agent, from an empty folder.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'Every field of chart.json', text: 'The generated field reference.', link: '/reference/standards/chart', kind: 'reference' },
]" />
