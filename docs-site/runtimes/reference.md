---
title: Adapter reference
type: reference
description: "The manifest of a runtime adapter, its capabilities and levels, the verbs it answers, the Alta tools, the routing of executors and checks, and the lint rules."
---

# `alta.runtime/0.1`

The contract between Alta and a runtime: the adapter's **manifest** (`runtimes/<id>/runtime.json`), the **verbs** its code answers, and how the executors and checks of a chart are **routed** to it. The full text is the [specification](/reference/advanced/specs/alta-runtime-0.1); the words are on the [concept page](/runtimes/).

Status: **alpha**. The format can still change before its 1.0; a change is announced in the [changelog](/changelog).

## The manifest {#manifest}

```text [runtime.json]
Runtime {
  schema: "alta.runtime/0.1"
  id: ^[a-z][a-z0-9-]{1,31}$            the adapter's id; also the runtime's word in charts
  title: { en, fr }
  adapter: semver                       the version of the adapter's own code
  runtime: Range                        the versions of the runtime program it speaks to
  chart: "runtime-<id>"                 the chart that installs it
  hosts: { platforms: Platform[], hosted: "ok" | "no" }
  local: boolean                        true: it needs no online service of its own
  capabilities: { <capability>: "native" | "assisted" | "none" }   every one of the closed list
  provides: { mind: string[], channel: string[], browser: string[] }
  repairs: RepairKind[]                 the repair kinds it carries out
  tools: {                              how it gives the Alta tools
    map: { <Alta tool>: Unit | Unit[] } its own units that give each tool; a tool left out: it has none
    always?: AltaTool[]                 inner tools it gives every agent and cannot take away
    mcp?: string                        how it names an MCP tool, with {server} and {tool}
  }
  home: string                          where it keeps its state on the machine (~/ allowed), such as ~/.openclaw
  profile?: { home, env? }              a named second install on the same account: home with {profile}, the variable
                                        its program reads to select it
  bin?: string[]                        folders where it keeps the programs it installs (~/ allowed)
  installHosts?: string[]               the hosts its installer reaches
  settings?: string[]                   the settings a step may change (runtime.config-set), never a credential
  extension?: "x-<id>"                  the key of its private block in a chart; default "x-<id>"
}
```

The manifest of the adapter `openclaw`, as it is in the repository:

<!-- example: docs-site/.generated/runtimes/manifest.json -->
```json [runtimes/openclaw/runtime.json]
(drawn from the example)
```

### Where the runtime lives {#home}

`home` is the folder where the runtime keeps its state (config, agents, workspaces). A runtime that can keep a named
second install on the same account says how in `profile`: OpenClaw's `--profile work` lives in `~/.openclaw-work`, so
its manifest says `"profile": { "home": "~/.openclaw-{profile}", "env": "OPENCLAW_PROFILE" }`.

The owner chooses the profile when the server starts (`--runtime-profile work`, or `ALTA_RUNTIME_PROFILE`). Every verb
gets it as `ctx.profile`; every program the server starts gets `OPENCLAW_PROFILE=work`; `locate` answers the home; and
the engine is started with `ALTA_RUNTIME`, `ALTA_RUNTIME_HOME` and `ALTA_RUNTIME_PROFILE`, so it never guesses the folder.

### Capabilities {#capabilities}

| Capability | The runtime can | A chart asks for it when it names |
|---|---|---|
| `agent.persistent` | keep an agent between turns, with its identity and memory | an agent (`agent`, `agents`) |
| `agent.files` | give an agent the text files of its chart | an agent, by its `instructions` |
| `skills` | install a skill and give it to an agent | a plugin with a skill, a `package.type: "skill"`, a part `skill.install` |
| `schedule` | run an automation on a schedule | an automation (optional when the automation is) |
| `channel` | let an agent talk on a chat channel | a channel need, an agent `channel`, a channel sign-in or executor |
| `browser` | let an agent drive a browser | a browser need, or an agent that allows `web.browse` |
| `mcp` | connect an agent to an MCP server | a plugin with an MCP server |
| `multi-agent` | let the agents of one chart talk to each other | two agents, or an agent that allows a tool that reaches another agent (`agent.start`, `agent.send`, `agent.spawn`, `agent.wait`) |
| `permissions.tools` | allow and deny each tool, per agent; deny always wins | an agent (never degrades) |
| `exec.allowlist` | hold an agent to a list of programs | `exec`, in Alta's own charts (never degrades) |
| `mind.choice` | let each agent think with its own mind | two needs of a model, or a pinned one |
| `mind.local` | think with a model on the machine | a need of a model bound or pinned to a local provider |
| `transcription` | transcribe voice notes with a program of the machine | a part `transcription.connect` |
| `phones` | list the phones paired to it and, on one whose owner turned its screen control on, see the screen and do one act | an agent that allows `phone.see` or `phone.act` |
| `accounts` | keep several logins of one mind's provider, use them in an order and switch to the next when one reaches its limit | never: the owner sets it, in the machine's settings |

Levels: `native` (the runtime does it), `assisted` (the adapter does it for the runtime), `none`.

### Rules {#rules}

| Rule | Says |
|---|---|
| `runtime.schema` | `schema` is `alta.runtime/0.1`; `title` in English and French; `local` a boolean; `installHosts`, `bin`, `settings`, `extension` well formed |
| `runtime.id` | a malformed id, or `chart` is not `runtime-<id>` |
| `runtime.version` | `adapter` is not semver, or `runtime` is not a range |
| `runtime.hosts` | `hosts` is not a support block |
| `runtime.capabilities` | a capability missing or unknown, or a level that is not `native`, `assisted` or `none` |
| `runtime.provides` | a provider that is not of its kind |
| `runtime.repairs` | a repair kind outside the closed list |
| `runtime.tools` | `map` names a tool that is not an Alta tool, or a unit that is not a word; `always` names a tool that is not inner; `mcp` has no `{server}` or no `{tool}` |
| `runtime.home` | `home` is not a folder (absolute or under `~/`); `profile.home` has no `{profile}`; `profile.env` is not a variable name |
| `runtime.unknown-key` | a key the object does not have |

## The Alta tools {#tools}

An agent's `tools` and `deny` name **Alta tools**: one closed list of words for every runtime. A chart never names a runtime's own tool (rule [`chart.tool`](/reference/errors#chart-tool)). Each manifest says which of its own **units** give each Alta tool, in `tools.map`. A unit is the smallest thing the runtime turns on or off for one agent: one tool on OpenClaw, a toolset on Hermes. Every Alta tool has a dot in its name, so it never clashes with a runtime's own.

The Alta tools, with the units of each adapter of the registry:

<!--@include: @/.generated/runtimes/tools-map.txt-->

Kind: `floor`, a community chart never allows it; `net`, it reaches the network where the agent chooses; `multi`, it reaches another agent (the capability `multi-agent`); `inner`, it acts only on the agent itself. These columns come from the list of Alta tools, never from a manifest. Only an inner tool may be in a manifest's `always`.

Each adapter translates an agent's tools when it renders the agent:

1. The agent gets what its `tools` name, `fs.read`, and nothing else. A tool in both `tools` and `deny` is denied.
2. A unit is **on** when every Alta tool mapped to it is allowed. Every other unit is **off**.
3. An allowed tool whose unit is off, or that the runtime does not have, is **narrowed**: the agent is installed without it, and the consent step names it (`RuntimeDegraded`). Never widened.
4. A denied tool the runtime gives anyway (it is in `always`) is **unenforceable**: the chart is refused on that runtime (`RuntimeLacks`).

The level of `permissions.tools` follows: `native` when each unit gives one Alta tool, `assisted` when units group several, `none` when the runtime cannot turn tools off per agent.

## The verbs {#verbs}

An adapter answers twelve verbs, and twenty-four it may leave out: `observe`, `mcp.set`, the three verbs of phones (`phones`, `phone.see`, `phone.act`), which go with the capability `phones`, the two verbs of accounts (`accounts`, `account.set`), which go with the capability `accounts`, the seven session verbs (`session.list`, `session.new`, `session.load`, `session.prompt`, `session.mode`, `session.cancel`, `session.close`), all of them or none, the four automation verbs (`automation.list`, `automation.runs`, `automation.write`, `automation.remove`), all of them or none, the three that listen to the runtime (`events` and `limits.set`, both or none, and `skill.learned`), the two that search the public skills (`skill.find`, `skill.read`), both or none, and `runtime.keep`, which goes with the repair `runtime.rollback`.

Every input and every output is JSON: it survives `JSON.parse(JSON.stringify(x))` unchanged. A verb that writes has three modes, as a part has: `plan` (reads the live state, returns the plan card, writes nothing), `apply` (after the owner agrees), `check` (reads, returns proofs).

| Verb | Writes | Input | Output |
|---|---|---|---|
| `describe` | no | `{}` | the manifest |
| `detect` | no | `{}` | `{ present, version?, inRange?, healthy?, detail }` |
| `runtime.install` | yes | `{ version? }` | plan: a plan card; apply: a result; check: proofs |
| `runtime.update` | yes | `{ version }` | the same |
| `agent.render` | yes | `RenderInput` (below) | the same |
| `agent.remove` | yes | `{ chart, agent, archive?, main?, skills?, automations? }`: the adapter copies the agent's working folder to the archive folder the server names before the runtime deletes the agent; with `main: true`, it only takes back the skills and automations given to the runtime's main agent | the same |
| `locate` | no | `{ agent? }` | `{ runtime: { home, profile? }, home?, work?, files?: { path, at }[] }`: where the runtime keeps its state and, with an agent, where the agent's own folder, its working folder and each of its chart files are, as absolute paths |
| `bind` | yes | `{ kind: "mind" \| "channel" \| "browser" \| "transcription", provider, primary?, agent?, args? }`; a secret only in `ctx.secrets`; `primary: true` makes a mind the runtime's default model | the same |
| `automation.set` | yes | `{ chart, agent, key, state: "on" \| "off" \| "once", owner? }` (the agent, because a runtime may keep schedules per agent) | the same |
| `check` | no | `{ type, … }` one check of the closed list | `{ status: "pass" \| "fail" \| "unverifiable", detail, reason? }`; `reason: "outdated"` on a `fail`: what is there works, in another version than the one Alta ships |
| `repair` | yes | `{ kind, args }` one repair kind of its `repairs` | plan, apply, check |
| `send` | yes | `{ agent, text, session?, timeoutMs? }` (the text goes to the runtime's standard input, never its arguments; `session` names one of the agent's sessions; `timeoutMs` is how long the sender waits, 3 minutes when absent) | `{ ok, reply?, error?, running? }` |
| `mcp.set` | yes | one MCP server of an installed chart, resolved by the server; `state: "off"` takes it away; a secret only in `ctx.secrets`. An adapter may leave it out: it then cannot connect an MCP server | plan, apply, check |
| `observe` | no | `{}` | every agent, automation and skill the runtime holds, each with its owner label `{ chart, revision, space?, project? }` when a chart created it; a list the runtime cannot read is `"unknown"`. An adapter may leave it out: the dispatcher then answers `"unknown"` ([the specification, §3.2](/reference/advanced/specs/alta-runtime-0.1)) |
| `phones` | no | `{}` | `{ phones }`: the phones paired to the runtime, or `"unknown"` |
| `phone.see` | no | `{ node }` | the screen of one phone, or `{ error, code }` |
| `phone.act` | the phone, never the machine | `{ node, snapshotId, action }` | `{ code, message? }`, or `{ error, code }` |

The three verbs of phones are called by the server only, never by a chart, a step or an agent. An adapter whose manifest says `phones: "none"` leaves them out ([the specification, §3.3](/reference/advanced/specs/alta-runtime-0.1)).

### Account verbs

An account is one login of a mind's provider that the runtime keeps. The runtime uses the accounts of a provider in an order, and switches to the next when one reaches its limit. The two verbs go with the capability `accounts`; the server calls them, never a chart.

| Verb | Writes | Input | Output |
|---|---|---|---|
| `accounts` | no | `{}` | `{ accounts: { <provider>: [{ id, who?, plan?, limitedUntil?, signedOut? }] } }`, in the runtime's order; a provider with no login is left out |
| `account.set` | yes | `{ state: "add", provider }`, `{ state: "order", provider, order }` or `{ state: "remove", provider, account }` | plan, apply, check |

`add` opens the runtime's own sign-in in a Terminal window: the secret is typed there, never through Alta ([the specification, §3.4](/reference/advanced/specs/alta-runtime-0.1)).

### Listening verbs

By these verbs, the engine learns what the runtime does on its own, and says it as [events](/charts/guides/emit-events#engine-events) a flow can start on. They go with no capability, run no program, and are called by the server only.

| Verb | Input | Output |
|---|---|---|
| `events` | `{ after? }`, the `seq` of the last fact read | `{ events, last }`, oldest first, 500 at most; each `{ seq, at, name, … }` with `name` one of `turn.failed`, `approval.asked`, `approval.closed`, `automation.ended`, `skill.changed`, `agent.messaged`, `agent.capped`; `"unknown"` when the runtime was never linked |
| `limits.set` | `{ limits }`, the owner's caps of messages between agents and what is already counted | `{}` |
| `skill.learned` | `{ agent, skill }`, or `{}` for all of them | `{ skills: [{ agent, skill, dir }] }`: the folder of each skill an agent wrote for itself |

A fact holds no word of a conversation, no command and no text of an error. `events` and `limits.set` go together: an adapter answers both or none. The check `runtime` with `state: "linked"` says whether the runtime is linked, and the repair `runtime.link` links it ([the specification, §3.7 and §3.8](/reference/advanced/specs/alta-runtime-0.1)).

### The verb of a version that worked

`runtime.keep` takes `{}` and answers `{ ok: true, kept, version? }`: the adapter copies the runtime's data once a day while it works, and at a new version. The repair `runtime.rollback` uses that copy to go back to the version that worked, when a new one no longer answers. The machine's guard calls the verb, and no capability goes with it ([the specification, §3.9](/reference/advanced/specs/alta-runtime-0.1)).

### The verbs of the public skills

These two read the runtime's public registry of skills. They install nothing, go with no capability, and are called by the server only. OpenClaw answers them from ClawHub; Hermes leaves them out.

| Verb | Input | Output |
|---|---|---|
| `skill.find` | `{ words }`, 80 characters at most | `{ from, skills: [{ ref, title, summary }] }`: the registry's name, and 8 skills at most |
| `skill.read` | `{ ref }`, a `ref` of `skill.find` | `{ ref, version, by, page, check: { ok, words }, files, texts? }`: `check`, what the registry says of that version; `files`, the name of every file; `texts`, those of text |

A failure is `{ error, code }`. An adapter answers both or none ([the specification, §3.10](/reference/advanced/specs/alta-runtime-0.1)).

### Session verbs

A session is a conversation with one agent, kept by the runtime. The owner starts one, follows it live and answers what the agent asks on a page of the server; between the server and the adapter, the contract is ACP, the [Agent Client Protocol](https://agentclientprotocol.com). The seven verbs are ACP's methods, and what they carry is ACP's own objects, unchanged.

| Verb | ACP method | Input | Output |
|---|---|---|---|
| `session.list` | `session/list` | `{ cursor? }` | `{ sessions, next? }`: one page, newest first; each session `{ id, agent?, title?, at?, cwd? }` |
| `session.new` | `session/new` | `{ agent, cwd }` | `{ session, modes? }`; the session is held open |
| `session.load` | `session/load` | `{ session, cwd }` | `{ modes? }`; the session is held open, its history comes as updates |
| `session.prompt` | `session/prompt` | `{ session, text, context? }`; `context`, what the server tells the agent before the owner's words | `{ stop }` when the turn ends |
| `session.mode` | `session/set_mode` | `{ session, mode }` | `{}` |
| `session.cancel` | `session/cancel` | `{ session }` | `{}` |
| `session.close` | `session/close` | `{ session }` | `{}` |

While a session is held open, the adapter calls `ctx.update(update)` with each ACP `SessionUpdate`, and `ctx.ask(request)` with each permission request; `ctx.ask` resolves with the owner's answer, or `{ outcome: "cancelled" }`. An adapter never agrees in the owner's place. The owner's text reaches the runtime on standard input, never in argv, and the adapter offers the agent no file and no terminal of the machine through the client. A failure is `{ error, code }`.

These verbs are called by the server only. An adapter answers all seven or none: with one missing, the server says the runtime has no sessions and a page shows none ([the specification, §3.5](/reference/advanced/specs/alta-runtime-0.1)).

### Automation verbs

An automation is what an agent does on its own, at a time the runtime keeps. A page of the server shows the automations of a workspace, the times they run and their runs, and the owner makes one outside any chart. The four verbs are what the server asks the runtime for that.

| Verb | Input | Output |
|---|---|---|
| `automation.list` | `{}` | `{ automations }`: every automation of the runtime, each `{ key, agent?, owner?, title?, when?, text?, state, next?, lastRun?, running?, deliver?, fixed? }` |
| `automation.runs` | `{ key, n? }` | `{ runs }`, the newest first; each run `{ at, status, ms?, summary?, session? }` |
| `automation.write` | `{ key?, agent, title, when, text, deliver?, owner? }` | `{ key }`: made (no `key`) or changed (`key`) |
| `automation.remove` | `{ key, owner? }` | `{}` |

`when` is `{ cron, tz? }` (five fields), `{ every }` (`30m`, `2h`, `1d`) or `{ at }` (one ISO time). `key` is the name `observe` gives the same automation, and `owner` its owner label when a chart made it: `automation.write` with a `key` and `automation.remove` refuse such an automation with `code: "ChartOwned"`, unless the input carries the `owner` of the same chart, space and project: that is how the server makes, changes and removes an automation a chart declares for a project. The label is then written with the automation. One with `fixed: true` is declared by something else than the owner or a chart: it is refused with the same code. A failure is `{ error, code }`.

These verbs are called by the server only. An adapter answers all four or none: with one missing, the server says the runtime lists no automation ([the specification, §3.6](/reference/advanced/specs/alta-runtime-0.1)).

`RenderInput` is everything the runtime needs to render one agent. The server builds it from the installed chart and its release, so an adapter never reads Alta's files and can run in another process:

```text [RenderInput]
RenderInput {
  chart: string, agent: string                  agent: the agent's runtime name
  owner: { chart, revision, space?, project? }            the owner label the adapter writes (given by the server)
  name?: Text                                   the agent's name
  files: { path, text }[]                       its chart files, render marks replaced, paths relative to its workspace
  model?: string                                the model id its mind resolves to; absent, the runtime's default
  modelDefault?: true                           with `model`: the runtime's own default model wins when it is one of the
                                                same provider
  tools?: { allow: AltaTool[], deny: AltaTool[] } Alta tools, never a runtime's own names; absent when the chart
                                                gives the agent no permissions
  exec?: { mode: "allowlist" | "ask" | "full", programs?: string[] }
  skills?: { id, dir? }[]                       dir: a folder the server unpacked; no dir: a reference to the runtime's hub
  automations?: { key, title: Text, when: { cron, tz? } | { every }, text, optional }[]   created off
  alta?: string                                 the runtime name of the instance's own Alta server, when an agent of the
                                                chart allows one of its tools
  main?: true                                   the agent is the runtime's own main agent: the adapter gives it the
                                                skills and creates the automations, and writes nothing else
  instanceAgents?: string[]                     the runtime names of every agent of the instance: the only agents the
                                                runtime may let this one send to or start
}
```

When the server cannot build it (the chart is not installed, or has no such agent), the verb gets `{ chart, agent, error }`: the plan card says why and `apply` refuses. A step `skill.install` sends `{ chart?, agent, skills, owner? }` only; the adapter changes nothing else. When a chart's part installs the skill, the step names the chart and the server adds its owner label `{ chart, revision }`, which the adapter writes on the skill.

A writing verb's `plan` also returns `planIntegrity`, the digest of the card and the live state it was drawn from; an `apply` that gets it back changes nothing when the state moved since.

Every adapter: is **idempotent** (`apply` twice is `apply` once), **deletes nothing** (what it takes away goes to the archive), puts **no secret, account or model name** in any answer, keeps its `alive` proofs **cheap** (local state, never a model call), and accepts only the inputs above.

- **Secrets** never travel in a verb's input. The server hands them in `ctx.secrets` (`{ <name>: value }`), beside `ctx.target` and the run's signal. The adapter writes a secret to the program's standard input or the runtime's own secret store, never to its arguments, never to a log.
- **Long work is a job.** `runtime.install` and `runtime.update` run as jobs: an adapter whose install takes more than a few seconds answers `apply` with `{ ok: true, job }`, and the job says the rest. A quick one may answer `{ ok: true }`.

## Routing {#routing}

| Executor or check of a chart | Verb of the bound adapter |
|---|---|
| `runtime.install`, `runtime.update` | `runtime.install`, `runtime.update` |
| `agent.create`, `agent.archive` | `agent.render`, `agent.remove` |
| `skill.install` | `agent.render` with `skills` only |
| `skill.give` | `agent.render` with `skills: [{ id, dir }]` only: a skill made on the machine |
| `agent.render-main` | `agent.render { agent: "main", name }`: the name of the runtime's own main agent only |
| `automation.enable`, `automation.disable`, `automation.run` | `automation.set` `on`, `off`, `once`; for an automation of a project or of the main agent, `automation.enable` is `automation.write` and `automation.disable` is `automation.remove` |
| `runtime.bind { kind, provider, primary? }` | `bind { kind, provider, primary }` |
| `channel.connect`, `channel.pair-approve`, `channel.reconnect` | `bind { kind: "channel" }` |
| `channel.group` | `bind { kind: "channel", provider, args: { group, agent, … } }`: a group routed to one agent |
| `channel.topics`, `channel.rooms`, `channel.read` | `bind { kind: "channel", provider, args }`, with `topics: true`, `rooms: true` or `read: true` in `args` |
| `browser.signin` | `bind { kind: "browser", provider: "agent-chrome", args: { site } }` |
| `account.add`, `account.order`, `account.remove` | `account.set` |
| `transcription.connect` | `bind { kind: "transcription", provider: "local" }` |
| `agent.message` | `send` |
| `mcp.add`, `mcp.remove`, `alta.connect`, `alta.disconnect` | `mcp.set` (`state: "off"` for the removal) |
| `runtime.config-set`, `runtime.read` | the adapter's own helpers: the `settings` of its manifest; read only |
| repairs `service.restart` of the runtime, `runtime.recover`, `runtime.rollback`, `runtime.settings`, `runtime.link`, `channel.reconnect` | `repair` |
| checks `runtime`, `agent`, `skill`, `channel`, `model`, `config`, `permission`, `identity`, `transcription`, `mcp`, `browser` | `check` |
| check `automation` | `observe`: the server reads its list of automations |
| check `file` on an agent's files (`agent:<id>/<path>`) | `locate`, then the server reads the file |

The bound runtime is the one of the chart's release (`runtime: { id, version, adapter, target }` in its record); outside a chart, the machine's: the one recorded for the machine, else the first of the registry that is installed, else the first of the registry. No runtime is written in the code as a default. A check the bound adapter does not answer is `unverifiable`, never `pass`. No executor routes to `observe`: the server calls it itself.

## The runtime chart {#runtime-chart}

An adapter is delivered as a chart of kind `runtime`, `runtime-<id>`, origin `alta`. It has `runtime: "<id>"`, a part `runtime.install`, the proofs `installed` and `ready` `{ "type": "runtime", "id" }` and an `alive` proof `{ "type": "runtime", "id", "state": "alive" }`. It has no agents, automations or skills, and no needs other than `mind` and `channel`. On a machine where the runtime is already there and healthy, its `installed` proof passes and the chart is recorded with no step run.

<!-- example: docs-site/.generated/runtimes/runtime-chart.json#/extensions/ai.altasystem.engine/proofs -->
```json [runtime-openclaw/chart.json: extensions → ai.altasystem.engine → proofs]
(drawn from the example)
```

## Command line {#command-line}

| Command | Does |
|---|---|
| [`alta runtime list`](/reference/cli/runtime) | the adapters of the registry, their capabilities, whether each is installed here |
| [`alta chart plan <dir> --runtime <id>`](/reference/cli/chart) | the install plan on that runtime: what it asks, what is left out |
| [`alta lint <dir>`](/reference/cli/lint) | also prints "runs on: …" for each chart |
| [`alta runtime new <id>`](/reference/cli/runtime) | a skeleton adapter |
| [`alta runtime test <id>`](/reference/cli/runtime) | the conformance charts (`hello`, `clock`, `drill`, `threads`) against an adapter |
| [`alta runtime test <id> --live`](/reference/cli/runtime) | then drives the verbs on the runtime itself, in the home `ALTA_USER_HOME` names, and checks that two instances of one space are kept apart: run it in a test machine, or with the sandbox on |
