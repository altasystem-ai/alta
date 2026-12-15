---
title: "alta system"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta system: the machine's settings, through its server: which provider each kind of account goes to by default (what the agents think, speak, listen and search with); the plan of a change first, then, with --yes, the change for every agent that follows the default."
---


# `alta system`

The machine's settings, through its server: which provider each kind of account goes to by default (what the agents think, speak, listen and search with); the plan of a change first, then, with --yes, the change for every agent that follows the default.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta system bind <kind> <provider> [--yes] [--json] [--server <url>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `bind` | **requis** | bind: the machine's default provider of a kind. The plan says the agents that follow the default and change with it (each a new revision, its steps listed), those that keep their own and why, what leaves the machine through the new provider, and its sign-in when it is not connected yet. With --yes, the default is written and each of those agents changed; a failure on one is said and leaves the others changed. The server must be started with --allow-install. |
| `kind` | **requis** | The kind of account: mind, browser, embeddings, database, speech or transcription (a channel is set on the channel's own page, alta space channel). |
| `provider` | **requis** | A provider of that kind (claude, codex, gemini, local; ollama, openai, voyage; qwen3-tts, openai-speech; whisper, openai-transcription; …). |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--yes` | *flag* |  | The owner's yes to the plan. Without it, nothing changes. |
| `--json` | *flag* |  | Print the plan, or the server's answer as JSON. |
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

<p class="alta-api-caption">What thinking with Gemini by default changes, nothing changed</p>

```sh [Terminal]
alta system bind mind gemini
```

<p class="alta-api-caption is-note">Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.</p>

<p class="alta-api-caption">Change it</p>

```sh [Terminal]
alta system bind mind gemini --yes
```

<p class="alta-api-caption is-note">Parle au serveur de la machine (ALTA_TOKEN défini) : affiche le plan, puis chaque changement et les preuves.</p>

</template>
</ToolTabs>

</div>
</div>
