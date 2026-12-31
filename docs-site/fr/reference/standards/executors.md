---
title: "Exécuteurs"
type: "reference"
outline: [2,2]
---


# Exécuteurs

Ce qu'une étape peut faire sur la machine du propriétaire : `run.do` nomme l'un d'eux, et rien d'autre. Chacun est une commande fixe que le moteur connaît ; il montre une carte de plan et ne tourne qu'après l'accord du propriétaire, et seulement si le propriétaire a lancé le serveur avec sa capacité.

<p class="alta-lang-note">Les descriptions sont en anglais, comme les messages de la CLI.</p>

## En un coup d'œil

| Exécuteur | Ce qu'il fait | Carte | Systèmes | Hébergé |
|---|---|---|---|---|
| [`agent.message`](#agent-message) | Sends a prepared message to one of the owner's agents, through the bound runtime. | carte de plan | macos, linux | oui |
| [`workflow.install`](#workflow-install) | Installs a workflow of the module index (`alta-step modules apply --with <id>`). | carte de plan | macos, linux | oui |
| [`module.download`](#module-download) | Downloads the files a module needs with its own `download` script, and nothing else: no program and no setting changes, so it goes on beside an install. | carte de plan | macos, linux | oui |
| [`workflow.remove`](#workflow-remove) | Takes a module off the machine when its chart is removed: the commands it linked in `~/.local/bin` and the skills it copied go to the archive. What it requires stays. | carte de plan | macos, linux | oui |
| [`automation.enable`](#automation-enable) | Turns an automation on, through the runtime; undone by turning it off. In a project instance, makes it, on; undone by removing it. | carte de plan | macos, linux | oui |
| [`automation.disable`](#automation-disable) | Turns an automation off, through the runtime; undone by turning it on. In a project instance, removes it; undone by making it again. | carte de plan | macos, linux | oui |
| [`skill.install`](#skill-install) | Installs a skill by its `@owner/name` from the runtime's skill registry, through the runtime. | carte de plan | macos, linux | oui |
| [`skill.give`](#skill-give) | Gives an agent a skill made on this machine (a flow's `skills`), by its name and a revision, through the runtime. | carte de plan | macos, linux | oui |
| [`project.kit`](#project-kit) | Installs a kit of the engine's list into a project's folder (a project chart's part): fetches its pinned source once, runs its installer (it never replaces a file the project changed and deletes nothing), sets the repository's hooks path to the kit's, writes the tools of the bound minds into its tool list once, then runs its generate and its check. Undone `none`: the kit's files stay, they are the project's history. | carte de plan | macos, linux | non |
| [`phone.link`](#phone-link) | Links a phone of the runtime to adb on this machine (capability `phone-files`, `--allow-phone-files`): the serial adb lists for it (`adb devices`, paired and allowed) is kept in the machine's state, mode 600, never in the machine's document. A flow's step may then put files in that phone's gallery (`phone.files`). Undone by putting back the link before. | carte de plan | macos, linux | non |
| [`phone.push`](#phone-push) | Puts one video or picture of the home folder in the gallery of a linked phone (capability `phone-files`): `adb -s <serial> push <file> /sdcard/Movies/Alta/<name>`, then the media scan, so the phone's apps can pick it. Nothing is posted. Undone by removing the file from the phone. | carte de plan | macos, linux | non |
| [`project.run`](#project-run) | Starts a project's development team once on a request (capability `projects`, `--allow-projects`): runs the kit's coding tool in the project's folder as the owner, the request on its standard input, at most 60 minutes. It may change the project's code and run its commands, and spends the model of the owner's subscription. Its result: the team's answer, whether it ends on a question, and the git state after. Only Claude Code is verified. | carte de plan | macos, linux | non |
| [`setup.base`](#setup-base) | Installs the base programs of the machine, in a Terminal window the owner watches. | carte de plan | macos | non |
| [`setup.brew`](#setup-brew) | Installs Homebrew, in a Terminal window the owner watches (it asks for the Mac's password once). | carte de plan | macos | non |
| [`setup.alta-os`](#setup-alta-os) | Runs the Alta OS installer, in a Terminal window the owner watches. | carte de plan | macos, linux | non |
| [`setup.machine`](#setup-machine) | Prepares the whole machine, in a Terminal window the owner watches. | carte de plan | macos | non |
| [`setup.fresh-start`](#setup-fresh-start) | Sets a previous Alta OS install and its runtime aside before a clean install: stops its services, backs up and renames its database, moves its folders to `~/Alta Backups/<time>/`. Deletes nothing; undone by `alta-fresh-start restore`. | carte de plan | macos | non |
| [`runtime.bind`](#runtime-bind) | Binds a provider into the runtime: today a mind (`{ kind: "mind", provider: "claude" \| "codex" \| "gemini" \| "antigravity" \| "local", primary? }`), which the runtime can then think with (Claude: the runtime's own login, run by the server, nothing to type; ChatGPT: its own login in a Terminal window, also the fallback; Gemini: the runtime reads the key its sign-in kept; Antigravity: the runtime runs the Antigravity CLI its sign-in connected; local: a model on this machine, downloaded first when it is missing). `primary: true` makes it the runtime's default model: only the bind a system chart generates passes it; another chart's agents are each given their own model. A chart generates it for each mind need, proven by `model { mind: "need:<id>" }` (with `primary` on a system chart): a new provider makes it a step to do again. A channel (`{ kind: "channel", provider: "telegram" \| "whatsapp" \| "slack" \| "discord", primary: true }`, RFC 0041): the runtime sends the messages no conversation asked for (automations, alerts) to the person paired on that channel, whose address Alta kept at the pairing (WhatsApp: to the linked number's chat with itself); a system chart generates it for its channel need, after the pairing, proven by `channel { id: "need:<id>", state: "default" }`; with nobody paired yet it is refused with the step to do first. | carte de plan | macos, linux | oui |
| [`setup.other-signin`](#setup-other-signin) | Gives the runtime an API key for another provider: typed in the card (sent on standard input) or in a Terminal window. | carte de plan | macos, linux | oui |
| [`agent.render-main`](#agent-render-main) | Gives the main agent its name, through the runtime; the old name comes back on undo. | carte de plan | macos, linux | oui |
| [`setup.alta-plan`](#setup-alta-plan) | Reads what an install part would do (`alta-step <part> plan`); changes nothing. | carte de plan | macos, linux | oui |
| [`setup.alta-apply`](#setup-alta-apply) | Applies an install part (`alta-step <part> apply`), with progress. | carte de plan | macos, linux | oui |
| [`setup.alta-check`](#setup-alta-check) | Checks an install part (`alta-step <part> check`); changes nothing. | carte de plan | macos, linux | oui |
| [`llm.signin`](#llm-signin) | The same run as `signin.cli` for `claude` or `codex` (kept for packs written before it): the sign-in link shows in the page; a Terminal window is the other way on a Mac with a screen. | carte de plan | macos, linux | oui |
| [`signin.cli`](#signin-cli) | Signs the owner in with a tool's own command line (claude, codex, gh…), from the browser they are looking at: the link (and a device code) shows in the page, a code is pasted in the page, a token typed in the card, or the tool's own flow in a Terminal window. | carte de plan | macos, linux | oui |
| [`pkg.install`](#pkg-install) | Installs a program of a closed list with Homebrew (`brew install`), with progress. | carte de plan | macos, linux | oui |
| [`runtime.config-set`](#runtime-config-set) | Changes one setting of the runtime, from the closed list of its manifest; the old value comes back on undo. | carte de plan | macos, linux | oui |
| [`account.add`](#account-add) | Signs one more account of a mind in, kept by the runtime beside the others (a Terminal window; the secret is typed in the runtime's own prompt); with `account`, signs that account in again. | carte de plan | macos, linux | non |
| [`account.order`](#account-order) | Sets the order the runtime uses a mind's accounts in: at a limit, the next one takes over the same task. | carte de plan | macos, linux | oui |
| [`account.remove`](#account-remove) | Signs one account of a mind out of the runtime and forgets it (a sign-in of another program: that program signs out); the other accounts stay. | carte de plan | macos, linux | oui |
| [`mac.open-pane`](#mac-open-pane) | Opens a pane of System Settings (microphone, accessibility…). Changes nothing: no card. | aucune (un clic) | macos | non |
| [`mac.updates`](#mac-updates) | Whether macOS installs its new versions by itself (`versions: auto`), or they wait for a person (`versions: held`), so that the Mac never restarts alone for one. Security fixes stay automatic. The password of an administrator is typed in macOS's own window. | carte de plan | macos | non |
| [`devices.access`](#devices-access) | Whether the devices paired with this Mac can reach it (`state: on`, `off`): an HTTPS address in the owner's Tailscale network that leads to Alta OS. Nothing is open to the internet; an address that already serves something else is refused. | carte de plan | macos | non |
| [`app.open`](#app-open) | Opens an app (the runtime's, Alta). Changes nothing: no card. | aucune (un clic) | macos | non |
| [`channel.connect`](#channel-connect) | Connects a chat channel (Telegram, WhatsApp, Slack, Discord) through the bound runtime: the bot token typed in the card (Slack: its bot token, its app-level token and the person who talks with the agents), or the channel's own login (WhatsApp: a QR code). | carte de plan | macos, linux | oui |
| [`channel.pair-approve`](#channel-pair-approve) | Approves the pairing code a chat channel sent, through the runtime. | carte de plan | macos, linux | oui |
| [`channel.group`](#channel-group) | Routes a space's chat group to one agent, on the bot already connected: the whole group, one forum topic, or a topic the bot makes for the agent (`topic: "new"`, named `name`). The owner creates the group and adds the bot (a bot cannot create one); the run waits for it, no id to copy, and lets the person paired on the bot write there. Undone by putting the routes and senders before back. | carte de plan | macos, linux | oui |
| [`channel.topics`](#channel-topics) | Gives each agent its own topic in the owner's group, on the bot already connected: a message in an agent's topic goes to that agent, General to the main agent. The card's `todo` says what the owner does in the service first (create the group, add the bot, turn Topics on, let it manage them), each seen done by itself. On WhatsApp the place is a group of a community, which the runtime makes itself; `agents` names the agents that get one (all of them when absent). Run again, it makes the topics missing. Undone by putting the group's routes before back; the topics stay. | carte de plan | macos, linux | oui |
| [`channel.rooms`](#channel-rooms) | Makes a private channel for each agent on the owner's own Discord server or in the owner's Slack workspace, by the bot already connected: open to the person known there alone, each agent answering in its own. On Discord, the card gives the page where the bot is added to a server until it is on one. A second run makes only what is missing. Undone by putting the routes back; the channels made stay. | carte de plan | macos, linux | oui |
| [`channel.read`](#channel-read) | Gives the main agent access to the owner's own messages on a channel, kept on this machine as they arrive (`state: on`), or takes it back and deletes what was kept (`state: off`). It only reads: nobody gets an answer. `except` leaves discussions aside, by the marks the plan gives them. On before the phone is linked, the recent past comes too. | carte de plan | macos, linux | oui |
| [`alert.connect`](#alert-connect) | Sets the owner's alert channel (`~/.config/alta/alert.json`, mode 600) from the provider a need is bound to (`provider`, any provider id, such as `need:alert`): the guard then tells the owner there by itself, even when the runtime is down. For Telegram: the owner's group the install recorded, and a reference to where Alta keeps the bot token, never the token. A provider with no alert form: the card says so and the step is Unsupported, not a failure. Undone by putting the file before back. | carte de plan | macos, linux | oui |
| [`transcription.connect`](#transcription-connect) | Lets the runtime transcribe voice notes and the words of a video on this machine, with whisper-cli and the voice model the module `local-transcription` installs. Keeps an audio or video model or a Talk voice already set; undone by putting the settings before back. | carte de plan | macos, linux | non |
| [`browser.signin`](#browser-signin) | Opens a window of the agent's own browser on a site of a browser need: the owner signs in there and quits the window; the password goes to the site only. The session the browser keeps is read afterwards (RFC 0038). | carte de plan | macos | non |
| [`connector.connect`](#connector-connect) | Connects a Google account: Google's page opens in the browser, the token goes to the Keychain. | carte de plan | macos | non |
| [`automation.run`](#automation-run) | Runs an automation once and waits for it (may send a message, may cost a model call). | carte de plan | macos, linux | oui |
| [`prefs.set`](#prefs-set) | Sets a preference of a tool of a closed list (`alta-prefs set`); undone by unsetting it. | carte de plan | macos, linux | oui |
| [`backup.init`](#backup-init) | Prepares backups to a disk or a bucket, then turns on the backup of every night; the password is made in the Keychain, never shown. | carte de plan | macos | non |
| [`backup.run`](#backup-run) | Makes a backup now, with progress. | carte de plan | macos | non |
| [`backup.restore-test`](#backup-restore-test) | Restores the last backup to a temporary place to prove it can be restored. | carte de plan | macos | non |
| [`backup.schedule`](#backup-schedule) | Turns the backup of every night on or off (`state`): 1 am, and each Friday a restore is tested. | carte de plan | macos | non |
| [`tablet.pair`](#tablet-pair) | Pairs a tablet (reMarkable: a one-time code typed in the card or in a Terminal window; iPad: a workflow). | carte de plan | macos | non |
| [`voice.hear`](#voice-hear) | Records a few seconds in the card and says what it heard; keeps nothing. | carte de plan | macos | non |
| [`voice.make`](#voice-make) | Makes the agent's local voice (a preset, a description, or a recording of the owner), with progress. | carte de plan | macos | non |
| [`owner-voice.learn`](#owner-voice-learn) | Records the owner for up to 30 seconds in the card and adds that take to the voiceprint kept on this machine; the recording is deleted. | carte de plan | macos | non |
| [`owner-voice.forget`](#owner-voice-forget) | Erases the voiceprint of the owner from this machine. | carte de plan | macos | non |
| [`voice.say`](#voice-say) | Plays a line of a closed list in the agent's voice. Changes nothing: no card. | aucune (un clic) | macos | non |
| [`memory.import`](#memory-import) | Imports notes into the agent's memory (an Obsidian vault, read only). | carte de plan | macos | non |
| [`agent.create`](#agent-create) | Creates an agent of an installed Agent Chart: its text files go into its own workspace, then the runtime adds it with the tools the chart allows; undone by moving it to the archive. | carte de plan | macos, linux | oui |
| [`agent.archive`](#agent-archive) | Puts an agent of a chart away: its workspace is copied into the archive of the removed instance, then the runtime deletes the agent (its workspace and state included) and no longer lists it. | carte de plan | macos, linux | oui |
| [`flow.add`](#flow-add) | Adds a flow the chart ships (`flows/<id>/`) to the flows of the machine and keeps the owner's approval of its files; the card lists them, and what starts the flow. Undone by removing the flow; its runs stay. | carte de plan | macos, linux | oui |
| [`flow.secret`](#flow-secret) | Keeps a password or a key a flow needs: typed in the card, written in the flows' own secrets file on the machine (mode 600), given only to the scripts of the flows that name it. | carte de plan | macos, linux | oui |
| [`flow.remove`](#flow-remove) | Takes a flow the chart added off the flows of the machine when the chart is removed. Its runs stay. | carte de plan | macos, linux | oui |
| [`mcp.add`](#mcp-add) | Connects an MCP server the chart declares (`mcp`) to the runtime, under its name: a pinned npm or PyPI package the runtime starts, or an online address. The secrets it asks are typed at the step and go to the runtime's secret store. Undone by putting back what was there and taking those secrets away. | carte de plan | macos, linux | oui |
| [`mcp.remove`](#mcp-remove) | Takes an MCP server the chart connected away from the runtime, with the secrets it wrote, when the chart is removed. A server the chart did not register stays. | carte de plan | macos, linux | oui |
| [`alta.connect`](#alta-connect) | Connects Alta's own MCP server for one installed chart (the generated part `alta`, for a chart whose agents allow `mcp.alta.<tool>` or an Alta tool it serves): a token made for the chart in its space, kept in the runtime's secret store (the owner's server keeps only its hash), and the server registered under the instance's own name, on this machine only. Undone by taking the server and the token away. | carte de plan | macos, linux | oui |
| [`alta.disconnect`](#alta-disconnect) | Takes Alta's own MCP server of an installed chart away from the runtime when the chart is removed; its token stops working at once. | carte de plan | macos, linux | oui |
| [`service.restart`](#service-restart) | Restarts a service an installed chart owns, by its registered label (`launchctl kickstart -k` or `systemctl --user restart`). A repair a grant may run. | carte de plan | macos, linux | oui |
| [`database.create`](#database-create) | Creates the chart's own database in the Postgres the owner's need `database` is bound to (`alta-database create <name>`), with the extension `vector` when `feature` asks for it. A second run keeps what is there; an undo never drops a database. | carte de plan | macos, linux | non |
| [`knowledge.meaning`](#knowledge-meaning) | Turns the search by meaning of one space on (`alta-knowledge-meaning on <space> <provider>`: the space's own database with `vector` in the owner's Postgres, then every document indexed by the provider) or off (`off <space>`: that database dropped). A cloud provider (openai, voyage) receives the texts of the space's documents and of each search: the card says so. | carte de plan | macos, linux | non |
| [`model.pull`](#model-pull) | Downloads a local model with Ollama (`ollama pull`), as a job that goes on in the background. A repair a grant may run. | carte de plan | macos, linux | oui |
| [`signin.refresh`](#signin-refresh) | Renews a tool's session with its own refresh command: same account, nothing typed. Only tools that have one. A repair a grant may run. | carte de plan | macos, linux | oui |
| [`channel.reconnect`](#channel-reconnect) | Starts a chat channel again when it gave up after an outage, with the account it already holds: nothing to scan or to type. A channel somebody stopped or signed out is left as it is. A repair a grant may run. | carte de plan | macos, linux | oui |
| [`runtime.recover`](#runtime-recover) | Recovers the runtime when it is stuck (its adapter's own safety checks, else it changes nothing). A repair a grant may run; a runtime chart or the system chart only. | carte de plan | macos, linux | oui |
| [`instructions.restore`](#instructions-restore) | Puts the engine's rules back in the main agent's instructions file: a missing or differing block of the engine's templates, the file from the runtime's own template when absent; the previous text is copied first; a hand-written section or broken markers are left to a person. A repair a grant may run; the system chart only. | carte de plan | macos, linux | oui |
| [`runtime.link`](#runtime-link) | Puts the engine's own plugin in the runtime, or its current version (its adapter does it, the runtime keeps running): the runtime then tells the engine what happens in it and holds the cap of messages between agents. A repair a grant may run; the system chart only. | carte de plan | macos, linux | oui |
| [`runtime.rollback`](#runtime-rollback) | Puts the runtime back to the last version that worked, when it stopped answering after a new version (its adapter does it; data that version cannot read is replaced by the copy made while it worked, and kept aside). A repair a grant may run; the system chart or a runtime chart only. | carte de plan | macos, linux | oui |
| [`runtime.settings`](#runtime-settings) | Puts back the last settings of the runtime that worked, when it can no longer read its own (its adapter does it; the broken file is kept aside, and nothing is done while the settings are read). A repair a grant may run; the system chart or a runtime chart only. | carte de plan | macos, linux | oui |
| [`disk.clean`](#disk-clean) | Frees disk space now, as the engine does at night: old temporary files, package caches, build products and old logs, each path vetted first. Never a document, a backup, a model or a memory. A repair a grant may run; the system chart only. | carte de plan | macos, linux | oui |
| [`automations.follow`](#automations-follow) | Gives the engine's own automations the text of its templates after an update: only those nobody changed, on or off as they were. One whose agent would need a command it is not allowed waits for the owner. A repair a grant may run; the system chart only. | carte de plan | macos, linux | oui |
| [`runtime.install`](#runtime-install) | Installs the runtime agents run on, with its adapter (alta-runtime), with progress; nothing to do when it is already there and healthy. | carte de plan | macos, linux | oui |
| [`runtime.update`](#runtime-update) | Updates the runtime to a version in the range its chart asks, with its adapter, with progress. | carte de plan | macos, linux | oui |
| [`runtime.read`](#runtime-read) | Shows a summary read from the runtime (updates, memory). Changes nothing: no card. | aucune (un clic) | macos, linux | oui |

## `agent.message` {#agent-message}

Sends a prepared message to one of the owner's agents, through the bound runtime.

**Carte** carte de plan · **Écrit** oui · **Annuler** – · **Capacité** `ask` (`--allow-ask`) · **Systèmes** macos, linux · hébergé

## `workflow.install` {#workflow-install}

Installs a workflow of the module index (`alta-step modules apply --with <id>`).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `id` | choice | `ipad`, `remarkable`, `briefing`, `external-drive-ingest`, `people-digest`, `google`, `rhythms`, `local-voice`, `local-transcription`, `owner-voice`, `remarkable-channel`, `flows-inngest`, `library`, `email` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Progression** oui

```json
"run":  { "do": "workflow.install", "args": { "id": "ipad" }}
```

## `module.download` {#module-download}

Downloads the files a module needs with its own `download` script, and nothing else: no program and no setting changes, so it goes on beside an install.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `id` | choice | `ipad`, `remarkable`, `briefing`, `external-drive-ingest`, `people-digest`, `google`, `rhythms`, `local-voice`, `local-transcription`, `owner-voice`, `remarkable-channel`, `flows-inngest`, `library`, `email` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Progression** oui

```json
"run":  { "do": "module.download", "args": { "id": "ipad" }}
```

## `workflow.remove` {#workflow-remove}

Takes a module off the machine when its chart is removed: the commands it linked in `~/.local/bin` and the skills it copied go to the archive. What it requires stays.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `id` | choice | `ipad`, `remarkable`, `briefing`, `external-drive-ingest`, `people-digest`, `google`, `rhythms`, `local-voice`, `local-transcription`, `owner-voice`, `remarkable-channel`, `flows-inngest`, `library`, `email` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "workflow.remove", "args": { "id": "ipad" }}
```

## `automation.enable` {#automation-enable}

Turns an automation on, through the runtime; undone by turning it off. In a project instance, makes it, on; undone by removing it.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `key` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | oui |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "automation.enable", "args": { "key": { "input": "key" }} }
```

## `automation.disable` {#automation-disable}

Turns an automation off, through the runtime; undone by turning it on. In a project instance, removes it; undone by making it again.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `key` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | oui |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "automation.disable", "args": { "key": { "input": "key" }} }
```

## `skill.install` {#skill-install}

Installs a skill by its `@owner/name` from the runtime's skill registry, through the runtime.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `ref` | text | `^@[a-z0-9][a-z0-9-]{0,38}/[a-z0-9][a-z0-9-]{0,63}$` | oui |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "skill.install", "args": { "ref": { "input": "ref" }} }
```

## `skill.give` {#skill-give}

Gives an agent a skill made on this machine (a flow's `skills`), by its name and a revision, through the runtime.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `skill` | text | `^[a-z0-9][a-z0-9-]{0,62}$` | oui |
| `agent` | text | `^[a-z][a-z0-9-]{0,63}$` | oui |
| `revision` | text | `^[1-9][0-9]{0,5}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "skill.give", "args": { "skill": { "input": "skill" }, "agent": { "input": "agent" }} }
```

## `project.kit` {#project-kit}

Installs a kit of the engine's list into a project's folder (a project chart's part): fetches its pinned source once, runs its installer (it never replaces a file the project changed and deletes nothing), sets the repository's hooks path to the kit's, writes the tools of the bound minds into its tool list once, then runs its generate and its check. Undone `none`: the kit's files stay, they are the project's history.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `kit` | text | `^[a-z][a-z0-9-]{1,40}$` | oui |
| `minds` | text | `^(claude\|codex\|gemini)(,(claude\|codex\|gemini)){0,3}$` | non |
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux

```json
"run":  { "do": "project.kit", "args": { "kit": { "input": "kit" }} }
```

## `phone.link` {#phone-link}

Links a phone of the runtime to adb on this machine (capability `phone-files`, `--allow-phone-files`): the serial adb lists for it (`adb devices`, paired and allowed) is kept in the machine's state, mode 600, never in the machine's document. A flow's step may then put files in that phone's gallery (`phone.files`). Undone by putting back the link before.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `phone` | text | `^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$` | oui |
| `serial` | text | `^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `phone-files` (`--allow-phone-files`) · **Systèmes** macos, linux

```json
"run":  { "do": "phone.link", "args": { "phone": { "input": "phone" }, "serial": { "input": "serial" }} }
```

## `phone.push` {#phone-push}

Puts one video or picture of the home folder in the gallery of a linked phone (capability `phone-files`): `adb -s <serial> push <file> /sdcard/Movies/Alta/<name>`, then the media scan, so the phone's apps can pick it. Nothing is posted. Undone by removing the file from the phone.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `phone` | text | `^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$` | oui |
| `file` | path |  | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `phone-files` (`--allow-phone-files`) · **Systèmes** macos, linux

```json
"run":  { "do": "phone.push", "args": { "phone": { "input": "phone" }, "file": { "input": "file" }} }
```

## `project.run` {#project-run}

Starts a project's development team once on a request (capability `projects`, `--allow-projects`): runs the kit's coding tool in the project's folder as the owner, the request on its standard input, at most 60 minutes. It may change the project's code and run its commands, and spends the model of the owner's subscription. Its result: the team's answer, whether it ends on a question, and the git state after. Only Claude Code is verified.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `project` | text | `^[a-z][a-z0-9-]{1,31}$` | oui |
| `request` | text | at most 4000 characters | oui |
| `tool` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `projects` (`--allow-projects`) · **Systèmes** macos, linux

```json
"run":  { "do": "project.run", "args": { "project": { "input": "project" }, "request": { "input": "request" }} }
```

## `setup.base` {#setup-base}

Installs the base programs of the machine, in a Terminal window the owner watches.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** gui, sudo · **Secret** tool · **Progression** oui

## `setup.brew` {#setup-brew}

Installs Homebrew, in a Terminal window the owner watches (it asks for the Mac's password once).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `password` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** sudo · **Secret** page, terminal · **Progression** oui

```json
"run":  { "do": "setup.brew", "args": { "password": { "input": "password" }} }
```

## `setup.alta-os` {#setup-alta-os}

Runs the Alta OS installer, in a Terminal window the owner watches.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `password` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · **Besoins** sudo · **Secret** page, terminal · **Progression** oui

```json
"run":  { "do": "setup.alta-os", "args": { "password": { "input": "password" }} }
```

## `setup.machine` {#setup-machine}

Prepares the whole machine, in a Terminal window the owner watches.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `password` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** sudo · **Secret** page, terminal · **Progression** oui

```json
"run":  { "do": "setup.machine", "args": { "password": { "input": "password" }} }
```

## `setup.fresh-start` {#setup-fresh-start}

Sets a previous Alta OS install and its runtime aside before a clean install: stops its services, backs up and renames its database, moves its folders to `~/Alta Backups/<time>/`. Deletes nothing; undone by `alta-fresh-start restore`.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Progression** oui

```json
"run":  { "do": "setup.fresh-start", "args": { }}
```

## `runtime.bind` {#runtime-bind}

Binds a provider into the runtime: today a mind (`{ kind: "mind", provider: "claude" | "codex" | "gemini" | "antigravity" | "local", primary? }`), which the runtime can then think with (Claude: the runtime's own login, run by the server, nothing to type; ChatGPT: its own login in a Terminal window, also the fallback; Gemini: the runtime reads the key its sign-in kept; Antigravity: the runtime runs the Antigravity CLI its sign-in connected; local: a model on this machine, downloaded first when it is missing). `primary: true` makes it the runtime's default model: only the bind a system chart generates passes it; another chart's agents are each given their own model. A chart generates it for each mind need, proven by `model { mind: "need:<id>" }` (with `primary` on a system chart): a new provider makes it a step to do again. A channel (`{ kind: "channel", provider: "telegram" | "whatsapp" | "slack" | "discord", primary: true }`, RFC 0041): the runtime sends the messages no conversation asked for (automations, alerts) to the person paired on that channel, whose address Alta kept at the pairing (WhatsApp: to the linked number's chat with itself); a system chart generates it for its channel need, after the pairing, proven by `channel { id: "need:<id>", state: "default" }`; with nobody paired yet it is refused with the step to do first.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `kind` | choice | `mind`, `channel` | oui |
| `provider` | choice | `claude`, `codex`, `gemini`, `antigravity`, `local`, `telegram`, `whatsapp`, `slack`, `discord` | oui |
| `primary` | boolean |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Besoins** terminal, gui · **Secret** tool · **Progression** oui

```json
"run":  { "do": "runtime.bind", "args": { "kind": "mind", "provider": "claude" }}
```

## `setup.other-signin` {#setup-other-signin}

Gives the runtime an API key for another provider: typed in the card (sent on standard input) or in a Terminal window.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `provider` | text | `^[a-z][a-z0-9-]{1,31}$` | oui |
| `key` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Secret** page, terminal

```json
"run":  { "do": "setup.other-signin", "args": { "provider": { "input": "provider" }, "key": { "input": "key" }} }
```

## `agent.render-main` {#agent-render-main}

Gives the main agent its name, through the runtime; the old name comes back on undo.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `name` | text | at most 40 characters, `^[\p{L}\p{N}][\p{L}\p{N} .'_-]{0,39}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "agent.render-main", "args": { "name": { "input": "name" }} }
```

## `setup.alta-plan` {#setup-alta-plan}

Reads what an install part would do (`alta-step <part> plan`); changes nothing.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `part` | choice | `machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`, `upkeep` | oui |
| `steps` | text | `^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$` | non |
| `model` | choice | `local`, `claude`, `codex` | non |
| `slow` | choice | `keep` | non |
| `channel` | choice | `telegram`, `none` | non |
| `embeddings` | choice | `ollama`, `openai`, `voyage` | non |
| `rerank` | choice | `none`, `voyage` | non |
| `database` | choice | `own`, `existing` | non |
| `apps` | boolean |  | non |
| `remote` | boolean |  | non |
| `with` | text | `^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$` | non |
| `slug` | text | `^[a-z][a-z0-9]{0,31}$` | non |
| `group` | text | `^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$` | non |
| `company` | boolean |  | non |
| `display_name` | text | at most 80 characters | non |
| `language` | text | at most 40 characters | non |
| `timezone` | text | `^(UTC\|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$` | non |
| `telegram` | text | `^(-100[0-9]{5,20}\|skip)$` | non |
| `default_model` | text | `^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$` | non |

**Carte** carte de plan · **Écrit** non · **Annuler** – · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "setup.alta-plan", "args": { "part": "machine" }}
```

## `setup.alta-apply` {#setup-alta-apply}

Applies an install part (`alta-step <part> apply`), with progress.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `part` | choice | `machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`, `upkeep` | oui |
| `steps` | text | `^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$` | non |
| `model` | choice | `local`, `claude`, `codex` | non |
| `slow` | choice | `keep` | non |
| `channel` | choice | `telegram`, `none` | non |
| `embeddings` | choice | `ollama`, `openai`, `voyage` | non |
| `rerank` | choice | `none`, `voyage` | non |
| `database` | choice | `own`, `existing` | non |
| `apps` | boolean |  | non |
| `remote` | boolean |  | non |
| `with` | text | `^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$` | non |
| `slug` | text | `^[a-z][a-z0-9]{0,31}$` | non |
| `group` | text | `^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$` | non |
| `company` | boolean |  | non |
| `display_name` | text | at most 80 characters | non |
| `language` | text | at most 40 characters | non |
| `timezone` | text | `^(UTC\|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$` | non |
| `telegram` | text | `^(-100[0-9]{5,20}\|skip)$` | non |
| `default_model` | text | `^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$` | non |
| `telegram_token` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Secret** page · **Progression** oui

```json
"run":  { "do": "setup.alta-apply", "args": { "part": "machine", "telegram_token": { "input": "telegram_token" }} }
```

## `setup.alta-check` {#setup-alta-check}

Checks an install part (`alta-step <part> check`); changes nothing.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `part` | choice | `machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`, `upkeep` | oui |
| `steps` | text | `^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$` | non |
| `model` | choice | `local`, `claude`, `codex` | non |
| `slow` | choice | `keep` | non |
| `channel` | choice | `telegram`, `none` | non |
| `embeddings` | choice | `ollama`, `openai`, `voyage` | non |
| `rerank` | choice | `none`, `voyage` | non |
| `database` | choice | `own`, `existing` | non |
| `apps` | boolean |  | non |
| `remote` | boolean |  | non |
| `with` | text | `^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$` | non |
| `slug` | text | `^[a-z][a-z0-9]{0,31}$` | non |
| `group` | text | `^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$` | non |
| `company` | boolean |  | non |
| `display_name` | text | at most 80 characters | non |
| `language` | text | at most 40 characters | non |
| `timezone` | text | `^(UTC\|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$` | non |
| `telegram` | text | `^(-100[0-9]{5,20}\|skip)$` | non |
| `default_model` | text | `^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$` | non |

**Carte** carte de plan · **Écrit** non · **Annuler** – · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "setup.alta-check", "args": { "part": "machine" }}
```

## `llm.signin` {#llm-signin}

The same run as `signin.cli` for `claude` or `codex` (kept for packs written before it): the sign-in link shows in the page; a Terminal window is the other way on a Mac with a screen.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `mind` | choice | `claude`, `codex` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Secret** tool, page, terminal · **Installe ce qui manque** mind (argument)

```json
"run":  { "do": "llm.signin", "args": { "mind": "claude" }}
```

## `signin.cli` {#signin-cli}

Signs the owner in with a tool's own command line (claude, codex, gh…), from the browser they are looking at: the link (and a device code) shows in the page, a code is pasted in the page, a token typed in the card, or the tool's own flow in a Terminal window.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `tool` | choice | `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice` | oui |
| `flow` | choice | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser` | non |
| `hosts` | text | at most 2000 characters, `^[a-z0-9.-]{3,253}(,[a-z0-9.-]{3,253}){0,7}$` | non |
| `token` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Secret** tool, page, terminal · **Installe ce qui manque** tool (argument)

```json
"run":  { "do": "signin.cli", "args": { "tool": "claude", "flow": "link-code", "hosts": "claude.ai,claude.com,platform.claude.com" }}
```

### Les outils de connexion {#signin-tools}

Une liste fermée, ajoutée dans le code du moteur. Le premier parcours est celui par défaut. `hosts` est un sous-ensemble des hôtes de l'outil, séparés par des virgules, pour un parcours qui montre un lien (`link-code`, `device-code`, `email-link`). `practice` est un programme d'entraînement des tests et des exemples, sans compte réel.

| Outil (`tool`) | Programme | Parcours (`flow`) | Hôtes permis pour le lien (`hosts`) | Preuve (`signin`) |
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

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `pkg` | choice | `claude`, `codex`, `antigravity`, `ollama`, `whisper-cpp`, `gogcli`, `rmapi`, `ffmpeg`, `restic`, `wacli`, `plaud` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Progression** oui

```json
"run":  { "do": "pkg.install", "args": { "pkg": "claude" }}
```

## `runtime.config-set` {#runtime-config-set}

Changes one setting of the runtime, from the closed list of its manifest; the old value comes back on undo.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `path` | choice | `cron.catch_up_missed`, `display.language`, `talk.provider`, `talk.speechLocale`, `update.channel`, `update.checkOnStart` | oui |
| `value` | text | at most 500 characters | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "runtime.config-set", "args": { "path": "cron.catch_up_missed", "value": { "input": "value" }} }
```

## `account.add` {#account-add}

Signs one more account of a mind in, kept by the runtime beside the others (a Terminal window; the secret is typed in the runtime's own prompt); with `account`, signs that account in again.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `provider` | choice | `claude`, `codex`, `gemini` | oui |
| `account` | text | at most 120 characters, `^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · **Besoins** terminal, gui · **Secret** terminal

```json
"run":  { "do": "account.add", "args": { "provider": "claude" }}
```

## `account.order` {#account-order}

Sets the order the runtime uses a mind's accounts in: at a limit, the next one takes over the same task.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `provider` | choice | `claude`, `codex`, `gemini` | oui |
| `order` | text | at most 800 characters, `^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}(,[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}){0,7}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "account.order", "args": { "provider": "claude", "order": { "input": "order" }} }
```

## `account.remove` {#account-remove}

Signs one account of a mind out of the runtime and forgets it (a sign-in of another program: that program signs out); the other accounts stay.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `provider` | choice | `claude`, `codex`, `gemini` | oui |
| `account` | text | at most 120 characters, `^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "account.remove", "args": { "provider": "claude", "account": { "input": "account" }} }
```

## `mac.open-pane` {#mac-open-pane}

Opens a pane of System Settings (microphone, accessibility…). Changes nothing: no card.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `pane` | choice | `microphone`, `speech`, `accessibility`, `screen`, `notifications`, `full-disk`, `filevault`, `users`, `energy`, `login-items` | oui |

**Carte** aucune (un clic) · **Écrit** non · **Annuler** – · **Capacité** aucune · **Systèmes** macos · **Besoins** gui

```json
"run":  { "do": "mac.open-pane", "args": { "pane": "microphone" }}
```

## `mac.updates` {#mac-updates}

Whether macOS installs its new versions by itself (`versions: auto`), or they wait for a person (`versions: held`), so that the Mac never restarts alone for one. Security fixes stay automatic. The password of an administrator is typed in macOS's own window.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `versions` | choice | `auto`, `held` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** gui, sudo · **Secret** tool

```json
"run":  { "do": "mac.updates", "args": { "versions": "auto" }}
```

## `devices.access` {#devices-access}

Whether the devices paired with this Mac can reach it (`state: on`, `off`): an HTTPS address in the owner's Tailscale network that leads to Alta OS. Nothing is open to the internet; an address that already serves something else is refused.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `state` | choice | `on`, `off` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** gui

```json
"run":  { "do": "devices.access", "args": { "state": "on" }}
```

## `app.open` {#app-open}

Opens an app (the runtime's, Alta). Changes nothing: no card.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `app` | choice | `runtime`, `chat`, `alta` | oui |

**Carte** aucune (un clic) · **Écrit** non · **Annuler** – · **Capacité** aucune · **Systèmes** macos · **Besoins** gui

```json
"run":  { "do": "app.open", "args": { "app": "runtime" }}
```

## `channel.connect` {#channel-connect}

Connects a chat channel (Telegram, WhatsApp, Slack, Discord) through the bound runtime: the bot token typed in the card (Slack: its bot token, its app-level token and the person who talks with the agents), or the channel's own login (WhatsApp: a QR code).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp`, `slack`, `discord` | oui |
| `token` | secret |  | non |
| `app_token` | secret |  | non |
| `owner` | text | at most 24 characters, `^[UW][A-Z0-9]{5,20}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `talk` | text | `^[a-z][a-z0-9-]{0,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Secret** tool, page, terminal · **Progression** oui

```json
"run":  { "do": "channel.connect", "args": { "channel": "telegram", "token": { "input": "token" }, "app_token": { "input": "app_token" }} }
```

## `channel.pair-approve` {#channel-pair-approve}

Approves the pairing code a chat channel sent, through the runtime.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp`, `slack`, `discord` | oui |
| `code` | text | at most 16 characters, `^[A-Za-z0-9][A-Za-z0-9-]{0,15}$` | oui |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `talk` | text | `^[a-z][a-z0-9-]{0,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "channel.pair-approve", "args": { "channel": "telegram", "code": { "input": "code" }} }
```

## `channel.group` {#channel-group}

Routes a space's chat group to one agent, on the bot already connected: the whole group, one forum topic, or a topic the bot makes for the agent (`topic: "new"`, named `name`). The owner creates the group and adds the bot (a bot cannot create one); the run waits for it, no id to copy, and lets the person paired on the bot write there. Undone by putting the routes and senders before back.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `telegram` | oui |
| `group` | text | at most 64 characters, `^[a-z][a-z0-9-]{0,63}$` | oui |
| `agent` | text | at most 64 characters, `^[a-z][a-z0-9-]{0,63}$` | oui |
| `chat` | text | at most 24 characters, `^-[1-9][0-9]{4,20}$` | non |
| `topic` | text | at most 10 characters, `^(new\|[1-9][0-9]{0,9})$` | non |
| `name` | text | at most 64 characters | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "channel.group", "args": { "channel": "telegram", "group": { "input": "group" }, "agent": { "input": "agent" }} }
```

## `channel.topics` {#channel-topics}

Gives each agent its own topic in the owner's group, on the bot already connected: a message in an agent's topic goes to that agent, General to the main agent. The card's `todo` says what the owner does in the service first (create the group, add the bot, turn Topics on, let it manage them), each seen done by itself. On WhatsApp the place is a group of a community, which the runtime makes itself; `agents` names the agents that get one (all of them when absent). Run again, it makes the topics missing. Undone by putting the group's routes before back; the topics stay.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp` | oui |
| `agents` | text | at most 2000 characters, `^[a-z][a-z0-9-]{0,63}(,[a-z][a-z0-9-]{0,63})*$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "channel.topics", "args": { "channel": "telegram" }}
```

## `channel.rooms` {#channel-rooms}

Makes a private channel for each agent on the owner's own Discord server or in the owner's Slack workspace, by the bot already connected: open to the person known there alone, each agent answering in its own. On Discord, the card gives the page where the bot is added to a server until it is on one. A second run makes only what is missing. Undone by putting the routes back; the channels made stay.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `discord`, `slack` | oui |
| `server` | text | at most 22 characters, `^[0-9]{15,22}$` | non |
| `lang` | choice | `en`, `fr` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "channel.rooms", "args": { "channel": "discord" }}
```

## `channel.read` {#channel-read}

Gives the main agent access to the owner's own messages on a channel, kept on this machine as they arrive (`state: on`), or takes it back and deletes what was kept (`state: off`). It only reads: nobody gets an answer. `except` leaves discussions aside, by the marks the plan gives them. On before the phone is linked, the recent past comes too.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `whatsapp` | oui |
| `state` | choice | `on`, `off` | oui |
| `except` | text | at most 3400 characters, `^(none\|[0-9a-f]{16}(,[0-9a-f]{16}){0,199})$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "channel.read", "args": { "channel": "whatsapp", "state": "on" }}
```

## `alert.connect` {#alert-connect}

Sets the owner's alert channel (`~/.config/alta/alert.json`, mode 600) from the provider a need is bound to (`provider`, any provider id, such as `need:alert`): the guard then tells the owner there by itself, even when the runtime is down. For Telegram: the owner's group the install recorded, and a reference to where Alta keeps the bot token, never the token. A provider with no alert form: the card says so and the step is Unsupported, not a failure. Undone by putting the file before back.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `provider` | text | at most 32 characters, `^[a-z][a-z0-9-]{0,31}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "alert.connect", "args": { "provider": { "input": "provider" }} }
```

## `transcription.connect` {#transcription-connect}

Lets the runtime transcribe voice notes and the words of a video on this machine, with whisper-cli and the voice model the module `local-transcription` installs. Keeps an audio or video model or a Talk voice already set; undone by putting the settings before back.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `provider` | choice | `local` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · **Installe ce qui manque** local-transcription

```json
"run":  { "do": "transcription.connect", "args": { "provider": "local" }}
```

## `browser.signin` {#browser-signin}

Opens a window of the agent's own browser on a site of a browser need: the owner signs in there and quits the window; the password goes to the site only. The session the browser keeps is read afterwards (RFC 0038).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `site` | text | at most 253 characters, `^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$` | oui |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** gui · **Secret** tool

```json
"run":  { "do": "browser.signin", "args": { "site": { "input": "site" }} }
```

## `connector.connect` {#connector-connect}

Connects a Google account: Google's page opens in the browser, the token goes to the Keychain.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `id` | choice | `google` | oui |
| `email` | email |  | non |
| `services` | text | `search-console`, `search-console-analytics`, `send` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** gui, keychain · **Secret** tool · **Installe ce qui manque** google

```json
"run":  { "do": "connector.connect", "args": { "id": "google" }}
```

## `automation.run` {#automation-run}

Runs an automation once and waits for it (may send a message, may cost a model call).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `key` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `ask` (`--allow-ask`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "automation.run", "args": { "key": { "input": "key" }} }
```

## `prefs.set` {#prefs-set}

Sets a preference of a tool of a closed list (`alta-prefs set`); undone by unsetting it.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `tool` | choice | `briefing`, `profile` | oui |
| `key` | text | `^[a-z][a-z0-9_-]{0,47}$` | oui |
| `value` | text | at most 2000 characters | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "prefs.set", "args": { "tool": "briefing", "key": { "input": "key" }, "value": { "input": "value" }} }
```

## `backup.init` {#backup-init}

Prepares backups to a disk or a bucket, then turns on the backup of every night; the password is made in the Keychain, never shown.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `connector` | choice | `local-disk`, `r2` | oui |
| `target` | path |  | non |
| `endpoint` | text | `^https://[a-z0-9.-]{3,200}(:[0-9]{2,5})?/?$` | non |
| `bucket` | text | `^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$` | non |
| `key_id` | secret |  | non |
| `key` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** keychain · **Secret** page · **Installe ce qui manque** restic

```json
"run":  { "do": "backup.init", "args": { "connector": "local-disk", "key_id": { "input": "key_id" }, "key": { "input": "key" }} }
```

## `backup.run` {#backup-run}

Makes a backup now, with progress.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `connector` | choice | `local-disk`, `r2` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** keychain · **Installe ce qui manque** restic · **Progression** oui

```json
"run":  { "do": "backup.run", "args": { "connector": "local-disk" }}
```

## `backup.restore-test` {#backup-restore-test}

Restores the last backup to a temporary place to prove it can be restored.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `connector` | choice | `local-disk`, `r2` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** keychain · **Installe ce qui manque** restic

```json
"run":  { "do": "backup.restore-test", "args": { "connector": "local-disk" }}
```

## `backup.schedule` {#backup-schedule}

Turns the backup of every night on or off (`state`): 1 am, and each Friday a restore is tested.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `state` | choice | `on`, `off` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Besoins** gui

```json
"run":  { "do": "backup.schedule", "args": { "state": "on" }}
```

## `tablet.pair` {#tablet-pair}

Pairs a tablet (reMarkable: a one-time code typed in the card or in a Terminal window; iPad: a workflow).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `device` | choice | `remarkable`, `ipad` | oui |
| `code` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos · **Secret** page, terminal · **Installe ce qui manque** rmapi

```json
"run":  { "do": "tablet.pair", "args": { "device": "remarkable", "code": { "input": "code" }} }
```

## `voice.hear` {#voice-hear}

Records a few seconds in the card and says what it heard; keeps nothing.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** non · **Annuler** – · **Capacité** `ask` (`--allow-ask`) · **Systèmes** macos · **Besoins** audio

```json
"run":  { "do": "voice.hear", "args": { }}
```

## `voice.make` {#voice-make}

Makes the agent's local voice (a preset, a description, or a recording of the owner), with progress.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `mode` | choice | `preset`, `design`, `clone` | oui |
| `preset` | text | `^[a-z0-9][a-z0-9._-]{0,63}$` | non |
| `description` | text | at most 300 characters | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `install` (`--allow-install`) · **Systèmes** macos · **Besoins** audio · **Installe ce qui manque** local-voice · **Progression** oui

```json
"run":  { "do": "voice.make", "args": { "mode": "preset" }}
```

## `owner-voice.learn` {#owner-voice-learn}

Records the owner for up to 30 seconds in the card and adds that take to the voiceprint kept on this machine; the recording is deleted.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `ask` (`--allow-ask`) · **Systèmes** macos · **Besoins** audio · **Installe ce qui manque** owner-voice

```json
"run":  { "do": "owner-voice.learn", "args": { }}
```

## `owner-voice.forget` {#owner-voice-forget}

Erases the voiceprint of the owner from this machine.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `ask` (`--allow-ask`) · **Systèmes** macos

```json
"run":  { "do": "owner-voice.forget", "args": { }}
```

## `voice.say` {#voice-say}

Plays a line of a closed list in the agent's voice. Changes nothing: no card.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `line` | choice | `hello` | oui |

**Carte** aucune (un clic) · **Écrit** non · **Annuler** – · **Capacité** aucune · **Systèmes** macos · **Besoins** audio

```json
"run":  { "do": "voice.say", "args": { "line": "hello" }}
```

## `memory.import` {#memory-import}

Imports notes into the agent's memory (an Obsidian vault, read only).

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `source` | choice | `obsidian` | oui |
| `path` | path |  | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos

```json
"run":  { "do": "memory.import", "args": { "source": "obsidian", "path": { "input": "path" }} }
```

## `agent.create` {#agent-create}

Creates an agent of an installed Agent Chart: its text files go into its own workspace, then the runtime adds it with the tools the chart allows; undone by moving it to the archive.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `agent` | text | `^[a-z][a-z0-9-]{0,31}$` | oui |
| `main` | boolean |  | non |
| `host` | text | `^[a-z][a-z0-9-]{0,63}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par un déplacement dans l'archive · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "agent.create", "args": { "agent": { "input": "agent" }} }
```

## `agent.archive` {#agent-archive}

Puts an agent of a chart away: its workspace is copied into the archive of the removed instance, then the runtime deletes the agent (its workspace and state included) and no longer lists it.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `agent` | text | `^[a-z][a-z0-9-]{0,31}$` | oui |
| `main` | boolean |  | non |
| `host` | text | `^[a-z][a-z0-9-]{0,63}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "agent.archive", "args": { "agent": { "input": "agent" }} }
```

## `flow.add` {#flow-add}

Adds a flow the chart ships (`flows/<id>/`) to the flows of the machine and keeps the owner's approval of its files; the card lists them, and what starts the flow. Undone by removing the flow; its runs stay.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `flow` | text | `^[a-z][a-z0-9-]{1,40}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "flow.add", "args": { "flow": { "input": "flow" }} }
```

## `flow.secret` {#flow-secret}

Keeps a password or a key a flow needs: typed in the card, written in the flows' own secrets file on the machine (mode 600), given only to the scripts of the flows that name it.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `name` | text | `^[A-Z][A-Z0-9_]{1,63}$` | oui |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `label` | text | at most 60 characters | oui |
| `key` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé · **Secret** page

```json
"run":  { "do": "flow.secret", "args": { "name": { "input": "name" }, "label": { "input": "label" }, "key": { "input": "key" }} }
```

## `flow.remove` {#flow-remove}

Takes a flow the chart added off the flows of the machine when the chart is removed. Its runs stay.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `flow` | text | `^[a-z][a-z0-9-]{1,40}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "flow.remove", "args": { "flow": { "input": "flow" }} }
```

## `mcp.add` {#mcp-add}

Connects an MCP server the chart declares (`mcp`) to the runtime, under its name: a pinned npm or PyPI package the runtime starts, or an online address. The secrets it asks are typed at the step and go to the runtime's secret store. Undone by putting back what was there and taking those secrets away.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `server` | text | `^[a-z][a-z0-9-]{0,27}$` | oui |
| `secret1` | secret |  | non |
| `secret2` | secret |  | non |
| `secret3` | secret |  | non |
| `secret4` | secret |  | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Secret** page

```json
"run":  { "do": "mcp.add", "args": { "server": { "input": "server" }, "secret1": { "input": "secret1" }, "secret2": { "input": "secret2" }, "secret3": { "input": "secret3" }, "secret4": { "input": "secret4" }} }
```

## `mcp.remove` {#mcp-remove}

Takes an MCP server the chart connected away from the runtime, with the secrets it wrote, when the chart is removed. A server the chart did not register stays.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |
| `server` | text | `^[a-z][a-z0-9-]{0,27}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "mcp.remove", "args": { "server": { "input": "server" }} }
```

## `alta.connect` {#alta-connect}

Connects Alta's own MCP server for one installed chart (the generated part `alta`, for a chart whose agents allow `mcp.alta.<tool>` or an Alta tool it serves): a token made for the chart in its space, kept in the runtime's secret store (the owner's server keeps only its hash), and the server registered under the instance's own name, on this machine only. Undone by taking the server and the token away.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** par le moteur · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "alta.connect", "args": { }}
```

## `alta.disconnect` {#alta-disconnect}

Takes Alta's own MCP server of an installed chart away from the runtime when the chart is removed; its token stops working at once.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `chart` | text | `^[a-z][a-z0-9-]{1,40}$` | non |
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "alta.disconnect", "args": { }}
```

## `service.restart` {#service-restart}

Restarts a service an installed chart owns, by its registered label (`launchctl kickstart -k` or `systemctl --user restart`). A repair a grant may run.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `id` | text | `^[a-z][a-z0-9-]{1,31}$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "service.restart", "args": { "id": { "input": "id" }} }
```

## `database.create` {#database-create}

Creates the chart's own database in the Postgres the owner's need `database` is bound to (`alta-database create <name>`), with the extension `vector` when `feature` asks for it. A second run keeps what is there; an undo never drops a database.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `name` | text | `^[a-z][a-z0-9_]{0,30}$` | oui |
| `database` | choice | `own`, `existing` | oui |
| `feature` | choice | `vector` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux

```json
"run":  { "do": "database.create", "args": { "name": { "input": "name" }, "database": "own" }}
```

## `knowledge.meaning` {#knowledge-meaning}

Turns the search by meaning of one space on (`alta-knowledge-meaning on <space> <provider>`: the space's own database with `vector` in the owner's Postgres, then every document indexed by the provider) or off (`off <space>`: that database dropped). A cloud provider (openai, voyage) receives the texts of the space's documents and of each search: the card says so.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `space` | text | `^[a-z][a-z0-9-]{1,31}$` | oui |
| `state` | choice | `on`, `off` | oui |
| `provider` | choice | `ollama`, `openai`, `voyage` | non |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux

```json
"run":  { "do": "knowledge.meaning", "args": { "space": { "input": "space" }, "state": "on" }}
```

## `model.pull` {#model-pull}

Downloads a local model with Ollama (`ollama pull`), as a job that goes on in the background. A repair a grant may run.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `model` | text | `^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Installe ce qui manque** ollama · **Progression** oui

```json
"run":  { "do": "model.pull", "args": { "model": { "input": "model" }} }
```

## `signin.refresh` {#signin-refresh}

Renews a tool's session with its own refresh command: same account, nothing typed. Only tools that have one. A repair a grant may run.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `tool` | choice | `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "signin.refresh", "args": { "tool": "claude" }}
```

## `channel.reconnect` {#channel-reconnect}

Starts a chat channel again when it gave up after an outage, with the account it already holds: nothing to scan or to type. A channel somebody stopped or signed out is left as it is. A repair a grant may run.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `channel` | choice | `telegram`, `whatsapp`, `slack`, `discord` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "channel.reconnect", "args": { "channel": "telegram" }}
```

## `runtime.recover` {#runtime-recover}

Recovers the runtime when it is stuck (its adapter's own safety checks, else it changes nothing). A repair a grant may run; a runtime chart or the system chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "runtime.recover", "args": { }}
```

## `instructions.restore` {#instructions-restore}

Puts the engine's rules back in the main agent's instructions file: a missing or differing block of the engine's templates, the file from the runtime's own template when absent; the previous text is copied first; a hand-written section or broken markers are left to a person. A repair a grant may run; the system chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "instructions.restore", "args": { }}
```

## `runtime.link` {#runtime-link}

Puts the engine's own plugin in the runtime, or its current version (its adapter does it, the runtime keeps running): the runtime then tells the engine what happens in it and holds the cap of messages between agents. A repair a grant may run; the system chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "runtime.link", "args": { }}
```

## `runtime.rollback` {#runtime-rollback}

Puts the runtime back to the last version that worked, when it stopped answering after a new version (its adapter does it; data that version cannot read is replaced by the copy made while it worked, and kept aside). A repair a grant may run; the system chart or a runtime chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "runtime.rollback", "args": { }}
```

## `runtime.settings` {#runtime-settings}

Puts back the last settings of the runtime that worked, when it can no longer read its own (its adapter does it; the broken file is kept aside, and nothing is done while the settings are read). A repair a grant may run; the system chart or a runtime chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "runtime.settings", "args": { }}
```

## `disk.clean` {#disk-clean}

Frees disk space now, as the engine does at night: old temporary files, package caches, build products and old logs, each path vetted first. Never a document, a backup, a model or a memory. A repair a grant may run; the system chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "disk.clean", "args": { }}
```

## `automations.follow` {#automations-follow}

Gives the engine's own automations the text of its templates after an update: only those nobody changed, on or off as they were. One whose agent would need a command it is not allowed waits for the owner. A repair a grant may run; the system chart only.

Aucun argument : écrire `"args": {}`.

**Carte** carte de plan · **Écrit** oui · **Annuler** impossible · **Capacité** `setup` (`--allow-setup`) · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "automations.follow", "args": { }}
```

## `runtime.install` {#runtime-install}

Installs the runtime agents run on, with its adapter (alta-runtime), with progress; nothing to do when it is already there and healthy.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `runtime` | choice | `hermes`, `openclaw` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Progression** oui

```json
"run":  { "do": "runtime.install", "args": { "runtime": "hermes" }}
```

## `runtime.update` {#runtime-update}

Updates the runtime to a version in the range its chart asks, with its adapter, with progress.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `runtime` | choice | `hermes`, `openclaw` | oui |

**Carte** carte de plan · **Écrit** oui · **Annuler** une commande que la carte montre · **Capacité** `install` (`--allow-install`) · **Systèmes** macos, linux · hébergé · **Progression** oui

```json
"run":  { "do": "runtime.update", "args": { "runtime": "hermes" }}
```

## `runtime.read` {#runtime-read}

Shows a summary read from the runtime (updates, memory). Changes nothing: no card.

| Argument | Sorte | Valeurs ou bornes | Requis |
|---|---|---|---|
| `what` | choice | `update`, `memory` | oui |

**Carte** aucune (un clic) · **Écrit** non · **Annuler** – · **Capacité** aucune · **Systèmes** macos, linux · hébergé

```json
"run":  { "do": "runtime.read", "args": { "what": "update" }}
```

## Voir aussi

- [Types de vérification](/fr/reference/standards/checks)
- [Listes fermées](/fr/reference/standards/closed-lists)
- [Errors](/fr/reference/errors#step-run-executor)
