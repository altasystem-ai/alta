---
title: "alta project"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta project: the projects of a space, through its server: the folders of the owner's, under git, that the space works on; a chart installed once per project (a development team) goes into one. Add one, rename one, remove one once its charts are removed (its folder is never moved or deleted), ask its development team to do something."
---


# `alta project`

The projects of a space, through its server: the folders of the owner's, under git, that the space works on; a chart installed once per project (a development team) goes into one. Add one, rename one, remove one once its charts are removed (its folder is never moved or deleted), ask its development team to do something.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta project list --space <id> [--json] | add <id> --space <id> --title "<title>" --path <dir> | rename <id> --space <id> "<title>" | remove <id> --space <id> [--yes] | ask <id> --space <id> "<request>" | --file <path> [--tool <tool>] [--yes] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `list|add|rename|remove|ask` | **required** | list: each project of the space with its title, its folder and its charts. add: a new project (the server refuses an id the space has, a 33rd project, a folder that is not a git work tree, a link, the home folder or a hidden folder of it, one outside the home, and a folder inside or around another project's). rename: its title only; an id and a folder never change. remove: the plan (its charts to remove first); with --yes, it leaves the spaces file, refused while one of its charts is installed (InstancesLeft). Its folder stays as it is. ask: the plan card of the project's development team started on a request (the executor project.run: its coding tool runs in the project's folder as the owner, may change its code and run its commands, and spends the model of the owner's subscription), the owner's yes typed on a terminal or --yes, then the run followed to its end: the team's answer, whether it ends on a question, the git state after. The server must be started with --allow-projects; the team must be installed and generated in the project. |
| `id` | *optional* | add, rename, remove, ask: the project's id, 2 to 32 lower-case letters, digits and dashes, starting with a letter, with no -- (the reserved words of a space id are refused). |
| `title|request` | *optional* | rename: the new title, one line, 1 to 60 characters. ask: the request, 1 to 4000 characters of plain text (or --file). |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--space` | *string* |  | The space of the project (its id; alta space list). |
| `--title` | *string* |  | add: the project's title, one line, 1 to 60 characters, shown as written. |
| `--path` | *string* |  | add: the project's folder, the top of a git work tree inside the home folder (a relative path is read from the current folder). |
| `--file` | *string* |  | ask: a text file holding the request, read by the command and sent in the body of the plan. |
| `--tool` | *string* |  | ask: the coding tool of the team (claude-code, the only one verified). By default, the project's own tool list says. |
| `--yes` | *flag* |  | remove, ask: the owner's yes. Without it, nothing changes (ask asks it on a terminal). |
| `--json` | *flag* |  | Print the server's answer as JSON. |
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

<p class="alta-api-caption">The projects of a space</p>

```sh [Terminal]
alta project list --space atelier-nord
```

<p class="alta-api-caption is-note">Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p>

<p class="alta-api-caption">Add a project</p>

```sh [Terminal]
alta project add site --space atelier-nord --title "Site" --path ~/code/atelier-site
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Rename it</p>

```sh [Terminal]
alta project rename site --space atelier-nord "Site vitrine"
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">What removing it does, nothing changed</p>

```sh [Terminal]
alta project remove site --space atelier-nord
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Remove it</p>

```sh [Terminal]
alta project remove site --space atelier-nord --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Ask its development team</p>

```sh [Terminal]
alta project ask site --space atelier-nord "Add a contact page"
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">A longer request, from a file</p>

```sh [Terminal]
alta project ask site --space atelier-nord --file request.md --yes
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

</template>
</ToolTabs>

</div>
</div>
