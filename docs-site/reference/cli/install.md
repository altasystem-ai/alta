---
title: "alta install"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta install: installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs."
---


# `alta install`

Installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs. A chart folder is linted, then copied to `~/.local/share/alta/charts/local/<id>/` where the server reads it. An Agent Plugin (a folder with plugin.json, or the https address of its Git repository) is installed as a chart made for it.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta install <chart|folder|address> [--agent <name>] [--space <id>] [--project <id>] [--values <file>] [--bind <need=provider,…>] [--local-only] [--yes] [--replace-edited] [--server <url>] [--timeout <s>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `chart\|folder` | **required** | The id of a chart of the machine's repos (`alta repo search`), or an Agent Plugin (its folder, or the https address of its Git repository, with #`<folder>` when the repository holds several), or a chart folder (a path: ./my-agent, ~/charts/my-agent): it is linted like alta lint (an error stops, a warning does not), then its files (the ones alta package takes) are copied to `~/.local/share/alta/charts/local/<id>/`, replacing an earlier copy. The copy is read in place of any other chart of that id, one Alta OS carries included, until `alta chart drop <id>`. Refused for Alta OS itself, and for a module when the server runs from a checkout. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--agent` | *string* |  | For an Agent Plugin: the agent that gets it, by its name in the runtime: the id its chart gives it, with `<space>--` before it outside the space default. Absent: the main agent. |
| `--values` | *string* |  | A JSON file with the values the owner chooses. |
| `--bind` | *string* |  | The provider of each need, need=provider, comma separated (such as mind=local,channel=inbox): the owner's "change". Absent: the owner's own choice. |
| `--local-only` | *flag* |  | 100% local: only providers that keep everything on the machine. |
| `--space` | *string* |  | The space the chart is installed in (its id; alta space list). A chart installed once per machine ignores it. With two spaces or more, a chart installed per space needs it: the server refuses the install otherwise (SpaceMissing). |
| `--project` | *string* |  | The project of the space the chart is installed in (its id; alta project list --space `<id>`), for a chart installed once per project. Such a chart without it is refused (ProjectMissing). |
| `--yes` | *flag* |  | The owner's yes: run the changes planned. Without it, nothing changes. |
| `--replace-edited` | *flag* |  | Go on when files of its agents were edited since they were installed: they go to the archive, then this version's files are written. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |
| `--timeout` | *number* | *Default: 600* | Seconds to wait for each change. |

</div>

## Exit codes {#exit-codes}

<div class="alta-params is-compact">

| Name | Description |
|---|---|
| `0` | ok |
| `1` | problems found |
| `2` | bad usage |
| `3` | not in this version |

</div>

</div>
<div class="alta-api-code">

## Examples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">The plan, nothing changed</p>

```sh [Terminal]
alta install morning-brief --values values.json
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

<p class="alta-api-caption">Install it</p>

```sh [Terminal]
alta install morning-brief --values values.json --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

<p class="alta-api-caption">Install a chart from its folder</p>

```sh [Terminal]
alta install ./morning-brief --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

<p class="alta-api-caption">Install an Agent Plugin</p>

```sh [Terminal]
alta install https://git.example.org/someone/people --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

<p class="alta-api-caption">Install it in one space</p>

```sh [Terminal]
alta install social-posts --space atelier-nord --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

<p class="alta-api-caption">Install it in one project of a space</p>

```sh [Terminal]
alta install alta-architecture --space atelier-nord --project site --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server: it prints the plan and changes nothing without <code>--yes</code>; with it, the changes are run and printed.</p>

</template>
</ToolTabs>

</div>
</div>

## See also

- [alta template](/reference/cli/template)
- [alta status](/reference/cli/status)
