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

| Name | | Description |
|---|---|---|
| `show|search|confirm|reindex` | **required** | show: each block of the space's profile (empty, proposed, confirmed, a change proposed), its confirmed text and its proposal, then the newest documents (who wrote each, and out of date, replaced or contradicting a confirmed fact). search: the documents that hold the words, confirmed first, with an excerpt, 20 at a time (it says how many there are, and the command for the next 20). confirm: show the proposal of a block, then confirm it once yes is typed on a terminal (refused without one: only the owner confirms). reindex: rebuild the index and the word index of the space from the documents' headers; a document whose header is not valid is left out and said (exit 1). |
| `space` | **required** | The space's id (default, when the machine has one space). |
| `words…|block` | *optional* | search: the words. confirm: the block's key: its id, or <chart id>/`<id>` for a chart's own block. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--from` | *string* |  | search: the rank of the first document shown, from 0 (the next page: what the last line says). |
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

<p class="alta-api-caption">What the space knows</p>

```sh [Terminal]
alta knowledge show default
```

<p class="alta-api-caption is-note">Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p>

<p class="alta-api-caption">Search its documents</p>

```sh [Terminal]
alta knowledge search default brunch box
```

<p class="alta-api-caption is-note">Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p>

<p class="alta-api-caption">The next 20</p>

```sh [Terminal]
alta knowledge search default brunch box --from 20
```

<p class="alta-api-caption is-note">Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing.</p>

<p class="alta-api-caption">Confirm what an agent proposed</p>

```sh [Terminal]
alta knowledge confirm default offer
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

<p class="alta-api-caption">Rebuild the index</p>

```sh [Terminal]
alta knowledge reindex default
```

<p class="alta-api-caption is-note">Talks to the machine's server (ALTA_TOKEN set): it prints the plan, then each change and the proofs.</p>

</template>
</ToolTabs>

</div>
</div>
