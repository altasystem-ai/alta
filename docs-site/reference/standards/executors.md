---
title: "Executors"
type: "reference"
outline: [2,2]
---


# Executors

What a step can do on the owner's machine: `run.do` names one of these, and nothing else. Each one is a fixed command the engine knows; it shows a plan card and runs only after the owner agrees, and only if the owner started the server with its capability.


## At a glance

| Executor | What it does | Card | Runs on | Hosted |
|---|---|---|---|---|
| [`agent.message`](#agent-message) | Sends a prepared message to one of the owner's agents, through the bound runtime. | plan card | macos, linux | yes |
| [`workflow.install`](#workflow-install) | Installs a workflow of the module index (`alta-step modules apply --with <id>`). | plan card | macos, linux | yes |
| [`module.download`](#module-download) | Downloads the files a module needs with its own `download` script, and nothing else: no program and no setting changes, so it goes on beside an install. | plan card | macos, linux | yes |
| [`workflow.remove`](#workflow-remove) | Takes a module off the machine when its chart is removed: the commands it linked in `~/.local/bin` and the skills it copied go to the archive. What it requires stays. | plan card | macos, linux | yes |
| [`automation.enable`](#automation-enable) | Turns an automation on, through the runtime; undone by turning it off. In a project instance, makes it, on; undone by removing it. | plan card | macos, linux | yes |
| [`automation.disable`](#automation-disable) | Turns an automation off, through the runtime; undone by turning it on. In a project instance, removes it; undone by making it again. | plan card | macos, linux | yes |
| [`skill.install`](#skill-install) | Installs a skill by its `@owner/name` from the runtime's skill registry, through the runtime. | plan card | macos, linux | yes |
| [`skill.give`](#skill-give) | Gives an agent a skill made on this machine (a flow's `skills`), by its name and a revision, through the runtime. | plan card | macos, linux | yes |
| [`project.kit`](#project-kit) | Installs a kit of the engine's list into a project's folder (a project chart's part): fetches its pinned source once, runs its installer (it never replaces a file the project changed and deletes nothing), sets the repository's hooks path to the kit's, writes the tools of the bound minds into its tool list once, then runs its generate and its check. Undone `none`: the kit's files stay, they are the project's history. | plan card | macos, linux | no |
| [`phone.link`](#phone-link) | Links a phone of the runtime to adb on this machine (capability `phone-files`, `--allow-phone-files`): the serial adb lists for it (`adb devices`, paired and allowed) is kept in the machine's state, mode 600, never in the machine's document. A flow's step may then put files in that phone's gallery (`phone.files`). Undone by putting back the link before. | plan card | macos, linux | no |
| [`phone.push`](#phone-push) | Puts one video or picture of the home folder in the gallery of a linked phone (capability `phone-files`): `adb -s <serial> push <file> /sdcard/Movies/Alta/<name>`, then the media scan, so the phone's apps can pick it. Nothing is posted. Undone by removing the file from the phone. | plan card | macos, linux | no |
| [`project.run`](#project-run) | Starts a project's development team once on a request (capability `projects`, `--allow-projects`): runs the kit's coding tool in the project's folder as the owner, the request on its standard input, at most 60 minutes. It may change the project's code and run its commands, and spends the model of the owner's subscription. Its result: the team's answer, whether it ends on a question, and the git state after. Only Claude Code is verified. | plan card | macos, linux | no |
| [`setup.base`](#setup-base) | Installs the base programs of the machine, in a Terminal window the owner watches. | plan card | macos | no |
| [`setup.brew`](#setup-brew) | Installs Homebrew, in a Terminal window the owner watches (it asks for the Mac's password once). | plan card | macos | no |
| [`setup.alta-os`](#setup-alta-os) | Runs the Alta OS installer, in a Terminal window the owner watches. | plan card | macos, linux | no |
| [`setup.machine`](#setup-machine) | Prepares the whole machine, in a Terminal window the owner watches. | plan card | macos | no |
| [`setup.fresh-start`](#setup-fresh-start) | Sets a previous Alta OS install and its runtime aside before a clean install: stops its services, backs up and renames its database, moves its folders to `~/Alta Backups/<time>/`. Deletes nothing; undone by `alta-fresh-start restore`. | plan card | macos | no |
| [`runtime.bind`](#runtime-bind) | Binds a provider into the runtime: today a mind (`{ kind: "mind", provider: "claude" \| "codex" \| "gemini" \| "antigravity" \| "local", primary? }`), which the runtime can then think with (Claude: the runtime's own login, run by the server, nothing to type; ChatGPT: its own login in a Terminal window, also the fallback; Gemini: the runtime reads the key its sign-in kept; Antigravity: the runtime runs the Antigravity CLI its sign-in connected; local: a model on this machine, downloaded first when it is missing). `primary: true` makes it the runtime's default model: only the bind a system chart generates passes it; another chart's agents are each given their own model. A chart generates it for each mind need, proven by `model { mind: "need:<id>" }` (with `primary` on a system chart): a new provider makes it a step to do again. A channel (`{ kind: "channel", provider: "telegram" \| "whatsapp" \| "slack" \| "discord", primary: true }`, RFC 0041): the runtime sends the messages no conversation asked for (automations, alerts) to the person paired on that channel, whose address Alta kept at the pairing (WhatsApp: to the linked number's chat with itself); a system chart generates it for its channel need, after the pairing, proven by `channel { id: "need:<id>", state: "default" }`; with nobody paired yet it is refused with the step to do first. | plan card | macos, linux | yes |
| [`setup.other-signin`](#setup-other-signin) | Gives the runtime an API key for another provider: typed in the card (sent on standard input) or in a Terminal window. | plan card | macos, linux | yes |
| [`agent.render-main`](#agent-render-main) | Gives the main agent its name, through the runtime; the old name comes back on undo. | plan card | macos, linux | yes |
| [`setup.alta-plan`](#setup-alta-plan) | Reads what an install part would do (`alta-step <part> plan`); changes nothing. | plan card | macos, linux | yes |
| [`setup.alta-apply`](#setup-alta-apply) | Applies an install part (`alta-step <part> apply`), with progress. | plan card | macos, linux | yes |
| [`setup.alta-check`](#setup-alta-check) | Checks an install part (`alta-step <part> check`); changes nothing. | plan card | macos, linux | yes |
| [`llm.signin`](#llm-signin) | The same run as `signin.cli` for `claude` or `codex` (kept for packs written before it): the sign-in link shows in the page; a Terminal window is the other way on a Mac with a screen. | plan card | macos, linux | yes |
| [`signin.cli`](#signin-cli) | Signs the owner in with a tool's own command line (claude, codex, gh…), from the browser they are looking at: the link (and a device code) shows in the page, a code is pasted in the page, a token typed in the card, or the tool's own flow in a Terminal window. | plan card | macos, linux | yes |
| [`pkg.install`](#pkg-install) | Installs a program of a closed list with Homebrew (`brew install`), with progress. | plan card | macos, linux | yes |
| [`runtime.config-set`](#runtime-config-set) | Changes one setting of the runtime, from the closed list of its manifest; the old value comes back on undo. | plan card | macos, linux | yes |
| [`account.add`](#account-add) | Signs one more account of a mind in, kept by the runtime beside the others (a Terminal window; the secret is typed in the runtime's own prompt); with `account`, signs that account in again. | plan card | macos, linux | no |
| [`account.order`](#account-order) | Sets the order the runtime uses a mind's accounts in: at a limit, the next one takes over the same task. | plan card | macos, linux | yes |
| [`account.remove`](#account-remove) | Signs one account of a mind out of the runtime and forgets it (a sign-in of another program: that program signs out); the other accounts stay. | plan card | macos, linux | yes |
| [`mac.open-pane`](#mac-open-pane) | Opens a pane of System Settings (microphone, accessibility…). Changes nothing: no card. | none (one click) | macos | no |
| [`mac.updates`](#mac-updates) | Whether macOS installs its new versions by itself (`versions: auto`), or they wait for a person (`versions: held`), so that the Mac never restarts alone for one. Security fixes stay automatic. The password of an administrator is typed in macOS's own window. | plan card | macos | no |
| [`devices.access`](#devices-access) | Whether the devices paired with this Mac can reach it (`state: on`, `off`): an HTTPS address in the owner's Tailscale network that leads to Alta OS. Nothing is open to the internet; an address that already serves something else is refused. | plan card | macos | no |
| [`app.open`](#app-open) | Opens an app (the runtime's, Alta). Changes nothing: no card. | none (one click) | macos | no |
| [`channel.connect`](#channel-connect) | Connects a chat channel (Telegram, WhatsApp, Slack, Discord) through the bound runtime: the bot token typed in the card (Slack: its bot token, its app-level token and the person who talks with the agents), or the channel's own login (WhatsApp: a QR code). | plan card | macos, linux | yes |
| [`channel.pair-approve`](#channel-pair-approve) | Approves the pairing code a chat channel sent, through the runtime. | plan card | macos, linux | yes |
| [`channel.group`](#channel-group) | Routes a space's chat group to one agent, on the bot already connected: the whole group, one forum topic, or a topic the bot makes for the agent (`topic: "new"`, named `name`). The owner creates the group and adds the bot (a bot cannot create one); the run waits for it, no id to copy, and lets the person paired on the bot write there. Undone by putting the routes and senders before back. | plan card | macos, linux | yes |
| [`channel.topics`](#channel-topics) | Gives each agent its own topic in the owner's group, on the bot already connected: a message in an agent's topic goes to that agent, General to the main agent. The card's `todo` says what the owner does in the service first (create the group, add the bot, turn Topics on, let it manage them), each seen done by itself. On WhatsApp the place is a group of a community, which the runtime makes itself; `agents` names the agents that get one (all of them when absent). Run again, it makes the topics missing. Undone by putting the group's routes before back; the topics stay. | plan card | macos, linux | yes |
| [`channel.rooms`](#channel-rooms) | Makes a private channel for each agent on the owner's own Discord server or in the owner's Slack workspace, by the bot already connected: open to the person known there alone, each agent answering in its own. On Discord, the card gives the page where the bot is added to a server until it is on one. A second run makes only what is missing. Undone by putting the routes back; the channels made stay. | plan card | macos, linux | yes |
| [`channel.read`](#channel-read) | Gives the main agent access to the owner's own messages on a channel, kept on this machine as they arrive (`state: on`), or takes it back and deletes what was kept (`state: off`). It only reads: nobody gets an answer. `except` leaves discussions aside, by the marks the plan gives them. On before the phone is linked, the recent past comes too. | plan card | macos, linux | yes |
| [`alert.connect`](#alert-connect) | Sets the owner's alert channel (`~/.config/alta/alert.json`, mode 600) from the provider a need is bound to (`provider`, any provider id, such as `need:alert`): the guard then tells the owner there by itself, even when the runtime is down. For Telegram: the owner's group the install recorded, and a reference to where Alta keeps the bot token, never the token. A provider with no alert form: the card says so and the step is Unsupported, not a failure. Undone by putting the file before back. | plan card | macos, linux | yes |
| [`transcription.connect`](#transcription-connect) | Lets the runtime transcribe voice notes and the words of a video on this machine, with whisper-cli and the voice model the module `local-transcription` installs. Keeps an audio or video model or a Talk voice already set; undone by putting the settings before back. | plan card | macos, linux | no |
| [`browser.signin`](#browser-signin) | Opens a window of the agent's own browser on a site of a browser need: the owner signs in there and quits the window; the password goes to the site only. The session the browser keeps is read afterwards (RFC 0038). | plan card | macos | no |
| [`connector.connect`](#connector-connect) | Connects a Google account: Google's page opens in the browser, the token goes to the Keychain. | plan card | macos | no |
| [`automation.run`](#automation-run) | Runs an automation once and waits for it (may send a message, may cost a model call). | plan card | macos, linux | yes |
| [`prefs.set`](#prefs-set) | Sets a preference of a tool of a closed list (`alta-prefs set`); undone by unsetting it. | plan card | macos, linux | yes |
| [`backup.init`](#backup-init) | Prepares backups to a disk or a bucket, then turns on the backup of every night; the password is made in the Keychain, never shown. | plan card | macos | no |
| [`backup.run`](#backup-run) | Makes a backup now, with progress. | plan card | macos | no |
| [`backup.restore-test`](#backup-restore-test) | Restores the last backup to a temporary place to prove it can be restored. | plan card | macos | no |
| [`backup.schedule`](#backup-schedule) | Turns the backup of every night on or off (`state`): 1 am, and each Friday a restore is tested. | plan card | macos | no |
| [`tablet.pair`](#tablet-pair) | Pairs a tablet (reMarkable: a one-time code typed in the card or in a Terminal window; iPad: a workflow). | plan card | macos | no |
| [`voice.hear`](#voice-hear) | Records a few seconds in the card and says what it heard; keeps nothing. | plan card | macos | no |
| [`voice.make`](#voice-make) | Makes the agent's local voice (a preset, a description, or a recording of the owner), with progress. | plan card | macos | no |
| [`owner-voice.learn`](#owner-voice-learn) | Records the owner for up to 30 seconds in the card and adds that take to the voiceprint kept on this machine; the recording is deleted. | plan card | macos | no |
| [`owner-voice.forget`](#owner-voice-forget) | Erases the voiceprint of the owner from this machine. | plan card | macos | no |
| [`voice.say`](#voice-say) | Plays a line of a closed list in the agent's voice. Changes nothing: no card. | none (one click) | macos | no |
| [`memory.import`](#memory-import) | Imports notes into the agent's memory (an Obsidian vault, read only). | plan card | macos | no |
| [`agent.create`](#agent-create) | Creates an agent of an installed Agent Chart: its text files go into its own workspace, then the runtime adds it with the tools the chart allows; undone by moving it to the archive. | plan card | macos, linux | yes |
| [`agent.archive`](#agent-archive) | Puts an agent of a chart away: its workspace is copied into the archive of the removed instance, then the runtime deletes the agent (its workspace and state included) and no longer lists it. | plan card | macos, linux | yes |
| [`flow.add`](#flow-add) | Adds a flow the chart ships (`flows/<id>/`) to the flows of the machine and keeps the owner's approval of its files; the card lists them, and what starts the flow. Undone by removing the flow; its runs stay. | plan card | macos, linux | yes |
| [`flow.secret`](#flow-secret) | Keeps a password or a key a flow needs: typed in the card, written in the flows' own secrets file on the machine (mode 600), given only to the scripts of the flows that name it. | plan card | macos, linux | yes |
| [`flow.remove`](#flow-remove) | Takes a flow the chart added off the flows of the machine when the chart is removed. Its runs stay. | plan card | macos, linux | yes |
| [`mcp.add`](#mcp-add) | Connects an MCP server the chart declares (`mcp`) to the runtime, under its name: a pinned npm or PyPI package the runtime starts, or an online address. The secrets it asks are typed at the step and go to the runtime's secret store. Undone by putting back what was there and taking those secrets away. | plan card | macos, linux | yes |
| [`mcp.remove`](#mcp-remove) | Takes an MCP server the chart connected away from the runtime, with the secrets it wrote, when the chart is removed. A server the chart did not register stays. | plan card | macos, linux | yes |
| [`alta.connect`](#alta-connect) | Connects Alta's own MCP server for one installed chart (the generated part `alta`, for a chart whose agents allow `mcp.alta.<tool>` or an Alta tool it serves): a token made for the chart in its space, kept in the runtime's secret store (the owner's server keeps only its hash), and the server registered under the instance's own name, on this machine only. Undone by taking the server and the token away. | plan card | macos, linux | yes |
| [`alta.disconnect`](#alta-disconnect) | Takes Alta's own MCP server of an installed chart away from the runtime when the chart is removed; its token stops working at once. | plan card | macos, linux | yes |
| [`service.restart`](#service-restart) | Restarts a service an installed chart owns, by its registered label (`launchctl kickstart -k` or `systemctl --user restart`). A repair a grant may run. | plan card | macos, linux | yes |
| [`database.create`](#database-create) | Creates the chart's own database in the Postgres the owner's need `database` is bound to (`alta-database create <name>`), with the extension `vector` when `feature` asks for it. A second run keeps what is there; an undo never drops a database. | plan card | macos, linux | no |
| [`knowledge.meaning`](#knowledge-meaning) | Turns the search by meaning of one space on (`alta-knowledge-meaning on <space> <provider>`: the space's own database with `vector` in the owner's Postgres, then every document indexed by the provider) or off (`off <space>`: that database dropped). A cloud provider (openai, voyage) receives the texts of the space's documents and of each search: the card says so. | plan card | macos, linux | no |
| [`model.pull`](#model-pull) | Downloads a local model with Ollama (`ollama pull`), as a job that goes on in the background. A repair a grant may run. | plan card | macos, linux | yes |
| [`signin.refresh`](#signin-refresh) | Renews a tool's session with its own refresh command: same account, nothing typed. Only tools that have one. A repair a grant may run. | plan card | macos, linux | yes |
| [`channel.reconnect`](#channel-reconnect) | Starts a chat channel again when it gave up after an outage, with the account it already holds: nothing to scan or to type. A channel somebody stopped or signed out is left as it is. A repair a grant may run. | plan card | macos, linux | yes |
| [`runtime.recover`](#runtime-recover) | Recovers the runtime when it is stuck (its adapter's own safety checks, else it changes nothing). A repair a grant may run; a runtime chart or the system chart only. | plan card | macos, linux | yes |
| [`instructions.restore`](#instructions-restore) | Puts the engine's rules back in the main agent's instructions file: a missing or differing block of the engine's templates, the file from the runtime's own template when absent; the previous text is copied first; a hand-written section or broken markers are left to a person. A repair a grant may run; the system chart only. | plan card | macos, linux | yes |
| [`runtime.link`](#runtime-link) | Puts the engine's own plugin in the runtime, or its current version (its adapter does it, the runtime keeps running): the runtime then tells the engine what happens in it and holds the cap of messages between agents. A repair a grant may run; the system chart only. | plan card | macos, linux | yes |
| [`runtime.rollback`](#runtime-rollback) | Puts the runtime back to the last version that worked, when it stopped answering after a new version (its adapter does it; data that version cannot read is replaced by the copy made while it worked, and kept aside). A repair a grant may run; the system chart or a runtime chart only. | plan card | macos, linux | yes |
| [`runtime.settings`](#runtime-settings) | Puts back the last settings of the runtime that worked, when it can no longer read its own (its adapter does it; the broken file is kept aside, and nothing is done while the settings are read). A repair a grant may run; the system chart or a runtime chart only. | plan card | macos, linux | yes |
| [`disk.clean`](#disk-clean) | Frees disk space now, as the engine does at night: old temporary files, package caches, build products and old logs, each path vetted first. Never a document, a backup, a model or a memory. A repair a grant may run; the system chart only. | plan card | macos, linux | yes |
| [`automations.follow`](#automations-follow) | Gives the engine's own automations the text of its templates after an update: only those nobody changed, on or off as they were. One whose agent would need a command it is not allowed waits for the owner. A repair a grant may run; the system chart only. | plan card | macos, linux | yes |
| [`runtime.install`](#runtime-install) | Installs the runtime agents run on, with its adapter (alta-runtime), with progress; nothing to do when it is already there and healthy. | plan card | macos, linux | yes |
| [`runtime.update`](#runtime-update) | Updates the runtime to a version in the range its chart asks, with its adapter, with progress. | plan card | macos, linux | yes |
| [`runtime.read`](#runtime-read) | Shows a summary read from the runtime (updates, memory). Changes nothing: no card. | none (one click) | macos, linux | yes |

## `agent.message` {#agent-message}

Sends a prepared message to one of the owner's agents, through the bound runtime.

**Card** plan card · **Writes** yes · **Undo** – · **Capability** `ask` (`--allow-ask`) · **Runs on** macos, linux · hosted

## `workflow.install` {#workflow-install}

Installs a workflow of the module index (`alta-step modules apply --with <id>`).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `id` | choice | `ipad`, `remarkable`, `briefing`, `external-drive-ingest`, `people-digest`, `google`, `rhythms`, `local-voice`, `local-transcription`, `owner-voice`, `remarkable-channel`, `flows-inngest`, `library`, `email` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Progress** yes

```json
"run":  { "do": "workflow.install", "args": { "id": "ipad" }}
```

## `module.download` {#module-download}

Downloads the files a module needs with its own `download` script, and nothing else: no program and no setting changes, so it goes on beside an install.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `id` | choice | `ipad`, `remarkable`, `briefing`, `external-drive-ingest`, `people-digest`, `google`, `rhythms`, `local-voice`, `local-transcription`, `owner-voice`, `remarkable-channel`, `flows-inngest`, `library`, `email` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Progress** yes

```json
"run":  { "do": "module.download", "args": { "id": "ipad" }}
```

## `workflow.remove` {#workflow-remove}

Takes a module off the machine when its chart is removed: the commands it linked in `~/.local/bin` and the skills it copied go to the archive. What it requires stays.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `id` | choice | `ipad`, `remarkable`, `briefing`, `external-drive-ingest`, `people-digest`, `google`, `rhythms`, `local-voice`, `local-transcription`, `owner-voice`, `remarkable-channel`, `flows-inngest`, `library`, `email` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "workflow.remove", "args": { "id": "ipad" }}
```

## `automation.enable` {#automation-enable}

Turns an automation on, through the runtime; undone by turning it off. In a project instance, makes it, on; undone by removing it.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `key` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | yes |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "automation.enable", "args": { "key": { "input": "key" }} }
```

## `automation.disable` {#automation-disable}

Turns an automation off, through the runtime; undone by turning it on. In a project instance, removes it; undone by making it again.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `key` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | yes |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "automation.disable", "args": { "key": { "input": "key" }} }
```

## `skill.install` {#skill-install}

Installs a skill by its `@owner/name` from the runtime's skill registry, through the runtime.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `ref` | text | `^@[a-z0-9][a-z0-9-]{0,38}/[a-z0-9][a-z0-9-]{0,63}$` | yes |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "skill.install", "args": { "ref": { "input": "ref" }} }
```

## `skill.give` {#skill-give}

Gives an agent a skill made on this machine (a flow's `skills`), by its name and a revision, through the runtime.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `skill` | text | `^[a-z0-9][a-z0-9-]{0,62}$` | yes |
| `agent` | text | `^[a-z][a-z0-9-]{0,63}$` | yes |
| `revision` | text | `^[1-9][0-9]{0,5}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "skill.give", "args": { "skill": { "input": "skill" }, "agent": { "input": "agent" }} }
```

## `project.kit` {#project-kit}

Installs a kit of the engine's list into a project's folder (a project chart's part): fetches its pinned source once, runs its installer (it never replaces a file the project changed and deletes nothing), sets the repository's hooks path to the kit's, writes the tools of the bound minds into its tool list once, then runs its generate and its check. Undone `none`: the kit's files stay, they are the project's history.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `kit` | text | `^[a-z][a-z0-9-]{1,40}$` | yes |
| `minds` | text | `^(claude\|codex\|gemini)(,(claude\|codex\|gemini)){0,3}$` | no |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux

```json
"run":  { "do": "project.kit", "args": { "kit": { "input": "kit" }} }
```

## `phone.link` {#phone-link}

Links a phone of the runtime to adb on this machine (capability `phone-files`, `--allow-phone-files`): the serial adb lists for it (`adb devices`, paired and allowed) is kept in the machine's state, mode 600, never in the machine's document. A flow's step may then put files in that phone's gallery (`phone.files`). Undone by putting back the link before.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `phone` | text | `^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$` | yes |
| `serial` | text | `^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$` | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `phone-files` (`--allow-phone-files`) · **Runs on** macos, linux

```json
"run":  { "do": "phone.link", "args": { "phone": { "input": "phone" }, "serial": { "input": "serial" }} }
```

## `phone.push` {#phone-push}

Puts one video or picture of the home folder in the gallery of a linked phone (capability `phone-files`): `adb -s <serial> push <file> /sdcard/Movies/Alta/<name>`, then the media scan, so the phone's apps can pick it. Nothing is posted. Undone by removing the file from the phone.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `phone` | text | `^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$` | yes |
| `file` | path |  | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `phone-files` (`--allow-phone-files`) · **Runs on** macos, linux

```json
"run":  { "do": "phone.push", "args": { "phone": { "input": "phone" }, "file": { "input": "file" }} }
```

## `project.run` {#project-run}

Starts a project's development team once on a request (capability `projects`, `--allow-projects`): runs the kit's coding tool in the project's folder as the owner, the request on its standard input, at most 60 minutes. It may change the project's code and run its commands, and spends the model of the owner's subscription. Its result: the team's answer, whether it ends on a question, and the git state after. Only Claude Code is verified.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | yes |
| `request` | text | at most 4000 characters | yes |
| `tool` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `projects` (`--allow-projects`) · **Runs on** macos, linux

```json
"run":  { "do": "project.run", "args": { "project": { "input": "project" }, "request": { "input": "request" }} }
```

## `setup.base` {#setup-base}

Installs the base programs of the machine, in a Terminal window the owner watches.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** gui, sudo · **Secret** tool · **Progress** yes

## `setup.brew` {#setup-brew}

Installs Homebrew, in a Terminal window the owner watches (it asks for the Mac's password once).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `password` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** sudo · **Secret** page, terminal · **Progress** yes

```json
"run":  { "do": "setup.brew", "args": { "password": { "input": "password" }} }
```

## `setup.alta-os` {#setup-alta-os}

Runs the Alta OS installer, in a Terminal window the owner watches.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `password` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · **Needs** sudo · **Secret** page, terminal · **Progress** yes

```json
"run":  { "do": "setup.alta-os", "args": { "password": { "input": "password" }} }
```

## `setup.machine` {#setup-machine}

Prepares the whole machine, in a Terminal window the owner watches.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `password` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** sudo · **Secret** page, terminal · **Progress** yes

```json
"run":  { "do": "setup.machine", "args": { "password": { "input": "password" }} }
```

## `setup.fresh-start` {#setup-fresh-start}

Sets a previous Alta OS install and its runtime aside before a clean install: stops its services, backs up and renames its database, moves its folders to `~/Alta Backups/<time>/`. Deletes nothing; undone by `alta-fresh-start restore`.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Progress** yes

```json
"run":  { "do": "setup.fresh-start", "args": { }}
```

## `runtime.bind` {#runtime-bind}

Binds a provider into the runtime: today a mind (`{ kind: "mind", provider: "claude" | "codex" | "gemini" | "antigravity" | "local", primary? }`), which the runtime can then think with (Claude: the runtime's own login, run by the server, nothing to type; ChatGPT: its own login in a Terminal window, also the fallback; Gemini: the runtime reads the key its sign-in kept; Antigravity: the runtime runs the Antigravity CLI its sign-in connected; local: a model on this machine, downloaded first when it is missing). `primary: true` makes it the runtime's default model: only the bind a system chart generates passes it; another chart's agents are each given their own model. A chart generates it for each mind need, proven by `model { mind: "need:<id>" }` (with `primary` on a system chart): a new provider makes it a step to do again. A channel (`{ kind: "channel", provider: "telegram" | "whatsapp" | "slack" | "discord", primary: true }`, RFC 0041): the runtime sends the messages no conversation asked for (automations, alerts) to the person paired on that channel, whose address Alta kept at the pairing (WhatsApp: to the linked number's chat with itself); a system chart generates it for its channel need, after the pairing, proven by `channel { id: "need:<id>", state: "default" }`; with nobody paired yet it is refused with the step to do first.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `kind` | choice | `mind`, `channel` | yes |
| `provider` | choice | `claude`, `codex`, `gemini`, `antigravity`, `local`, `telegram`, `whatsapp`, `slack`, `discord` | yes |
| `primary` | boolean |  | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Needs** terminal, gui · **Secret** tool · **Progress** yes

```json
"run":  { "do": "runtime.bind", "args": { "kind": "mind", "provider": "claude" }}
```

## `setup.other-signin` {#setup-other-signin}

Gives the runtime an API key for another provider: typed in the card (sent on standard input) or in a Terminal window.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `provider` | text | `^[a-z][a-z0-9-]{1,31}$` | yes |
| `key` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Secret** page, terminal

```json
"run":  { "do": "setup.other-signin", "args": { "provider": { "input": "provider" }, "key": { "input": "key" }} }
```

## `agent.render-main` {#agent-render-main}

Gives the main agent its name, through the runtime; the old name comes back on undo.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `name` | text | at most 40 characters, `^[\p{L}\p{N}][\p{L}\p{N} .'_-]{0,39}$` | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "agent.render-main", "args": { "name": { "input": "name" }} }
```

## `setup.alta-plan` {#setup-alta-plan}

Reads what an install part would do (`alta-step <part> plan`); changes nothing.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `part` | choice | `machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`, `upkeep` | yes |
| `steps` | text | `^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$` | no |
| `model` | choice | `local`, `claude`, `codex` | no |
| `slow` | choice | `keep` | no |
| `channel` | choice | `telegram`, `none` | no |
| `embeddings` | choice | `ollama`, `openai`, `voyage` | no |
| `rerank` | choice | `none`, `voyage` | no |
| `database` | choice | `own`, `existing` | no |
| `apps` | boolean |  | no |
| `remote` | boolean |  | no |
| `with` | text | `^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$` | no |
| `slug` | text | `^[a-z][a-z0-9]{0,31}$` | no |
| `group` | text | `^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$` | no |
| `company` | boolean |  | no |
| `display_name` | text | at most 80 characters | no |
| `language` | text | at most 40 characters | no |
| `timezone` | text | `^(UTC\|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$` | no |
| `telegram` | text | `^(-100[0-9]{5,20}\|skip)$` | no |
| `default_model` | text | `^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$` | no |

**Card** plan card · **Writes** no · **Undo** – · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "setup.alta-plan", "args": { "part": "machine" }}
```

## `setup.alta-apply` {#setup-alta-apply}

Applies an install part (`alta-step <part> apply`), with progress.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `part` | choice | `machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`, `upkeep` | yes |
| `steps` | text | `^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$` | no |
| `model` | choice | `local`, `claude`, `codex` | no |
| `slow` | choice | `keep` | no |
| `channel` | choice | `telegram`, `none` | no |
| `embeddings` | choice | `ollama`, `openai`, `voyage` | no |
| `rerank` | choice | `none`, `voyage` | no |
| `database` | choice | `own`, `existing` | no |
| `apps` | boolean |  | no |
| `remote` | boolean |  | no |
| `with` | text | `^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$` | no |
| `slug` | text | `^[a-z][a-z0-9]{0,31}$` | no |
| `group` | text | `^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$` | no |
| `company` | boolean |  | no |
| `display_name` | text | at most 80 characters | no |
| `language` | text | at most 40 characters | no |
| `timezone` | text | `^(UTC\|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$` | no |
| `telegram` | text | `^(-100[0-9]{5,20}\|skip)$` | no |
| `default_model` | text | `^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$` | no |
| `telegram_token` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Secret** page · **Progress** yes

```json
"run":  { "do": "setup.alta-apply", "args": { "part": "machine", "telegram_token": { "input": "telegram_token" }} }
```

## `setup.alta-check` {#setup-alta-check}

Checks an install part (`alta-step <part> check`); changes nothing.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `part` | choice | `machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`, `upkeep` | yes |
| `steps` | text | `^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$` | no |
| `model` | choice | `local`, `claude`, `codex` | no |
| `slow` | choice | `keep` | no |
| `channel` | choice | `telegram`, `none` | no |
| `embeddings` | choice | `ollama`, `openai`, `voyage` | no |
| `rerank` | choice | `none`, `voyage` | no |
| `database` | choice | `own`, `existing` | no |
| `apps` | boolean |  | no |
| `remote` | boolean |  | no |
| `with` | text | `^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$` | no |
| `slug` | text | `^[a-z][a-z0-9]{0,31}$` | no |
| `group` | text | `^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$` | no |
| `company` | boolean |  | no |
| `display_name` | text | at most 80 characters | no |
| `language` | text | at most 40 characters | no |
| `timezone` | text | `^(UTC\|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$` | no |
| `telegram` | text | `^(-100[0-9]{5,20}\|skip)$` | no |
| `default_model` | text | `^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$` | no |

**Card** plan card · **Writes** no · **Undo** – · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "setup.alta-check", "args": { "part": "machine" }}
```

## `llm.signin` {#llm-signin}

The same run as `signin.cli` for `claude` or `codex` (kept for packs written before it): the sign-in link shows in the page; a Terminal window is the other way on a Mac with a screen.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `mind` | choice | `claude`, `codex` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Secret** tool, page, terminal · **Installs what is missing** mind (argument)

```json
"run":  { "do": "llm.signin", "args": { "mind": "claude" }}
```

## `signin.cli` {#signin-cli}

Signs the owner in with a tool's own command line (claude, codex, gh…), from the browser they are looking at: the link (and a device code) shows in the page, a code is pasted in the page, a token typed in the card, or the tool's own flow in a Terminal window.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `tool` | choice | `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice` | yes |
| `flow` | choice | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser` | no |
| `hosts` | text | at most 2000 characters, `^[a-z0-9.-]{3,253}(,[a-z0-9.-]{3,253}){0,7}$` | no |
| `token` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Secret** tool, page, terminal · **Installs what is missing** tool (argument)

```json
"run":  { "do": "signin.cli", "args": { "tool": "claude", "flow": "link-code", "hosts": "claude.ai,claude.com,platform.claude.com" }}
```

### Sign-in tools {#signin-tools}

A closed list, added in the engine's code. The first flow is the default. `hosts` is a comma-separated subset of the tool's hosts, for a flow that shows a link (`link-code`, `device-code`, `email-link`). `practice` is a practice program for tests and examples, with no real account.

| Tool (`tool`) | Program | Flows (`flow`) | Hosts a link may point at (`hosts`) | Proof (`signin`) |
|---|---|---|---|---|
| `claude` | `claude` | `link-code`, `tool-browser` | `claude.ai`, `claude.com`, `platform.claude.com`, `console.anthropic.com` | `claude auth status --json` |
| `codex` | `codex` | `device-code`, `secret`, `tool-browser` | `auth.openai.com` | `codex login status` |
| `gh` | `gh` | `device-code`, `secret`, `tool-browser` | `github.com` | `gh auth status --hostname github.com` |
| `openai` | `alta-memory-key` | `secret` | – | `alta-memory-key status openai` |
| `voyage` | `alta-memory-key` | `secret` | – | `alta-memory-key status voyage` |
| `gemini` | `alta-mind-key` | `secret` | – | `alta-mind-key status gemini` |
| `elevenlabs` | `alta-voice-key` | `secret` | – | `alta-voice-key status elevenlabs` |
| `antigravity` | `agy` | `link-code`, `tool-browser` | `accounts.google.com` | `agy login --status` |
| `postgres` | `alta-database` | `secret` | – | `alta-database status` |
| `wacli` | `wacli` | `tool-browser` | – | `wacli --read-only --json auth status` |
| `rmapi` | `rmapi` | `page-code` | `my.remarkable.com` | `rmapi` |
| `plaud` | `plaud` | `tool-browser` | – | `plaud recordings list --limit 1 --json` |
| `practice` | `alta-signin-practice` | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser` | `signin.example.com` | `alta-signin-practice status` |

## `pkg.install` {#pkg-install}

Installs a program of a closed list with Homebrew (`brew install`), with progress.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `pkg` | choice | `claude`, `codex`, `antigravity`, `ollama`, `whisper-cpp`, `gogcli`, `rmapi`, `ffmpeg`, `restic`, `wacli`, `plaud` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Progress** yes

```json
"run":  { "do": "pkg.install", "args": { "pkg": "claude" }}
```

## `runtime.config-set` {#runtime-config-set}

Changes one setting of the runtime, from the closed list of its manifest; the old value comes back on undo.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `path` | choice | `cron.catch_up_missed`, `display.language`, `talk.provider`, `talk.speechLocale`, `update.channel`, `update.checkOnStart` | yes |
| `value` | text | at most 500 characters | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "runtime.config-set", "args": { "path": "cron.catch_up_missed", "value": { "input": "value" }} }
```

## `account.add` {#account-add}

Signs one more account of a mind in, kept by the runtime beside the others (a Terminal window; the secret is typed in the runtime's own prompt); with `account`, signs that account in again.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `provider` | choice | `claude`, `codex`, `gemini` | yes |
| `account` | text | at most 120 characters, `^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · **Needs** terminal, gui · **Secret** terminal

```json
"run":  { "do": "account.add", "args": { "provider": "claude" }}
```

## `account.order` {#account-order}

Sets the order the runtime uses a mind's accounts in: at a limit, the next one takes over the same task.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `provider` | choice | `claude`, `codex`, `gemini` | yes |
| `order` | text | at most 800 characters, `^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}(,[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}){0,7}$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "account.order", "args": { "provider": "claude", "order": { "input": "order" }} }
```

## `account.remove` {#account-remove}

Signs one account of a mind out of the runtime and forgets it (a sign-in of another program: that program signs out); the other accounts stay.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `provider` | choice | `claude`, `codex`, `gemini` | yes |
| `account` | text | at most 120 characters, `^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "account.remove", "args": { "provider": "claude", "account": { "input": "account" }} }
```

## `mac.open-pane` {#mac-open-pane}

Opens a pane of System Settings (microphone, accessibility…). Changes nothing: no card.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `pane` | choice | `microphone`, `speech`, `accessibility`, `screen`, `notifications`, `full-disk`, `filevault`, `users`, `energy`, `login-items` | yes |

**Card** none (one click) · **Writes** no · **Undo** – · **Capability** none · **Runs on** macos · **Needs** gui

```json
"run":  { "do": "mac.open-pane", "args": { "pane": "microphone" }}
```

## `mac.updates` {#mac-updates}

Whether macOS installs its new versions by itself (`versions: auto`), or they wait for a person (`versions: held`), so that the Mac never restarts alone for one. Security fixes stay automatic. The password of an administrator is typed in macOS's own window.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `versions` | choice | `auto`, `held` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** gui, sudo · **Secret** tool

```json
"run":  { "do": "mac.updates", "args": { "versions": "auto" }}
```

## `devices.access` {#devices-access}

Whether the devices paired with this Mac can reach it (`state: on`, `off`): an HTTPS address in the owner's Tailscale network that leads to Alta OS. Nothing is open to the internet; an address that already serves something else is refused.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `state` | choice | `on`, `off` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** gui

```json
"run":  { "do": "devices.access", "args": { "state": "on" }}
```

## `app.open` {#app-open}

Opens an app (the runtime's, Alta). Changes nothing: no card.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `app` | choice | `runtime`, `chat`, `alta` | yes |

**Card** none (one click) · **Writes** no · **Undo** – · **Capability** none · **Runs on** macos · **Needs** gui

```json
"run":  { "do": "app.open", "args": { "app": "runtime" }}
```

## `channel.connect` {#channel-connect}

Connects a chat channel (Telegram, WhatsApp, Slack, Discord) through the bound runtime: the bot token typed in the card (Slack: its bot token, its app-level token and the person who talks with the agents), or the channel's own login (WhatsApp: a QR code).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp`, `slack`, `discord` | yes |
| `token` | secret |  | no |
| `app_token` | secret |  | no |
| `owner` | text | at most 24 characters, `^[UW][A-Z0-9]{5,20}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `talk` | text | `^[a-z][a-z0-9-]{0,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Secret** tool, page, terminal · **Progress** yes

```json
"run":  { "do": "channel.connect", "args": { "channel": "telegram", "token": { "input": "token" }, "app_token": { "input": "app_token" }} }
```

## `channel.pair-approve` {#channel-pair-approve}

Approves the pairing code a chat channel sent, through the runtime.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp`, `slack`, `discord` | yes |
| `code` | text | at most 16 characters, `^[A-Za-z0-9][A-Za-z0-9-]{0,15}$` | yes |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `talk` | text | `^[a-z][a-z0-9-]{0,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "channel.pair-approve", "args": { "channel": "telegram", "code": { "input": "code" }} }
```

## `channel.group` {#channel-group}

Routes a space's chat group to one agent, on the bot already connected: the whole group, one forum topic, or a topic the bot makes for the agent (`topic: "new"`, named `name`). The owner creates the group and adds the bot (a bot cannot create one); the run waits for it, no id to copy, and lets the person paired on the bot write there. Undone by putting the routes and senders before back.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `telegram` | yes |
| `group` | text | at most 64 characters, `^[a-z][a-z0-9-]{0,63}$` | yes |
| `agent` | text | at most 64 characters, `^[a-z][a-z0-9-]{0,63}$` | yes |
| `chat` | text | at most 24 characters, `^-[1-9][0-9]{4,20}$` | no |
| `topic` | text | at most 10 characters, `^(new\|[1-9][0-9]{0,9})$` | no |
| `name` | text | at most 64 characters | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "channel.group", "args": { "channel": "telegram", "group": { "input": "group" }, "agent": { "input": "agent" }} }
```

## `channel.topics` {#channel-topics}

Gives each agent its own topic in the owner's group, on the bot already connected: a message in an agent's topic goes to that agent, General to the main agent. The card's `todo` says what the owner does in the service first (create the group, add the bot, turn Topics on, let it manage them), each seen done by itself. On WhatsApp the place is a group of a community, which the runtime makes itself; `agents` names the agents that get one (all of them when absent). Run again, it makes the topics missing. Undone by putting the group's routes before back; the topics stay.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp` | yes |
| `agents` | text | at most 2000 characters, `^[a-z][a-z0-9-]{0,63}(,[a-z][a-z0-9-]{0,63})*$` | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "channel.topics", "args": { "channel": "telegram" }}
```

## `channel.rooms` {#channel-rooms}

Makes a private channel for each agent on the owner's own Discord server or in the owner's Slack workspace, by the bot already connected: open to the person known there alone, each agent answering in its own. On Discord, the card gives the page where the bot is added to a server until it is on one. A second run makes only what is missing. Undone by putting the routes back; the channels made stay.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `discord`, `slack` | yes |
| `server` | text | at most 22 characters, `^[0-9]{15,22}$` | no |
| `lang` | choice | `en`, `fr` | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "channel.rooms", "args": { "channel": "discord" }}
```

## `channel.read` {#channel-read}

Gives the main agent access to the owner's own messages on a channel, kept on this machine as they arrive (`state: on`), or takes it back and deletes what was kept (`state: off`). It only reads: nobody gets an answer. `except` leaves discussions aside, by the marks the plan gives them. On before the phone is linked, the recent past comes too.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `whatsapp` | yes |
| `state` | choice | `on`, `off` | yes |
| `except` | text | at most 3400 characters, `^(none\|[0-9a-f]{16}(,[0-9a-f]{16}){0,199})$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "channel.read", "args": { "channel": "whatsapp", "state": "on" }}
```

## `alert.connect` {#alert-connect}

Sets the owner's alert channel (`~/.config/alta/alert.json`, mode 600) from the provider a need is bound to (`provider`, any provider id, such as `need:alert`): the guard then tells the owner there by itself, even when the runtime is down. For Telegram: the owner's group the install recorded, and a reference to where Alta keeps the bot token, never the token. A provider with no alert form: the card says so and the step is Unsupported, not a failure. Undone by putting the file before back.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `provider` | text | at most 32 characters, `^[a-z][a-z0-9-]{0,31}$` | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "alert.connect", "args": { "provider": { "input": "provider" }} }
```

## `transcription.connect` {#transcription-connect}

Lets the runtime transcribe voice notes and the words of a video on this machine, with whisper-cli and the voice model the module `local-transcription` installs. Keeps an audio or video model or a Talk voice already set; undone by putting the settings before back.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `provider` | choice | `local` | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · **Installs what is missing** local-transcription

```json
"run":  { "do": "transcription.connect", "args": { "provider": "local" }}
```

## `browser.signin` {#browser-signin}

Opens a window of the agent's own browser on a site of a browser need: the owner signs in there and quits the window; the password goes to the site only. The session the browser keeps is read afterwards (RFC 0038).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `site` | text | at most 253 characters, `^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$` | yes |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** gui · **Secret** tool

```json
"run":  { "do": "browser.signin", "args": { "site": { "input": "site" }} }
```

## `connector.connect` {#connector-connect}

Connects a Google account: Google's page opens in the browser, the token goes to the Keychain.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `id` | choice | `google` | yes |
| `email` | email |  | no |
| `services` | text | `search-console`, `search-console-analytics`, `send` | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** gui, keychain · **Secret** tool · **Installs what is missing** google

```json
"run":  { "do": "connector.connect", "args": { "id": "google" }}
```

## `automation.run` {#automation-run}

Runs an automation once and waits for it (may send a message, may cost a model call).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `key` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `ask` (`--allow-ask`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "automation.run", "args": { "key": { "input": "key" }} }
```

## `prefs.set` {#prefs-set}

Sets a preference of a tool of a closed list (`alta-prefs set`); undone by unsetting it.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `tool` | choice | `briefing`, `profile` | yes |
| `key` | text | `^[a-z][a-z0-9_-]{0,47}$` | yes |
| `value` | text | at most 2000 characters | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "prefs.set", "args": { "tool": "briefing", "key": { "input": "key" }, "value": { "input": "value" }} }
```

## `backup.init` {#backup-init}

Prepares backups to a disk or a bucket, then turns on the backup of every night; the password is made in the Keychain, never shown.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `connector` | choice | `local-disk`, `r2` | yes |
| `target` | path |  | no |
| `endpoint` | text | `^https://[a-z0-9.-]{3,200}(:[0-9]{2,5})?/?$` | no |
| `bucket` | text | `^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$` | no |
| `key_id` | secret |  | no |
| `key` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** keychain · **Secret** page · **Installs what is missing** restic

```json
"run":  { "do": "backup.init", "args": { "connector": "local-disk", "key_id": { "input": "key_id" }, "key": { "input": "key" }} }
```

## `backup.run` {#backup-run}

Makes a backup now, with progress.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `connector` | choice | `local-disk`, `r2` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** keychain · **Installs what is missing** restic · **Progress** yes

```json
"run":  { "do": "backup.run", "args": { "connector": "local-disk" }}
```

## `backup.restore-test` {#backup-restore-test}

Restores the last backup to a temporary place to prove it can be restored.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `connector` | choice | `local-disk`, `r2` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** keychain · **Installs what is missing** restic

```json
"run":  { "do": "backup.restore-test", "args": { "connector": "local-disk" }}
```

## `backup.schedule` {#backup-schedule}

Turns the backup of every night on or off (`state`): 1 am, and each Friday a restore is tested.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `state` | choice | `on`, `off` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Needs** gui

```json
"run":  { "do": "backup.schedule", "args": { "state": "on" }}
```

## `tablet.pair` {#tablet-pair}

Pairs a tablet (reMarkable: a one-time code typed in the card or in a Terminal window; iPad: a workflow).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `device` | choice | `remarkable`, `ipad` | yes |
| `code` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos · **Secret** page, terminal · **Installs what is missing** rmapi

```json
"run":  { "do": "tablet.pair", "args": { "device": "remarkable", "code": { "input": "code" }} }
```

## `voice.hear` {#voice-hear}

Records a few seconds in the card and says what it heard; keeps nothing.

No argument: write `"args": {}`.

**Card** plan card · **Writes** no · **Undo** – · **Capability** `ask` (`--allow-ask`) · **Runs on** macos · **Needs** audio

```json
"run":  { "do": "voice.hear", "args": { }}
```

## `voice.make` {#voice-make}

Makes the agent's local voice (a preset, a description, or a recording of the owner), with progress.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `mode` | choice | `preset`, `design`, `clone` | yes |
| `preset` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | no |
| `description` | text | at most 300 characters | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `install` (`--allow-install`) · **Runs on** macos · **Needs** audio · **Installs what is missing** local-voice · **Progress** yes

```json
"run":  { "do": "voice.make", "args": { "mode": "preset" }}
```

## `owner-voice.learn` {#owner-voice-learn}

Records the owner for up to 30 seconds in the card and adds that take to the voiceprint kept on this machine; the recording is deleted.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `ask` (`--allow-ask`) · **Runs on** macos · **Needs** audio · **Installs what is missing** owner-voice

```json
"run":  { "do": "owner-voice.learn", "args": { }}
```

## `owner-voice.forget` {#owner-voice-forget}

Erases the voiceprint of the owner from this machine.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `ask` (`--allow-ask`) · **Runs on** macos

```json
"run":  { "do": "owner-voice.forget", "args": { }}
```

## `voice.say` {#voice-say}

Plays a line of a closed list in the agent's voice. Changes nothing: no card.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `line` | choice | `hello` | yes |

**Card** none (one click) · **Writes** no · **Undo** – · **Capability** none · **Runs on** macos · **Needs** audio

```json
"run":  { "do": "voice.say", "args": { "line": "hello" }}
```

## `memory.import` {#memory-import}

Imports notes into the agent's memory (an Obsidian vault, read only).

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `source` | choice | `obsidian` | yes |
| `path` | path |  | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos

```json
"run":  { "do": "memory.import", "args": { "source": "obsidian", "path": { "input": "path" }} }
```

## `agent.create` {#agent-create}

Creates an agent of an installed Agent Chart: its text files go into its own workspace, then the runtime adds it with the tools the chart allows; undone by moving it to the archive.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `agent` | text | `^[a-z][a-z0-9-]{0,31}$` | yes |
| `main` | boolean |  | no |
| `host` | text | `^[a-z][a-z0-9-]{0,63}$` | no |

**Card** plan card · **Writes** yes · **Undo** by a move to the archive · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "agent.create", "args": { "agent": { "input": "agent" }} }
```

## `agent.archive` {#agent-archive}

Puts an agent of a chart away: its workspace is copied into the archive of the removed instance, then the runtime deletes the agent (its workspace and state included) and no longer lists it.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `agent` | text | `^[a-z][a-z0-9-]{0,31}$` | yes |
| `main` | boolean |  | no |
| `host` | text | `^[a-z][a-z0-9-]{0,63}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "agent.archive", "args": { "agent": { "input": "agent" }} }
```

## `flow.add` {#flow-add}

Adds a flow the chart ships (`flows/<id>/`) to the flows of the machine and keeps the owner's approval of its files; the card lists them, and what starts the flow. Undone by removing the flow; its runs stay.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `flow` | text | `^[a-z][a-z0-9-]{1,40}$` | yes |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "flow.add", "args": { "flow": { "input": "flow" }} }
```

## `flow.secret` {#flow-secret}

Keeps a password or a key a flow needs: typed in the card, written in the flows' own secrets file on the machine (mode 600), given only to the scripts of the flows that name it.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `name` | text | `^[A-Z][A-Z0-9_]{1,63}$` | yes |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `label` | text | at most 60 characters | yes |
| `key` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted · **Secret** page

```json
"run":  { "do": "flow.secret", "args": { "name": { "input": "name" }, "label": { "input": "label" }, "key": { "input": "key" }} }
```

## `flow.remove` {#flow-remove}

Takes a flow the chart added off the flows of the machine when the chart is removed. Its runs stay.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `flow` | text | `^[a-z][a-z0-9-]{1,40}$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "flow.remove", "args": { "flow": { "input": "flow" }} }
```

## `mcp.add` {#mcp-add}

Connects an MCP server the chart declares (`mcp`) to the runtime, under its name: a pinned npm or PyPI package the runtime starts, or an online address. The secrets it asks are typed at the step and go to the runtime's secret store. Undone by putting back what was there and taking those secrets away.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `server` | text | `^[a-z][a-z0-9-]{0,27}$` | yes |
| `secret1` | secret |  | no |
| `secret2` | secret |  | no |
| `secret3` | secret |  | no |
| `secret4` | secret |  | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Secret** page

```json
"run":  { "do": "mcp.add", "args": { "server": { "input": "server" }, "secret1": { "input": "secret1" }, "secret2": { "input": "secret2" }, "secret3": { "input": "secret3" }, "secret4": { "input": "secret4" }} }
```

## `mcp.remove` {#mcp-remove}

Takes an MCP server the chart connected away from the runtime, with the secrets it wrote, when the chart is removed. A server the chart did not register stays.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |
| `server` | text | `^[a-z][a-z0-9-]{0,27}$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "mcp.remove", "args": { "server": { "input": "server" }} }
```

## `alta.connect` {#alta-connect}

Connects Alta's own MCP server for one installed chart (the generated part `alta`, for a chart whose agents allow `mcp.alta.<tool>` or an Alta tool it serves): a token made for the chart in its space, kept in the runtime's secret store (the owner's server keeps only its hash), and the server registered under the instance's own name, on this machine only. Undone by taking the server and the token away.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** by the engine · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "alta.connect", "args": { }}
```

## `alta.disconnect` {#alta-disconnect}

Takes Alta's own MCP server of an installed chart away from the runtime when the chart is removed; its token stops working at once.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | no |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "alta.disconnect", "args": { }}
```

## `service.restart` {#service-restart}

Restarts a service an installed chart owns, by its registered label (`launchctl kickstart -k` or `systemctl --user restart`). A repair a grant may run.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `id` | text | `^[a-z][a-z0-9-]{1,31}$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "service.restart", "args": { "id": { "input": "id" }} }
```

## `database.create` {#database-create}

Creates the chart's own database in the Postgres the owner's need `database` is bound to (`alta-database create <name>`), with the extension `vector` when `feature` asks for it. A second run keeps what is there; an undo never drops a database.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `name` | text | `^[a-z][a-z0-9_]{0,30}$` | yes |
| `database` | choice | `own`, `existing` | yes |
| `feature` | choice | `vector` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux

```json
"run":  { "do": "database.create", "args": { "name": { "input": "name" }, "database": "own" }}
```

## `knowledge.meaning` {#knowledge-meaning}

Turns the search by meaning of one space on (`alta-knowledge-meaning on <space> <provider>`: the space's own database with `vector` in the owner's Postgres, then every document indexed by the provider) or off (`off <space>`: that database dropped). A cloud provider (openai, voyage) receives the texts of the space's documents and of each search: the card says so.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | yes |
| `state` | choice | `on`, `off` | yes |
| `provider` | choice | `ollama`, `openai`, `voyage` | no |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux

```json
"run":  { "do": "knowledge.meaning", "args": { "space": { "input": "space" }, "state": "on" }}
```

## `model.pull` {#model-pull}

Downloads a local model with Ollama (`ollama pull`), as a job that goes on in the background. A repair a grant may run.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `model` | text | `^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Installs what is missing** ollama · **Progress** yes

```json
"run":  { "do": "model.pull", "args": { "model": { "input": "model" }} }
```

## `signin.refresh` {#signin-refresh}

Renews a tool's session with its own refresh command: same account, nothing typed. Only tools that have one. A repair a grant may run.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `tool` | choice | `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "signin.refresh", "args": { "tool": "claude" }}
```

## `channel.reconnect` {#channel-reconnect}

Starts a chat channel again when it gave up after an outage, with the account it already holds: nothing to scan or to type. A channel somebody stopped or signed out is left as it is. A repair a grant may run.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp`, `slack`, `discord` | yes |

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "channel.reconnect", "args": { "channel": "telegram" }}
```

## `runtime.recover` {#runtime-recover}

Recovers the runtime when it is stuck (its adapter's own safety checks, else it changes nothing). A repair a grant may run; a runtime chart or the system chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "runtime.recover", "args": { }}
```

## `instructions.restore` {#instructions-restore}

Puts the engine's rules back in the main agent's instructions file: a missing or differing block of the engine's templates, the file from the runtime's own template when absent; the previous text is copied first; a hand-written section or broken markers are left to a person. A repair a grant may run; the system chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "instructions.restore", "args": { }}
```

## `runtime.link` {#runtime-link}

Puts the engine's own plugin in the runtime, or its current version (its adapter does it, the runtime keeps running): the runtime then tells the engine what happens in it and holds the cap of messages between agents. A repair a grant may run; the system chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "runtime.link", "args": { }}
```

## `runtime.rollback` {#runtime-rollback}

Puts the runtime back to the last version that worked, when it stopped answering after a new version (its adapter does it; data that version cannot read is replaced by the copy made while it worked, and kept aside). A repair a grant may run; the system chart or a runtime chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "runtime.rollback", "args": { }}
```

## `runtime.settings` {#runtime-settings}

Puts back the last settings of the runtime that worked, when it can no longer read its own (its adapter does it; the broken file is kept aside, and nothing is done while the settings are read). A repair a grant may run; the system chart or a runtime chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "runtime.settings", "args": { }}
```

## `disk.clean` {#disk-clean}

Frees disk space now, as the engine does at night: old temporary files, package caches, build products and old logs, each path vetted first. Never a document, a backup, a model or a memory. A repair a grant may run; the system chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "disk.clean", "args": { }}
```

## `automations.follow` {#automations-follow}

Gives the engine's own automations the text of its templates after an update: only those nobody changed, on or off as they were. One whose agent would need a command it is not allowed waits for the owner. A repair a grant may run; the system chart only.

No argument: write `"args": {}`.

**Card** plan card · **Writes** yes · **Undo** not possible · **Capability** `setup` (`--allow-setup`) · **Runs on** macos, linux · hosted

```json
"run":  { "do": "automations.follow", "args": { }}
```

## `runtime.install` {#runtime-install}

Installs the runtime agents run on, with its adapter (alta-runtime), with progress; nothing to do when it is already there and healthy.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `runtime` | choice | `hermes`, `openclaw` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Progress** yes

```json
"run":  { "do": "runtime.install", "args": { "runtime": "hermes" }}
```

## `runtime.update` {#runtime-update}

Updates the runtime to a version in the range its chart asks, with its adapter, with progress.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `runtime` | choice | `hermes`, `openclaw` | yes |

**Card** plan card · **Writes** yes · **Undo** a command the card shows · **Capability** `install` (`--allow-install`) · **Runs on** macos, linux · hosted · **Progress** yes

```json
"run":  { "do": "runtime.update", "args": { "runtime": "hermes" }}
```

## `runtime.read` {#runtime-read}

Shows a summary read from the runtime (updates, memory). Changes nothing: no card.

| Argument | Kind | Values or bounds | Required |
|---|---|---|---|
| `what` | choice | `update`, `memory` | yes |

**Card** none (one click) · **Writes** no · **Undo** – · **Capability** none · **Runs on** macos, linux · hosted

```json
"run":  { "do": "runtime.read", "args": { "what": "update" }}
```

## See also

- [Check types](/reference/standards/checks)
- [Closed lists](/reference/standards/closed-lists)
- [Errors](/reference/errors#step-run-executor)
