---
title: "alta knowledge"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta knowledge: what a space knows, through the machine's server: the blocks of its profile and their states, its documents, a search by words, the owner's confirmation of a proposed block."
---


# `alta knowledge`

What a space knows, through the machine's server: the blocks of its profile and their states, its documents, a search by words, the owner's confirmation of a proposed block.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta knowledge show <space> | search <space> <words…> [--from <n>] | confirm <space> <block> | reindex <space> [--json] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `show|search|confirm|reindex` | **requis** | show: each block of the space's profile (empty, proposed, confirmed, a change proposed), its confirmed text and its proposal, then the newest documents (who wrote each, and out of date, replaced or contradicting a confirmed fact). search: the documents that hold the words, confirmed first, with an excerpt, 20 at a time (it says how many there are, and the command for the next 20). confirm: show the proposal of a block, then confirm it once yes is typed on a terminal (refused without one: only the owner confirms). reindex: rebuild the index and the word index of the space from the documents' headers; a document whose header is not valid is left out and said (exit 1). |
| `space` | **requis** | The space's id (default, when the machine has one space). |
| `words…|block` | *facultatif* | search: the words. confirm: the block's key: its id, or <chart id>/`<id>` for a chart's own block. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--from` | *string* |  | search: the rank of the first document shown, from 0 (the next page: what the last line says). |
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

<p class="alta-api-caption">What the space knows</p>

```sh [Terminal]
alta knowledge show default
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">Search its documents</p>

```sh [Terminal]
alta knowledge search default brunch box
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">The next 20</p>

```sh [Terminal]
alta knowledge search default brunch box --from 20
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">Confirm what an agent proposed</p>

```sh [Terminal]
alta knowledge confirm default offer
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

<p class="alta-api-caption">Rebuild the index</p>

```sh [Terminal]
alta knowledge reindex default
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>
