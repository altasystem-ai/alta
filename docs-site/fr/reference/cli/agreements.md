---
title: "alta agreements"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta agreements: standing agreements: the owner's yes, given once, to one review of one flow of one instance, at most so many times per window and until a date; never past a payment, a sign-in or a new destination of data."
---


# `alta agreements`

Standing agreements: the owner's yes, given once, to one review of one flow of one instance, at most so many times per window and until a date; never past a payment, a sign-in or a new destination of data.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta agreements list | give <space>/<chart> <flow> <step> --uses n --per 1d|7d|30d --until <date> | revoke <id> | pause | resume [--json] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `list|give|revoke|pause|resume` | **requis** | list: each agreement, its space, its limits, how many times it answered in its window, when it ends, and whether the flow changed since (void). give: answer yes from now on to one review the flow's author marked agreeable (the server checks the flow as it is now). revoke: take one back. pause and resume: stop them all at once, or let them answer again. |
| `space/chart` | *facultatif* | give: the instance, `<space>`/`<chart>` (machine/`<chart>` for the machine scope). |
| `flow` | *facultatif* | give: the flow's id. |
| `step` | *facultatif* | give: the review's step id. |
| `id` | *facultatif* | revoke: the agreement's id (alta agreements list). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--uses` | *string* |  | give: how many answers at most in a window, 1 to 20. |
| `--per` | *string* |  | give: the window, 1d, 7d or 30d. |
| `--until` | *string* |  | give: the end, a date (YYYY-MM-DD) or an ISO time, 90 days ahead at most. |
| `--json` | *flag* |  | Print the answer as JSON. |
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

<p class="alta-api-caption">The agreements of this machine</p>

```sh [Terminal]
alta agreements list
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Let the review of drafts go, three times a week, until the end of January</p>

```sh [Terminal]
alta agreements give acme/social-posts weekly-posts review-drafts --uses 3 --per 7d --until 2027-01-31
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Stop them all</p>

```sh [Terminal]
alta agreements pause
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>
