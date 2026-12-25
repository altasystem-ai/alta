---
title: Install a plugin
type: guide
description: "Install an Agent Plugin, its skills and its MCP servers, from a folder or a Git address, for the agent of your choice, or put it in a chart."
---

# Install a plugin

An [Agent Plugin](https://agent-plugins.org) is a folder that gives an agent skills and MCP servers, in an open format that several programs read. By the end of this page, you can install one for the main agent or another, and put one in a chart of yours.

```sh [Terminal]
alta install ./people
```

`alta install` sees the `plugin.json` of the folder, puts a chart made for the plugin with the local charts, and prints the plan of that chart. Nothing is given to an agent yet.

> **Alpha.** Alta reads Agent Plugins 1.0.0 and 1.1.0. How it installs them can still change.

<Prereqs time="5 minutes">

- The `alta` command: [install the CLI](/start/install).
- Alta OS running on the machine: `alta install` goes through its server ([Install a chart on a Mac](/start/first-install)).
- A plugin: a folder with a `plugin.json` at its root, on the machine or in a Git repository.

</Prereqs>

<Steps>

<Step title="Read the plan" id="plan">

Give a folder, or the `https` address of a Git repository:

```sh [Terminal]
alta install https://git.example.org/someone/people
```

The address is an example. A plugin that comes from a Git address is kept at one commit, with the digest of its files.

Read the risk and the network first: they say which programs run on the machine, at which version, and which addresses the agent reaches.

</Step>

<Step title="Choose the agent" id="agent">

The main agent gets the plugin. To give it to another agent of the machine, name that agent:

```sh [Terminal]
alta install ./people --agent support--triage
```

This is the agent `triage` of the space `support`; in the space `default`, its name is `triage` alone. With a name that is not on the machine, the command lists those that are.

That agent keeps its texts, its model and what its chart denies. It gains the skills, and the tools of the plugin's servers.

</Step>

<Step title="Install it" id="install">

Run the same command with `--yes`:

```sh [Terminal]
alta install ./people --yes
```

The skills are given to the agent, each MCP server is connected to the runtime and its tools are allowed to that agent. The main agent, which no chart limits, reaches the servers too. Each part is then proven, as for [any chart](/charts/concepts/proofs).

</Step>

</Steps>

## What is taken {#taken}

| In the plugin | What Alta does |
|---|---|
| `plugin.json` | reads its name, version, description, author and licence |
| `skills/<name>/SKILL.md` | gives the skill to the agent, with the files beside it |
| `mcp.json` | connects its servers: `stdio`, `streamable-http`, `sse` |
| `assets/icon.png` | reads its icon |
| `hooks.json` | ignores it: hooks are not run |
| `.claude-plugin`, `.codex-plugin`, `agents/`, `commands/` and the like | ignores them: each is for one other program |

A mistake leaves out its own part only: a skill with no description is left out, and the other skills are installed. A mistake in `plugin.json` refuses the whole plugin.

A plugin made only for one program, with no `plugin.json` at its root, is another format: it is not installed.

## What is refused, and why {#refused}

Reading a plugin runs nothing. What it would run decides:

| The plugin brings | Result | Risk |
|---|---|---|
| skills of text only | installed | low |
| an MCP server at an `https` address | installed, the address is shown | medium |
| an MCP server from a package of npm or PyPI (`npx`, `uvx`) | installed, at an exact version | high |
| a program of its own | refused, unless its publisher is verified | critical |

A program of its own is, for instance, a script in a skill, a file of the plugin used as a server, a command other than `npx` or `uvx`, or a variable such as `PATH` that changes how programs are found.

The reason: a published package is kept by a registry, at a version that does not move. A script in a folder has neither, and nobody has reviewed it. The whole plugin is refused, because its other skills may need that script. The refusal names each program.

A publisher is verified when a charts repository lists it as `official` or `verified`: see [Badges](/marketplace/badges).

## Versions are fixed {#versions}

Many plugins write `npx -y some-server`, with no version: another program could run tomorrow. Alta asks npm or PyPI which version that is today, shows it, and keeps it. The server runs that version until a new one is installed. Only the name of the package is sent. When the version cannot be found, nothing is installed.

## What is asked {#asks}

Alta asks for the keys and the settings a plugin leaves open: a variable or a header written `${NAME}`, or a variable the author declares. A key goes to the runtime's secret store, never into a file of Alta. The label shown is the one the author wrote, or else the name of the variable.

## Remove it {#remove}

A plugin is installed as a chart, so it is removed as one. The id of the chart is the name in `plugin.json`, or `plugin-<name>` when a chart cannot have that name. `alta status` lists it.

```sh [Terminal]
alta uninstall people --yes
```

The agent loses the skills, and the servers are disconnected. To give the plugin to another agent, remove it, then install it again with `--agent`. A chart whose agent has a plugin is removed after that plugin. What a server wrote in its own data folder, under `~/.local/share/alta/plugins/`, stays on the disk.

## Put a plugin in a chart {#chart}

A chart gives plugins to its own agents. Copy the plugin, unchanged, into `plugins/<name>/`: it is found by being there. `chart.json` names it only to add something, such as the version of a package. A complete one is in the repository, at `examples/chart-agent/people-notes`:

<!-- example: examples/chart-agent/people-notes/chart.json#/plugins -->
```json [chart.json: plugins]
(drawn from the example)
```

`versions` gives the exact version of each package the plugin leaves open. The other fields are optional:

| Field | Says |
|---|---|
| `from` | where the plugin was taken: `git`, `commit`, `path`, and `sha256`, the digest of its files |
| `versions` | the version of each package left open: `npm:<package>` or `pypi:<project>` |
| `names` | another name here for a skill or a server: `{ "servers": { "memory": "people-memory" } }` |
| `asks` | the words to ask for a variable with, when the author did not write them |
| `when` | give the plugin only when a [question](/charts/concepts/values) has this answer: `{ "notes": true }` |

In a space, the servers of a plugin can be registered once for every chart: [Share a server](/charts/guides/spaces#share).

Each agent of the chart gets the skills and every tool of the servers. To give a plugin to some agents only, list it in their `plugins`: `"plugins": ["people"]`. To give only some tools of a server, name them in the agent's `tools` (`mcp.<server>.<tool>`): it gets those and no other. A tool in `deny` stays denied. A chart with no agent gives its plugins to the main agent.

```sh [Terminal]
alta lint people-notes
```

`alta lint` checks the plugin with the chart:

| Rule | What it found |
|---|---|
| <ErrorRef id="chart.plugin" /> | the folder is missing or is not a plugin, or no agent gets it |
| <ErrorRef id="chart.plugin-version" /> | the version of a package is left open |
| <ErrorRef id="chart.plugin-refused" /> | the plugin brings a program of its own |
| <ErrorRef id="chart.plugin-from" /> | the files are not those of the digest in `from` |
| <ErrorRef id="chart.plugin-left" /> | a part of the plugin is left out (a warning) |

## Two plugins with the same names {#names}

In a chart, two plugins may both have a skill `search` or a server `memory`. Both work: the first keeps its name, the second becomes `<plugin>-<name>`, such as `people-memory`. Nothing changes in the files of the plugins.

Installed alone, a plugin does the same: a skill or a server whose name is already taken by another chart becomes `<chart>-<name>`.

<NextSteps :items="[
  { title: 'Publish a plugin', text: 'Write one that installs here and in the other programs that read the format.', link: '/marketplace/publish-a-plugin', kind: 'guide' },
  { title: 'Install MCP servers', text: 'Write a plugin with a server, its key and its tools, in a chart.', link: '/charts/guides/mcp-servers', kind: 'guide' },
  { title: 'alta-plugin 0.1', text: 'What Alta reads of a plugin, field by field.', link: '/reference/advanced/specs/alta-plugin-0.1', kind: 'reference' },
]" />
