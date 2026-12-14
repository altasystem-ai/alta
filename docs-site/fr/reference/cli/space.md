---
title: "alta space"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta space: the spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others; list them, add one, rename one, remove one once its charts are removed (its folders go to the archive, nothing is deleted)."
---


# `alta space`

The spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others; list them, add one, rename one, remove one once its charts are removed (its folders go to the archive, nothing is deleted).

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta space list [--json] | add <id> --title "<title>" | rename <id> "<title>" | talk <id> <group> --title "<title>" --provider <id> --for lead|members|all | remove <id> [--yes] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `list|add|rename|talk|remove` | **requis** | list: each space with its title, its number of charts, its state, its lead and the roles it misses, from the machine's document. add: a new space (the server refuses an id that exists, a 17th space, a reserved id). rename: its title only; an id never changes. talk: a channel group of the space, for its lead, its members or all (the server refuses an id the space has, a 5th group, and a second group of a provider the machine's runtime keeps one group of); an instance installed from then on goes to it. remove: the plan (its charts to remove first, members then the lead, then its folders to the archive); with --yes, the space's own steps, refused while one of its charts is installed (InstancesLeft) and for default (DefaultSpace). Its standing agreements end and its open decisions close. |
| `id` | *facultatif* | add, rename, talk, remove: the space's id, 2 to 32 lower-case letters, digits and dashes, starting with a letter, with no -- (default, machine, all, any, member, spaces and charts are reserved). |
| `title|group` | *facultatif* | rename: the new title, one line, 1 to 60 characters. talk: the group's id, 1 to 32 lower-case letters, digits and dashes, starting with a letter. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--title` | *string* |  | add: the space's title; talk: the group's title. One line, 1 to 60 characters, shown as written. |
| `--provider` | *string* |  | talk: the group's channel provider (telegram, inbox, …). |
| `--for` | *string* |  | talk: who the group is for: lead, members or all. |
| `--yes` | *flag* |  | remove: the owner's yes. Without it, nothing changes. |
| `--json` | *flag* |  | Print the server's answer as JSON. |
| `--server` | *string* |  | The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument. |

</div>

## Codes de sortie {#exit-codes}

<div class="alta-params is-compact">

| Nom | Description |
|---|---|
| `0` | ok |
| `1` | problèmes trouvés |
| `2` | mauvais usage |
| `3` | pas dans cette version |

</div>

</div>
<div class="alta-api-code">

## Exemples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">The spaces here</p>

```sh [Terminal]
alta space list
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">Add a space</p>

```sh [Terminal]
alta space add atelier-nord --title "Atelier Nord"
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Rename it</p>

```sh [Terminal]
alta space rename atelier-nord "Atelier du Nord"
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Give it a group for everyone</p>

```sh [Terminal]
alta space talk atelier-nord main --title "Atelier Nord" --provider telegram --for all
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">What removing it does, nothing changed</p>

```sh [Terminal]
alta space remove atelier-nord
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Remove it</p>

```sh [Terminal]
alta space remove atelier-nord --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>
