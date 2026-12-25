---
title: Needs
type: concept
description: "A chart says it needs a model, a channel or a browser instead of naming Claude, Telegram or Chrome. The owner binds each kind once."
---

# Needs

A chart says what it **needs**, a model to think with, a channel to write to its owner, a browser signed in to some sites, instead of naming Claude, Telegram or Chrome. The owner binds each kind once, when they set up their machine, and every chart they install reuses that choice.

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

This agent needs a channel that can write first. It also thinks with a model, like every agent: a chart writes that need only to say more about it. An owner whose machine thinks with a model on the machine installs the chart with no sign-in at all.

## The two needs of the format

| Need | What it is |
|---|---|
| `model` | the language model the agent thinks with |
| `channel` | a chat app where the owner and the agent write to each other |

| Field | What it says |
|---|---|
| `why` | why, in a sentence; the engine has one for each kind |
| `features` | what the provider must offer. A model: `tools`, `vision`, `long-context`, `json`. A channel: `push` (it can write first), `reply`, `files`, `voice`, `buttons` |
| `strength` | a model only: `light`, `mid`, `strong` (the default) or `strongest`. The agent is given that strength of the provider the owner picks, never a model by its name |
| `optional` | the chart works without it: an optional need asks for no connection by itself |

`{}` is broad: any provider of that kind, and the owner's own choice is reused. A second need of a kind takes a word after a dash, and an agent names the one it uses:

```json
"needs": { "model-fast": { "strength": "light" }, "channel-alerts": {} },
"agents": {
  "sorter": { "instructions": "sorter.md", "model": "model-fast" },
  "watcher": { "instructions": "watcher.md", "channel": "channel-alerts" }
}
```

An agent of a chart that needs a channel can write on it, with nothing more to say.

## The other needs, with the engine's extension

`extensions["ai.altasystem.engine"].needs` has the kinds the format does not: `browser`, `embeddings`, `rerank` (who ranks what the memory's search finds), `database`, `speech` (a voice that reads aloud) and `transcription` (voice notes turned into text).

- **A browser names its sites**: `"browser": { "sites": ["mail.google.com"] }`, the host names where the agent must be signed in, eight at most (<ErrorRef id="chart.need-sites" />). Each one is a sign-in step the owner does and an online service on the consent step ([Sign an agent in to a site](/charts/guides/browser-signin)). Its features: `downloads`, `uploads`, `headful` (a window on the owner's screen).
- **A database** may ask for the feature `vector`.

The same place adds to a need of the format, by its id:

- `accept` lists the providers allowed. `prefer` orders them when the owner must choose: it recommends. `default` decides: it names one provider bound with no question when the owner has no default of that kind.
- `model` puts it on one model, such as `"anthropic/claude-sonnet-5-5"`. It excludes `accept` and `strength`.
- `reuse: "ask"` asks each time, even when the owner has a default.
- `apart` names another need of the chart, of the same kind, and this need never goes with that one's provider: `"model-second": { "optional": true, "apart": "model" }` is a second model from another provider than the first. An optional need kept apart is bound only when the owner picks its provider (<ErrorRef id="chart.need-apart" />).

### Asked in the words of the chart

A need asks its question in the engine's words. When the question belongs to your chart ("An audio brief too?"), write it as a question and name that question in the need:

```json
"questions": {
  "audio-channel": {
    "ask": "An audio brief too?", "type": "choice", "default": "none",
    "choices": { "none": "No audio brief", "telegram": "Telegram" }
  }
},
"extensions": {
  "ai.altasystem.engine": { "needs": { "channel": { "from": "$audio-channel" } } }
}
```

Each choice is `none` or a provider of the table below. The provider picked brings its sign-ins and its online service; the others bring nothing. The answer is read as `$audio-channel`. This works for a channel, a voice, a transcription and embeddings (<ErrorRef id="chart.need-from" />).

## Naming a need

An agent names its model and its channel by their id: `"model": "model-fast"`. In the engine's extension, a need is the whole string `"need:<id>"`, and the model is called a mind:

| Where | Means |
|---|---|
| `parts[].requires`: `"need:channel"` | the step waits until the provider is connected |
| a proof `{ "type": "need", "id": "channel" }` | the provider's own check: Claude signed in, Telegram paired |
| `"when": { "need": "mind", "is": ["local"] }` | only when the model is bound to one of these providers |

A question never picks a provider. A choice "Claude or local?" is a need; lint says so (<ErrorRef id="chart.need-instead" />).

## The providers

| Provider | Kind | On the machine | Account |
|---|---|---|---|
| `claude` | model | no: what you ask goes to Claude | a paid Claude subscription |
| `codex` | model | no: what you ask goes to ChatGPT | a paid ChatGPT subscription |
| `gemini` | model | no: the prompts go to the Gemini API | a paid Gemini API key |
| `antigravity` | model | no: the prompts go to Google Antigravity | a Google account, signed in with Google's Antigravity CLI |
| `local` | model | yes; needs 16 GB of memory and 10 GB of disk | none |
| `telegram` | channel | no: messages go through Telegram | a free Telegram account |
| `whatsapp` | channel | no: messages go through WhatsApp | a WhatsApp number, linked by a QR code |
| `slack` | channel | no: messages go through Slack | a Slack workspace and an app made in it (two tokens) |
| `discord` | channel | no: messages go through Discord | a Discord server and a bot made for it (a token) |
| `inbox` | channel | yes: the local inbox, shown on the machine; none of it leaves it | none |
| `agent-chrome` | browser | yes, on a Mac: a Chrome profile of the agent's own, apart from the owner's | one per site, the owner's own |
| `vm-chromium` | browser | yes, on a hosted machine: the server's browser, signed in through a live view | one per site, the owner's own |
| `owner-chrome` | browser | yes, on a Mac: the owner's own Chrome, through an extension | one per site, the owner's own |
| `ollama` | embeddings | yes; needs 16 GB of memory and 6 GB of disk | none |
| `openai` | embeddings | no: the text to index goes to the OpenAI API | a paid OpenAI API key |
| `voyage` | embeddings | no: the text to index goes to Voyage AI | a paid Voyage AI API key |
| `memory-order` | rerank | yes: the memory keeps its own order, nothing is sent | none |
| `voyage-rerank` | rerank | no: each search and the excerpts to rank go to Voyage AI | the same Voyage AI API key |
| `postgres-own` | database | yes: a Postgres of Alta's own | none |
| `postgres-existing` | database | yes: the Postgres already on the machine; a database is added, nothing else of it is changed | its password, only when that Postgres refuses the owner's user |
| `qwen3-tts` | speech | yes: the chart `local-voice` installs it; needs 16 GB of memory and 4 GB of disk | none |
| `openai-speech` | speech | no: the text to read goes to the OpenAI API | a paid OpenAI API key |
| `elevenlabs-speech` | speech | no: the text to read goes to ElevenLabs | an ElevenLabs API key |
| `whisper` | transcription | yes: the chart `local-transcription` installs it; needs 600 MB of disk | none |
| `openai-transcription` | transcription | no: the recording goes to the OpenAI API | a paid OpenAI API key |

The engine picks the browser for the machine. `owner-chrome` reaches every site the owner is signed in to: it is only there if the owner turned it on for their machine, it is never used without a question unless it is their default, and the consent step says what it reaches every time. A browser's sites are online whichever browser runs them, so a chart with a browser need is never local.

This table is closed: a chart cannot add a provider. Each provider brings its sign-ins, its online service and its proof. Its repairs (sign in again, reconnect) are carried once for the whole machine by Alta OS: your chart repeats none of them.

## How the engine binds

For each need, the first rule that applies:

1. Only the providers that fit: the right kind, inside `accept`, with the `features`, that this machine can run, the owner's own Chrome only if they turned it on, and only local ones if the owner chose "100% local".
2. None fits: the chart is greyed with the reason, never hidden. An optional need is left out instead.
3. One fits: it is used; the owner connects it if needed.
4. The owner's own choice fits: it is used, with no question. Failing that, the chart's `default` is used the same way.
5. Another provider already connected fits: it is proposed, one question.
6. Nothing connected: the owner chooses, the recommended one first, then connects it.

Reuse is never silent. The first step of every install says it, one line per need:

<!-- example: docs-site/.generated/services/consent.en.txt -->
```text [The consent step]
(drawn from the CLI)
```

"change" picks another provider. From a terminal, `alta install <chart> --bind mind=local` does the same, and `--local-only` keeps every need on the machine.

## The runtime

The kinds `agent` and `team` also need a **runtime**, the program that keeps their agents alive. You never name it: the owner's runtime is reused like their model, and `alta template` says it in one line (`runtime: Morning Brief will run on OpenClaw (openclaw)`). Written in the engine's extension, `needs.runtime` only narrows the choice: `{ "runtime": { "accept": ["openclaw"], "prefer": ["openclaw"] } }`. What your chart asks of the runtime is computed from what it names: see [Runtimes](/runtimes/).

## Locality and risk

A need's online service is not written in your chart: it comes from the provider bound. Before anyone binds, the store lists the chart at the worst case of its providers, and says "can run 100% local" when every need has a local one. The first step of an install shows the real case, for the providers bound. A new version that adds a need, or lets it reach new providers, asks the owner again.

<NextSteps :items="[
  { title: 'Declare online services', text: 'A channel need in place of a service, step by step.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Locality and online services', text: 'The levels, the floor, and what is not checked.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Every field of chart.json', text: 'needs and its rules.', link: '/reference/standards/chart#need', kind: 'reference' },
]" />
