---
title: "alta alerts"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta alerts: the owner's alert modes: agents always write in their channels."
---


# `alta alerts`

The owner's alert modes: agents always write in their channels; the mode of now says what alerts at once, what waits for the next brief, and what is there to be read.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta alerts [--json] | mode <id> [--until <date>] | mode week | brief [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `mode\|brief` | *facultatif* | Absent: the mode of now, the next brief, and each message that left without a sound since the last one, with why. mode: choose a mode by hand. brief: receive now, in one message, what waits. |
| `id` | *facultatif* | mode: the mode's id, as `alta alerts` lists them (normal, deep-focus, holidays, offline, and those of ~/.config/alta/alerts.json); week: back to what the week says. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--until` | *string* |  | mode: when it ends, a date and time to come (2027-01-10T08:00). Absent: until another one is chosen. |
| `--json` | *flag* |  | Print what the server says (alta-alerts-0.1 §6) as JSON. |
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

<p class="alta-api-caption">The mode of now, and what waits</p>

```sh [Terminal]
alta alerts
```

<p class="alta-api-caption is-note">Parle au serveur de la machine et affiche ce qu'il répond.</p>

<p class="alta-api-caption">Deep focus, until changed</p>

```sh [Terminal]
alta alerts mode deep-focus
```

<p class="alta-api-caption is-note">Parle au serveur de la machine et affiche ce qu'il répond.</p>

<p class="alta-api-caption">Back to the week</p>

```sh [Terminal]
alta alerts mode week
```

<p class="alta-api-caption is-note">Parle au serveur de la machine et affiche ce qu'il répond.</p>

<p class="alta-api-caption">The brief now</p>

```sh [Terminal]
alta alerts brief
```

<p class="alta-api-caption is-note">Parle au serveur de la machine et affiche ce qu'il répond.</p>

</template>
</ToolTabs>

</div>
</div>
