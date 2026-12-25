---
title: Needs
type: concept
description: "A chart says it needs a mind, a channel or a browser instead of naming Claude, Telegram or Chrome. The owner binds each kind once."
---

# Needs

A chart says what it **needs**, a mind to think with, a channel to write to its owner, a browser signed in to some sites, instead of naming Claude, Telegram or Chrome. The owner binds each kind once, when they set up their machine, and every chart they install reuses that choice. The agent never names its provider: it thinks with `"need:mind"`, and the engine binds it.

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

## Before and after

The same morning brief, written with its providers by hand:

```json [before]
"values": { "mind": { "kind": "choice", "choices": [{ "id": "claude", … }, { "id": "local", … }] } },
"signins": { "claude": { "use": "signin.cli", … }, "telegram": { … }, "telegram-pairing": { … } },
"external": { "services": [{ "id": "claude", … }, { "id": "telegram", … }] },
"agents": [{ "model": { "from": "$mind" }, "channel": { "kind": "telegram" }, … }],
"parts": [{ "id": "agent", "requires": ["signin:claude", "signin:telegram"], … }]
```

With needs:

```json [after]
"needs": { "mind": {}, "channel": { "features": ["push"] } },
"agents": [{ "model": "need:mind", "channel": "need:channel", … }],
"parts": [{ "id": "agent", "requires": ["need:mind", "need:channel"], … }]
```

The chart is shorter, and an owner whose machine thinks with a model on the machine installs it with no sign-in at all.

## Writing a need

- **The kind comes from the name.** `mind`, `channel`, `browser`, `embeddings`, `rerank` (who ranks what the memory's search finds), `database`, `speech` (a voice that reads aloud) and `transcription` (voice notes turned into text) are their own kind; `mind-deep` or `channel-alerts` take the kind of their first word. Write `"kind"` only for a name of your own: `"notify": { "kind": "channel" }`.
- **`{}` (or `true`) is broad**: any provider of that kind, and the owner's own choice is reused.
- **Constrained**: `accept` lists the providers allowed, `features` what the provider must offer. A mind: `tools`, `vision`, `long-context`, `json`. A channel: `push` (it can write first), `reply`, `files`, `voice`, `buttons`. A browser: `downloads`, `uploads`, `headful` (a window on the owner's screen). A database: `vector`.
- **A browser names its sites**: `"browser": { "sites": ["mail.google.com"] }`, the host names where the agent must be signed in, eight at most (<ErrorRef id="chart.need-sites" />). Each one is a sign-in step the owner does and an online service on the consent step ([Sign an agent in to a site](/charts/guides/browser-signin)).
- **Pinned**: `model` puts a mind on one model, such as `"anthropic/claude-sonnet-5-5"`. It excludes `accept`.
- **A tier**: `tier` says how strong a model an agent needs, never which one: `light`, `mid`, `strong` (the default) or `strongest`. The agent is given that tier of the provider the owner picks (for `strong`, the model the machine is already set on when it is that provider's); a team gives each agent its own mind need (`"mind-reviewer": { "tier": "strong" }`, `"mind-developer": { "tier": "mid" }`). Never with `model` (<ErrorRef id="chart.need-tier" />).
- `why` is optional: the engine has a sentence for each kind. `optional: true` when the chart works without it: an optional need asks for no connection by itself. `reuse: "ask"` asks each time, even when the owner has a default.
- **Two providers that must differ**: `apart` names another need of the chart, of the same kind, and this need never goes with that one's provider: `"mind-second": { "optional": true, "apart": "mind" }` is a second mind from another provider than the first. An optional need kept apart is bound only when the owner picks its provider (<ErrorRef id="chart.need-apart" />).
- **`prefer` recommends, `default` decides.** `prefer` orders the providers when the owner must choose. `default` names one provider that is bound with no question when the owner has no default of that kind.

Leave the defaults out: no `"reuse": "owner"`, no `"optional": false`. Lint warns about them (<ErrorRef id="chart.need-default" />).

### Asked in the words of the chart

A need asks its question in the engine's words. When the question belongs to your chart ("An audio brief too?"), write it as a choice value and name that value in the need:

```json
"values": { "audio-channel": { "kind": "choice", "label": { "en": "An audio brief too?", "fr": "Un brief audio aussi ?" }, "default": "none",
  "choices": [ { "id": "none", "label": { "en": "No audio brief", "fr": "Pas de brief audio" } },
               { "id": "telegram", "label": { "en": "Telegram", "fr": "Telegram" } } ] } },
"needs": { "channel": { "from": "$audio-channel" } }
```

Each choice is `none` or a provider of the table below. The provider picked brings its sign-ins and its online service; the others bring nothing. The answer is a value: read it as `$audio-channel`. This works for a channel, a voice, a transcription and embeddings (<ErrorRef id="chart.need-from" />).

## Where a need is named

Always the whole string `"need:<id>"`:

| Where | Means |
|---|---|
| `agents[].model` | the agent thinks with that mind |
| `agents[].channel`, `permissions.channels` | the agent writes on that channel |
| `parts[].requires` | the part waits until the provider is connected |
| a proof `{ "type": "need", "id": "channel" }` | the provider's own check: Claude signed in, Telegram paired |
| `"when": { "need": "mind", "is": ["local"] }` | only when that need is bound to one of these providers |

A value never picks a provider. A choice "Claude or local?" is a need; lint says so (<ErrorRef id="chart.need-instead" />).

## The providers

| Provider | Kind | On the machine | Account |
|---|---|---|---|
| `claude` | mind | no: what you ask goes to Claude | a paid Claude subscription |
| `codex` | mind | no: what you ask goes to ChatGPT | a paid ChatGPT subscription |
| `gemini` | mind | no: the prompts go to the Gemini API | a paid Gemini API key |
| `antigravity` | mind | no: the prompts go to Google Antigravity | a Google account, signed in with Google's Antigravity CLI |
| `local` | mind | yes; needs 16 GB of memory and 10 GB of disk | none |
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
2. None fits: the chart is greyed with the reason ("Asks for a mind with vision; none can."), never hidden. An optional need is left out instead.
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

The kinds `agent` and `team` also need a **runtime**, the program that keeps their agents alive. You never name it: the owner's runtime is reused like their mind, and `alta template` says it in one line (`runtime: Morning Brief will run on OpenClaw (openclaw)`). Written, `needs.runtime` only narrows the choice: `{ "runtime": { "accept": ["openclaw"], "prefer": ["openclaw"] } }`. What your chart asks of the runtime is computed from what it names: see [Runtimes](/runtimes/).

## Locality and risk

A need's online service is not written in your chart: it comes from the provider bound. Before anyone binds, the store lists the chart at the worst case of its providers, and says "can run 100% local" when every need has a local one. The first step of an install shows the real case, for the providers bound. A new version that adds a need, or lets it reach new providers, asks the owner again.

<NextSteps :items="[
  { title: 'Declare online services', text: 'A channel need in place of a service, step by step.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Locality and online services', text: 'The levels, the floor, and what is not checked.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Every field of chart.json', text: 'needs and its rules.', link: '/reference/standards/chart#need', kind: 'reference' },
]" />
