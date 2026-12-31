---
title: "alta.runtime/0.1: the runtime and its adapter"
type: "reference"
---

# alta.runtime/0.1: the runtime and its adapter

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-runtime-0.1.md"><code>docs/standards/alta-runtime-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/runtimes/`](https://github.com/altasystem-ai/alta/tree/main/core/runtimes) (`runtime.ts` types and `checkRuntime`, `registry.ts` the table of adapters, read from
`registry.gen.ts` that `npm run runtimes:gen` writes from `runtimes/*/runtime.json` (a test fails when it is stale: an
adapter is added without editing core), `tools.ts` the Alta tools and `translateTools`, `capabilities.ts`
`requiredCapabilities` and `degrade`, `select.ts` `bindRuntime`, `locality.ts`, `observe.ts` the answer of `observe` and
its conformance), [`core/sessions/session.ts`](/reference/advanced/core-api/sessions-session) (what the session verbs of §3.5 carry, turned into what a page reads), [`server/runtimes/`](https://github.com/altasystem-ai/alta/tree/main/server/runtimes) (the dispatcher: an abstract executor or check goes to the adapter of the runtime
its chart is bound to; `observe`), `runtimes/<id>/` (one folder per
adapter: its manifest `runtime.json`, its code, its tests, its chart `runtime-<id>`), `engine/lib/alta_runtime.py` (the
engine's reader), [`docs/standards/schemas/alta.runtime.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.runtime.schema.json) (the manifest's JSON Schema, from the SDK). Tests: `tests/runtimes*.test.ts` ([`tests/runtimes-observe.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/runtimes-observe.test.ts) for §3.2), [`tests/runtime-purity.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/runtime-purity.test.ts), `engine/tests/test_runtimes.py`.

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A **runtime** is the program that keeps agents alive on the machine: it holds their workspaces, runs their schedules,
talks on their channels and enforces their tools. An Agent Chart ([alta-chart-0.2](alta-chart-0.2)) never names
one. It says what it needs (agents, automations, a channel, a browser), and the **adapter** of the runtime the owner
chose turns that into the runtime's own commands. There are two adapters, `openclaw` and `hermes`. Every other adapter
plugs in the same way, with no change to any chart.

## 1. Words

| Word | Meaning |
|---|---|
| runtime | the program that runs agents (one per target at a time) |
| target | a machine a release is installed on, by its id; today always `local`, this machine (section 3.1) |
| adapter | the code that speaks to one runtime through the verbs of section 3; it is in the closed list, never downloaded |
| manifest | the adapter's `runtime.json`: what it is, what it can do, what it provides |
| capability | one thing a chart may ask of a runtime, from a closed list (section 2.1) |
| level | how a runtime offers a capability: `native`, `assisted` or `none` |
| degradation | what an install does when the runtime lacks a capability the chart asks for (section 5) |
| runtime chart | the chart of kind `runtime` that installs a runtime and proves it alive (`runtime-<id>`) |

## 2. The manifest (`runtimes/<id>/runtime.json`)

```
Runtime {
  schema: "alta.runtime/0.1"
  id: ^[a-z][a-z0-9-]{1,31}$            the adapter's id; also the runtime's word in charts (requires.runtime, accept)
  title: Text                           en and fr
  adapter: semver                       the version of the adapter's own code
  runtime: Range                        the versions of the runtime program this adapter speaks to (alta-chart §7)
  chart: "runtime-<id>"                 the chart that installs it
  hosts: { platforms: Platform[], hosted: "ok" | "no" }    where it runs: the `Support` of platform.md
  local: boolean                        true: it runs on the machine and needs no online service of its own
  capabilities: { <capability>: "native" | "assisted" | "none" }   every capability of the closed list, none left out
  provides: { mind: string[], channel: string[], browser: string[] }   providers of alta-chart §4a Alta proposes with it
  places?: string[]                     the channels of `provides` where it gives each agent a place of its own (RFC 0087)
  repairs: RepairKind[]                 the repair kinds it carries out (alta-chart §13)
  tools: {                              how it gives the Alta tools (section 6)
    map: { <Alta tool>: Unit | Unit[] } the runtime's own units that give each tool; a tool left out: the runtime has none
    always?: AltaTool[]                 inner tools it gives every agent and cannot take away
    mcp?: string                        how it names an MCP tool, with {server} and {tool}; absent, no MCP tool maps
  }
  home: string                          where the runtime keeps its state on the machine (`~/` or absolute; section 2.3)
  profile?: { home: string, env?: string }   a named second install on the same account (section 2.3)
  bin?: string[]                        folders where the runtime keeps the programs it installs (`~/` allowed)
  installHosts?: string[]               the hosts its installer reaches (`runtime.install`, `runtime.update`; https, one leading "*." allowed)
  settings?: string[]                   the runtime settings a step may change (`runtime.config-set`), never a credential
  extension?: "x-<id>"                  the key of its private block in a chart (alta-chart §9); default "x-<id>"
}
```

Rules (`checkRuntime`, rule ids `runtime.*`):

| Id | Says |
|---|---|
| `runtime.schema` | `schema` must be `alta.runtime/0.1`; `title` in English and French, `local` a boolean, `installHosts`, `settings` and `extension` well formed |
| `runtime.id` | malformed id, or `chart` is not `runtime-<id>` |
| `runtime.version` | `adapter` is not semver, or `runtime` is not a range |
| `runtime.hosts` | `hosts` is not a `Support` block (platform.md) |
| `runtime.capabilities` | a capability missing, unknown, or a level that is not `native`, `assisted` or `none` |
| `runtime.provides` | a provider that is not of its kind in `PROVIDERS`, or a place on a channel it does not provide |
| `runtime.repairs` | a repair kind that is not in `REPAIR_KINDS` |
| `runtime.home` | `home` is not a folder (absolute or under `~/`, no `..`); `profile.home` has no `{profile}` or is not such a folder; `profile.env` is not a variable name (`^[A-Z][A-Z0-9_]{1,63}$`) |
| `runtime.tools` | `map` names a tool that is not an Alta tool, a unit that is not a word, or `always` a tool that is not inner (section 6) |
| `runtime.unknown-key` | a key the object does not have |

### 2.1 Capabilities (closed, `RUNTIME_CAPABILITIES`)

| Capability | The runtime can |
|---|---|
| `agent.persistent` | keep an agent between turns, with its own identity and memory |
| `agent.files` | give an agent the text files of its chart (its workspace) |
| `skills` | install a skill and give it to an agent |
| `schedule` | run an automation on a schedule (cron, daily, every) |
| `channel` | let an agent write and be written to on a chat channel |
| `browser` | let an agent drive a browser |
| `mcp` | connect an agent to an MCP server |
| `multi-agent` | let agents of one chart talk to each other |
| `permissions.tools` | allow and deny each tool, per agent; deny always wins |
| `exec.allowlist` | let an agent run only the programs of a list, and refuse every other |
| `mind.choice` | let each agent think with its own mind |
| `mind.local` | think with a model on the machine |
| `transcription` | transcribe voice notes and the words of a video with a program of the machine (`bind { kind: "transcription" }`) |
| `voice` | say an agent's answers aloud on its channel, with the voice it is given (`RenderInput.voice`) |
| `phones` | list the phones paired to it and, on one whose owner turned its screen control on, see the screen and do one act (the verbs `phones`, `phone.see`, `phone.act`, section 3.3; RFC 0036) |
| `accounts` | keep several logins of one mind's provider, use them in an order and switch to the next when one reaches its limit (the verbs `accounts` and `account.set`, section 3.4; RFC 0039) |

Levels: `native`, the runtime does it itself; `assisted`, the adapter does it for the runtime (a job of the guard loop
that fires an automation, a file the adapter keeps in step); `none`, it cannot.

A need is only ever bound to a provider the machine's runtime `provides` (alta-chart §4a, rule 1): a channel or a browser it
does not is not proposed, a mind it does not is greyed. A provider that never goes through the runtime (the local inbox, a
database, the search of the memory) is always proposed.

### 2.2 The adapter `openclaw` (today)

| Field | Value |
|---|---|
| `runtime` | `>=2026.11.0` |
| `local` | `true` (the Gateway runs on the machine) |
| `capabilities` | every one `native` (`phones`: OpenClaw's Android app, with its Accessibility Control on; section 3.3) |
| `provides` | mind `claude`, `codex`, `gemini`, `antigravity`, `local`; channel `telegram`, `whatsapp`, `slack`, `discord`, `inbox`; browser: the providers of the browser need |
| `places` | `telegram` (a topic of the owner's group), `whatsapp` (a group of the owner's community), `slack`, `discord` (a channel) |
| `repairs` | `service.restart`, `runtime.recover`, `runtime.link`, `runtime.rollback`, `runtime.settings`, `channel.reconnect`, `signin.refresh`, `automation.rerun` |
| `tools` | one OpenClaw tool per unit (`fs.read` → `read`, `shell.run` → `exec`, `runtime.admin` → `gateway`, `openclaw`…); MCP `{server}__{tool}` |
| `settings` | `talk.provider`, `talk.speechLocale`, `update.channel`, `update.checkOnStart` |
| `home` | `~/.openclaw` |
| `profile` | `{ "home": "~/.openclaw-{profile}", "env": "OPENCLAW_PROFILE" }`: OpenClaw's own `--profile <name>` / `OPENCLAW_PROFILE` keeps a named install's state and config in `~/.openclaw-<name>` |

The adapter `hermes` says `home: "~/.hermes"` (its `HERMES_HOME`) and has no `profile`: a Hermes profile is one agent
(section 3, `locate`), not a second install.

### 2.2a Spaces and the runtime's own session tools

A space keeps apart what Alta holds (alta-spaces-0.1): each instance's files, its knowledge, its connections and Alta's
own tools (knowledge, threads, decisions, events), which Alta's MCP server holds to the instance's space by the
instance's token (alta-spaces-0.1 §8, Alta's own server of an instance). It does not narrow the runtime's own tools. Installing a chart in a space
changes nothing in the runtime's settings for every agent and adds nothing to an agent's tool policy beyond its
chart's own `permissions.tools`: the agents of a space keep the session tools the runtime gives every agent, and the
owner's other agents keep the runtime's defaults. A manifest has no field for it.

What an owner gives up: on a runtime whose session tools reach every agent's conversations, an agent of a space can
list, read and write the sessions of the owner's other agents and of the agents of other spaces through those tools,
as any agent of the runtime can, unless its chart's own policy denies them (`agent.send`, `agent.start`,
`agent.spawn`, §6). Only Alta's own tools are held to its space.

OpenClaw: its session tools (`sessions_list`, `sessions_history`, `sessions_send`, `session_status`…; the group
`group:sessions`, docs/gateway/config-tools/tool-policy.md, "Tool groups") reach every agent's sessions under its
default `tools.sessions.visibility` (`all`). That setting is "Gateway-wide and cannot be set per agent": it would narrow
every agent of the owner, so no step writes it, and a machine that still holds a value of it keeps it untouched. A
per-agent deny (`agents.entries.<id>.tools.deny`, a layer that "can further restrict tools, but cannot grant back
denied tools", docs/tools/multi-agent-sandbox-tools.md) would hold one agent alone; the adapter writes none beyond the
chart's own policy today.

Hermes: one profile per agent, each keeping its own sessions.

### 2.3 Where the runtime lives: `home` and `profile`

A runtime keeps its state (config, agents, workspaces, sign-ins) in one folder of the account: its **home**. The
manifest says where (`home`); nothing else in Alta writes that folder's name. Some runtimes can keep a **named second
install** on the same account (a profile: OpenClaw's `--profile work` lives in `~/.openclaw-work`); the manifest says how
a profile's home is made (`profile.home`, with `{profile}` where the name goes) and which variable of the environment
selects it for the runtime's own program (`profile.env`).

- **The profile is the owner's choice for the target**, given when the server starts: `--runtime-profile <name>` (or
  `ALTA_RUNTIME_PROFILE`), a name `^[a-z][a-z0-9-]{0,31}$`; the server refuses to start with a malformed one. Absent,
  the runtime's `home`. It is never in a chart or a release: one machine works with one install per target.
- **Every verb gets it** in its context, `ctx.profile` (null without one), beside `ctx.target`. An adapter derives every
  path of the runtime's state from its home (`runtimeHome(manifest, profile)`, pure, [`core/runtimes/runtime.ts`](/reference/advanced/core-api/runtimes-runtime); the
  adapters' copy `runtimes/lib/home.mjs`) and shows it in its cards as the manifest writes it (`~/.openclaw-work/…`). A
  profile asked of a runtime without `profile` is an error (`RuntimeProfile`), never the default home in silence.
- **Every program the server starts** gets the variable of `profile.env` set to the profile (`OPENCLAW_PROFILE=work`),
  a Terminal window it opens too, so the runtime's own program, run by an adapter, a check or the engine, uses the same
  install.
- **`locate` says it** (section 3): `{ runtime: { home, profile? } }`, absolute, with or without an agent.
- **The engine is told, never guesses.** Every engine program the server runs (`alta-step`, `install-alta-os.sh`,
  `alta-fresh-start`, `alta-prefs`) is started with the machine's runtime and where it lives, from `locate`:

  | Variable | Value |
  |---|---|
  | `ALTA_RUNTIME` | the runtime's id (`openclaw`) |
  | `ALTA_RUNTIME_HOME` | its home, absolute (`/Users/<you>/.openclaw-work`) |
  | `ALTA_RUNTIME_PROFILE` | the profile, only when there is one |

  The engine reads its runtime's files only under `ALTA_RUNTIME_HOME` (one helper in `engine/lib`); no engine file
  writes a runtime's home literally.

## 3. The verbs

An adapter answers twelve verbs, and twenty-nine it may leave out: `observe` (section 3.2), `mcp.set` (an MCP server of a
chart, alta-chart §10a; an adapter without it cannot connect one, and the step says the runtime does not answer it),
and the three verbs of phones, `phones`, `phone.see` and `phone.act` (section 3.3), which go with the capability
`phones`: an adapter that says `phones: "none"` leaves them out; likewise the two verbs of accounts, `accounts` and
`account.set` (section 3.4), which go with the capability `accounts`; the seven session verbs (section 3.5), all of
them or none; the four automation verbs (section 3.6), all of them or none; `events` with `limits.set` (section 3.7), both or none; `skill.learned` (section 3.8); `skill.find` with `skill.read` (section 3.10), both or none; `alerts.set` with `alerts`, both or none, `judge`, and `alerts.ask` with `alerts.places`, both or none (section 3.11); and `runtime.keep` (section 3.9), which goes with the repair `runtime.rollback`. Every input and every output is JSON (it survives `JSON.parse(JSON.stringify(x))`
unchanged): today an adapter is called in the server's process, through exactly this contract; an adapter
in another process will be called over JSON-RPC on standard input and output with the same messages. A verb that writes
has three modes, as a part has (alta-chart §11): `plan` (reads the live state, returns the plan card, writes nothing),
`apply` (after the owner's yes) and `check` (reads, returns proofs).

| Verb | Writes | Input | Output |
|---|---|---|---|
| `describe` | no | `{}` | the manifest |
| `detect` | no | `{}` | `{ present: boolean, version?: string, inRange?: boolean, healthy?: boolean, detail: string }` |
| `runtime.install` | yes | `{ version?: Range }` | plan: `PlanCard`; apply: `Result`; check: `Proof[]` |
| `runtime.update` | yes | `{ version: Range }` | same |
| `agent.render` | yes | `RenderInput` (below) | same |
| `agent.remove` | yes | `{ chart, agent, archive?, main?, host?, skills?, automations? }`: with `host` (alta-plugin-0.1 §8), the runtime takes the skills (`skills`: ids) back from that agent, writes its tools again as `host.tools`, and never removes the agent; with `main: true` (`agent: "main"`, RFC 0032), the runtime takes back from its main agent the skills (`skills`: ids) and automations (`automations`: keys) a `RenderInput` with `main: true` gave it, puts those skill folders in the archive, and leaves the main agent and the rest of its config as they are. `archive` `{ dir, shown }`, the folder of today's archive of the instance being removed (absolute, and as a card shows it: `~/.local/share/archive/<date>/alta-charts/<chart>`, or `…/spaces/<space>/alta-charts/<chart>` outside `default`), given by the server. The adapter copies the agent's working folder there before the runtime deletes the agent (below, "Nothing is lost") | same |
| `locate` | no | `{ agent? }` | `{ runtime: { home, profile? }, home?, work?, files?: { path, at }[] }`: where the runtime keeps its state (`runtime`, section 2.3) and, with an agent, where the agent's own folder (`home`), its working folder (`work`) and each of its chart files are, absolute; one folder on a runtime that has one |
| `bind` | yes | `{ kind: "mind" \| "channel" \| "browser" \| "transcription", provider, primary?, agent?, args? }`; a secret only in `ctx.secrets`; `primary` (a mind or a channel, default `false`, below). A channel group of a space (alta-spaces-0.1 §3): `args.group`, its runtime name (`<space>--<talk id>`, the talk id alone in `default`), kept as its own group; the check `channel { id, group, agent? }` reads that group, and with `agent` that agent's route in it. An adapter that cannot keep several groups of one provider answers `unsupported`. A site of a browser need bound to `agent-chrome` (RFC 0038): `{ kind: "browser", provider: "agent-chrome", args: { site } }` signs the owner in to the site in the agent's own browser profile (OpenClaw: `browser.signin`), its proof `browser { site }`; an adapter without a browser profile of its own answers `unsupported` | same |
| `automation.set` | yes | `{ chart, agent, key, state: "on" \| "off" \| "once", owner?: Owner }` | same |
| `check` | no | `{ type, … }` one check of the closed list the adapter answers (section 4) | `{ status: "pass" \| "fail" \| "unverifiable", detail, reason? }`; `reason: "outdated"` on a `fail`: what is there works and waits for the version Alta ships |
| `repair` | yes | `{ kind, args }` one repair kind of its `repairs` | plan, apply, check as above |
| `send` | yes | `{ agent, text, session?, dir?, timeoutMs? }` (the text arrives on standard input of the runtime, never in argv; `agent`: any agent's runtime name; `text`: 16000 characters at most, a thread's turn and the engine's framing; `session`: a key of the agent's session the turn goes to, in lower case, e.g. one per step of a flow or `alta-thread-<thread id>`, absent for its main session; an adapter that has no sessions may ignore it; `dir`: with `session`, the absolute folder the turn works in, a flow's run: the file tools of an agent held to its own folder (§6) open that folder in this session, and no other; `timeoutMs`: how long the sender waits for the answer, e.g. the `timeout` of a flow's step, 3 minutes when absent, 48 hours at most) | `Result` `{ ok, reply?, error?, running? }`: `reply` at most 8000 characters (the adapter's cut); `running: true` when the turn ended while agents it waits for still run |
| `mcp.set` | yes | `McpInput` (below); `state: "off"` takes the server away; a secret only in `ctx.secrets` | plan, apply, check as above |
| `observe` | no | `{}` | `Observe` (section 3.2): every agent, automation and skill the runtime holds on the target |

`RenderInput` is everything the runtime needs, resolved by the server from the installed chart and its release, so an
adapter never reads Alta's files and can run in another process:

```
RenderInput {
  chart: string, agent: string                  agent: the agent's runtime name (alta-spaces-0.1 §5): its id in the
                                                machine scope and in `default`, `<space>--<id>` in another space; the
                                                automations' keys likewise
  owner: Owner                                  the owner label to write on the agent and its automations (§3.2):
                                                { chart, revision, space? } of the release; given by the server, never
                                                a chart
  name?: Text                                   the agent's name: its chart entry's `name`; for the runtime's own
                                                main agent (`agent: "main"`, executor agent.render-main), a string:
                                                the system chart's `main.name` resolved (alta-chart §9, "The main agent")
  files: { path, text }[]                       its chart files, render marks replaced by the release's `render` values
                                                (alta-chart §9, "Render marks"), paths relative to its workspace
  model?: string                                the model id its mind resolves to (below); absent, the runtime's default
  modelDefault?: true                           with `model`: the runtime's own default model wins when it is one of the
                                                same provider (below)
  tools?: { allow: AltaTool[], deny: AltaTool[] } Alta tools (section 6), never a runtime's own names; absent only
                                                when the chart gives the agent no permissions (the runtime's default);
                                                a tool of a server the chart declares or uses is written with the
                                                server's runtime name in the instance's scope
                                                (`mcp.<space>--<server>.<tool>`, RFC 0035)
  exec?: { mode: "allowlist" | "ask" | "full", programs?: string[] }   a chart's `deny` is an allowlist with no program
  skills?: { id, dir? }[]                       skills to give it: `dir` an absolute folder the server unpacked; no
                                                `dir`, `id` is a reference the runtime fetches from its own hub. With
                                                `files`: the chart's own skills its entry lists (alta-chart §9,
                                                `agents[].skills`), each `{ id: slug, dir }`, copied into the agent's
                                                own skills (OpenClaw: <workspace>/skills/<id>/; Hermes:
                                                <profile>/skills/<id>/)
  voice?: { program, args: string[] }           the voice the agent answers with (its entry's `voice`, a speech need, once
                                                bound): the absolute path of a program and its first arguments. The
                                                runtime adds `-` and the path of an audio file: the program says aloud in
                                                that file the text of its standard input, and exits 0. Absent, the agent
                                                writes only, and a voice given before is taken away
  automations?: { key, title: Text, when: { cron, tz? } | { every }, text, optional }[]
                                                its automations, created off; `text` the message, render marks replaced,
                                                trimmed, 16000 characters at most after what the engine puts
                                                before it; a daily HH:MM is a cron in the owner's zone. One the
                                                engine does not create (no schedule: a runtime's own block, §7)
                                                is not in the list
  alta?: string                                 the runtime name of the instance's own Alta server (`alta-<10 hex>`,
                                                alta-spaces-0.1 §8), when an agent of the chart allows one of its tools:
                                                the adapter writes it for every unit of the server `alta` (below)
  main?: true                                   the agent is the runtime's own main agent (`agent: "main"`, RFC 0032:
                                                the agent of a chart's `space.main` role where the main agent holds it):
                                                the adapter gives the main agent `skills` and creates `automations` for
                                                it, and writes nothing else: no file (`files` is empty), no model, no
                                                identity, no tool policy, no channel; the rest of the main agent's config
                                                stays byte for byte as it was
  host?: { owner, name?, tools?, alta?, instanceAgents }  the agent is there already, made by another chart (`agent`: its runtime
                                                name; never `main`), and gets a plugin installed alone (alta-plugin-0.1
                                                §8): the adapter gives it `skills`, and writes its tools again as
                                                `host.tools` with the plugin's own (`tools.allow`) added, when `host`
                                                has `tools`; nothing else of it is written (`files` is empty)
  instanceAgents?: string[]                     the runtime names of every agent of the instance, this one included:
                                                the only agents the runtime may let it send to or start (its multi
                                                tools); an adapter writes that limit for every agent it renders, so no
                                                agent reaches an agent of another instance (RFC 0020 §6)
}
```

**`bind { kind: "mind", provider, primary }`** (RFC 0028 §4). With `primary: true` the runtime's default model becomes
the provider's (its `strong` tier, or the model of the machine for `local`): only the bind part of a chart of kind
`system` passes it, so one chart decides what the runtime thinks with by default. With `primary` absent or `false`
the runtime can think with the provider, its default model unchanged: several minds live in one runtime, and each
agent is given its own (`RenderInput.model`). For OpenClaw: `claude` and `codex` the same login without
`--set-default`, `gemini` a restart of the Gateway so it reads the key (`alta-mind-key`), `antigravity` its plugin `@openclaw/acpx` (which runs the Antigravity CLI, `agy acp`) then a restart of the Gateway, `local` the model downloaded
when missing.

**`bind { kind: "channel", provider, primary: true, args: { to } }`** (RFC 0041). The runtime sends the messages no
conversation asked for (automations, reminders, alerts) to `to` on that channel; a reply still goes back where its
message came from, and an automation that names its own route keeps it. `to` is the address of the person paired on
the channel, as the pairing answered it (below); the server keeps it (`~/.local/state/alta/paired.json`, mode 600,
never in the machine's document, a log or the run journal) and adds it, so a runtime changed later is told the same.
Only the bind part of a chart of kind `system` passes it, for its channel need, after the pairing. Without `to` the
adapter refuses (nobody paired yet), except on WhatsApp: nobody is paired there, the owner is the number linked, so the
adapter reads that number from the runtime and sends to its chat with itself. Proof: `channel { id, state: "default" }`. For OpenClaw: `cron.delivery`
`{ channel, to }` (its route fields only) (Telegram the user id, Slack and Discord `user:<id>`, WhatsApp `self.e164` of
`openclaw channels status --channel whatsapp --json`); for Hermes: `TELEGRAM_HOME_CHANNEL` in its `.env`, the Telegram user id;
an adapter that cannot set it refuses the input.

**The pairing answers who** (RFC 0041). `bind { kind: "channel", provider, args: { code } }` in `apply` answers
`Result` with `who`: the address of the sender whose request carried the code, as the channel names it (OpenClaw: the
request's `id` in `openclaw pairing list <channel> --json`, the value it adds to the channel's `allowFrom`; Hermes: the user its
store `telegram-approved.json` gained). The
server keeps it and leaves it out of the run's result. An adapter that cannot tell answers without `who`.

**`RenderInput.model`** is resolved by the server for every form of a chart's `agents[].model` (RFC 0028 §5):

| `agents[].model` | `RenderInput.model` |
|---|---|
| `{ "id": "provider/model" }` | that id |
| `{ "from": "$value" }` | the value, when set |
| `"need:<id>"`, the need pinned with `model` | the need's `model` |
| `"need:<id>"`, bound to `claude`, `codex`, `gemini` or `antigravity` | the bound provider's model of the need's tier (`tiers[<tier, else "strong">]`, alta-chart §4a; `tierModel`) |
| `"need:<id>"`, bound to `local` | `ollama/<the model of the machine>` (the rule of the engine's part `mind`) |
| `"need:<id>"`, not bound (an optional need left out) | absent: the runtime's default |
| `{ "decision": … }` | absent |

**The model the machine is set on comes first.** A need that pins no model and asks for no tier but the default one,
`strong`, gives `modelDefault: true` beside `model`. The adapter then compares the runtime's default model with `model`:
of the same provider, the agent thinks with the runtime's default (with no model of its own where the runtime can do
so, and it follows a later change of that setting; else the default's name, at each render); of another provider, or
with no default set, the agent gets `model`. A `light`, `mid` or `strongest` need keeps its tier's model. An agent
already on the runtime gets the model of its last render too.

The bindings are the release's, so a change of provider on the chart's page reaches the agent at its next render,
without a new install.

`McpInput` is one MCP server of an installed chart (alta-chart §10a), resolved by the server
([`server/runtimes/mcp-input.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runtimes/mcp-input.mjs)) from the chart and its release:

```
McpInput {
  chart: string, server: string                 the chart, and the server's id under its `mcp`
  owner: Owner                                  the chart's label (§3.2); a server shared with the space
                                                (`share: "space"`, or the last user's removal) carries the space's
                                                label: `space` always, and `share: "space"`
  name: string                                  the name to register it under: the server's runtime name
                                                (alta-spaces-0.1 §5: its id, or `<space>--<id>` in a space other than
                                                `default`, 30 characters at most); an instance's Alta server: `alta-<10 hex>`
  stdio?: { command, args: string[], env: { <NAME>: string | { secret: "<arg>" } } }
                                                a server the runtime starts: npm `npx -y --prefer-offline <package>@<version>`, PyPI
                                                `uvx <package>==<version>`; the absolute path found on the machine,
                                                else the program's name
  http?:  { url, transport, headers: { <Name>: string | { secret: "<arg>", prefix?: "Bearer " } } }
  agents?: string[]                             the runtime names of the instance's agents that allow one of its tools
                                                (Alta's server: one of the tools it serves); a runtime that hands a
                                                server to every agent unless told gives it to these only. Absent for a
                                                server shared with the space (`share: "space"`)
  secrets: { arg, label: Text }[]               the run's secret arguments (`secret1` … `secret4`) and their words
  state?: "off"                                 the removal (executor `mcp.remove`)
  error?: string                                the server could not resolve it: the plan card says why, apply refuses
}
```

A `{ secret: "<arg>" }` names the run's secret of that argument (`ctx.secrets[arg]`, a Buffer given once): the adapter
writes it to the runtime's own secret store and gives the runtime a reference to it, never the value in its config,
an argv or a log. A secret not given keeps the one the adapter wrote before; none at all refuses the apply. The adapter
keeps which servers it registered for which chart: a server of the same name it did not register is replaced only once
the card says so, and put back by the undo; `state: "off"` never takes away a server another chart or the owner
registered. The proof is the check `mcp { server, url? }`: the server is saved in the runtime's config and on, and,
with `url`, saved at that address; read from the config only (the server is never started by a check). OpenClaw reads
`url` with `openclaw mcp show <name> --json` (headers and env values hidden by OpenClaw). OpenClaw: `openclaw mcp set <name> <json>` (a name of 30
characters at most: OpenClaw cuts a server's part of a tool's name to 30 and the whole name to 64; `codex.agents` from
`agents`) with `${ALTA_MCP_…}` references, the secrets in `~/.openclaw/.env` (0600; the Gateway restarts once to read them), `openclaw mcp unset`,
`openclaw mcp status --json`; its record is `~/.openclaw/alta-mcp.json`, with the entry saved: the undo of a change of the chart's own server
puts that entry back. Hermes: `hermes [-p <agent>] config set mcp_servers.<name> <json>` in the profile of each agent of
`agents` (absent: every agent), with the tools its chart allows (`tools.include`), the secrets in the `.env` of those profiles (the running
gateway reads both within a minute), `config unset`; its record is `~/.hermes/alta-mcp.json`; a server it did not register is
refused, never replaced.

**Alta's own server of an instance** (alta-spaces-0.1 §8) reaches the adapter as any server: `alta.connect` sends
`mcp.set` the step `mcp.add { chart, server: "alta" }` with `name: "alta-<10 hex>"`, `http: { url:
"http://127.0.0.1:<port>/mcp", transport: "streamable-http", headers: { Authorization: { secret: "secret1", prefix:
"Bearer " } } }` and the instance's token in `ctx.secrets.secret1`; `alta.disconnect` the step `mcp.remove` with
`state: "off"`. Its proof is the check `alta-mcp`, which reads the adapter's `mcp { server, url }` with that name and
the address of the owner's server now (the port the machine keeps, alta-server-0.1): an entry at an older port fails.

The server builds it ([`server/runtimes/render-input.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runtimes/render-input.mjs), `renderInput({ chart, agent })`) when a step `agent.create
{ chart, agent }` runs. When it cannot (the chart is not installed, has no such agent), the verb gets `{ chart, agent,
error }` instead, so the plan card says why and `apply` refuses. `locate` answers at once (not a promise) in an
adapter of the server's process: the server reads agent files synchronously.

**The runtime's main agent.** `agent.render { chart?, agent: "main", name }`, with no `files`, gives the runtime's own
main agent its name and changes nothing else: the agent already exists, the verb never creates nor removes it. The
executor `agent.render-main { name }` routes to it: the part `main` a system chart's field `main` generates
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9, "The main agent"), its `name` resolved from the release's values like any
part's arguments. The adapter's `plan` says what it writes, its `apply` reads the name before and its `undo` puts it back; the proof is
`identity`. A runtime with no name for its main agent refuses it in `validate`. Hermes: the sentence of `~/.hermes/SOUL.md` that says who the agent is.

A verb that only writes skills (`skill.install`) sends `{ chart?, agent, skills, owner?: Owner }` with `files` and
`tools` absent: the adapter changes nothing else. When a chart's part installs the skill, the step names the chart and
the server adds its `owner` label (§3.2), which the adapter writes on the skill. `automation.set` names the agent because a runtime may keep its schedules per agent;
the adapter keeps its own map from `(chart, key)` to the runtime's job. The server adds the automation's `owner` label
when one installed chart declares its key (§3.2).

`PlanCard` and `Result` are the shapes of the executors' cards and runs ([runs-routes-checks](runs-routes-checks)):
`{ title, why, command, writes[], undo, note? }` and `{ ok, error?, job? }`.

**`planIntegrity`.** A writing verb's `plan` also returns `planIntegrity`: the sha256 of the canonical JSON (object
keys sorted at every depth) of `{ card, probe }`, the plan card and the live state it was drawn from. `apply` may take
it back in its input: it then plans again, and when the fresh `planIntegrity` differs it changes nothing and answers
`{ ok: false, error: "the state changed since the plan; plan again" }`. Optional for now: an `apply` without it runs
as before.

### 3.1 Targets

A chart never says where it runs. A **target** is a machine a release is installed on, named by an id (`^[a-z][a-z0-9-]{0,31}$`);
`local` is this machine, and today the only one. This machine's own name, the one a document about it carries, is
`target = "…"` in `~/.config/alta/system.toml`: the server writes it on first start when absent (`m-` and six random
lower-case letters or digits), on the owner's machine and on a hosted machine alike, with or without an install; the
owner may rename it, and a value that is there, valid or not, is never rewritten. It
is never a serial number, a user name or `local`, which stays the word for "this machine" in a verb's context
([`server/lib/target.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/target.mjs)). The format is written so that one release can later span several
targets (a cluster), with no change to a chart:

- Every verb gets its target in its context (`ctx.target`, never in the JSON input, beside the run's signal,
  secrets and the owner's runtime profile `ctx.profile`, section 2.3); absent, `local`. An answer that concerns a machine may name it (`target`); absent, it is the target the
  verb was called with. The dispatcher refuses any target but `local` today (`RuntimeTarget`).
- `detect`, proofs, repairs, conditions, the release's `runtime` record and its version are **per target**.
- The rules written "on a machine" (one apply at a time, one owner per service, the services registry, the guard loop,
  jobs) hold **per target**.
- Locality (§5.4) and resources (alta-chart §6) are computed per target, from that target's runtime and host.

### 3.2 `observe` and the owner label

`observe` is the one read of what the runtime holds, for the comparison of a release with the machine (its sync). It
is read only, and closed:

```
observe {} → Observe {
  agents:      "unknown" | [ { agent, owner?: Owner, present: boolean } ]
  automations: "unknown" | [ { key, agent?, owner?: Owner, state: "on" | "off" | "unknown",
                               lastRun?: { at: ISO date, ok: boolean | "unknown" }, next?: ISO date } ]
  skills:      "unknown" | [ { id, agent?, owner?: Owner, present: boolean, version?: string } ]
}
Owner { chart: "<chart id>", revision: number, space?: "<space id>", project?: "<project id>" }
```

- **A closed answer.** These keys and no other (`OBSERVE_KINDS`, [`core/runtimes/observe.ts`](/reference/advanced/core-api/runtimes-observe)). A runtime that cannot
  tell answers `"unknown"`, for a list or for a field typed so; it invents nothing. `agent`, `key` and `id` are the
  runtime's own names, one word each (`OBJECT_NAME`); dates are ISO 8601 with their zone; one entry per object (an
  automation's or a skill's `agent` and its name; an agent's name). A skill with no `agent` is one the runtime's main
  agent holds (installed for every agent); a skill an agent can use, its own folder's included (one a chart gave it,
  [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9, RFC 0027), is listed with that `agent`, its runtime name. An adapter that
  cannot read one agent's skills answers `"unknown"` for the whole list.
- **Everything the runtime holds.** It lists every agent, automation and skill on its target, from a chart or not. The
  input is always `{}`: the answer is never filtered by chart. The adapter does not know what a chart contains and
  never reads a release record: the server compares.
- **The owner label.** Each agent, automation or skill a chart created carries `Owner`: the chart's id and the release
  revision it was last written for, and the space of the instance (`space`, a space id of
  [alta-spaces-0.1](alta-spaces-0.1); absent for the machine scope), and its project when the instance is one of a
  project (`project`, always with `space`). A label with no `space` is read as the release
  of that chart in `default` or the machine scope, whichever exists. The server gives it, from the release record: `owner` in `RenderInput` (the agent
  and its automations), in `automation.set` (the chart that declares that key) and in a skill install (the chart whose
  part runs it). The adapter writes it when it
  creates or changes the object (`agent.render`, an automation of `RenderInput`, `automation.set`, a skill install
  that names its chart) and returns it in `observe`. Where it keeps it is the adapter's matter: a field of the runtime
  when it has one, else the adapter's own map. A chart cannot write a label. What has no label is **outside any
  chart** (an agent made by hand in the runtime): it is listed, and never touched.
- **An object of the space.** A server shared with the space (RFC 0020 §9) belongs to
  the space, not to the chart whose step registered it: its label in `McpInput` adds `share: "space"` to the label of
  that instance (`space` then always given, `default` included). The adapter keeps it with the server and treats a
  later step whose label says `share: "space"` and the same `space` as its own: it may change the server or take it
  away, whichever instance registered it. A label without `share` never touches a server of the space, and a label
  of another space never does. The server, not the adapter, decides when it goes: the removal of an instance leaves
  it while another instance of the space declares or uses it (the plan's `keep`), and the last one's removal takes
  it away (`mcp.remove`; for an instance that only uses it, the step `undo-uses-<server>`). `observe` does not list
  MCP servers, so `share` never appears in its answer.
- **It costs nothing**, like an `alive` proof: local state or the runtime's own status command, no model call, no
  network beyond `127.0.0.1`.
- **No secret, no account, no model name, no file content** (the rules below). An agent has no `model` field.
- **The dispatcher** (`observe(id?, ctx?)`, [`server/runtimes/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runtimes/index.mjs)) calls it with the target in `ctx.target`
  (another target than `local` is refused, `RuntimeTarget`) and hands on a closed answer (`closeObserve`): an adapter
  **without the verb** answers `"unknown"` for the three lists, and so does an adapter that fails; a list that is not
  of the shape above becomes `"unknown"`, keys outside it are dropped. The objects of an `"unknown"` list are
  `sync: unknown`, never `synced`.

Rules of an answer (`observeProblems`, rule ids `observe.*`; the conformance, `observeConformance`):

| Id | Says |
|---|---|
| `observe.key` | a key outside the closed answer, an item, an owner label or a last run |
| `observe.shape` | a list missing, a list that is neither a list nor `"unknown"`, a field of the wrong type, a name that is not one word |
| `observe.owner` | an owner label whose `chart` is not a chart id, whose `revision` is not a whole number from 1, or whose `space` is not a space id |
| `observe.date` | `lastRun.at` or `next` that is not an ISO 8601 date and time with its zone |
| `observe.duplicate` | the same object listed twice |
| `observe.stable` | (conformance) two answers in a row differ |
| `observe.private` | (conformance) the answer holds a model id, an account or a line of a file the adapter was given |

The conformance charts say what `observe` shows once their agents are rendered (`runtimes/conformance/expect.json`,
`observe.after`): each agent present and each automation listed, with the chart's label, or that list `"unknown"`.

Rules, for every adapter:

- **Not read is not empty.** An `apply` or an `undo` that writes from what the runtime holds (a list of routes, who may
  write, a server's entry) tells "never set" from "did not answer" (a lock, a command cut short, nothing printed), and
  on the second one writes nothing and answers `{ ok: false, error }`.
- **Idempotent.** `apply` twice is `apply` once. `plan` after `apply` says there is nothing to do.
- **An agent keeps what it wrote.** `agent.render` of an agent the runtime already has (a new revision, a changed value)
  writes only what the chart gives it: a file or a skill it replaces goes to the archive first, and everything else in
  the agent's folders (its memory, its notes, a skill it was given since) stays where it is.
- **Nothing is lost.** What an adapter takes away moves to `~/.local/share/archive/<date>/<runtime id>/`. When the
  runtime's own command deletes something along (OpenClaw's `agents delete` deletes the agent's workspace, its state
  and its conversations), the adapter copies what the agent wrote (its working folder) into the archive first: into
  `agent.remove`'s `archive` when given, else its runtime's folder of the archive; the run fails, and nothing is
  deleted, when the copy does not hold every file. Its card names the copy's place and what the runtime then deletes.
  `agent.remove` ends well only once the copy is there and the runtime no longer lists the agent. A folder of the
  runtime's own that the delete leaves empty may be removed when it is empty; one that is not empty stays.
- **No secret, no account, no model name** in any answer, any `detail`, any card. A secret never travels in a verb's
  JSON input: the dispatcher hands it in `ctx.secrets` (`{ <name>: value }`, the run's secrets), and the adapter writes
  it to the program's standard input or the runtime's own secret store (a file of mode 0600), never argv, never a log
  (AGENTS.md §2).
- **`alive` proofs cost nothing**: a `check` of a type marked `cheap` reads local state or the runtime's own status
  command, never a model call, never the network beyond `127.0.0.1` (a version read from the install, not from a
  command that looks for updates). Whether an agent answers costs a turn: it is never an `alive` proof.
- **Long work is a job** (alta-chart §11, "Jobs"): `runtime.install` and `runtime.update` are executors with `job: true`;
  an adapter whose install takes more than a few seconds answers `apply` with `{ ok: true, job }` and the job's file
  says the rest; a quick one may still answer `{ ok: true }`.
- **Closed lists.** An adapter accepts only the inputs above; it never runs anything a chart names as code (the `x-<id>`
  block is data the adapter reads, section 7).

### 3.3 Phones: `phones`, `phone.see`, `phone.act`

Proposal: RFC 0036 (`rfcs/0036-phones.md`). A **phone** is a device paired to the runtime whose screen an agent may
see and act on. The runtime holds the pairing; Alta holds the guards (the step's lease, [alta-flow-0.1](alta-flow-0.1)
§4 `phone`, served by `phone.see` and `phone.act` of Alta's own server). These three verbs are called by the server
only: never by a chart, a step or an agent.

| Verb | Writes | Input | Output |
|---|---|---|---|
| `phones` | no | `{}` | `{ phones: Phone[] }`, or `"unknown"` when the runtime cannot tell (it does not answer) |
| `phone.see` | no | `{ node }` | `Screen`, or `{ error, code }` |
| `phone.act` | the phone, never the machine | `{ node, snapshotId, action }` | `{ code, message? }`, or `{ error, code }` |

```
Phone {
  id: string                                the runtime's id of the device (OpenClaw: its node id)
  name: string                              its name as the owner gave it, 64 characters at most
  model?: string                            its model, as the device says it
  connected: boolean                        reachable now
  accessibility: boolean                    it declares the screen's two commands: it can be seen and acted on
  lastSeen?: ISO date                       when it was last connected or seen
}
Screen {
  snapshotId: string                        names this observation; an act names the one it was drawn from
  package: string | null                    the app in front (an Android package id)
  windowTitle?: string | null
  nodes: { ref, parentRef?, role, text?, contentDescription?, viewId?, bounds: [l, t, r, b],
           flags: { clickable?, enabled?, focused?, password?, … }, actions: string[] }[]    400 at most
}
Action =                                    one act, the closed list of the phone's own command
  { type: "activate", ref } | { type: "set_text", ref, text } | { type: "scroll", ref, direction: "forward" | "backward" }
  | { type: "tap", x, y } | { type: "swipe", x1, y1, x2, y2, durationMs }
  | { type: "global_action", name: "back" | "home" | "recents" | "notifications" } | { type: "wait", ms }
```

`phone.act` answers the phone's own outcome: `code` `ok`, or one that asks for a new observation (`target_stale`,
`target_not_found`, `secure_content`, `package_changed`), or another the phone said; the adapter never retries an
act. A device that cannot be reached is `{ error, code: "PhoneUnreachable" }`. `phone.act` has one mode, `apply`: the
owner's agreement is the step's (its `phone` and its `covers`, reviewed by a person, RFC 0036), held by the server's
guards before the verb is called; it changes nothing on the machine.

OpenClaw: a phone is a node of its Gateway whose platform or device family is Android, read from `openclaw nodes
status --json` (read only); `accessibility` is true when the node declares both `mobile.ui.observe` and
`mobile.ui.act` (OpenClaw's Android app declares them only while its Accessibility Control is on). `phone.see` is
`openclaw nodes invoke --node <id> --command mobile.ui.observe --params {}`, `phone.act` the same with `mobile.ui.act`
and `--params {"snapshotId":…,"action":…}`: a constant argv, the JSON one argument, never a shell. The answer of
`nodes invoke` is `{ ok, payload | payloadJSON }`. Verified with OpenClaw 2026.12.10 and 2026.12.12.

### 3.4 Accounts: `accounts`, `account.set`

Proposal: RFC 0039 (`rfcs/0039-accounts-rotation-fallback.md`). An **account** is one login of a mind's provider that
the runtime keeps (OpenClaw: an auth profile). The runtime uses a provider's accounts in an order and switches to the
next only when one reaches its limit; Alta keeps the owner's order and how the first comes back in its accounts file
(`~/.config/alta/accounts.json`, `alta.accounts/0.1`, mode 600, no secret) and shows them in the document
([alta-system-1](alta-system-1) §3b `accounts`). Both verbs are called by the server only.

| Verb | Writes | Input | Output |
|---|---|---|---|
| `accounts` | no | `{}` | `{ accounts: { <provider>: RuntimeAccount[] } }`, by Alta's provider id, in the runtime's order; a provider the agents reach only through the runtime's own logins is listed even with none (an empty list: not connected, whatever another program's sign-in says); another provider with no login is left out |
| `account.set` | yes | `{ state: "add", provider, account? }` (with `account`: that login signed in again, same id), `{ state: "order", provider, order: string[] }` or `{ state: "remove", provider, account }` | plan, apply, check as above |

```
RuntimeAccount {
  id: string                                <provider>:<name>, the runtime's id of the login
  who?: string                              the account as its provider names it (an address, "API key"); never a secret
  plan?: string                             as the provider says it
  limitedUntil?: ISO date                   until when the runtime will not use it (a limit, a cooldown)
  signedOut?: boolean                       its sign-in ended and the runtime cannot renew it
}
```

`add` opens the runtime's own sign-in in a Terminal window: the secret is typed there, never through Alta. The
executors `account.add`, `account.order` and `account.remove` (capability `setup`) call it.

OpenClaw: every command names `--agent main` (with several agents OpenClaw asks whose auth store; the main agent's
is the shared one the others read through). `accounts` reads `openclaw models auth list --json`, `openclaw models auth order get --provider <p> --json` (the order it uses them in: the list keeps the order they were saved in) and
`openclaw models status --json`, one after the other; a route through another program's own sign-in
(`auth.runtimeAuthRoutes`: Claude through Claude Code, ChatGPT through Codex) keeps no profile and is listed as one
account `<provider>:route-<runtime>`, never put in OpenClaw's order; removing it signs that program out on the machine (`claude auth logout`, `codex logout`), and it is signed in again by that program's own sign-in. Claude and ChatGPT are listed even with no login (an empty list), Gemini, whose key Alta's own key store may hold, only with one. `add` opens a Terminal
window that runs `openclaw models auth paste-token` (Claude, after `claude setup-token`, which prints the token of the
account signed in), `login` (ChatGPT) or `paste-api-key` (Gemini) with `--profile-id <provider>:account-<n>` (the login's own id to sign it in again);
`order` runs `openclaw models auth order set --provider <p> <ids…>` and `remove` runs
`openclaw models auth logout <id> --yes`; the plan of removing the last login of an AI says that the agents using it stop until another is added. Each change runs with the Gateway stopped before (`openclaw gateway stop --force`: OpenClaw writes its
auth store only offline, and asks a confirmation out of a terminal without `--force`) and started again after, also
when the Terminal window is closed or the command interrupted; `claude setup-token` runs before the Gateway stops, so
the agents keep running while the owner signs in. A command refused because OpenClaw's state is under its own
maintenance ("offline maintenance … retry when it finishes") is run again a few times, two seconds apart.
The server reads `accounts` once at its start, on the owner's "Check the sign-ins", and when a run that changed an
account ends; an AI the runtime holds logins of is a connected account, whatever a proof of Alta says, and one it lists with none is not. A login with no
email nor name is named by its profile (`google:account-2` → `account-2`). `claude setup-token` cancelled or failed
ends the Terminal window there, the Gateway untouched. A token or a key is asked by the window itself, typed hidden,
before anything stops, then given to `paste-token` / `paste-api-key` on their standard input: the Gateway is stopped
only for the seconds of the write; nothing typed, the window ends and nothing stops. A Gateway that does not answer
after a change fails the run.

### 3.5 Sessions: the seven session verbs, and ACP

Proposal: RFC "Sessions" (`rfcs/0044-sessions.md`). A **session** is a conversation with one agent, kept by the
runtime. The owner starts one, follows it live, answers what the agent asks and finds every session of the runtime
in one list, through the routes `/api/sessions` of the server ([runs-routes-checks](runs-routes-checks),
"Sessions"). Between the server and an adapter, the contract for sessions is **ACP**, the Agent Client Protocol
(https://agentclientprotocol.com): the verbs below are ACP's methods under the names of this page, and what they
carry is ACP's own objects, as they are. What ACP does not give is not in the contract: no channel a session came
from, no state of a session the server did not open, no terminal.

These verbs are called by the server only: never by a chart, a step or an agent. They have one mode. An adapter
answers all seven or none: with one missing, the server answers `support: "none"` and calls none of them. They go
with no capability of the manifest: a chart never asks for sessions.

| Verb | ACP | Input | Output |
|---|---|---|---|
| `session.list` | `session/list` | `{ cursor? }` | `{ sessions: RuntimeSession[], next? }`: one page, newest first; `next` the cursor of the page after |
| `session.new` | `session/new` | `{ agent, cwd }` (`agent`: its runtime name; `cwd`: an absolute folder) | `{ session, modes? }`: the new session's id; the session is held open |
| `session.load` | `session/load` | `{ session, cwd }` | `{ modes? }`: the session is held open; its history comes as updates before the answer |
| `session.prompt` | `session/prompt` | `{ session, text, context? }` (`text`: 16000 characters at most, as `send`; on the program's standard input, never in argv; `context`: 1 to 16000 characters, below) | `{ stop }` when the turn ends: ACP's stop reason (`end_turn`, `max_tokens`, `max_turn_requests`, `refusal`, `cancelled`) |
| `session.mode` | `session/set_mode` | `{ session, mode }` | `{}` |
| `session.cancel` | `session/cancel` | `{ session }` | `{}`: the turn that runs is asked to stop and ends with `stop: "cancelled"` |
| `session.close` | `session/close` | `{ session }` | `{}`: the session is no longer held; it stays in the runtime |

```
RuntimeSession {
  id: string                                the runtime's own id of the session, 300 characters at most
  agent?: string                            the runtime name of its agent; absent when the runtime cannot tell
                                            (the server then lists no row for it)
  title?: string                            the runtime's title, one line
  at?: ISO date                             its last activity
  cwd?: string                              its folder, absolute, when the runtime keeps one
  work?: true                               opened by `send` with a `session` (a flow's step, a turn of a thread): the
                                            agents' work, not a conversation with the owner. The server lists it only
                                            while it waits for the owner or a page has it open
}
```

**The context of a turn** (RFC 0042, `rfcs/0042-projects-context.md`). `context` is words the server gives the agent
with a turn, before the owner's text and apart from it: what a session started in a project shares with the others
([alta-spaces-0.1](alta-spaces-0.1) §9: the project's instructions and its context files by path). It is not the
owner's words and a page never shows it as such. The server sends it with the first turn of such a session only. An
adapter hands it to the runtime the way the runtime takes it. For a runtime that takes one text per turn, it goes in
that text, before the owner's words, inside a fixed frame (`framedContext`, [`core/sessions/session.ts`](/reference/advanced/core-api/sessions-session)):

```
<session-context>
<the context; the frame's closing word, if it holds one, is taken out>
</session-context>

<the owner's text>
```

The server takes that frame out of an owner's text the runtime replays (`session.load`; `withoutContext`). `context`
empty or over 16000 characters answers `BadInput`. The adapter `openclaw` uses the frame: its bridge keeps one text
per turn.

`modes` is ACP's `SessionModeState`, `{ currentModeId, availableModes: [{ id, name, description? }] }`.

**A held session.** `session.new` and `session.load` open a session and keep it open (for a runtime with an ACP
program: that program, one per session). For as long as it is held, the adapter hands the server what the runtime
says through two things the server lends in `ctx` for the life of the session, which never cross as data:

- `ctx.update(update)`: one ACP `SessionUpdate`, the `update` object of a `session/update` notification, as it is
  (`user_message_chunk`, `agent_message_chunk`, `agent_thought_chunk`, `tool_call`, `tool_call_update`, `plan`,
  `current_mode_update`, `session_info_update`, and the others, which the server leaves aside). Over JSON-RPC: a
  notification.
- `ctx.ask(request)`: one ACP permission request, `{ toolCall, options: [{ optionId, name, kind }] }`
  (`session/request_permission`); it resolves with ACP's `RequestPermissionOutcome`, `{ outcome: "selected",
  optionId }` or `{ outcome: "cancelled" }`. Over JSON-RPC: a request the adapter sends. The answer is the owner's or
  none: with nobody to ask (no `ctx.ask`, no turn of the server running), the adapter answers `cancelled`. Neither
  an adapter nor the server ever answers `selected` on its own.

Rules every adapter follows:

- **A constant argv, never a shell.** What the owner writes reaches the runtime only inside `session/prompt`.
- **The agent gets nothing of the machine through the client.** The adapter says in `initialize` that it reads and
  writes no file and opens no terminal (`clientCapabilities: { fs: { readTextFile: false, writeTextFile: false },
  terminal: false }`), and answers no such request. It sends no MCP server of its own (`mcpServers: []`).
- **One turn at a time in a session.** `session.prompt` while one runs answers `TurnRuns`; the server keeps the
  owner's next text and sends it when the turn ends.
- **Errors** are `{ error, code }`, `error` one line in the runtime's own words: `BadInput`; `SessionClosed` (the
  session is not held, or its program ended: the server opens it again with `session.load` before the next turn);
  `TurnRuns`; `RuntimeRefused` (the runtime answered an error); `RuntimeSilent` (it did not answer in time);
  `LimitReached` with `until` (ISO: the account the agent thinks with is at its limit, and when that ends), or with `retryAt`
  when the program does not say when it ends: a time to try again, never shown as the end. A runtime that
  says a failed turn as words of the agent (OpenClaw: `[OpenClaw interruption] <why>`, then `end_turn`) is read as this
  error: those words are never handed on, live or replayed.
- **Nothing of a text is logged** by an adapter, and no session id, title or text goes in an argv.

What the server makes of ACP for a page ([`core/sessions/session.ts`](/reference/advanced/core-api/sessions-session), `reduceUpdate`, `askOf`, `modesOf`):

| ACP | For a page |
|---|---|
| `user_message_chunk`, `agent_message_chunk` | an item `owner` or `agent`; the chunks of one message are one item, then more text for it. The owner's own text echoed during a turn the server sent is not a second item |
| `agent_thought_chunk` | an item `step` with `tool: "think"`, its title the first words of the thought, `running` until something else comes |
| `tool_call`, `tool_call_update` | an item `step` by `toolCallId`: `title`, `status` (`pending`, `in_progress` → `running`, `completed` → `done`, `failed`), `tool` from `kind` (`delete` and `move` → `edit`, `switch_mode` → `other`), `paths` from `locations` (relative to the session's folder when inside it, `~/…` under the home) |
| `plan` | the plan: `[{ title: content, status }]` (`in_progress` → `running`, `completed` → `done`) |
| `session/request_permission` | the ask: `{ id, title: toolCall.title, step?, options: [{ id: optionId, label: name, kind }] }` (`allow_once` → `allow`, `allow_always` → `allow-always`, `reject_once` → `reject`, `reject_always` → `reject-always`) |
| `SessionModeState`, `current_mode_update` | the modes: `{ current, available: [{ id, title: name }] }` |
| `session_info_update` | the session's title and last activity |
| a turn that ends `cancelled`, or with an error | every step still `pending` or `running` is `failed` |

OpenClaw (`runtimes/openclaw/lib/sessions.mjs`): its own ACP bridge, `openclaw acp`, a constant argv, started in the
home folder with OpenClaw's profile like every program of the adapter; one process per held session, one per list,
ended when the session is closed, the list answered or the server stops. Read in OpenClaw's documentation
(docs/cli/acp.md) and source (src/acp/translator.ts), 2026.12:

- A session of the Gateway is named by its key, `agent:<agent id>:<rest>`. The bridge lists every session with
  `sessionId` = that key and takes the key back in `session/load`: the key is the session's `id`, and its second
  part the session's `agent`. A key of another form names no agent.
- ACP picks no agent: `session.new` sends `session/new` with `_meta.sessionKey: "agent:<agent>:alta-<uuid>"`. The
  bridge answers a `sessionId` of its own for the life of the process, which the adapter keeps beside the key.
- With a key given, the Gateway does not keep the folder of the session, and the bridge lists such a session with
  its own working directory: a listed `cwd` equal to the folder the bridge was started in is left out. A session
  whose title is its key has no title.
- `session/load` replays the owner's and the agent's texts and the thoughts, not past tool calls. The bridge sends
  no `plan` today. Its modes are the Gateway's thought levels (`session/set_mode` sets the level). A permission
  request (an exec approval of the Gateway) comes only during a turn of this bridge. A second `session/prompt` on
  a session cancels the turn that runs, which is why the server sends one at a time.

Not tried on a real OpenClaw yet: the tests run on the fake bridge of [`tests/fakes`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes) ([test-fakes](test-fakes)).

Hermes (`runtimes/hermes/lib/sessions.mjs`): its own ACP program, `hermes [-p <agent>] acp`, a constant argv; one process per
held session, and one per agent for the list, which stays a minute after its last answer. Seen on Hermes Agent 1.0.8
(`runtimes/hermes/README.md`, "Conversations"):

- A program serves one agent, and a session's id does not say whose it is: a session's `id` here is
  `hermes:<agent>:<Hermes' id>`. `session.list` gives those of the main agent and of every agent Alta made, in one page.
- The list holds the sessions opened through ACP: not a channel's, nor a turn of `send`.
- Hermes names a session by the first line it is sent: a title that is the frame of a context is no title.
- Its modes are what the agent may edit without asking.

### 3.6 Automations: the four automation verbs

Proposal: RFC "Automations" (`rfcs/0045-automations.md`). An **automation** is what an agent does on its own, at a
time the runtime keeps: the runtime starts it. A page shows the automations of a space, the times they run and their
runs, and an owner makes one outside any chart, through the routes `/api/automations` of the server
([runs-routes-checks](runs-routes-checks), "Automations").

These verbs are called by the server only: never by a chart, a step or an agent. They have one mode. An adapter
answers all four or none: with one missing, the server answers `support: "none"` and calls none of them. They go with
no capability of the manifest. `automation.set` (§3) is not one of them: it is unchanged and takes any automation.

| Verb | Input | Output |
|---|---|---|
| `automation.list` | `{}` | `{ automations: RuntimeAutomation[] }`: every automation of the runtime, from a chart or not |
| `automation.runs` | `{ key, n? }` (`n`: 1 to 100, 20 when absent) | `{ runs: RuntimeRun[] }`, the newest first |
| `automation.write` | `{ key?, agent, title, when, text, deliver?, owner?: Owner }` (`agent`: its runtime name; `title`: one line, 80 characters at most; `text`: 33000 characters at most, an instruction of 16000 at most and what the server puts before it) | `{ key }`. No `key`: a new automation, on, under a key of the adapter's. `key`: that automation is changed. `key` and `owner`: a chart's own automation, below |
| `automation.remove` | `{ key, owner?: Owner }` | `{}`: the automation is gone; the sessions of its past runs stay in the runtime |

```
When = { cron: string, tz?: string }        five fields: minute hour day-of-month month day-of-week; numbers, *, lists,
                                            ranges and steps; Sunday is 0 or 7; day-of-month and day-of-week both
                                            given: either one. `tz`: an IANA zone; absent, the machine's
     | { every: string }                    a number (1 to 9999) and m, h or d: "30m", "2h", "1d"
     | { at: string }                       one time, ISO with its zone
RuntimeAutomation {
  key: string                               the name `observe` gives the same automation (§3.2)
  agent?: string                            the runtime name of its agent; absent: the server lists no row for it
  owner?: { chart, revision, space?, project? }   the owner label (§3.2), when a chart made it
  fixed?: true                              something declares it (a chart, the engine's install, a part of the
                                            runtime): `automation.write` and `automation.remove` refuse it
                                            without its `owner`
  title?: string                            one line
  when?: When                               absent when something else than the clock starts it
  text?: string                             what the agent is told each time
  state: "on" | "off" | "unknown"
  next?: ISO date                           its next run, only when it is on
  lastRun?: { at: ISO date, status: "ok" | "failed" | "skipped" | "unknown", ms?: number }
  running?: true                            a run is going
  deliver?: boolean                         whether the result is sent to the agent's channel
}
RuntimeRun {
  at: ISO date
  status: "ok" | "failed" | "skipped" | "unknown"
  ms?: number                               how long it took
  summary?: string                          one line, 300 characters at most: the runtime's words
  session?: string                          the runtime's id of the session the run was in (§3.5)
}
```

A failure is `{ error, code }`: `BadInput`, `NoAutomation` (no automation of that key), `ChartOwned`
(`automation.write` with a `key` and `automation.remove` on an automation that is `fixed`: its text and its
times are whoever declares it's), `RuntimeSilent` (the runtime did not answer), `RuntimeRefused` (it answered no, with its own
line). The server checks what a runtime answers field by field ([`core/automations/automation.ts`](/reference/advanced/core-api/automations-automation)) and drops what is
not of its form.

**With `owner`** (RFC 0047), the server writes the automation a chart declares for a role of its project or for the
machine's main agent (`agent: "main"`), under the `key` it gives (`<space>--<project>--<key>`; `<key>`, or
`<space>--<key>` in a space other than `default`). An automation with that key that is not there is made, on; one whose label is of the
same `chart`, `space` and `project` (any `revision`) is changed and keeps its state; any other is `ChartOwned`. The label
is written with it. `automation.remove` with `owner` follows the same rule, takes the label away, and answers `{}` when
the automation is already gone.

**OpenClaw.** `runtimes/openclaw/lib/automations.mjs`, over its scheduler: `openclaw cron list --all --json`,
`cron runs <id> --limit <n> --json`, `cron add`, `cron edit <id>`, `cron rm <id>`. A job is named by its declaration
key when it has one no other job bears, else by its id. A new automation is made under the declaration key
`alta-<10 hex>`, in an isolated session (`--session isolated`), announced (`--announce`) or not (`--no-deliver`); one
time is `--at <ISO> --keep-after-run`. The text is the argument of `--message`: the program takes it no other way. A job
with a declaration key that is not one of these is `fixed`: a chart's, the engine's install's (`alta:<module>:<name>`)
or a part of OpenClaw's (`memory-core:…`). The session of a run is
the job's (`agent:<agent>:cron:<job>`): the `:run:<id>` OpenClaw adds for one run names no session of its list.

Played on a real OpenClaw 2026.12.16 (list, a week, make in a project, change, off and on, run, remove); the tests run
on the fake scheduler of [`tests/fakes`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes) ([test-fakes](test-fakes)).

### 3.7 Listening: `events` and `limits.set`

Proposal: RFC "The engine listens to the runtime" (`rfcs/0048-listen-to-the-runtime.md`). By these two verbs the engine
learns what the runtime does on its own, and the owner's cap of messages ([alta-activity-0.1](alta-activity-0.1) §3)
holds inside the runtime too. They are called by the server only, have one mode and go with no capability of the
manifest. An adapter answers both or none; with one missing the server calls neither. Both are called often: they read
and write files, and run no program.

| Verb | Input | Output |
|---|---|---|
| `events` | `{ after? }` (the `seq` of the last fact read; absent: all that is kept) | `{ events: RuntimeEvent[], last }`, oldest first, 500 at most; `last`: the `seq` of the last one given, else `after`. `"unknown"`: the runtime was never linked |
| `limits.set` | `{ limits: RuntimeLimits }` | `{}` |

```
RuntimeEvent {
  seq: integer                              only grows; the number the next call gives as `after`
  at: ISO date
  name: "turn.failed"                       agent, reason: "limit" | "signed-out" | "error", ms?
      | "approval.asked" | "approval.closed"   agent, approval (its id), session? (the runtime's id, §3.5)
      | "automation.ended"                  automation (its key, §3.6), agent?, status: "done" | "failed" | "skipped", ms?
      | "skill.changed"                     agent, skill (its name), removed?: true
      | "agent.messaged"                    agent (who receives), from (who gives)
      | "agent.capped"                      agent, from, over: "agent" | "space", cap, used
}
RuntimeLimits {
  day: YYYY-MM-DD, tz: <IANA zone>          the owner's day the counts are of
  perAgent, perSpace: integer               the owner's caps
  spaces: { <agent>: <space> }              the agents the engine installed, by runtime name
  rest: <space>                             the space of any other agent
  used: { agents: { <agent>: n }, spaces: { <space>: n } }   the messages of `day`, those of the facts up to `seq` in
  seq: integer                              the last fact counted in `used`
}
```

- A turn is `turn.failed` once the runtime gave up: a retry or a fallback that worked says nothing. `limit`: the account
  has no more use left, or too many requests; `signed-out`: the sign-in ended. A turn that went well is never a fact.
- A fact holds no word of a conversation, no command, no text of an error, no address of a person.
- The runtime counts `used` and the `agent.messaged` it wrote after `seq`, of the owner's day now. When the count has
  reached a cap, the message is not sent, the agent is told why, and `agent.capped` is written. Only a message **from an
  agent** is held: never the owner's own, nor what an automation starts. With no limits given, nothing is held.

The server ([`server/runtimes/listen.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runtimes/listen.mjs), [`core/runtimes/listen.ts`](/reference/advanced/core-api/runtimes-listen), [`core/activity/runtime.ts`](/reference/advanced/core-api/activity-runtime)) calls `events` every 3 seconds, and at each round
of the guard when no server runs. It keeps the last `seq` per runtime in `~/.local/state/alta/runtime-events.json`, says
each fact once as an event of the machine ([alta-event-0.1](alta-event-0.1) §2, source `runtime`, id
`<runtime>.<seq>`; a `skill.changed` is kept in the store first, §3.8), gives `limits.set` when something in it changed, reads the accounts again (§3.4) after a `limit` or a
`signed-out` (first asking their provider, for a `signed-out`, whether it still accepts the accounts the machine's minds are signed in to: the check `signin` with `live`, an account that answered not asked again for 30 minutes), and shows a session of the list `waiting` between its `approval.asked` and its `approval.closed` (one hour
at most). A fact of an agent whose space is gone is dropped.

**The link.** What writes the facts down inside the runtime is the adapter's own. The check
`runtime { id, state: "linked" }` passes when it is there, in the version the adapter ships, and loaded; it fails when
it is absent, and when it is in another version, then with `reason: "outdated"`: what is there works and an update is due,
which is no breakdown (alta-chart §13). It is `unverifiable` when the runtime does not run or is not there. The repair
`runtime.link` puts it there. No other check of the adapter fails because of that version: a channel that works stays
connected while its update is due.

**OpenClaw.** The plugin `alta-link` (`runtimes/openclaw/plugin/`), put in by
`openclaw plugins install <folder> --force --accept-capabilities`: the Gateway loads it while it runs. It listens to the
Gateway's events of runs and automations (`onAgentEvent`, `cron_changed`) and of skills (`skill_changed`), and answers `before_tool_call` for the tools
by which an agent gives work: `sessions_send`, `sessions_spawn`, `sessions_create`. It asks for no access to
conversations and opens no connection. Its folder is `<OpenClaw's home>/alta/` (files of mode 600): `events.jsonl` (1 MB,
one older file kept), `limits.json`, and `link.json`, which says the version loaded and the process that loaded it.
It also serves the tool `alta_memory`, the unit of `memory.use` on OpenClaw, whose own agents keep a note only by writing
files: it reads, keeps and forgets short notes in `MEMORY.md` of the agent's own workspace and nothing else, so an agent
remembers without `fs.write`. OpenClaw puts that file before the agent at the start of a conversation. The tool is optional in
OpenClaw (only an agent whose list names it has it) and always visible to that agent, never behind OpenClaw's tool search.

For `channel.topics` on WhatsApp it makes the community and its groups (`plugin/community.mjs`, the Gateway method
`alta-link.whatsapp.groups`) on the connection OpenClaw's WhatsApp plugin keeps open (`runtime.channel.runtimeContexts`,
capability `connection-controller`): WhatsApp takes one connection per linked device, so a second one is never opened. A
plugin put in or replaced while the Gateway runs does not see that connection (each load has its own `runtimeContexts`), so
the adapter restarts the Gateway: before the QR code when access to the messages is given, when it replaces the plugin while
the messages are read or the groups exist, and when the plugin says it sees no connection though a phone is linked.

For `channel.read` it listens to that same connection (`plugin/messages.mjs`): the recent past the phone sends once, when it
is linked, then each message. It keeps them in `<OpenClaw's home>/alta/whatsapp/messages.db` (mode 600) while
`alta/whatsapp-read.json` says `on`, a year at most, and gives them to the agent `main` alone, by the tool
`whatsapp_messages`, whose result OpenClaw marks as coming from the network. Never kept: a view-once message, a status, a
channel, the owner's own chat, the agents' groups, a discussion left aside. A message deleted in WhatsApp, or that disappears
there, is deleted.

It also holds a WhatsApp message to anyone but the owner (`plugin/outbound.mjs`): the number is the owner's, and OpenClaw
lets an agent start a message to any group, found by a part of its name. A message leaves only to a number of
`channels.whatsapp.allowFrom` (the linked number, which OpenClaw adds) or to a group named in `channels.whatsapp.groups` under
`groupPolicy: "allowlist"`. `message_sending` holds every text (a reply, an automation, `openclaw message send`);
`before_tool_call` on `message` holds an agent's files, polls and reactions too, and a target given by a name, and on `exec`
the plain commands that send those. A check that fails holds the message. Of a message it reads the channel and the address,
and keeps none of its words. Not held: a poll, a reaction or a document sent from a terminal out of an agent, and a program
written to go around it. The check `channel { id: "whatsapp" }` reads this part in the plugin that is in OpenClaw,
whatever its version: it fails when the plugin is absent, and is `unverifiable` when no running Gateway has it loaded.
The other channels do not depend on the plugin.

Played on a real OpenClaw 2026.12.17 on Linux: the repair run by the guard, an account at its limit, an automation that
failed, a message held back, a command that waited for a yes. Not played: OpenClaw on a Mac, a sign-in that ended.

**Hermes.** The plugin `alta-link` (`runtimes/hermes/plugin/`), one copy per profile (`<profile>/plugins/alta-link/`), put in by
`agent.render` and by the repair, and turned on with `hermes -p <agent> plugins enable alta-link`: a gateway that runs loads
it at once. It listens to Hermes' hooks `on_session_end` (a turn, or a job's run), `on_skill_lifecycle`,
`on_human_input_request` and `on_human_input_resolved`, and answers `pre_tool_call` for `message_agent` and `delegate_task`.
Every profile writes to one folder, `~/.hermes/alta/`: the same files as OpenClaw's, with one `link/<agent>.json` per
profile. A job that ends before any turn (its script, a model missing) says nothing.

The plugin also gives the capability `multi-agent`: Hermes' own `message_agent` exists in one chat of its desktop app only,
so the plugin has a tool `agent_send { agent, message }` (toolset `alta`, the unit of `agent.send`), which gives a message to
an agent of `instanceAgents` as the verb `send` does and answers what it replied. An agent that waits for another cannot be
written to by it.

Played on a real Hermes Agent 1.0.8 on Linux: the repair, a team of two agents rendered by the adapter that wrote to each
other, the third message of the day held back by a cap of two, an account at its limit, a job that went well and one that
failed. Not played: Hermes on a Mac, a command that waits for a yes, a sign-in that ended.

### 3.8 What an agent learns: `skill.learned`

Proposal: RFC "Skills the agents learn come into the store" (`rfcs/0049-learned-skills-come-up.md`). A runtime whose
agents write skills for themselves says where they are. Called by the server only, one mode, no capability; it goes with
`events`, whose fact `skill.changed` says when to call it.

| Verb | Input | Output |
|---|---|---|
| `skill.learned` | `{ agent, skill }` (the runtime name of the agent, the skill's name), or `{}` for all of them | `{ skills: { agent, skill, dir }[] }`: `dir`, the skill's folder on this machine. Not there: an empty list. A failure: `{ error, code }` |

Only what an agent learned is given: never a skill a chart, a module or the owner put there. The server keeps each folder
in the store of the machine's skills ([alta-skill-0.1](alta-skill-0.1) §3): each change after a fact, and once all those
learned before it listened (asked again every ten minutes while the runtime does not answer).

**OpenClaw.** What its Skill Workshop holds: `<OpenClaw's home>/agents/<agent>/agent/workshop-skills/<name>/`. One skill is
read on disk; all of them are those its own feed of changes names (`openclaw skills workshop changes --json`), since a
module of the engine may have copied a skill in the same folder. An agent whose folder was moved (`agentDir`) is not read.

Played on a real OpenClaw 2026.12.17 on Linux: a skill learned before the link, one learned after, a change to it, an
earlier version given back to its agent, and the last one given to another agent.

**Hermes.** A skill is in `<profile>/skills/<name>/` or `<profile>/skills/<category>/<name>/`. One skill is read there; all of
them are those `<profile>/skills/.usage.json` says an agent made (`created_by`: `agent` or `learn`), the archived ones aside.
Played on a real Hermes Agent 1.0.8 on Linux: a skill an agent wrote, and a change to it.

### 3.9 Back to a version that worked: `runtime.keep`

Proposal: RFC "A runtime that a new version broke goes back to the one that worked"
(`rfcs/0050-back-to-a-runtime-that-worked.md`). Called by the guard only, one mode, no capability, after the proof whose
repairs name `runtime.rollback` passed.

| Verb | Input | Output |
|---|---|---|
| `runtime.keep` | `{}` | `{ ok: true, kept: boolean, version? }`: `kept`, whether a copy was made now. A failure: `{ ok: false, error }`; the copy before stays |

The adapter copies the runtime's data once a day while it works, and at a new version. It keeps the last copy of the
version that works and the last one of the version before it. The repair `runtime.rollback` then:

1. refuses, changing nothing, when no earlier version is known to have worked, when the present one worked for more than
   a day, or when an update is under way;
2. asks the runtime whether the earlier version reads the data as it is;
3. stops the runtime and, only if it does not, puts the copy in the place of the data, which is moved aside;
4. puts the version back, starts the runtime, and waits until it answers.

A step that fails before the start puts the data back as it was. So does the next run, when the machine stopped in the
middle. What a version cannot answer is all this covers: a runtime that answers while an agent does not is not undone.

**OpenClaw.** Copies in `~/.local/state/alta/runtime/openclaw/` (mode 700): `openclaw backup create
--no-include-workspace --verify`, unpacked by `openclaw backup restore`. The way back is OpenClaw's own, `openclaw update
--tag <version> --yes --no-restart`, whose `--dry-run` says whether the version reads the data; only `openclaw.json` and the
databases are swapped, all from one moment, and what was there goes to `aside/<time>/`. An `openclaw` command that no
longer runs is put back with npm, in the prefix it was in. OpenClaw's automatic updates, when on, are turned off after a
return. What was said since the copy is no longer shown, and WhatsApp may have to be linked again.

Played on a real OpenClaw on Linux, from 2026.12.17 back to 2026.12.10, its data migrated in between, the Gateway started
by a script in place of the system's service. Not played: OpenClaw on a Mac, a real channel.

**Settings that can no longer be read** (RFC 0074). The repair `runtime.settings`, called with the verb `repair`:

1. refuses, changing nothing, while the runtime reads its settings, or when it does not say;
2. asks the runtime itself which of the earlier copies it accepts, the latest first; refuses when it accepts none;
3. keeps the broken file aside, puts the copy in its place in one move, restarts the runtime and waits until it answers.

The settings are never read by the engine, shown or logged. OpenClaw: `openclaw config validate --json` on `openclaw.json`,
then, with `OPENCLAW_CONFIG_PATH`, on `openclaw.json.last-good` (kept by its Gateway at each good start),
`openclaw.json.bak` and the copies of `runtime.keep`; a copy with no `gateway.mode` is an empty shell and is passed over.

Played on a real OpenClaw 2026.12.20 on Linux: the file cut in the middle, the Gateway out, the copy put back, the Gateway
answering again after about 25 seconds, started by a script in place of the system's service. Not played: a Mac.

**A channel that gave up** (RFC 0076). A channel is set up, signed in, and may still not run. The check `channel` says so
with `fail` and the reason `stopped`; it is `unverifiable` while the channel's service cannot be reached from the machine,
or while the channel tries again by itself. The repair `channel.reconnect { channel }`, called with the verb `repair`:

1. refuses, changing nothing, while the channel runs or its service cannot be reached, and when somebody stopped the
   channel, signed it out, or another session took its place;
2. starts each account that gave up, with what it holds: nothing is signed in, paired or changed in the settings;
3. waits until it is connected. One that is not is a failed repair.

OpenClaw: `openclaw channels status --channel <id> --probe --json` gives, per account, `running`, `restartPending`,
`terminalDisconnect`, `healthState`, `reconnectAttempts` and `lastDisconnect.loggedOut`; then `openclaw gateway call
channels.start --params {"channel","accountId"} --json`. Its WhatsApp gives up after 12 tries, about 15 minutes, and is not
started again by its own health monitor. Any other stop is left alone: that monitor starts it again, or somebody
stopped it.

Played on a real OpenClaw 2026.12.20 on Linux, with a WhatsApp account made up and no network: 12 tries in four minutes,
given up, read as stopped, nothing tried while the service is out of reach, then started again and trying. Not played:
the connection that comes back, a Mac.

### 3.10 The public skills: `skill.find` and `skill.read`

Proposal: RFC "An agent is made by talking" (`rfcs/0062-an-agent-made-by-talking.md`). Read only, one mode, no
capability: nothing is installed. Used by [alta-agent-draft-0.1](alta-agent-draft-0.1) §2.

| Verb | Input | Output |
|---|---|---|
| `skill.find` | `{ words }`, 80 characters at most | `{ from: string, skills: { ref, title, summary }[] }`: `from`, the registry's name; 8 skills at most. Or `{ error, code }` |
| `skill.read` | `{ ref }`, a `ref` of `skill.find` | `{ ref, version, by, page, check: { ok, words }, files: string[], texts?: { path, text }[] }`. Or `{ error, code }` |

`check` is what the registry says of that version: `ok` only when it found it clean. `files` names every file; `texts` holds
those of text (`.md`, `.txt`, `.json`, `.yaml`, `.csv`), absent when there are more than 40 or over 512 KB. A text whose
digest is not the one the registry checked is an error, never a text. The caller decides what becomes of a skill: the
adapter only reads.

**OpenClaw.** ClawHub: `openclaw skills search <words> --json`, `openclaw skills verify <ref> --json`, then each text from
`https://clawhub.ai`, of the version that was verified, its SHA-256 compared. **Hermes**: neither.

### 3.11 What alerts the owner: `alerts.set`, `alerts`, `judge`, `alerts.ask` and `alerts.places`

Proposal: RFC "Alert modes" (`rfcs/0095-alert-modes.md`); the rules: [alta-alerts-0.1](alta-alerts-0.1). An agent always
writes; these verbs let its message leave without a sound. Called by the server only, one mode, no capability. A runtime without them alerts at each message.

| Verb | Input | Output |
|---|---|---|
| `alerts.set` | `{ plan: { segments: { from, to, mode, interrupt }[], owner: { <channel>: <address> } } }`: the modes of the days ahead (alta-alerts-0.1 §4), and where the owner reads each channel | `{}` |
| `alerts` | `{ after? }` (the `seq` of the last one read) | `{ quiet: { seq, at, agent, from: string[], source: "agent" \| "automation", channel, text }[], answers: { seq, at, id, answer }[], last }`, oldest first, 500 at most: what left without a sound, and what the people asked answered (`alerts.ask`); `from`, its names: the automation's first, then the agent's id and name. `"unknown"`: the runtime was never linked |
| `judge` | `{ text, timeoutMs? }` (16000 characters at most, on the program's standard input, never in argv; one minute when absent, three at most) | `{ reply }`, 2000 characters at most, or `{ error, code }`: one answer of the main agent's model, with no tool, no conversation and none of the agent's files. When that model runs by the sign-in of another program and the runtime cannot ask it so, that program is asked, by the same sign-in and with the same limits; never a service the agents do not use |
| `alerts.ask` | `{ id, channel, to, text, answers: { id, label, after }[], until, late }`: a message for a person who may take care of it, in a group, with its answers as buttons; `after`, what the message says once that one is given; `late`, after `until` | `{}` once it is sent, or `{ error, code }` |
| `alerts.places` | `{ owner: { <channel>: <address> } }` | `{ places: { channel, to, title? }[] }`: the groups where somebody else than the owner may answer |

- The first answer given before `until` is the one, and the buttons go. An answer is taken only from someone who may already write to the agents in that
  group: asking a person opens nothing to them. No agent sees the message or the answer. `alerts.ask` and `alerts.places` go together, both or none.
- Held: a message to the owner, or to a group, that an agent sends itself or that an automation announces, on a channel that can send without a sound.
  Never held: the answer to the owner's own message, a message to someone else.
- A message leaves without a sound when the segment of now is `none`, or has a criterion whose `always` does not name
  it. The runtime judges nothing else. Outside the segments, and with no plan, every message alerts: an engine that is stopped leaves no
  silence behind it.
- A message is sent once, whatever fails: when the silent sending fails, the runtime's own goes on, with its sound.
- `alerts.set` and `alerts` read and write files, and run no program; `judge` costs a model call. No word of a message is ever in argv.

**OpenClaw.** The plugin `alta-link` (§3.7), on Telegram and Discord: `before_tool_call` on `message` adds OpenClaw's own `silent`; `message_sending`
sends what an automation announces with the channel's adapter and `silent`, then stops OpenClaw's. Its files: `alerts.json` and `quiet.jsonl` (1 MB, one older file kept), mode 600. `judge` is `openclaw infer model run --agent main --gateway --prompt-stdin --json`;
when OpenClaw has no key for Claude (its agents think through Claude Code's sign-in), it is `claude -p` with that sign-in, `--safe-mode --restricted --strict-mcp-config --no-session-persistence` and no tool.
`alerts.ask`, on Telegram: the message in `asks/<id>.json`, then `openclaw gateway call alta-link.ask` with its id; the plugin sends it with `presentation` buttons, and takes the tap
(`registerInteractiveHandler`, namespace `alta`). OpenClaw gives it one only from a sender the group allows, which is why `alerts.places` lists the groups that allow another one than the owner.

**Hermes.** Not there: no hook of Hermes lets a plugin change how a message leaves.

Played on a real OpenClaw 2026.12.17 on Linux with a fake Telegram and a fake model: an answer to the owner with a sound; an automation's
message, by the tool and announced, without one and once; a rule `always` with one; `judge` with no tool given to the model; a person's answer taken, refused, too
late, and one from someone the group does not allow, which changes nothing.

## 4. Routing

The executors and checks a chart names stay the closed lists of [runs-routes-checks](runs-routes-checks). Those that
act on the runtime are **abstract**: the server's dispatcher ([`server/runtimes/`](https://github.com/altasystem-ai/alta/tree/main/server/runtimes)) sends them to the adapter of the
runtime the release is bound to on that target (section 5; outside a chart, the target's runtime: the one recorded
for the machine, else the first of the registry that is installed, else the first of the registry. No runtime id is
written in the dispatcher).

| Executor or check | Verb |
|---|---|
| `runtime.install`, `runtime.update` | `runtime.install`, `runtime.update` |
| `agent.create`, `agent.archive` | `agent.render`, `agent.remove` |
| `skill.install` | `agent.render` with `skills` only (the step's agent, `main` by default), and the `owner` label of the chart whose part it is |
| `skill.give` | `agent.render` with `skills: [{ id, dir }]` only: a skill made on the machine, `dir` the folder of its revision in the store. The adapter copies it into the agent's own skills (`main` too) |
| `agent.render-main` | `agent.render { agent: "main", name }`: the runtime's own main agent's name only |
| `automation.enable`, `automation.disable`, `automation.run` | `automation.set` `on`, `off`, `once` (the automation's agent). For an automation no part creates with its agent (`chart` in the step: a project instance's, or one of the main agent), `automation.enable` is `automation.write` and `automation.disable` is `automation.remove`, with the `owner` label (§3.6) |
| `runtime.bind { kind, provider, primary? }` | `bind { kind, provider, primary }` (a mind: the runtime then can think with it; with `primary`, its default model. A channel, with `primary`: the runtime's destination for automatic messages, the server adding `args.to`, RFC 0041) |
| `channel.connect`, `channel.pair-approve`, `channel.reconnect` | `bind { kind: "channel" }` |
| `channel.group { channel, group, agent, chat?, topic?, name? }` | `bind { kind: "channel", provider, args: { group, agent, chat?, topic?, name? } }`: a space's group (its runtime name `<space>--<talk id>`) routed to one agent: the whole group, one topic, or a topic the bot makes once, named `name` (`topic: "new"`). The owner creates the group and adds the bot (a bot cannot create a group); without `chat` and none kept, the adapter finds the group in what the runtime's own log says of the groups the bot was added to, never by reading the bot's messages in its place, and keeps its address in its own map. The owner (`owner`, the account that paired) may write in the group. The run says the fix when the bot cannot read the group or make topics there |
| `channel.topics { channel, agents? }` | `bind { kind: "channel", provider, args: { topics: true, names, owner?, kept? } }`: the owner's own group, one topic per agent and General for the main agent. `names`: the agents' display names by runtime name; `owner`: the account that paired; `kept: true` only adds the topics missing in a group in place (an agent created later). The plan answers `todo` ([runs-routes-checks](runs-routes-checks#todo)) while the group is not ready; the apply answers the group's id (`chat`), which the server keeps for the owner's alerts and never shows. Applied again, it makes nothing twice. On `whatsapp`, a place is a group of a community, which the runtime makes itself on the link it holds (no `todo`, no `chat`); `agents`, runtime names separated by commas, says which agents get one, and each item of the plan has its `id` |
| `channel.rooms { channel, server?, lang? }` | `bind { kind: "channel", provider, args: { rooms: true, who, server?, lang?, kept? } }`: a channel of its own for each agent on the owner's server, by the bot already connected; `who` is the person paired, added by the server; `kept: true` only adds the channels missing on a server already set up (an agent created later). A runtime that cannot answers a validation problem |
| `channel.read { channel, state, except? }` | `bind { kind: "channel", provider, args: { read: true, state, except? } }`: the owner's own messages on the channel kept on this machine for the main agent (`on`), or no more and the copies deleted (`off`). Who may write to the agents, and to whom they may write, do not change. The plan's `items` are the discussions read and its `kept` those left aside, each with an `id` that is no address; `except` holds such ids, or `none` |
| `transcription.connect` | `bind { kind: "transcription", provider: "local" }`: the server adds where the programs and the model are (`program`, `hear` for a video, `model`) and the owner's speech locale (`locale`), so the adapter reads no file of Alta |
| `agent.message` | `send` |
| `mcp.add`, `mcp.remove` | `mcp.set` with the McpInput of the chart's server (`state: "off"` for the removal) |
| `runtime.config-set`, `runtime.read` | `bind`-free helpers of the adapter: `config.set { path, value }`, a path of `settings` of its manifest; read only |
| repairs `service.restart` of the runtime, `runtime.recover`, `runtime.link`, `runtime.rollback`, `runtime.settings`, `channel.reconnect` | `repair` |
| checks `runtime`, `agent`, `skill`, `channel`, `model`, `config`, `permission`, `identity`, `transcription`, `mcp` | `check` |
| check `file` on an agent's file (`agent:<id>/<path>`) | `locate`, then the server looks whether the file exists |

The checks `runtime { id, state?: "installed" \| "alive" \| "linked" }` and the others answer through the adapter; they keep
their fields. `agent { id, server? }`: with `server` (an MCP server's runtime name, 30 characters at most), the
agent's switches also let it reach a tool of that server; the proof that an agent of one instance never reaches
another instance's Alta server. A check the bound adapter does not answer is `unverifiable`, never `pass`.

No executor and no check routes to the session verbs (§3.5): the routes `/api/sessions` call them. No executor and no check routes to `observe`: the server calls it itself, once per runtime and target, through the
dispatcher (§3.2). The check `automation { key, enabled?, ranWithinHours? }` reads its `automations` so
([runs-routes-checks](runs-routes-checks)): an adapter that cannot tell makes it `unverifiable`.

## 5. Choosing the runtime

### 5.1 The need `runtime`

A chart of kind `agent` or `team` needs a runtime, whether it says so or not: `needs.runtime` is implicit. Written, it
narrows the choice:

```
needs: { runtime: { accept?: string[], prefer?: string[], why?: Text, reuse?: "ask" } }
```

`accept` and `prefer` name runtime ids of the registry (`chart.runtime`; another key, or the need on a chart without an
agent, is `chart.need-runtime`). There is one runtime per target: the
owner's runtime is reused like their mind (alta-chart §4a, rule 4), and the consent step says it in one line: "Morning
brief will run on OpenClaw" / « Point du matin tournera sur OpenClaw ».

`bindRuntime(chart, setup, host?, registry = RUNTIMES, bindings?)` (pure, [`core/runtimes/select.ts`](/reference/advanced/core-api/runtimes-select); `setup` (type `RuntimeSetup`) is
`{ runtime?, versions? }`, the runtime installed and the version `detect` read of each), the first rule that applies:

1. **Candidates**: runtimes of the registry, in `accept`, that run on this host, whose version range meets
   `requires.runtime.<id>` (alta-chart §7), and that `degrade` does not block (section 5.3).
2. **None**: `Blocked`, reason `RuntimeLacks` (a runtime exists but lacks a capability; the sentence names it) or
   `RuntimeMissing` (no runtime fits at all).
3. **The machine's runtime** (the one already installed, `owner.runtime`; before that, the runtime whose chart the installed
   system chart requires for the values chosen, `requires.charts` with `when`) is a candidate: bound, no question. When the
   machine has a runtime that is not a candidate, the chart is `Blocked` with that runtime's reason (`RuntimeLacks` when
   it lacks a capability, else `RuntimeMissing`): one runtime per target, a chart never brings a second one there.
4. **Otherwise** the first by `prefer`, then by the registry's order; its runtime chart is installed first, as a
   requirement (alta-chart §7).

**Changing runtime** is never a repair, an upgrade or a background change: it is a new install of each chart, with its
consent step.

### 5.2 Required capabilities, computed

`requiredCapabilities(chart, bindings?)` (pure, [`core/runtimes/capabilities.ts`](/reference/advanced/core-api/runtimes-capabilities)) reads what the chart names, as
`localityFloor` does. Each entry says where it comes from and whether that source is optional.

| The chart names | Capability |
|---|---|
| an agent (kind `agent`, `team`, or any `agents[]`) | `agent.persistent`, `permissions.tools` |
| an agent with `files` | `agent.files` |
| `skills[]`, a `package.type: "skill"`, a part `skill.install` | `skills` |
| an automation (`automations[]`) | `schedule` (optional when the automation is `optional`) |
| two agents or more, or an agent that allows a multi tool (section 6) | `multi-agent` |
| a channel need, an agent `channel` other than `none`, a channel sign-in or executor | `channel` (optional when the need is) |
| a browser need, or an agent that allows `web.browse` | `browser` (optional when the need is) |
| an agent with `permissions.exec.mode: "allowlist"` | `exec.allowlist` |
| two mind needs or more, a mind need with `model`, a pinned `agents[].model` | `mind.choice` |
| a mind need bound to a local provider (with `bindings`), or pinned to one (a need's `model`, an agent's `model.id`) | `mind.local` |
| a part `transcription.connect` | `transcription` |
| an agent with a `voice` | `voice` (optional when the need is) |
| an agent that allows `phone.see` or `phone.act` | `phones` |
| an MCP server of the chart's `mcp` (alta-chart §10a) | `mcp` |

### 5.3 Degradation, computed

`degrade(required, runtime)` (pure) gives, for each required capability:

| The runtime offers it | Result |
|---|---|
| `native` | installed as written |
| `assisted` | installed; the consent step says "done by Alta for OpenClaw" |
| `none`, and every source is optional | installed **without** that part, automation or need: the release's reason is `RuntimeDegraded`, the consent step lists what is left out |
| `none`, and a source is required | `Blocked`, reason `RuntimeLacks`, the chart greyed with the sentence ("Needs a phone driven by an agent; Hermes cannot reach a phone.") |

The answer is `{ state: "ok" | "degraded" | "blocked", caps: [{ cap, level, result, sources }], leftOut, reasons }`:
`assisted` keeps the state `ok`, `leftOut` lists the fields of the chart installed without (`automations[0]`), and
`reasons` holds the sentences of the consent step in English and French.

Two capabilities never degrade: `permissions.tools` and `exec.allowlist`. A runtime that cannot refuse a denied tool,
or cannot hold an agent to its list of programs, is refused for that chart (`RuntimeLacks`). **A degradation never
widens a permission**: what cannot be enforced is left out, never loosened. An allowed tool the runtime can only give
together with a denied one is **narrowed** (section 6): left out, listed in `leftOut`, the state `degraded`.

### 5.4 Locality

`localityWith(chart, runtime, bindings)` crosses three things: the chart's own level (alta-chart §8), the runtime's
`local` (a runtime that needs an online service of its own makes every chart at least `cloud`), and the providers bound
to the needs. The catalogue's best case "can run 100% local" needs a `local` runtime in the registry that the chart
accepts.

## 6. Tools in permissions

An agent's `permissions.tools.allow` and `deny` name **Alta tools**: one closed vocabulary for every runtime (`TOOLS`,
[`core/runtimes/tools.ts`](/reference/advanced/core-api/runtimes-tools)). A chart never names a runtime's own tool; each adapter's manifest says which of its own
**units** give each Alta tool (`tools.map`). A unit is the smallest thing the runtime switches on or off for one agent:
one tool on OpenClaw, a toolset on Hermes. Every Alta tool has a dot in its name, so it never collides with a
runtime's own.

| Alta tool | The agent can | Floor | Net | Multi | Inner | Peer | OpenClaw |
|---|---|---|---|---|---|---|---|
| `fs.read` | read files of its workspace | | | | | | `read` |
| `fs.write` | write a whole file | | | | | | `write` |
| `fs.edit` | change part of a file | | | | | | `edit` |
| `fs.patch` | apply a patch | | | | | | `apply_patch` |
| `shell.run` | run a program | | | | | | `exec` |
| `shell.process` | follow and stop the programs it started | | | | | | `process` |
| `shell.session` | hold an interactive terminal | ✓ | | | | | `terminal` |
| `code.run` | run code in a sandbox | | | | | | |
| `web.browse` | drive a browser | | ✓ | | | | `browser` |
| `web.search` | search the web | | ✓ | | | | `web_search` |
| `web.fetch` | fetch a web page | | ✓ | | | | `web_fetch` |
| `channel.send` | write on a chat channel | | ✓ | | | | `message` |
| `agent.start` | open a session with another agent | | | ✓ | | | `sessions_create` |
| `agent.send` | write to another agent | | | ✓ | | | `sessions_send` |
| `agent.spawn` | start a helper agent | ✓ | | ✓ | | | `sessions_spawn` |
| `agent.wait` | wait for other agents | | | ✓ | | | `agents_wait` |
| `thread.open` | open a thread with an agent of another chart of its space, through the engine | | | | | ✓ | |
| `thread.read` | list the agents it may reach and read its own threads | | | | | ✓ | |
| `board.list`, `board.read`, `board.create`, `board.comment`, `board.move`, `board.block`, `board.claim`, `board.complete`, `board.dispatch` | use the shared task board | | | | | | `workboard_<verb>` |
| `schedule.manage` | change its own automations | | | | | | `automations` |
| `skills.manage` | write and change skills | | | | | | `skill_workshop` |
| `runtime.admin` | change the runtime itself | ✓ | | | | | `gateway`, `openclaw` |
| `devices.use` | use paired devices: their raw commands, with none of Alta's guards | ✓ | | | | | `nodes`, `mobile_ui` |
| `canvas.draw` | draw on a canvas | | | | | | `canvas` |
| `secrets.use` | read stored secrets | ✓ | | | | | `secrets` |
| `computer.use` | drive the computer's screen | ✓ | | | | | `computer` |
| `media.see` | look at an image or a video | | | | | | |
| `media.make` | make an image or a video | | ✓ | | | | |
| `speech.say` | turn text into speech | | | | | | |
| `memory.use` | keep and search its own memory | | | | ✓ | | `alta_memory` |
| `todo.use` | keep its own to-do list | | | | ✓ | | |
| `owner.ask` | ask the owner a question in the turn | | | | ✓ | | |
| `skills.read` | list and read its skills | | | | ✓ | | |
| `knowledge.read` | read the blocks and a document of its space ([alta-knowledge-0.1](alta-knowledge-0.1) §4) | | | | | | |
| `knowledge.search` | list and search the documents of its space | | | | | | |
| `knowledge.write` | add a document of a kind its chart declares, or `owner.said` | | | | | | |
| `knowledge.propose` | propose a text for a block its chart declares; only the owner confirms | | | | | | |
| `project.list` | list the projects of its space, their kit and instances; never a path ([alta-spaces-0.1](alta-spaces-0.1) §9) | | | | | | |
| `project.read` | read one thing of a project of its space (backlog, decisions, reports, questions, models, git), read only, bounded | | | | | | |
| `phone.see` | see the screen of the phone its step lends it ([alta-flow-0.1](alta-flow-0.1) §4, `phone`; RFC 0036) | ✓ | | | | | |
| `phone.act` | do one act on that screen (tap, type a text the owner agreed, scroll, go back), within the step's apps and acts | ✓ | ✓ | | | | |
| `mcp.<server>.<tool>` | a tool of an MCP server (`[a-z0-9][a-z0-9_-]*` each), or `mcp.<server>.*`, every tool of a server but Alta's own | | | | | | `{server}__{tool}` |

**Alta's own server.** The four `knowledge.*` tools (alta-knowledge-0.1 §4), `thread.open`, `thread.read`, `project.list`, `project.read`, `phone.see` and `phone.act` are
served by Alta's own MCP server of the agent's chart instance (`ALTA_SERVED`, [`core/runtimes/tools.ts`](/reference/advanced/core-api/runtimes-tools), each with its
MCP name: `knowledge_read`, `thread_open`…), beside its `mcp.alta.event_emit` and `mcp.alta.event_names`. A manifest
with an MCP pattern maps each to that tool of the server `alta` (OpenClaw `alta__knowledge_read`, Hermes
`mcp__alta__knowledge_read`). At `agent.render` the adapter writes every unit of the server `alta` with the
instance's own server, `RenderInput.alta` (`altaUnits(units, manifest, alta)`, the same in `runtimes/lib/tools.mjs`):
`alta__knowledge_read` becomes `alta-3f9a0c71e2__knowledge_read`, so an agent's switches name only its own instance's
server. A runtime that does not map them narrows them (rule 3): Hermes, for `project.*` and `phone.*`.

**Phones** (RFC 0036). An agent never drives a phone through the runtime's own units: OpenClaw's `nodes` and `mobile_ui`
(its tool group `group:nodes`) give a node's raw commands, with OpenClaw's own confirmation only, and are the units of
`devices.use`, a floor tool, off for every agent of a community chart and denied by Alta's own agents. A phone is
reached through `phone.see` and `phone.act` alone, served by Alta's own server, which holds the guards of the step that
lends the phone (its lease: the phone, the apps, the acts left, the texts the owner agreed). Both are floor tools: a
phone holds the owner's accounts, as the screen of `computer.use` does. `phone.act` is net: what it does reaches the
outside of the machine through the phone's apps (a post); `phone.see` reads a screen and sends nothing. An agent that allows
either needs the capability `phones` (§2.1).

**The limits OpenClaw puts on names.** An agent id is 1 to 64 of `a-z 0-9 _ -`; `openclaw agents add` rewrites any
other in silence (lower case, cut at 64) and keeps `openclaw` and `crestodian` for itself: the adapter takes only
`^[a-z][a-z0-9-]{0,63}$`, never those two, and fails when OpenClaw answers another id than the one asked. An MCP tool
is `<server>__<tool>`, the server's part cut to 30 and the whole name to 64, OpenClaw's policy matching the cut name:
the adapter refuses a unit beyond those bounds.

**An agent's own folder.** `fs.read`, `fs.write`, `fs.edit` and `fs.patch` are about the agent's own folder, and in a turn
that gives one (`send`, `dir`: the run of a flow) that folder instead. Holding them there takes a setting of the runtime:
on OpenClaw the adapter writes `fs.workspaceOnly` for every agent whose chart gives tools without `shell.run`, so its
file tools refuse another agent's folder, the owner's files and OpenClaw's own settings, by a path or by a link. An agent
with `shell.run` is not held: a program opens any file of the account. Nor is the machine's main agent, whose tools are
the owner's. Hermes: its adapter sets no such limit today. An agent works on files of another place through a flow or a
thread, which put them in the folder it is given.

**Multi tools on OpenClaw.** For every agent it renders the adapter writes, beside `allow` and `deny`,
`agentToAgent.send` (the other agents of `instanceAgents` when the agent allows a multi tool, else none) and
`subagents.allowAgents` (itself, and the others when it allows `agent.start` or `agent.spawn`); for an agent of a space
that allows `channel.send`, `message.crossContext` off.

Floor: a community chart never allows it (alta-chart §8). Net: it reaches the network where the agent chooses. Multi:
it reaches another agent (`multi-agent`). Inner: it acts only on the agent itself; only an inner tool may be in a
manifest's `always`. Peer: it reaches an agent of another chart of the same space through the engine, never through
the runtime ([alta-thread-0.1](alta-thread-0.1), RFC 0023): it needs no `multi-agent`, only Alta's own MCP server,
which serves it (OpenClaw `alta__thread_open` and `alta__thread_read`, written per instance as above). An adapter that
does not map them narrows them (rule 3): the agent still answers threads, it cannot open one.

**Translation** (`translateTools(tools, manifest)`, pure, [`core/runtimes/tools.ts`](/reference/advanced/core-api/runtimes-tools); each adapter applies it at
`agent.render`):

1. The agent gets what `allow` names and nothing else: `allow` is the whole list. `deny` says it again where it
   matters (floor, review); a tool in both is denied.
2. A unit is **on** when every Alta tool the manifest maps to it is allowed; every other unit of the manifest is
   **off**. A unit no Alta tool maps to is off.
3. An allowed tool with a unit that is off, or that the runtime does not map, is **narrowed**: the agent is installed
   without it, the consent step names it (`RuntimeDegraded`). Never widened.
4. A denied tool the runtime gives anyway (in `always`) is **unenforceable**: the chart is refused on that runtime
   (`RuntimeLacks`), whatever else it allows.

The answer is `{ on: Unit[], off: Unit[], narrowed: AltaTool[], unenforceable: AltaTool[] }`. The level of
`permissions.tools` follows: `native` when every unit gives one Alta tool (nothing is ever narrowed by grouping),
`assisted` when units group tools, `none` when the runtime cannot switch tools off per agent (then refused, §5.3).
`bindRuntime` runs the translation for every agent of the chart. The validator (alta-chart §8) reads the floor, net,
multi and peer columns from `TOOLS`, never from a manifest.

## 7. The private block `x-<id>`

What only one runtime can do and the chart still needs (today: an automation that OpenClaw starts from a trigger file,
for Alta's own charts) is written in a block named after that runtime, on the object it belongs to:

```json
{ "key": "guardian-over-budget", "agent": "guardian", "optional": true, "spends": "model",
  "x-openclaw": { "trigger": "automations/guardian-over-budget.trigger.js" } }
```

- Every other adapter ignores the block. An object that only works through it (an automation with no `schedule`) is
  only installed on that runtime: it must be `optional`, or the chart must accept only that runtime
  (`chart.runtime-extension`).
- Allowed on `automations[]` (key `trigger`, origin `alta` only, `chart.trigger-alta`). Nothing else today.

## 8. The runtime chart (kind `runtime`)

An adapter is delivered as a chart: `runtime-<id>`, kind `runtime`, origin `alta`.

| Must have | Must not have |
|---|---|
| `runtime: "<id>"` naming an adapter of the registry; a part `runtime.install`; `proofs.installed` and `proofs.ready` with `{ "type": "runtime", "id" }`; an `alive` proof `{ "type": "runtime", "id", "state": "alive" }` | `agents`, `automations`, `needs` other than `mind` and `channel`, `skills` |

- On a machine where the runtime is already there and healthy (`detect` says `present`, `inRange`, `healthy`), its
  `installed` proof passes, so the part's `plan` says there is nothing to do: the chart is recorded as installed with
  no step run. This is how an existing machine moves to runtimes.
- Its `repairs` are the runtime's own (`runtime.recover`, `service.restart` of the runtime's service).
- The chart `alta-os` requires it (`requires.charts`), so the base of a machine installs a runtime first.

## 9. The release

The release record (alta-chart §14) keeps `runtime: { id, version, adapter, target }`: the runtime bound, the version
`detect` read at install, the adapter's version, and the target it is installed on (`local`). A release on several
targets will keep one such record per target; its conditions are per target too. The system chart whose value chooses the
runtime (`requires.charts` with a `when`) is bound to it at that answer, before anything is installed. An upgrade, a rollback and the guard read it back. An adapter's new version
that changes a capability from `native` to `none` makes the release `Blocked` (`RuntimeLacks`) or degraded at its next
check, never silently.

## 10. Command line

```
alta runtime list [--json]                  the adapters of the registry, their capabilities and what is installed
alta chart plan <dir> [--runtime <id>] …    the install plan on that runtime (the options of `alta template`)
alta lint <dir>                             also prints "runs on: openclaw" (or "runs on: none", with the reason)
alta runtime new <id>                       a skeleton adapter: manifest, verbs that answer "not yet", tests
alta runtime test <id>                      the conformance charts (hello, clock, drill, threads) against an adapter, with fakes;
                                            with --live, also two instances of one space kept apart (check agent { server })
```

## 11. Writing an adapter

1. `alta runtime new <id>` writes `runtimes/<id>/` (manifest, `adapter.mjs` with the twelve verbs, tests), then
   `npm run runtimes:gen` adds it to the registry.
2. Fill the manifest honestly: a capability it cannot enforce is `none`; map each Alta tool to the units that give it.
3. Implement `describe` and `detect`, then the verbs; each writing verb's `plan` first. Keep the owner label the
   server gives and answer `observe` (§3.2); until then the dispatcher answers `"unknown"` for it. For a runtime
   that has an ACP program, the seven session verbs (§3.5) are that program's argv given to `runtimes/lib/acp.mjs`
   (`connect`, `initializeParams`) and the names of its sessions and agents; until then the owner sees no session.
4. `alta runtime test <id>` passes the conformance charts.
5. Write its chart `runtime-<id>`.

An adapter is code of this repository, reviewed like any closed list. It is never downloaded.
