---
title: "alta decisions"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta decisions: what waits for the owner, every space together (a person's step of a flow, a step of an install to do again, a profile block to confirm), as the machine's server wrote it; put an item aside; the budget of messages outside the apps."
---


# `alta decisions`

What waits for the owner, every space together (a person's step of a flow, a step of an install to do again, a profile block to confirm), as the machine's server wrote it; put an item aside; the budget of messages outside the apps.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta decisions [--space <id>] [--json] | later <id> <1d…7d> | notify [--per-day n] [--quiet HH:MM-HH:MM] [--interval 2h] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `later|notify` | *facultatif* | Absent: the open items, oldest first, grouped by space, then what closed in the last 7 days and the budget. later: put one item aside (its id from the list) for 1d to 7d: no reminder before. notify: the budget of messages outside the apps, or set it with its options (only [notify] of ~/.config/alta/system.toml changes). |
| `id` | *facultatif* | later: the item's id, as the list shows it (step:`<run>`:`<key>`, todo:`<instance>`:`<step>`, block:`<space>`:`<key>`). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--space` | *string* |  | Only the items of one space. |
| `--per-day` | *string* |  | notify: messages a day about decisions, 0 to 12 (0: the apps only). |
| `--quiet` | *string* |  | notify: the quiet hours, HH:MM-HH:MM in the owner's time zone: nothing leaves then. |
| `--interval` | *string* |  | notify: at least this long between two messages, 1m to 24h (30m, 2h). |
| `--json` | *flag* |  | Print the queue (alta.decisions/0.1) as JSON. |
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

<p class="alta-api-caption">What waits</p>

```sh [Terminal]
alta decisions
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">One space only</p>

```sh [Terminal]
alta decisions --space acme
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">At most two messages a day</p>

```sh [Terminal]
alta decisions notify --per-day 2
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>
