---
title: "Check types"
type: "reference"
outline: [2,2]
---


# Check types

What a step can prove: `check.type` names one of these. A check only reads the machine, never returns a value it read, and completes the step when it passes. An app may add check types of its own to its own files; they are listed in its space.


## At a glance

| Type | Passes when | Answered by | Since |
|---|---|---|---|
| [`answer`](#answer) | the owner has answered this question (the renderer keeps the answer). | the renderer, from what it holds | 0.1 |
| [`host`](#host) | the owner's server runs in this mode (on the owner's own machine, or hosted). | the renderer when it knows, else the server | 0.3 |
| [`identity`](#identity) | the main agent has a name. | the owner's server, by reading the machine | 0.1 |
| [`module`](#module) | that module runs. | the owner's server, by reading the machine | 0.1 |
| [`automation`](#automation) | an automation matching the key exists in the runtime (and is on or off, and ran recently, when asked); unverifiable when the runtime cannot tell. | the owner's server, by reading the machine | 0.1 |
| [`config`](#config) | that setting of the runtime is set (to this value, when asked). The value is never sent back. | the owner's server, by reading the machine | 0.1 |
| [`file`](#file) | that file exists, under the owner's home folder or where the runtime keeps that agent's files. | the owner's server, by reading the machine | 0.1 |
| [`skill`](#skill) | that skill is installed on the runtime, for that agent when one is named. | the owner's server, by reading the machine | 0.1 |
| [`service`](#service) | a local service answers on that address (127.0.0.1 only), or the chart service `id` is registered and answers on its port. | the owner's server, by reading the machine | 0.1 |
| [`agent`](#agent) | that agent is in the runtime's list of agents (and, with `server`, reaches that server). | the owner's server, by reading the machine | 0.3 |
| [`mcp`](#mcp) | that MCP server is registered in the runtime and on, and saved at `url` when given. It reads the runtime's config only: it never starts the server. | the owner's server, by reading the machine | 0.3 |
| [`alta-mcp`](#alta-mcp) | the runtime holds the chart's own Alta server (its tools: events, knowledge, threads) and the owner's server holds a token for it. It reads the runtime's config and the token's record only: never the token. | the owner's server, by reading the machine | 0.3 |
| [`project`](#project) | the project's folder still exists and is the top of a git work tree. Generated first for every project instance; it never reads a file of the project. | the owner's server, by reading the machine | 0.3 |
| [`project-kit`](#project-kit) | the kit's marker is in the project's folder and names a version, and the kit's own read-only check exits 0. | the owner's server, by reading the machine | 0.3 |
| [`flow`](#flow) | that flow is among the flows of the machine, valid, and approved as its files are now. | the owner's server, by reading the machine | 0.3 |
| [`chart`](#chart) | that Agent Chart is installed on this machine (at a version in the range, when given). | the owner's server, by reading the machine | 0.3 |
| [`need`](#need) | the provider the need is bound to answers its own proof (signed in, paired, the local model there); a provider with no proof, such as the local inbox (`inbox`), always passes. | the owner's server, by reading the machine | 0.3 |
| [`runtime`](#runtime) | that runtime is installed in a version its adapter speaks to (`installed`), answers its own status (`alive`), and tells the engine what happens in it (`linked`: the engine's plugin is loaded in it). | the owner's server, by reading the machine | 0.3 |
| [`signin`](#signin) | the owner is signed in to that tool on this machine (its own status command, such as `claude auth status`, `codex login status` or `gh auth status`; with `live`, the account answers too). | the owner's server, by reading the machine | 0.2 |
| [`transcription`](#transcription) | voice notes and videos are transcribed on this machine by the runtime, and no online service would get them first. | the owner's server, by reading the machine | 0.3 |
| [`browser`](#browser) | the agent's own browser keeps a session for the site: at least one persistent cookie of the site (or a parent domain) not yet expired. It reads their expiry only, never a cookie's name or value, and says until when the session is kept; it cannot tell whether the site still accepts it. Answered by the runtime that owns the agent's browser (RFC 0038). | the owner's server, by reading the machine | 0.3 |
| [`embeddings`](#embeddings) | the memory can index with that provider: with `ollama`, its embeddings model is on this machine (`ollama list`); with `openai` or `voyage`, the memory is set to a model of that provider and its key is set (never read or returned). Not the runtime's mind: see `model`. | the owner's server, by reading the machine | 0.3 |
| [`flow-secret`](#flow-secret) | that secret is in the secrets file of the flows of its space. Its value is never read out, and the service is not asked whether it accepts it. | the owner's server, by reading the machine | 0.3 |
| [`rerank`](#rerank) | the memory's search is ranked by that provider: with `voyage-rerank`, the ranking is turned on and a Voyage AI key is set; with `memory-order`, it is turned off and nothing of a search is sent. Read only; the key is never read or returned, and the service is not called. | the owner's server, by reading the machine | 0.3 |
| [`memory`](#memory) | the memory is there and can work: its program is installed, it holds a brain, its embeddings model is set, and each of its models that runs on this machine is there. Read only; no model is called. | the owner's server, by reading the machine | 0.3 |
| [`database`](#database) | that Postgres answers and lets Alta in (Alta's own: on the loopback only), holds the database when one is named, and can create the extension when a feature is given. Read only; the password is never read or returned. | the owner's server, by reading the machine | 0.3 |
| [`alert`](#alert) | the owner's alert channel (`~/.config/alta/alert.json`, mode 600) is set and usable, names that provider when one is given, and holds no token: only a reference to where the token is kept. Read only: the file's channel, never its destination. | the owner's server, by reading the machine | 0.3 |
| [`model`](#model) | the runtime can think with that mind (with `primary`: its default model thinks with it). | the owner's server, by reading the machine | 0.2 |
| [`bin`](#bin) | the program is installed (and, for a known one, its version command answers). | the owner's server, by reading the machine | 0.3 |
| [`permission`](#permission) | the runtime's app on this Mac has that permission. | the owner's server, by reading the machine | 0.3 |
| [`channel`](#channel) | the channel has an account (`configured`), and someone was paired through Alta while no pairing request waits (`paired`); the runtime sends its automatic messages (automations, alerts) to the person paired on it (`default`); with `group`, that group of the space is found; with `agent`, that agent's route in it (its topic, or the whole group) is in place; `agent` alone, a place of the channel goes to that agent. | the owner's server, by reading the machine | 0.3 |
| [`account`](#account) | the account is connected (with that scope). | the owner's server, by reading the machine | 0.3 |
| [`backup`](#backup) | a backup younger than `maxAgeHours` exists (and its restore test passed). | the owner's server, by reading the machine | 0.3 |
| [`disk`](#disk) | the disk of the owner's home folder has at least that much room left. | the owner's server, by reading the machine | 0.3 |
| [`automations`](#automations) | `current`: each automation of the engine that nobody changed has the text of the engine's templates; `allowed`: each of the engine's agents may run every command its chart names. A failure says `outdated`: an update is due, nothing is broken. Read by the engine's `alta-bootstrap automations check`. | the owner's server, by reading the machine | 0.3 |
| [`part`](#part) | the install engine says that part is done (its marker), applied with these `inputs` when given: a part applied with another provider is to apply again. | the owner's server, by reading the machine | 0.3 |
| [`instructions`](#instructions) | every block of the engine's templates (memory, system base, task board) is in the main agent's instructions file (the runtime's main workspace AGENTS.md), as the template says; read by the engine's `alta-instructions check`. Fails on a missing block, a block that differs, an older hand-written section or broken markers; its repair is `instructions.restore`. | the owner's server, by reading the machine | 0.3 |
| [`fresh`](#fresh) | this machine has the fresh start's marker: written by `setup.fresh-start` after a previous Alta OS install was set aside, or the clean-start note the first part of the install writes on a machine that had none. Unmarked, it fails over a previous install (the fresh start comes first) and is unverifiable on a clean machine. Files only, nothing run. | the owner's server, by reading the machine | 0.3 |
| [`all`](#all) | every check of the list passes; it fails with the first that fails (named `of[<i>]`, with its reason and message). The engine builds one for the step of a chart's part: its first proof and each proof that names a need. | the owner's server, by reading the machine | 0.3 |
| [`task`](#task) | that task is ticked in the owner's task file. | the owner's server, by reading the machine | 0.2 |
| [`probe`](#probe) | that measure of the system is healthy. | the owner's server, by reading the machine | 0.2 |

## `answer` {#answer}

Passes when: the owner has answered this question (the renderer keeps the answer).

| Field | What it is | Required |
|---|---|---|
| `key` | the answer's key, `answers.<key>` | yes |

**Answered by** the renderer, from what it holds · **Since** 0.1

```json
"check": { "type": "answer", "key": "answers.brief.pick-the-time" }
```

## `host` {#host}

Passes when: the owner's server runs in this mode (on the owner's own machine, or hosted).

| Field | What it is | Required |
|---|---|---|
| `mode` | `local` or `hosted` | yes |

**Answered by** the renderer when it knows, else the server · **Since** 0.3

```json
"check": { "type": "host", "mode": "hosted" }
```

## `identity` {#identity}

Passes when: the main agent has a name.

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "identity" }
```

## `module` {#module}

Passes when: that module runs.

| Field | What it is | Required |
|---|---|---|
| `id` | a module of the system map | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "module", "id": "briefing" }
```

## `automation` {#automation}

Passes when: an automation matching the key exists in the runtime (and is on or off, and ran recently, when asked); unverifiable when the runtime cannot tell.

| Field | What it is | Required |
|---|---|---|
| `key` | the automation's key in the runtime (its declaration key, else its id), or a word of it | yes |
| `enabled` | `true` or `false` | no |
| `ranWithinHours` | it ran within this many hours | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "automation", "key": "morning-brief", "enabled": true }
```

## `config` {#config}

Passes when: that setting of the runtime is set (to this value, when asked). The value is never sent back.

| Field | What it is | Required |
|---|---|---|
| `path` | a setting of the runtime, e.g. `talk.provider` | yes |
| `equals` | the value it must have | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "config", "path": "talk.provider", "equals": "local" }
```

## `file` {#file}

Passes when: that file exists, under the owner's home folder or where the runtime keeps that agent's files.

| Field | What it is | Required |
|---|---|---|
| `path` | a path under `~/`, or a file of an agent of the chart, `agent:<id>/<path>` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "file", "path": "~/.local/share/alta/voice/voice.json" }
```

## `skill` {#skill}

Passes when: that skill is installed on the runtime, for that agent when one is named.

| Field | What it is | Required |
|---|---|---|
| `name` | a skill name | yes |
| `agent` | an agent of the chart, e.g. `writer`: the skill is read among that agent's own skills (default: the main agent's) | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "skill", "name": "weather" }
```

## `service` {#service}

Passes when: a local service answers on that address (127.0.0.1 only), or the chart service `id` is registered and answers on its port.

| Field | What it is | Required |
|---|---|---|
| `url` | an `http://127.0.0.1:<port>` address (or `id`) | no |
| `id` | a service of an installed chart (or `url`) | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.1

```json
"check": { "type": "service", "url": "http://127.0.0.1:18789/" }
```

## `agent` {#agent}

Passes when: that agent is in the runtime's list of agents (and, with `server`, reaches that server).

| Field | What it is | Required |
|---|---|---|
| `id` | an agent id, e.g. `writer` | yes |
| `server` | the runtime name of an MCP server: the agent's tools also reach a tool of it | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "agent", "id": "writer" }
```

## `mcp` {#mcp}

Passes when: that MCP server is registered in the runtime and on, and saved at `url` when given. It reads the runtime's config only: it never starts the server.

| Field | What it is | Required |
|---|---|---|
| `server` | the name the runtime knows the server by, e.g. `linear` | yes |
| `url` | the address the server must be saved at (https, or http on 127.0.0.1); a server saved at another one fails | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "mcp", "server": "linear" }
```

## `alta-mcp` {#alta-mcp}

Passes when: the runtime holds the chart's own Alta server (its tools: events, knowledge, threads) and the owner's server holds a token for it. It reads the runtime's config and the token's record only: never the token.

| Field | What it is | Required |
|---|---|---|
| `chart` | the installed chart, when the proof is not that chart's own | no |
| `space` | the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default` | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "alta-mcp" }
```

## `project` {#project}

Passes when: the project's folder still exists and is the top of a git work tree. Generated first for every project instance; it never reads a file of the project.

| Field | What it is | Required |
|---|---|---|
| `space` | the space of the project instance; set by the engine | no |
| `project` | the project of the instance; set by the engine | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "project" }
```

## `project-kit` {#project-kit}

Passes when: the kit's marker is in the project's folder and names a version, and the kit's own read-only check exits 0.

| Field | What it is | Required |
|---|---|---|
| `kit` | a kit of the engine's list, e.g. `alta-architecture` | yes |
| `space` | the space of the project instance; set by the engine | no |
| `project` | the project of the instance; set by the engine | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "project-kit", "kit": "alta-architecture" }
```

## `flow` {#flow}

Passes when: that flow is among the flows of the machine, valid, and approved as its files are now.

| Field | What it is | Required |
|---|---|---|
| `id` | a flow id, e.g. `voice-tasks` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "flow", "id": "voice-tasks" }
```

## `chart` {#chart}

Passes when: that Agent Chart is installed on this machine (at a version in the range, when given).

| Field | What it is | Required |
|---|---|---|
| `id` | a chart id | yes |
| `version` | a version range, e.g. `^1.2.0` | no |
| `space` | the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default` | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "chart", "id": "writing-desk" }
```

## `need` {#need}

Passes when: the provider the need is bound to answers its own proof (signed in, paired, the local model there); a provider with no proof, such as the local inbox (`inbox`), always passes.

| Field | What it is | Required |
|---|---|---|
| `id` | the id of a need of the chart (`mind`, `channel`) | yes |
| `chart` | the chart that declares it, when the proof is not that chart's own | no |
| `space` | the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default` | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "need", "id": "mind" }
```

## `runtime` {#runtime}

Passes when: that runtime is installed in a version its adapter speaks to (`installed`), answers its own status (`alive`), and tells the engine what happens in it (`linked`: the engine's plugin is loaded in it).

| Field | What it is | Required |
|---|---|---|
| `id` | a runtime of the registry, e.g. the id its chart names | yes |
| `state` | `installed` (default), `alive` or `linked` | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "runtime", "id": "example", "state": "alive" }
```

## `signin` {#signin}

Passes when: the owner is signed in to that tool on this machine (its own status command, such as `claude auth status`, `codex login status` or `gh auth status`; with `live`, the account answers too).

| Field | What it is | Required |
|---|---|---|
| `tool` | a sign-in tool: `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice` (or, in its place, `mind`: `claude` or `codex`) | yes |
| `live` | `true`: the account answers now, asked to its provider; absent: only what is kept on the machine is read | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.2

```json
"check": { "type": "signin", "tool": "gh" }
```

## `transcription` {#transcription}

Passes when: voice notes and videos are transcribed on this machine by the runtime, and no online service would get them first.

| Field | What it is | Required |
|---|---|---|
| `local` | `true`: the only form today | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "transcription", "local": true }
```

## `browser` {#browser}

Passes when: the agent's own browser keeps a session for the site: at least one persistent cookie of the site (or a parent domain) not yet expired. It reads their expiry only, never a cookie's name or value, and says until when the session is kept; it cannot tell whether the site still accepts it. Answered by the runtime that owns the agent's browser (RFC 0038).

| Field | What it is | Required |
|---|---|---|
| `site` | one host name, e.g. `www.instagram.com`: a site of a browser need | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "browser", "site": "www.instagram.com" }
```

## `embeddings` {#embeddings}

Passes when: the memory can index with that provider: with `ollama`, its embeddings model is on this machine (`ollama list`); with `openai` or `voyage`, the memory is set to a model of that provider and its key is set (never read or returned). Not the runtime's mind: see `model`.

| Field | What it is | Required |
|---|---|---|
| `provider` | the provider of the need `embeddings`: `ollama`, `openai` or `voyage` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "embeddings", "provider": "ollama" }
```

## `flow-secret` {#flow-secret}

Passes when: that secret is in the secrets file of the flows of its space. Its value is never read out, and the service is not asked whether it accepts it.

| Field | What it is | Required |
|---|---|---|
| `name` | the name of the secret, as the flow's service writes it: `SMTP_PASSWORD` | yes |
| `space` | the space whose flows use it (a space id); the engine sets it on the steps of an instance outside `default` | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "flow-secret", "name": "SMTP_PASSWORD" }
```

## `rerank` {#rerank}

Passes when: the memory's search is ranked by that provider: with `voyage-rerank`, the ranking is turned on and a Voyage AI key is set; with `memory-order`, it is turned off and nothing of a search is sent. Read only; the key is never read or returned, and the service is not called.

| Field | What it is | Required |
|---|---|---|
| `provider` | the provider of the need `rerank`: `voyage-rerank` (Voyage AI) or `memory-order` (the memory's own order) | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "rerank", "provider": "voyage-rerank" }
```

## `memory` {#memory}

Passes when: the memory is there and can work: its program is installed, it holds a brain, its embeddings model is set, and each of its models that runs on this machine is there. Read only; no model is called.

| Field | What it is | Required |
|---|---|---|
| `provider` | the provider it must index with, one of the need `embeddings`: `ollama`, `openai` or `voyage`; in a chart's proof, `need:<id>`; absent: any | no |
| `upkeep` | `true`: the model of its upkeep is there too | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "memory", "provider": "ollama" }
```

## `database` {#database}

Passes when: that Postgres answers and lets Alta in (Alta's own: on the loopback only), holds the database when one is named, and can create the extension when a feature is given. Read only; the password is never read or returned.

| Field | What it is | Required |
|---|---|---|
| `provider` | the provider of the need `database`: `postgres-own` (Alta's own Postgres) or `postgres-existing` (the one already on the machine) | yes |
| `feature` | what it must offer: `vector` | no |
| `name` | a database it must hold | no |
| `answers` | `true`, alone: only whether that Postgres answers, whatever it lets Alta do | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "database", "provider": "postgres-own", "feature": "vector" }
```

## `alert` {#alert}

Passes when: the owner's alert channel (`~/.config/alta/alert.json`, mode 600) is set and usable, names that provider when one is given, and holds no token: only a reference to where the token is kept. Read only: the file's channel, never its destination.

| Field | What it is | Required |
|---|---|---|
| `provider` | the provider the alert channel goes with: `telegram`; absent: any | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "alert", "provider": "telegram" }
```

## `model` {#model}

Passes when: the runtime can think with that mind (with `primary`: its default model thinks with it).

| Field | What it is | Required |
|---|---|---|
| `mind` | `claude`, `codex`, `gemini`, `antigravity` or `local`; in a chart's proof, `need:<id>`: the provider that need is bound to | yes |
| `primary` | `true`: the runtime's default model is that mind (the bind of a system chart); absent or `false`: the runtime can think with it, its default unchanged | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.2

```json
"check": { "type": "model", "mind": "claude" }
```

## `bin` {#bin}

Passes when: the program is installed (and, for a known one, its version command answers).

| Field | What it is | Required |
|---|---|---|
| `name` | a program name, e.g. `codex` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "bin", "name": "codex" }
```

## `permission` {#permission}

Passes when: the runtime's app on this Mac has that permission.

| Field | What it is | Required |
|---|---|---|
| `name` | microphone, speech, accessibility, screen, notifications, camera or location | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "permission", "name": "microphone" }
```

## `channel` {#channel}

Passes when: the channel has an account (`configured`), and someone was paired through Alta while no pairing request waits (`paired`); the runtime sends its automatic messages (automations, alerts) to the person paired on it (`default`); with `group`, that group of the space is found; with `agent`, that agent's route in it (its topic, or the whole group) is in place; `agent` alone, a place of the channel goes to that agent.

| Field | What it is | Required |
|---|---|---|
| `id` | a chat channel, e.g. `telegram` | yes |
| `state` | `configured` (default), `paired` or `default` (RFC 0041) | no |
| `group` | a channel group of a space, by its runtime name (`<space>--<talk id>`; set by the engine) | no |
| `agent` | an agent's runtime name (set by the engine): with `group`, its route in that group; alone, its own place on the channel (a topic, a group, a channel) | no |
| `live` | `true`: the channel answers now (a bot's token accepted, a WhatsApp session connected); absent: only what the runtime holds is read | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "channel", "id": "telegram" }
```

## `account` {#account}

Passes when: the account is connected (with that scope).

| Field | What it is | Required |
|---|---|---|
| `service` | `google` | yes |
| `scope` | `gmail`, `calendar`, `search_console`, `analytics` or `gmail_send` | no |
| `live` | `true`: the account answers now, asked to its provider; absent: only what is kept on the machine is read | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "account", "service": "google", "scope": "gmail" }
```

## `backup` {#backup}

Passes when: a backup younger than `maxAgeHours` exists (and its restore test passed).

| Field | What it is | Required |
|---|---|---|
| `maxAgeHours` | the newest backup is younger than this | no |
| `restoreTested` | `true`: its restore test passed | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "backup", "maxAgeHours": 26 }
```

## `disk` {#disk}

Passes when: the disk of the owner's home folder has at least that much room left.

| Field | What it is | Required |
|---|---|---|
| `minFreeGb` | how many gigabytes must be free, e.g. `5` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "disk", "minFreeGb": 5 }
```

## `automations` {#automations}

Passes when: `current`: each automation of the engine that nobody changed has the text of the engine's templates; `allowed`: each of the engine's agents may run every command its chart names. A failure says `outdated`: an update is due, nothing is broken. Read by the engine's `alta-bootstrap automations check`.

| Field | What it is | Required |
|---|---|---|
| `state` | `current` or `allowed` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "automations", "state": "current" }
```

## `part` {#part}

Passes when: the install engine says that part is done (its marker), applied with these `inputs` when given: a part applied with another provider is to apply again.

| Field | What it is | Required |
|---|---|---|
| `id` | a part of the Alta install: machine, mind, tools, memory, agents, map, modules or upkeep | yes |
| `inputs` | what the part must have been applied with: `{ "channel": "need:channel" }` in a chart (the need's provider), `model`, `channel`, `embeddings`, `rerank` or `database` | no |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "part", "id": "memory" }
```

## `instructions` {#instructions}

Passes when: every block of the engine's templates (memory, system base, task board) is in the main agent's instructions file (the runtime's main workspace AGENTS.md), as the template says; read by the engine's `alta-instructions check`. Fails on a missing block, a block that differs, an older hand-written section or broken markers; its repair is `instructions.restore`.

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "instructions" }
```

## `fresh` {#fresh}

Passes when: this machine has the fresh start's marker: written by `setup.fresh-start` after a previous Alta OS install was set aside, or the clean-start note the first part of the install writes on a machine that had none. Unmarked, it fails over a previous install (the fresh start comes first) and is unverifiable on a clean machine. Files only, nothing run.

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "fresh" }
```

## `all` {#all}

Passes when: every check of the list passes; it fails with the first that fails (named `of[<i>]`, with its reason and message). The engine builds one for the step of a chart's part: its first proof and each proof that names a need.

| Field | What it is | Required |
|---|---|---|
| `of` | 1 to 16 checks the server reads, none of them `all` | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.3

```json
"check": { "type": "all", "of": [{"type": "bin", "name": "ollama"},{"type": "model", "mind": "local"}] }
```

## `task` {#task}

Passes when: that task is ticked in the owner's task file.

Generated by the engine, not written by an author.

| Field | What it is | Required |
|---|---|---|
| `id` | a task of the owner's task file | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.2

```json
"check": { "type": "task", "id": "f-0123456789" }
```

## `probe` {#probe}

Passes when: that measure of the system is healthy.

Generated by the engine, not written by an author.

| Field | What it is | Required |
|---|---|---|
| `id` | a probe of the system | yes |

**Answered by** the owner's server, by reading the machine · **Since** 0.2

```json
"check": { "type": "probe", "id": "disk-space" }
```

## See also

- [Executors](/reference/standards/executors)
- [Errors](/reference/errors#check-type)
