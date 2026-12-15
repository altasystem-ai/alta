---
title: "alta flow"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta flow: the flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person, take a failed run up again, cancel it."
---


# `alta flow`

The flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person, take a failed run up again, cancel it.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta flow list | show <flow> | start <flow> [name=value…] [--title <words>] [--engine local|inngest] | runs [<flow>] | status <run> [--watch] | answer <run> <step[@item]> yes | no "<comment>" | --text "<text>" | --files <path>… | --pick <id,id> ["<comment>"] | retry <run> | cancel <run> | approve <flow> [--yes] [--space <id>] [--json] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `list|show|start|runs|status|answer|retry|cancel|approve` | **required** | list: the flows of this machine (key, space, version, steps, runs, problems or files to approve), its engines, then every step that waits for a person. show: one flow: its inputs (name, kind, required, choices), its steps (who does each: agent, script or person; each, after), its problems, warnings and files to approve. start: start a run with its inputs; a file input is a local path, sent to the server first (read as it is sent, whatever its size). runs: the runs, newest first. status: one run step by step (○ waiting, ✱ running, ? asking, ✓ done, – skipped, ✗ failed), with what a waiting step asks, of whom, and the exact command that answers it. answer: answer a step that waits for a person: a review (yes, or no with what to change), a text, files, or the items kept among those proposed (--pick). Who answered is set by the server: the command line. retry: a failed run goes on from the step that failed; what was done stays done. cancel: stop a run. approve: the files of a flow and their sha256 as the server reads them now; with --yes, approve these exact files (a flow a chart ships is approved when the chart is installed: this is for a flow whose files changed since). |
| `flow|run` | *optional* | show, start, approve: a flow's key as alta flow list shows it (its id, or `<space>`--`<id>` for the flow of a space other than default; or its id with --space); runs: one flow only. status, answer, retry, cancel: a run id (alta flow runs). |
| `name=value…` | *optional* | start: the inputs. choices and files take a,b. file and files take local paths. answer: the step (step@item for a step run per item), then yes, or no "`<comment>`" (what to change), or the paths after --files. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--title` | *string* |  | start: a few words that name the run. |
| `--engine` | *string* |  | start: local (inside the machine's server) or inngest. Absent: the engine the server marks as default (Inngest where its module is installed and answers, else local). |
| `--watch` | *flag* |  | status: print the run again each time it changes, until it ends (exit 0 done, 1 failed or cancelled) or waits for a person (exit 0). |
| `--text` | *string* |  | answer: the text a step asks for. |
| `--files` | *flag* |  | answer: the files a step asks for: the local paths that follow, each sent to the server first. |
| `--pick` | *string* |  | answer: a step that asks to choose among items: the ids kept, a,b (none: an empty string). A comment may follow, in quotes. |
| `--yes` | *flag* |  | approve: approve the files shown. Without it, nothing changes. |
| `--space` | *string* |  | show, start, runs, approve: the space of the flow given by its id (alta space list): the same flow as its key `<space>`--`<id>`. default, or absent: the flow of the machine. |
| `--json` | *flag* |  | Print the server's document as JSON. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |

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

<p class="alta-api-caption">The flows of this machine, and what waits for a person</p>

```sh [Terminal]
alta flow list
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

<p class="alta-api-caption">One flow: its inputs and its steps</p>

```sh [Terminal]
alta flow show translate-review
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

<p class="alta-api-caption">Start a run: the file is sent to the server first</p>

```sh [Terminal]
alta flow start translate-review source=./notes.md languages=en,nl --title "Release notes"
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

<p class="alta-api-caption">Follow it until it ends or asks a person</p>

```sh [Terminal]
alta flow status 20261212-k3f9q2 --watch
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

<p class="alta-api-caption">Approve one language</p>

```sh [Terminal]
alta flow answer 20261212-k3f9q2 approve@en yes
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

<p class="alta-api-caption">Send the other back with a comment</p>

```sh [Terminal]
alta flow answer 20261212-k3f9q2 approve@nl no "keep the product names in English"
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

<p class="alta-api-caption">A flow of a space: by its key, or by its id and its space</p>

```sh [Terminal]
alta flow start atelier--weekly-report --title "Week 51"
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

</template>
<template #json>

<p class="alta-api-caption">The runs, for a script</p>

```sh [Terminal]
alta flow runs --json
```

<p class="alta-api-caption is-note">Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.</p>

</template>
</ToolTabs>

</div>
</div>

## See also

- [Ship flows and triggers](/charts/guides/ship-flows)
