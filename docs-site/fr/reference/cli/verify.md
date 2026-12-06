---
title: "alta verify"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta verify: recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level; exit 1 if not verified."
---


# `alta verify`

Recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level; exit 1 if not verified.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta verify <chart folder | archive | index.json> [--attestation <file>] [--key <public key file> | --repo <name>] [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `path` | **requis** | A chart folder, an archive of alta package, or an index.json (then its index.json.sig is checked). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--attestation` | *string* | *Défaut: `<id>-<version>.publish.intoto.json next to it, or here`* | The attestation file (a DSSE envelope). |
| `--key` | *string* |  | A file holding the Ed25519 public key to trust (32 bytes in base64, or a PEM "PUBLIC KEY"). |
| `--repo` | *string* |  | Trust the keys a repository added here gives: its publishers' keys (a revoked key is refused) and the key given to alta repo add. |
| `--json` | *flag* |  | Print the result (alta.verify/1) as JSON. |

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

<p class="alta-api-caption">Check a chart against its publisher's key</p>

```sh [Terminal]
alta verify reading-log --key quiet-lab.pub
```

<p class="alta-api-caption is-note">Contacte l'adresse du dépôt (les seules commandes qui utilisent le réseau) : affiche ce qu'elle a récupéré et vérifié.</p>

<p class="alta-api-caption">Against the keys of a repository added here</p>

```sh [Terminal]
alta verify reading-log-0.2.0.alta.tar --repo community
```

<p class="alta-api-caption is-note">Contacte l'adresse du dépôt (les seules commandes qui utilisent le réseau) : affiche ce qu'elle a récupéré et vérifié.</p>

</template>
</ToolTabs>

</div>
</div>
