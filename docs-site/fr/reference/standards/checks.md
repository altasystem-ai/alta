---
title: "Types de vérification"
type: "reference"
outline: [2,2]
---


# Types de vérification

Ce qu'une étape peut prouver : `check.type` nomme l'un d'eux. Une vérification ne fait que lire la machine, ne renvoie jamais une valeur lue, et termine l'étape quand elle passe. Une app peut ajouter ses propres types de vérification à ses propres fichiers ; ils sont listés dans son espace.

<p class="alta-lang-note">Les descriptions sont en anglais, comme les messages de la CLI.</p>

## En un coup d'œil

| Type | Passe quand | Répondu par | Depuis |
|---|---|---|---|
| [`answer`](#answer) | the owner has answered this question (the renderer keeps the answer). | le rendu, avec ce qu'il sait | 0.1 |
| [`host`](#host) | the owner's server runs in this mode (on the owner's own machine, or hosted). | le rendu quand il sait, sinon le serveur | 0.3 |
| [`identity`](#identity) | the main agent has a name. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`module`](#module) | that module runs. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`automation`](#automation) | an automation matching the key exists in the runtime (and is on or off, and ran recently, when asked); unverifiable when the runtime cannot tell. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`config`](#config) | that setting of the runtime is set (to this value, when asked). The value is never sent back. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`file`](#file) | that file exists, under the owner's home folder or where the runtime keeps that agent's files. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`skill`](#skill) | that skill is installed on the runtime, for that agent when one is named. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`service`](#service) | a local service answers on that address (127.0.0.1 only), or the chart service `id` is registered and answers on its port. | le serveur du propriétaire, en lisant la machine | 0.1 |
| [`agent`](#agent) | that agent is in the runtime's list of agents (and, with `server`, reaches that server). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`mcp`](#mcp) | that MCP server is registered in the runtime and on, and saved at `url` when given. It reads the runtime's config only: it never starts the server. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`alta-mcp`](#alta-mcp) | the runtime holds the chart's own Alta server (its tools: events, knowledge, threads) and the owner's server holds a token for it. It reads the runtime's config and the token's record only: never the token. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`project`](#project) | the project's folder still exists and is the top of a git work tree. Generated first for every project instance; it never reads a file of the project. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`project-kit`](#project-kit) | the kit's marker is in the project's folder and names a version, and the kit's own read-only check exits 0. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`flow`](#flow) | that flow is among the flows of the machine, valid, and approved as its files are now. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`chart`](#chart) | that Agent Chart is installed on this machine (at a version in the range, when given). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`need`](#need) | the provider the need is bound to answers its own proof (signed in, paired, the local model there); a provider with no proof, such as the local inbox (`inbox`), always passes. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`runtime`](#runtime) | that runtime is installed in a version its adapter speaks to (`installed`), answers its own status (`alive`), and tells the engine what happens in it (`linked`: the engine's plugin is loaded in it). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`signin`](#signin) | the owner is signed in to that tool on this machine (its own status command, such as `claude auth status`, `codex login status` or `gh auth status`; with `live`, the account answers too). | le serveur du propriétaire, en lisant la machine | 0.2 |
| [`transcription`](#transcription) | voice notes and videos are transcribed on this machine by the runtime, and no online service would get them first. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`browser`](#browser) | the agent's own browser keeps a session for the site: at least one persistent cookie of the site (or a parent domain) not yet expired. It reads their expiry only, never a cookie's name or value, and says until when the session is kept; it cannot tell whether the site still accepts it. Answered by the runtime that owns the agent's browser (RFC 0038). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`embeddings`](#embeddings) | the memory can index with that provider: with `ollama`, its embeddings model is on this machine (`ollama list`); with `openai` or `voyage`, the memory is set to a model of that provider and its key is set (never read or returned). Not the runtime's mind: see `model`. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`flow-secret`](#flow-secret) | that secret is in the secrets file of the flows of its space. Its value is never read out, and the service is not asked whether it accepts it. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`rerank`](#rerank) | the memory's search is ranked by that provider: with `voyage-rerank`, the ranking is turned on and a Voyage AI key is set; with `memory-order`, it is turned off and nothing of a search is sent. Read only; the key is never read or returned, and the service is not called. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`memory`](#memory) | the memory is there and can work: its program is installed, it holds a brain, its embeddings model is set, and each of its models that runs on this machine is there. Read only; no model is called. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`database`](#database) | that Postgres answers and lets Alta in (Alta's own: on the loopback only), holds the database when one is named, and can create the extension when a feature is given. Read only; the password is never read or returned. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`alert`](#alert) | the owner's alert channel (`~/.config/alta/alert.json`, mode 600) is set and usable, names that provider when one is given, and holds no token: only a reference to where the token is kept. Read only: the file's channel, never its destination. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`model`](#model) | the runtime can think with that mind (with `primary`: its default model thinks with it). | le serveur du propriétaire, en lisant la machine | 0.2 |
| [`bin`](#bin) | the program is installed (and, for a known one, its version command answers). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`permission`](#permission) | the runtime's app on this Mac has that permission. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`channel`](#channel) | the channel has an account (`configured`), and someone was paired through Alta while no pairing request waits (`paired`); the runtime sends its automatic messages (automations, alerts) to the person paired on it (`default`); with `group`, that group of the space is found; with `agent`, that agent's route in it (its topic, or the whole group) is in place; `agent` alone, a place of the channel goes to that agent. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`account`](#account) | the account is connected (with that scope). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`backup`](#backup) | a backup younger than `maxAgeHours` exists (and its restore test passed). | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`disk`](#disk) | the disk of the owner's home folder has at least that much room left. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`automations`](#automations) | `current`: each automation of the engine that nobody changed has the text of the engine's templates; `allowed`: each of the engine's agents may run every command its chart names. A failure says `outdated`: an update is due, nothing is broken. Read by the engine's `alta-bootstrap automations check`. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`part`](#part) | the install engine says that part is done (its marker), applied with these `inputs` when given: a part applied with another provider is to apply again. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`instructions`](#instructions) | every block of the engine's templates (memory, system base, task board) is in the main agent's instructions file (the runtime's main workspace AGENTS.md), as the template says; read by the engine's `alta-instructions check`. Fails on a missing block, a block that differs, an older hand-written section or broken markers; its repair is `instructions.restore`. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`fresh`](#fresh) | this machine has the fresh start's marker: written by `setup.fresh-start` after a previous Alta OS install was set aside, or the clean-start note the first part of the install writes on a machine that had none. Unmarked, it fails over a previous install (the fresh start comes first) and is unverifiable on a clean machine. Files only, nothing run. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`all`](#all) | every check of the list passes; it fails with the first that fails (named `of[<i>]`, with its reason and message). The engine builds one for the step of a chart's part: its first proof and each proof that names a need. | le serveur du propriétaire, en lisant la machine | 0.3 |
| [`task`](#task) | that task is ticked in the owner's task file. | le serveur du propriétaire, en lisant la machine | 0.2 |
| [`probe`](#probe) | that measure of the system is healthy. | le serveur du propriétaire, en lisant la machine | 0.2 |

## `answer` {#answer}

Passe quand : the owner has answered this question (the renderer keeps the answer).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `key` | the answer's key, `answers.<key>` | oui |

**Répondu par** le rendu, avec ce qu'il sait · **Depuis** 0.1

```json
"check": { "type": "answer", "key": "answers.brief.pick-the-time" }
```

## `host` {#host}

Passe quand : the owner's server runs in this mode (on the owner's own machine, or hosted).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `mode` | `local` or `hosted` | oui |

**Répondu par** le rendu quand il sait, sinon le serveur · **Depuis** 0.3

```json
"check": { "type": "host", "mode": "hosted" }
```

## `identity` {#identity}

Passe quand : the main agent has a name.

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "identity" }
```

## `module` {#module}

Passe quand : that module runs.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a module of the system map | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "module", "id": "briefing" }
```

## `automation` {#automation}

Passe quand : an automation matching the key exists in the runtime (and is on or off, and ran recently, when asked); unverifiable when the runtime cannot tell.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `key` | the automation's key in the runtime (its declaration key, else its id), or a word of it | oui |
| `enabled` | `true` or `false` | non |
| `ranWithinHours` | it ran within this many hours | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "automation", "key": "morning-brief", "enabled": true }
```

## `config` {#config}

Passe quand : that setting of the runtime is set (to this value, when asked). The value is never sent back.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `path` | a setting of the runtime, e.g. `talk.provider` | oui |
| `equals` | the value it must have | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "config", "path": "talk.provider", "equals": "local" }
```

## `file` {#file}

Passe quand : that file exists, under the owner's home folder or where the runtime keeps that agent's files.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `path` | a path under `~/`, or a file of an agent of the chart, `agent:<id>/<path>` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "file", "path": "~/.local/share/alta/voice/voice.json" }
```

## `skill` {#skill}

Passe quand : that skill is installed on the runtime, for that agent when one is named.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `name` | a skill name | oui |
| `agent` | an agent of the chart, e.g. `writer`: the skill is read among that agent's own skills (default: the main agent's) | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "skill", "name": "weather" }
```

## `service` {#service}

Passe quand : a local service answers on that address (127.0.0.1 only), or the chart service `id` is registered and answers on its port.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `url` | an `http://127.0.0.1:<port>` address (or `id`) | non |
| `id` | a service of an installed chart (or `url`) | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.1

```json
"check": { "type": "service", "url": "http://127.0.0.1:18789/" }
```

## `agent` {#agent}

Passe quand : that agent is in the runtime's list of agents (and, with `server`, reaches that server).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | an agent id, e.g. `writer` | oui |
| `server` | the runtime name of an MCP server: the agent's tools also reach a tool of it | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "agent", "id": "writer" }
```

## `mcp` {#mcp}

Passe quand : that MCP server is registered in the runtime and on, and saved at `url` when given. It reads the runtime's config only: it never starts the server.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `server` | the name the runtime knows the server by, e.g. `linear` | oui |
| `url` | the address the server must be saved at (https, or http on 127.0.0.1); a server saved at another one fails | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "mcp", "server": "linear" }
```

## `alta-mcp` {#alta-mcp}

Passe quand : the runtime holds the chart's own Alta server (its tools: events, knowledge, threads) and the owner's server holds a token for it. It reads the runtime's config and the token's record only: never the token.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `chart` | the installed chart, when the proof is not that chart's own | non |
| `space` | the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default` | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "alta-mcp" }
```

## `project` {#project}

Passe quand : the project's folder still exists and is the top of a git work tree. Generated first for every project instance; it never reads a file of the project.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `space` | the space of the project instance; set by the engine | non |
| `project` | the project of the instance; set by the engine | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "project" }
```

## `project-kit` {#project-kit}

Passe quand : the kit's marker is in the project's folder and names a version, and the kit's own read-only check exits 0.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `kit` | a kit of the engine's list, e.g. `alta-architecture` | oui |
| `space` | the space of the project instance; set by the engine | non |
| `project` | the project of the instance; set by the engine | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "project-kit", "kit": "alta-architecture" }
```

## `flow` {#flow}

Passe quand : that flow is among the flows of the machine, valid, and approved as its files are now.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a flow id, e.g. `voice-tasks` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "flow", "id": "voice-tasks" }
```

## `chart` {#chart}

Passe quand : that Agent Chart is installed on this machine (at a version in the range, when given).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a chart id | oui |
| `version` | a version range, e.g. `^1.2.0` | non |
| `space` | the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default` | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "chart", "id": "writing-desk" }
```

## `need` {#need}

Passe quand : the provider the need is bound to answers its own proof (signed in, paired, the local model there); a provider with no proof, such as the local inbox (`inbox`), always passes.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | the id of a need of the chart (`mind`, `channel`) | oui |
| `chart` | the chart that declares it, when the proof is not that chart's own | non |
| `space` | the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default` | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "need", "id": "mind" }
```

## `runtime` {#runtime}

Passe quand : that runtime is installed in a version its adapter speaks to (`installed`), answers its own status (`alive`), and tells the engine what happens in it (`linked`: the engine's plugin is loaded in it).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a runtime of the registry, e.g. the id its chart names | oui |
| `state` | `installed` (default), `alive` or `linked` | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "runtime", "id": "example", "state": "alive" }
```

## `signin` {#signin}

Passe quand : the owner is signed in to that tool on this machine (its own status command, such as `claude auth status`, `codex login status` or `gh auth status`; with `live`, the account answers too).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `tool` | a sign-in tool: `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice` (or, in its place, `mind`: `claude` or `codex`) | oui |
| `live` | `true`: the account answers now, asked to its provider; absent: only what is kept on the machine is read | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.2

```json
"check": { "type": "signin", "tool": "gh" }
```

## `transcription` {#transcription}

Passe quand : voice notes and videos are transcribed on this machine by the runtime, and no online service would get them first.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `local` | `true`: the only form today | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "transcription", "local": true }
```

## `browser` {#browser}

Passe quand : the agent's own browser keeps a session for the site: at least one persistent cookie of the site (or a parent domain) not yet expired. It reads their expiry only, never a cookie's name or value, and says until when the session is kept; it cannot tell whether the site still accepts it. Answered by the runtime that owns the agent's browser (RFC 0038).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `site` | one host name, e.g. `www.instagram.com`: a site of a browser need | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "browser", "site": "www.instagram.com" }
```

## `embeddings` {#embeddings}

Passe quand : the memory can index with that provider: with `ollama`, its embeddings model is on this machine (`ollama list`); with `openai` or `voyage`, the memory is set to a model of that provider and its key is set (never read or returned). Not the runtime's mind: see `model`.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `provider` | the provider of the need `embeddings`: `ollama`, `openai` or `voyage` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "embeddings", "provider": "ollama" }
```

## `flow-secret` {#flow-secret}

Passe quand : that secret is in the secrets file of the flows of its space. Its value is never read out, and the service is not asked whether it accepts it.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `name` | the name of the secret, as the flow's service writes it: `SMTP_PASSWORD` | oui |
| `space` | the space whose flows use it (a space id); the engine sets it on the steps of an instance outside `default` | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "flow-secret", "name": "SMTP_PASSWORD" }
```

## `rerank` {#rerank}

Passe quand : the memory's search is ranked by that provider: with `voyage-rerank`, the ranking is turned on and a Voyage AI key is set; with `memory-order`, it is turned off and nothing of a search is sent. Read only; the key is never read or returned, and the service is not called.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `provider` | the provider of the need `rerank`: `voyage-rerank` (Voyage AI) or `memory-order` (the memory's own order) | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "rerank", "provider": "voyage-rerank" }
```

## `memory` {#memory}

Passe quand : the memory is there and can work: its program is installed, it holds a brain, its embeddings model is set, and each of its models that runs on this machine is there. Read only; no model is called.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `provider` | the provider it must index with, one of the need `embeddings`: `ollama`, `openai` or `voyage`; in a chart's proof, `need:<id>`; absent: any | non |
| `upkeep` | `true`: the model of its upkeep is there too | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "memory", "provider": "ollama" }
```

## `database` {#database}

Passe quand : that Postgres answers and lets Alta in (Alta's own: on the loopback only), holds the database when one is named, and can create the extension when a feature is given. Read only; the password is never read or returned.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `provider` | the provider of the need `database`: `postgres-own` (Alta's own Postgres) or `postgres-existing` (the one already on the machine) | oui |
| `feature` | what it must offer: `vector` | non |
| `name` | a database it must hold | non |
| `answers` | `true`, alone: only whether that Postgres answers, whatever it lets Alta do | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "database", "provider": "postgres-own", "feature": "vector" }
```

## `alert` {#alert}

Passe quand : the owner's alert channel (`~/.config/alta/alert.json`, mode 600) is set and usable, names that provider when one is given, and holds no token: only a reference to where the token is kept. Read only: the file's channel, never its destination.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `provider` | the provider the alert channel goes with: `telegram`; absent: any | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "alert", "provider": "telegram" }
```

## `model` {#model}

Passe quand : the runtime can think with that mind (with `primary`: its default model thinks with it).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `mind` | `claude`, `codex`, `gemini`, `antigravity` or `local`; in a chart's proof, `need:<id>`: the provider that need is bound to | oui |
| `primary` | `true`: the runtime's default model is that mind (the bind of a system chart); absent or `false`: the runtime can think with it, its default unchanged | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.2

```json
"check": { "type": "model", "mind": "claude" }
```

## `bin` {#bin}

Passe quand : the program is installed (and, for a known one, its version command answers).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `name` | a program name, e.g. `codex` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "bin", "name": "codex" }
```

## `permission` {#permission}

Passe quand : the runtime's app on this Mac has that permission.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `name` | microphone, speech, accessibility, screen, notifications, camera or location | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "permission", "name": "microphone" }
```

## `channel` {#channel}

Passe quand : the channel has an account (`configured`), and someone was paired through Alta while no pairing request waits (`paired`); the runtime sends its automatic messages (automations, alerts) to the person paired on it (`default`); with `group`, that group of the space is found; with `agent`, that agent's route in it (its topic, or the whole group) is in place; `agent` alone, a place of the channel goes to that agent.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a chat channel, e.g. `telegram` | oui |
| `state` | `configured` (default), `paired` or `default` (RFC 0041) | non |
| `group` | a channel group of a space, by its runtime name (`<space>--<talk id>`; set by the engine) | non |
| `agent` | an agent's runtime name (set by the engine): with `group`, its route in that group; alone, its own place on the channel (a topic, a group, a channel) | non |
| `live` | `true`: the channel answers now (a bot's token accepted, a WhatsApp session connected); absent: only what the runtime holds is read | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "channel", "id": "telegram" }
```

## `account` {#account}

Passe quand : the account is connected (with that scope).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `service` | `google` | oui |
| `scope` | `gmail`, `calendar`, `search_console`, `analytics` or `gmail_send` | non |
| `live` | `true`: the account answers now, asked to its provider; absent: only what is kept on the machine is read | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "account", "service": "google", "scope": "gmail" }
```

## `backup` {#backup}

Passe quand : a backup younger than `maxAgeHours` exists (and its restore test passed).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `maxAgeHours` | the newest backup is younger than this | non |
| `restoreTested` | `true`: its restore test passed | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "backup", "maxAgeHours": 26 }
```

## `disk` {#disk}

Passe quand : the disk of the owner's home folder has at least that much room left.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `minFreeGb` | how many gigabytes must be free, e.g. `5` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "disk", "minFreeGb": 5 }
```

## `automations` {#automations}

Passe quand : `current`: each automation of the engine that nobody changed has the text of the engine's templates; `allowed`: each of the engine's agents may run every command its chart names. A failure says `outdated`: an update is due, nothing is broken. Read by the engine's `alta-bootstrap automations check`.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `state` | `current` or `allowed` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "automations", "state": "current" }
```

## `part` {#part}

Passe quand : the install engine says that part is done (its marker), applied with these `inputs` when given: a part applied with another provider is to apply again.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a part of the Alta install: machine, mind, tools, memory, agents, map, modules or upkeep | oui |
| `inputs` | what the part must have been applied with: `{ "channel": "need:channel" }` in a chart (the need's provider), `model`, `channel`, `embeddings`, `rerank` or `database` | non |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "part", "id": "memory" }
```

## `instructions` {#instructions}

Passe quand : every block of the engine's templates (memory, system base, task board) is in the main agent's instructions file (the runtime's main workspace AGENTS.md), as the template says; read by the engine's `alta-instructions check`. Fails on a missing block, a block that differs, an older hand-written section or broken markers; its repair is `instructions.restore`.

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "instructions" }
```

## `fresh` {#fresh}

Passe quand : this machine has the fresh start's marker: written by `setup.fresh-start` after a previous Alta OS install was set aside, or the clean-start note the first part of the install writes on a machine that had none. Unmarked, it fails over a previous install (the fresh start comes first) and is unverifiable on a clean machine. Files only, nothing run.

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "fresh" }
```

## `all` {#all}

Passe quand : every check of the list passes; it fails with the first that fails (named `of[<i>]`, with its reason and message). The engine builds one for the step of a chart's part: its first proof and each proof that names a need.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `of` | 1 to 16 checks the server reads, none of them `all` | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.3

```json
"check": { "type": "all", "of": [{"type": "bin", "name": "ollama"},{"type": "model", "mind": "local"}] }
```

## `task` {#task}

Passe quand : that task is ticked in the owner's task file.

Créé par le moteur, pas écrit par un auteur.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a task of the owner's task file | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.2

```json
"check": { "type": "task", "id": "f-0123456789" }
```

## `probe` {#probe}

Passe quand : that measure of the system is healthy.

Créé par le moteur, pas écrit par un auteur.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a probe of the system | oui |

**Répondu par** le serveur du propriétaire, en lisant la machine · **Depuis** 0.2

```json
"check": { "type": "probe", "id": "disk-space" }
```

## Voir aussi

- [Exécuteurs](/fr/reference/standards/executors)
- [Errors](/fr/reference/errors#check-type)
