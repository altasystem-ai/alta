---
title: "alta attest"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta attest: for publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes <id>-<version>.<type>.intoto.json."
---


# `alta attest`

For publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes `<id>`-`<version>`.`<type>`.intoto.json.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta attest <dir|archive> --key <private key file> [--type publish|review] [--audit <status>] [--tier <tier>] [--out <file>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `dir|archive` | **required** | The chart folder (it must pass alta lint) or its archive. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--key` | *string* | *Default: ALTA_SIGNING_KEY_FILE* | The file of your Ed25519 private key (PEM), readable by you only. Never the key itself. |
| `--type` | *string* | *Default: publish* | publish: you publish these files. review: you reviewed them (needs --audit and --tier). |
| `--audit` | *string* |  | review: the audit status, pass, review, warn, malicious, pending or error. |
| `--tier` | *string* |  | review: official, verified or community. |
| `--out` | *string* | *Default: `<id>-<version>.<type>.intoto.json`* | Where to write the attestation (never inside the chart folder: it would change the digest). |
| `--json` | *flag* |  | Print the result (alta.attest/1) as JSON. |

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

<p class="alta-api-caption">Sign what you publish</p>

```sh [Terminal]
alta attest my-agent --key ~/.config/alta/keys/publisher.key
```

<p class="alta-api-caption is-note">Reaches the repository's address (the only commands that use the network): it prints what it fetched and checked.</p>

</template>
</ToolTabs>

</div>
</div>
