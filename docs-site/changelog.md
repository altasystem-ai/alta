---
title: "Changelog"
type: "reference"
description: "What changed for authors in the standards, the SDK, the CLI, the MCP and the docs."
---

# Changelog

What changed for authors in the standards, the SDK, the CLI, the MCP and the docs, newest first. From 0.4.0 on, a version is what `@altasystem/cli` and `@altasystem/sdk` published on npm under that number; `alta help` prints the version installed on its first line. The changes of an app built on the engine are in that app's docs.

## 0.19.0

### Added and changed

- An alert mode can name who takes first what matters, one after the other (`before`): an agent, then a person in a Telegram group, who answers with a button. Taken care of in time, the message waits for the brief with what was done; if not, it alerts. Only what the owner's words allow is passed on to a person: in doubt, nothing leaves. `alta alerts` says who has a message and what became of it.
- Alert modes: the agents always write in their channels, and the owner's mode decides what alerts at once, what waits for the next brief and at which hours the briefs come. `alta alerts` shows the mode, changes it and gives the brief now; a runtime answers three verbs, `alerts.set`, `alerts` and `judge`.
- Alert modes: a message no model could judge alerts and says so, instead of waiting for the brief, and `alta alerts` tells when the model does not answer. `Why` has `unjudged` in place of `unsure`.
- A new action, `devices.access`, opens and closes the address through which the devices paired with a Mac reach it, in the owner's Tailscale network.
- A line of the install can say the room it takes on the disk (`disk`), and the setup shows it beside what is downloaded.

### Fixed

- `alta install <folder>` on a machine whose app is older than the chart's format says so, with the app's version and what to do, instead of "no chart here".
- `alta install` of a chart that requires a newer version of an installed one says which version is there and gives `alta upgrade`, not `alta install`.
- A new action, `backup.schedule`, turns the backup of every night on or off, and `backup.init` turns it on for the disk it prepares.
- The check `database` takes `answers: true`: it passes when the Postgres answers, whatever it lets Alta do, and fails when it does not, also for a Postgres that was on the machine before Alta.
- An installed chart keeps the provider it goes with when the machine has less memory or less free disk than that provider asks for: an update no longer moves a memory indexed on the machine to an online service.

## 0.18.0

### Fixed

- `alta chart inspect <id>` shows the version an install takes: the newer one pulled from Alta's registry, not the older one the app carries.
- `alta lint` names a field of the wrong type (a number where a list goes, an empty entry) where it is written, in the extensions Alta OS reads as in the core, instead of stopping on an exception. A folder with a link that loops is read once. An archive that is not one is refused.
- The state of a memory (`alta.memory/0.2`) says why the last look at a source failed in English and in French: `followed[].problem` is `{ "en": "…", "fr": "…" }`, or one text when the words are the same in both.
- What a step of a flow says (its note, its refusal, why it failed) is in English and in French: `{"note":{"en":"…","fr":"…"}}`, and `{"error":{"en":"…","fr":"…"}}` for a script that fails. The page of a run shows the reader's language.
- A plugin listed alone says its title, its description and its categories in English and French (`extensions["ai.altasystem"]`), and a library shows it even without a category.
- After `alta rollback`, the version left is not installed again by the automatic updates: a newer version is, or the owner's own update. The catalog and the page of the chart say it (`update: "left"`).
- The runtime contract gives the name for people of the agent that gets a plugin (`host.name`).
- The type declarations are found under `"moduleResolution": "nodenext"` too: their relative imports carry their extension.

## 0.17.0

### Added and changed

- An agent to talk with gets its own place on its channel at the end of an install (step `place-<agent>`), and the setup shows what is left to do in the service first. A runtime manifest takes `places`; the check `channel` takes `agent` alone.
- `mac.open-pane` opens four more panes of System Settings: `filevault`, `users`, `energy` and `login-items`. A new action, `mac.updates`, holds the new versions of macOS until a person installs them, or lets macOS install them by itself.
- A new module, `remarkable-channel`, can be installed by a chart (`workflow.install`): the owner writes to the agents by hand on the reMarkable, and reads their answers on it.

### Fixed

- The hint of a step `place-<agent>` gives the one name the place has on its channel, and the recap of an install says when a Telegram group is still to be made.
- The standard's page on repairs says the new rule of the guard: a repair whose three attempts failed is tried once more every six hours, as long as its proof fails.

## 0.16.0

### Added and changed

- An agent may answer aloud: its field `voice` names a speech need (`"need:<id>"`), and the runtime capability `voice` says whether a runtime can do it. `transcription.connect` and the check `transcription` cover the words of a video as well as voice notes.
- The memory of a space is in GBrain (`alta.memory/0.2`, RFC 0084, replaces `alta.memory/0.1`): its pages are read as GBrain keeps them, and `alta lint` checks the state a chart writes beside them (`memory/state.json`: the source of GBrain, how far the reading is, the sources followed, the questions).
- A chart that keeps a memory may name the flow that keeps a sentence the owner adds to a page (`extensions["alta.os"].memory.note`, inputs `page` and `said`); the page Memory starts it from an open page.
- A chart that keeps a memory may name the flow that settles a fact read in a source (`extensions["alta.os"].memory.settle`, inputs `page`, `row`, `decision` and `said`); the page Memory shows what waits on a page apart, and keeps, drops or corrects a line.

### Fixed

- Adding a module says what goes on for that module only (its files, then the last checks), no longer the task boards and the automations of the others. While a program installs without a word, the bar goes on with the time, and the time left goes down to "less than a minute". The button that adds a chart names the agent from the start.
- `alta upgrade <folder>` without `--yes` only shows the plan: the copy of the folder it reads is taken back, so an automatic update no longer installs that version without a yes.

## 0.15.0

### Added and changed

- The memory a chart keeps for its owner (`alta.memory/0.1`, RFC 0083): one document its flows write, checked by `alta lint`, and `extensions["alta.os"].memory`, the flows its page starts. `memorySource` reads it, `recordVoice` records the microphone for a plan card, and the client sends that recording with `attach`.
- A chart may ship up to 16 flows (`flows`, 1 to 16; it was 8).
- A machine's document may say how far it knows its owner's voice (`ownerVoice`, RFC 0082), with the rule `system.owner-voice`; the executors `owner-voice.learn` and `owner-voice.forget` and the module `owner-voice` are known to `alta lint`.

### Fixed

- The machine's document says a Google account is used to send only when it was allowed to: the check `account` says what the account allowed, and a connection's `uses` follows it.
- The step that checks a chart says what it does ("Check Google mail") in place of "proven" or "proof 1 of 2", and what to do when a check does not pass no longer points at a step "above".
- The sessions the agents open for a flow or a thread are no longer listed among the owner's sessions, unless one waits for the owner. The question on an optional need says the chart's own reason, and never that the need is required.
- Accounts: an empty `connections[].accounts` says the runtime keeps this AI's logins and holds none (the account is then not connected); `account.add` takes an optional `account` to sign that login in again; `account.remove` signs a sign-in of another program out in that program.

## 0.14.0

### Added and changed

- A chart can connect Plaud's own program: the sign-in tool `plaud` (`signin.cli`, flow `tool-browser`, proven by `signin { tool: "plaud" }`), installed first by `pkg.install { pkg: "plaud" }`, a package of the npm registry at a pinned version.
- `alta install <plugin> --agent <name>` gives an Agent Plugin to another agent than the main one: its skills, and the tools of its servers beside those the agent has. A text value may propose the agents of the machine (`ideas: { "agents": true }`).
- `alta install` takes an Agent Plugin: its folder, or the https address of its Git repository. It is read, judged, its versions fixed, and installed for the main agent as a chart made for it. A chart may give another name to a skill or a server of a plugin (`plugins.<name>.names`). An MCP server from npm starts from what the install downloaded, with no network.
- A chart can give Agent Plugins to its agents: the field `plugins`, and `agents[].plugins`.
- The index of a charts repository says which charts are Agent Plugins, what is taken of each and what is left out. `alta repo index` also takes a folder that holds a plugin alone, and counts the plugins of a chart in its services, its capabilities and its risk.
- An Agent Chart is shorter: `alta.chart/0.2` says who the agent is, when it works, what it needs and what to ask; the steps, their order, their undo and the usual proofs and repairs are worked out. What only Alta OS does goes in `extensions`. `alta.chart/0.1` is no longer read.
- A plugin may name its skills and its servers for people (`extensions["ai.altasystem"]`), a chart may share a plugin's servers with its space (`plugins.<name>.share`), and an agent that names tools of a plugin's server gets those only.
- `alta lint` and `alta package --public` refuse a file of secrets in a shareable chart (`.env`, `.npmrc`, a private key, a key store: rule `chart.privacy-secret`) and any text file above 256 KB. `alta publish` never prints the user name or the token of the git remote and refuses a link in the folder; `alta attest` never writes inside the folder it signs; `alta repo list`, `search` and `pull` say when `repos.json` cannot be read. A charts repository serves no archive of a withdrawn version, and keeps the ones of the older versions it lists.
- The check `automations { state }` and the repair `automations.follow`: Alta's own automations that nobody changed take the text of a new version by themselves; an agent that needs one more command waits for the owner's agreement (reason `UpdateAsks`).
- The repair `channel.reconnect` starts a chat channel again when it gave up after an Internet outage, with the account it already holds. It is of the class `safe`: it runs without asking under the policy `auto`.
- Two repairs a system chart may declare: `runtime.settings` puts back the last settings the runtime could read, `disk.clean` frees disk space; and the check `disk { minFreeGb }`.
- A need may be kept apart from another one of the same kind (`apart`): it never goes with that one's provider, and an optional need kept apart is bound only when the owner picks its provider (`chart.need-apart`).
- A chart may ship up to 16 flows (`flows`, 1 to 16; it was 8).
- A check type `memory { provider?, upkeep? }` (RFC 0077): the memory's program is installed, it holds a brain, and its models are on this machine. The parts that set the memory up have it in their proofs, beside the marker of their step. Rule `check.memory`.
- Exports nothing used are gone: `extensionFolder`, `unknownExtensions`, `VERSION_PATTERN`, `TARGET_OS` and the type `InstallOutput`. The folder of an extension is `extensions/<app id>/`, and `parseVersion` checks a version.

### Fixed

- On OpenClaw, the file tools of an agent that runs no program stay in its own folder: they no longer open another agent's files, the owner's or OpenClaw's settings. A flow's step works in the folder of its run.
- A step of a flow whose agent reached its cap of messages of the day waits for the next day and goes on by itself, instead of failing the run.
- A step of a flow whose agent cannot reach its service (the Internet is cut) waits and begins again every five minutes, instead of failing the run.
- A flow whose account is at its limit asks again before the end the limit announced: one step tries sooner, and the others begin as soon as it worked. The conversation that personalises a chart does the same.
- `alta status` no longer says that the skills of a chart placed on the main agent, such as Lead of a workspace, are missing when the agent has them.
- `alta install --yes` no longer stops on an optional sign-in: it says the sign-in is left out, and the install ends.
- A chart refused because its plugin brings an MCP server another installed chart has now says what the owner can do.
- A chart already pulled is no longer installed, updated or gone back to once its repository withdraws or blocks that version: the page and `alta install` say why. A chart of another author that says `"origin": "alta"` is refused by `alta repo index`, `alta pull` and the server. An installed chart is updated from the repository it came from only, and `alta install` and `alta upgrade` name the repository and the author.
- `alta pull` writes a script (a file that begins with `#!`) with the right to run. The archive keeps no rights, so a module downloaded from a repository could not be installed: the engine refused its scripts.
- `alta install <folder>` (or a plugin) that is refused leaves nothing: the copy it made is taken back, and the chart is read as before. It stayed until `alta chart drop`, and was read in place of the chart Alta OS carries.
- `alta uninstall` names what stays on the machine when a part of the chart has no undo, such as the transcription settings of `local-transcription`.
- `alta repo add` takes `--key` or `--insecure-unsigned`, not both, and a repository with a key never takes an index whose signature is missing. An install that stops at a question says how to go on. `alta mcp --help` prints the help. `alta repairs log` no longer prints "undefined".
- The errors pages list every tool, scope, provider and part a rule accepts, and `step.host` has its section. The help of `alta` names `--replace-edited` and the folder `alta mcp` needs, and says that `alta chart plan` refuses `--consent`.
- `alta runtime new` names the command that adds an adapter to the registry, and the command that runs the skeleton's own test.
- A skill a flow wrote with a colon in its description is kept with that description between quotes: a strict YAML reader refused its front matter.
- `alta install` says "done" only when a step is: it waits for the Terminal window a sign-in is finished in and for a download that goes on, and it fails, saying what is left, when the step is not finished.
- Several charts with no agent can give their plugins to the main agent; two that bring it the same skill are refused.
- An agent step that judges a work done again is told what it asked in the earlier rounds.
- The event `agent.capped` may name the item of the step it held back (`item`), and the demo's ask is plain text, as every ask is shown.
- `alta lint` refuses a flow whose schedule cannot exist (a value out of its field, an unknown time zone) and a step's `timeout` or `retry.wait` above 24 days, which the engines cannot hold.
- `CHECK_TYPES` describes every provider, tool, scope and part a check takes, the field `live`, and an agent's file in the check `file`.
- The README says which `moduleResolution` the TypeScript types need, and no longer names an older version.
- The standard says where a plugin's server shared by a space keeps its data: with the space, until the last chart that has it is removed.

## 0.13.0

### Added and changed

- - `<alta-plan-card>` shows what a person does in the service first (`todo` of the plan card, RFC 0052), one step at a time, and sees each one done by itself.
  - An action whose turn has not come names the one it waits for and starts by itself; "Try again" starts the action again.
  - `channel.topics` makes a Telegram group with one topic per agent.
  - A channel has no direction any more: `connects.directions` is for a source only (`read`, `send`). `spaces[].channels`, `SpacesSource.channel` and `alta space channel` are removed.
- `alta install <folder>` and `alta upgrade <folder>` replace any chart of the same id, one Alta OS carries included, with no new version of the app. `alta chart drop <id>` puts the copy away.
- A chart asks the passwords and keys its flows need at install: the sign-in `flow.secret`, proven by the check `flow-secret`. `alta lint` refuses a chart whose flow needs a secret no sign-in asks.
- The install follows the agent chosen in the setup: with Hermes, Alta OS installs it, gives it the memory and its rules, watches it and starts it again. Hermes stays announced (Soon) on the first screen until that install was played on a Mac. A guide may grey a choice an earlier answer rules out (`off` of an ask, RFC 0065). A need is only bound to a provider the machine's runtime `provides`. The system chart may repair a runtime with `runtime.recover`.
- Hermes: its main agent takes a name, its conversations are held in the app, a chart's MCP servers are given to its agents (Alta's own tools included), a Telegram pairing code is approved from the page, and `runtime.update` brings it to the version Alta was checked with.
- An install line may be in the background (`background`, RFC 0051): nothing waits for it. `<alta-setup>` stays on the install until every other line is done, then says how far the background is (`rest`, the event `alta-setup-rest`), so a page opens the app and lets it go on behind. `readyOf()` reads it. An install agreed to is kept in the server's save and goes on by itself when the app is opened again. This replaces `screens.ready`. `saves` names what a machine may have already, left out of the time and of the size.
- A channel whose bot answers while nobody is paired on it yet says so: the row of the machine's document carries `waits: "pairing"`, and the list of connections reads "Bot connected, phone to pair" with "Resume", in place of "Not connected".
- `client.checkSecrets(target, secretsFrom)` asks the service whether a typed token is good before the agreement: nothing changes, and the secret field stays filled for `agree`. An accepted Slack bot token also lists the persons of its workspace (`people`), for the page to ask who talks with the agents.
   `channel.connect` takes `owner` for Slack (the person who talks with the agents, no pairing code), and `channel.rooms` makes a private channel per agent in Slack too.
- Discord connects in three steps: create the application, paste its token, add the bot to a server. The run turns on Message Content and lets the application's owner in, with no pairing code; the new executor `channel.rooms` makes one private channel per agent, an agent added later included. A plan card may carry `waits`, `choices`, `pairs`, `on` and `notice`: what a person still does elsewhere, asked again until it is done.
- An install line of a guide may download before its turn (`ahead`, RFC 0072), beside the line being installed: each line shows its own progress. A module may declare a `download` script, run by the new executor `module.download`.
- A value and a field of the kind `time`: an hour picked, never typed (RFC 0059). A text value proposes names of the machine (`ideas`), a preview has a file per language (RFC 0060), and values are asked on one screen (`groups`, RFC 0055). `alta chart` starts an automation with an hour of the kind `time`. The page of a chart shows its settings under their groups, the advanced ones apart, and leaves out those another answer makes useless.
- The install says how far each line is, the download of the agent's own AI included: it stands on the line that waits for it, and no line announces it again for later. An install line of a guide takes `models` (the local AI model by the machine's memory) and `there` (its words when nothing is left to download), RFC 0067; `onMachine(rows, memory, holds)` applies them.
- A choice value of a chart may ask a need in the chart's own words (`needs.<id>.from: "$<value>"`, RFC 0064, rule `chart.need-from`). ElevenLabs is a provider of `speech`.
- An edition of a chart's `output` says where its pages start and what their titles are: `sections[].page`, true or a title (RFC 0063). The preferences of a chart hold up to 12,000 characters, measured as they are kept.
- A step of a flow that joins the items of a list may go on without the ones that failed (`"partial": true`, RFC 0061): it is told which are missing and why, and the run ends done with their errors kept.
- A chart is personalised in a conversation once it is installed: `personalize { about, agent? }` (RFC 0056, rule `chart.personalize`), and the client's `chartPreferences`, `chartPreferencesSave` and `chartPersonalize`. A chart declares what it makes in blocks the engine lays out: `output`, and an automation's `edition` (RFC 0057, rule `chart.output`).
- The need kind `rerank` says who ranks what the memory's search finds (`memory-order`, `voyage-rerank`), with its check; an ask of a guide can be drawn as a `switch`, and `<alta-setup>` offers to continue without an optional key.
- A todo of the machine's document whose last run failed carries `message`, what the program said when it stopped. System shows it under the todo, so the list says why a step did not install.
- `channel.topics` accepts `whatsapp`: a community with one group per agent, made on the linked number, `agents` naming those that get one. A new action, `channel.read`, gives the main agent access to the owner's own WhatsApp messages, kept on their machine, or takes it back and deletes the copies. An item of a plan card may have an `id`, for a page that lets the owner choose among them.
- WhatsApp is linked closed: the contacts and the groups get no answer and no pairing code, and only the number's chat with itself reaches the main agent. The run of `channel.connect` says its parts for WhatsApp, and `runtime.bind` accepts `whatsapp` as the default channel: automatic messages go to the linked number's chat with itself.
- A section of an `output` says where it is shown (`sections.<id>.renderings`, RFC 0068): sources on the page and not said aloud.

### Fixed

- `alta repairs again <chart> <repair>` tries again a repair that stopped, without waiting for the next day.
- The password or key of a flow is kept for one space: another space is asked for its own, and the check `flow-secret` reads the secrets file every engine reads, never the environment of the server.
- `alta install <folder>` refuses an id the server reads from another folder even when that chart has a value to answer.
- `chart.part-os`: an optional sign-in that runs on some of the chart's systems only is no longer a warning, since the chart already works without it. The fix of `chart.threads-outward` says what clears it: the outward tools go to an agent of the chart that answers no thread.
- A tool that comes with other charts (Google tools, Library tools) is no longer offered for installation on its own, where it installed nothing and was said added: the page and `alta install` say that it comes with the charts that use it.
- A site the agent's browser only visited is no longer said connected: for Facebook, Instagram, LinkedIn, X, TikTok, Reddit, Google, YouTube, Pinterest and Threads, the check `browser` looks for the session kept once signed in.
- A chart is added when the add is confirmed: the questions keep their answers, and leaving before the end leaves nothing installed (`<alta-setup adding>`, `chartConsent(id, { adding })`, `chart { id, adding }`).
- A flow has one owner: two installed charts never ship the same flow id in one space.
- `connector.connect` takes `services: "send"` (sending mail from the Google account, asked apart from reading it), and the `account` check the scope `gmail_send`. A chart required for one answer brings the charts it requires itself with that answer only.
- An agent whose need asks for a strong model, the default, thinks with the model the machine is set on when it is one of the provider picked, and follows that setting. The Claude models of the tiers are Sonnet 5.6 and Opus 5.6.
- A check that fails may say `reason: "outdated"`: what is there works and an update is due. The guard brings it at once and never counts it as a breakdown.
- The message of a chart's automation reaches the agent whole, up to 16000 characters (it was cut at 4000 without a word); `alta lint` refuses a longer one.

## 0.12.0

### Added and changed

- The engine's rules in the main agent's instructions are checked and put back by themselves (RFC 0046): a check type `instructions` and a repair kind `instructions.restore` (class `safe`, the system chart only). Alta OS declares the proof `agent-instructions`, read every 15 minutes: a block of its rules missing or damaged in the main agent's AGENTS.md is written again by the guard, the previous text copied first.
- A guide says from which step the agent answers (`screens.ready`, RFC 0051): `<alta-setup>` then tells how far the rest of the install is (`rest`, the event `alta-setup-rest`), so a page opens the agent at once and lets the install go on behind. An install agreed to goes on by itself when the screen is opened again within a day. `readyOf()` reads it. An executor that writes nothing may hold no target (`lock: "none"`): `app.open` starts during an install.
- `alta help <command>`, `alta <command> --help` and `-h` print the help of one command: its usage, arguments, options and examples. Before, `--help` after a command was refused as an unknown option.
- The setup says how far the line going is and the minutes left at the pace measured (`<alta-setup>.rest`: `doing`, `percent`, `minutes`; `runMinutesLeft` in ui-core), so a large download on a slow network no longer looks stopped.
   The install of Alta OS has an eighth part, `upkeep`, played last: the model the memory sorts its notes with (5.2 GB) and its maintenance service. `setup.alta-apply` and the check `part` take it; its apply goes on as a job, so other actions stay possible.
- Alta listens to the runtime: the check `runtime` takes the state `linked`, and the repair kind `runtime.link` (executor of the same name) puts Alta's own plugin in it. A turn that fails, an automation that ends, a command that waits for an approval and a message between two agents become events of the machine (`agent.turn.failed`, `automation.done`, `automation.failed`, `approval.asked`, `approval.closed`, `agent.messaged`), and the daily cap of messages holds inside the runtime too.
- The install of Alta OS has a part of its own for the tools (`tools`): the command line packages and the apps come after the first agent answers, no longer before it. `setup.alta-apply` and the check `part` take it; `apps` and `remote` are its arguments.
- Sign-ins of a machine (RFC 0038): the check `browser { site }` and the executor `browser.signin { site, space? }` sign the owner in to a site in the agent's own browser and read until when its session is kept; `alta.system/1` connections list their `signins` (state `ok`, `expiring`, `expired`, `missing` or `unknown`, dates, the step that renews them); a space's site keeps `expires`. `<alta-connection-list>` shows each sign-in with a Renew button, and `SystemSource.checkSignins()` asks the server to read them again.
- Accounts list only what asks a sign-in: a local model, database, browser or service is a part of the machine (connection kind `machine`). A sign-in's `renew` is its own action (`{ use, args }`), played alone from the page: Connect on an available account, Renew on a sign-in, with no chart involved.
- A new format, `alta.dashboard/0.1`: the manifest of a dashboard an agent writes beside its page (`dashboards/<name>.html` and `<name>.json`). `alta lint` checks it (`dashboard.schema`, `dashboard.field`), and the client lists the dashboards of a space (`dashboardsSource`).
- The check `channel` takes `state: "default"`, and `runtime.bind` takes `kind: "channel"` with `primary: true`: a system chart's channel need tells the runtime where automatic messages go, to the person Alta kept as paired (RFC 0041).
- The machine's document lists a default channel (`defaults[].kind: "channel"`, RFC 0040): the channels connected add up, and the default one is where an agent writes when nobody wrote first.
- Channels: WhatsApp, Slack and Discord are channel providers of the table, carried by the bound runtime. `channel.connect` takes the channels `slack` and `discord` and the secret `app_token` (Slack's app-level token); an agent's `permissions.channels` may pin `slack` or `discord`. The announced chart `slack` is gone.
- An account already connected is tested before a chart uses it, for every tool that can be asked: ChatGPT, Antigravity, GitHub, the OpenAI, Voyage and Gemini keys and the chat channels, as Claude, reMarkable and Google were. A chart can declare the same test: the checks `signin` and `channel` take `live: true`.
   A chart added again after it was removed asks about its accounts too: only an account confirmed for the install in progress is not asked twice.
- Hermes Agent 1.0: the runtimes `alta lint` knows say that a team of agents that write to each other runs on Hermes (`multi-agent`: assisted).
- What an agent learns on its own is kept: a skill it writes or changes in the runtime becomes a revision in the machine's store, with the agent that learned it, and says the event `skill.learned`. `skillsSource()` reads the skills as a workspace sees them. A skill's name may be 63 characters.
- A new mind, `antigravity`: Gemini through Google Antigravity, with the owner's Google account. Google's own Antigravity CLI (`agy`) signs in and keeps that sign-in (sign-in tool `antigravity`, flow `link-code`: `agy login --no-browser`, the Google link shown in the page and the code pasted there; package `agy` of `pkg.install`, Google's installer). `runtime.bind { kind: "mind", provider: "antigravity" }` adds OpenClaw's plugin `@openclaw/acpx`, which runs `agy acp`, and with `primary` makes `acp-antigravity/gemini-4-neon` the default model; `model { mind: "antigravity" }` reads the CLI's sign-in and the plugin. The runtime keeps no Antigravity token.
- The OpenClaw app is installed by the part tools, once the first agent answers; the part machine installs OpenClaw's command line only.
- A chart of scope `project` may declare `automations`: each names a role of its space as its agent (`"agent": "role:lead"`, the role in `space.requires`) and a part `automation.enable` creates it in the project. `chart.project-scope` checks both (RFC 0047).
- A project carries a context (`projects[].context` of `alta.spaces/0.1`: instructions, context files of its folder, its agents), given to the agent with the first turn of a session started in the project (`session.prompt`'s `context`). The spaces client reads and writes it (`projectContext`, `setProjectContext`, `projectFolder`).
- Several accounts of one AI (RFC 0039): the document's `connections[].accounts`, the runtime capability `accounts`, the executors `account.add`, `account.order` and `account.remove`, with their schemas and descriptions.
- A chart that sends to a tablet brings that tablet's source with it: Briefs installs the reMarkable's or the iPad's connector, whichever is picked, so System › Sources lists it as connected and used by Briefs, and a new machine has what the delivery needs. A chart asks for this with a `when` on an entry of `requires.charts`.

### Fixed

- `alta install <bundle>` lists each member and its state, and the one consent of the bundle; a bundle whose member is missing here is greyed (`RequiresMissing`), and the command fails when a member could not be recorded.
- `--name=value` keeps the whole value when it holds an `=` (`--bind=mind=claude`, `--values=a=b.json`).
- `alta lint` refuses a flow whose service names one of the engine's own variables (`ALTA_*`, `INNGEST_*`) as its secret, and the engine never gives one to a step.
- An automation a chart gives the machine's main agent (`agent: "main"`, what `alta chart new --kind module` writes) is made by the step that turns it on, and taken away with the chart: it had nothing to turn on, so the install failed. `alta lint` refuses such an automation when no part turns it on.
- A runtime that stops answering after a new version goes back to the last one that worked: the repair `runtime.rollback` (RFC 0050). While OpenClaw works, its data is copied once a day; when a new version no longer starts after three restarts, the guard puts the earlier version back, with data it can read, and keeps the current data aside.
- The READMEs of the two packages are rewritten: an example that runs as written, with the output it prints; the commands by what each one needs (Node only, the network, Alta OS running); what each import of the SDK holds; links to the reference and to the errors page.
- `alta publish` gives the digest the import computes when the folder tracks a file a pack leaves out (`.DS_Store`, an earlier archive) or a link to a folder. `alta pull` leaves nothing behind when an archive cannot be written on the disk.
- The `account` check takes the scopes `search_console` and `analytics`; `connector.connect` takes `services` (`search-console`, `search-console-analytics`), with the address then optional; a sign-in whose executor runs on some of the chart's systems only is a warning (`chart.part-os`), left out on the others.
- `alta lint` warns (`chart.render-skill`) when a skill file of a chart holds a render mark such as `{{owner_display}}`: a skill is copied as it is, so the mark would reach the agent as written. `alta install <chart> --values <file>` no longer stops on "a value is needed" when the chart asks values (alta-os): its first read of what is installed takes the values as partial.
- Adding an account with the real OpenClaw: the Terminal window asks the token or key itself, hidden, before the Gateway stops, and gives it to OpenClaw on its standard input, so the agents stop only for the seconds of the write.
- Accounts with the real OpenClaw: the logins are read at the server's start and after each account run, keys are named by their profile, a cancelled Claude sign-in leaves the Gateway running, and a Gateway that does not come back fails the run.
- Accounts with the real OpenClaw: an AI the runtime holds logins of is shown with them, the logins are read at the first start and on "Check the sign-ins", a command met by OpenClaw's maintenance is run again, and the Gateway stops only once Claude Code has given its token.
- Accounts with the real OpenClaw: a route through another program's sign-in is listed as `<provider>:route-<runtime>`; the executors' descriptions are unchanged.
- The package of `pkg.install` that installs the Antigravity CLI is `antigravity`, the sign-in tool's own id, so the sign-in card offers "Install it first" when `agy` is missing.
- The network check counts an MCP server installed under a value (`mcp.<server>.when`) only for the choices where it holds (RFC 0035).
- A new step `workflow.remove { id }`: the inverse of `workflow.install` in a chart's removal. The commands a module linked in `~/.local/bin` and the skills it copied go to the archive; what it requires stays.

## 0.11.0

### Added and changed

- A bundle chart (`"kind": "bundle"`, RFC 0037) installs a whole service in one go: its members, published charts listed in `requires.charts`, each as its own instance after one consent. New rules `chart.bundle` and `chart.bundle-roles`; `alta.system/1` lists a bundle's `members`; the store card says "Pack · N charts in one install".
- The documents of a space are read page by page, past 20: `GET /api/spaces/<space>/documents` and the tool `knowledge_search` take `from` and answer `total` and `next` (alta-knowledge-0.1 §4). `SpacesSource.documentPage` gives one page with the filters' choices; `alta knowledge search --from <n>` shows the next 20.
- The machine's default provider of each kind of account: `defaults` in `alta.system/1` (§3d, rule `system.defaults`), the routes `POST /api/system/binding/plan` and `POST /api/system/binding` (one agreement changes every agent that follows the default) and `alta system bind <kind> <provider>`. `accountsView`, `SystemSource.bindingPlan`/`bind` in ui-core. A catalog row says when a newer version waits (`update`); `<alta-chart-catalog>` has three tabs (Discover, Added, Updates) and a "Uses" line on each card (`useChips`); `<alta-setup>` says what a chart uses before its agreement (`uses`, `setupUses`). Removing a connector other charts use is refused (`409 InUse`).
- The JSON schema `alta.activity/0.1`: what the agents of a space did on a day, and the cap of their messages (RFC 0034); the event `agent.capped` in the catalog.
- A space's search by meaning (alta-knowledge-0.1 §4): the executor `knowledge.meaning { space, state, provider? }`, the machine's document's `knowledge.meaning { provider, since?, pending }` with its JSON Schema, and a document row's `found: "meaning"` (`DocumentRow`).
- Phones (RFC 0036 §7): the step field `phone.files` (the agreed files the engine puts in the phone's gallery before the agent is asked), `phone.node: { item }` (the phone named by the step's list item), and `files: true` on a phone of `alta.system/1` linked to the machine, in rule `flow.phone` and the JSON schemas.
- Phones (RFC 0036): the step field `phone` (rule `flow.phone`), the tools `phone.see` and `phone.act`, and the optional `phones` list of `alta.system/1` (rule `system.phone`), in the JSON schemas.

### Fixed

- `alta repo update` refuses an index generated before the one already cached, even when its signature holds: an old signed index can no longer bring back a version withdrawn since.
- `alta lint` checks a flow with the chart whose folder holds it (`<chart>/flows/<id>/`) before any other chart of the same id: a flow's agents and the blocks it requires are no longer read from an example that shares its chart's id.
- `alta lint` refuses an MCP server whose `env` points npx or uvx at another registry or index, loads code first or trusts another certificate authority: every `NPM_CONFIG_*`, `UV_*`, `PIP_*`, `PYTHON*`, `LD_*`, `DYLD_*` variable and the proxy and certificate variables, so the consent's "runs &lt;package>@&lt;version> from npm" stays true.
- `agent.create` on OpenClaw puts the chart's texts back after the runtime adds the agent, so its files no longer read as edited by hand; an upgrade with "replace edited" writes again every agent whose files differ on the machine.

## 0.10.0

### Added and changed

- `alta decisions` (the owner's queue of decisions, `later`, `notify`) and `alta agreements` (`list`, `give`, `revoke`, `pause`, `resume`), through the machine's server (RFC 0022). `alta flow answer --pick <id,id>` keeps some of the items a step proposed; `--by` is gone: who answered is set by the server.
- The connections of a machine (RFC 0031): a module chart may say it is a connector (`connects { kind, directions? }`, rule `chart.connects`), and a catalog row says `listed`, `connects` and what the chart uses (`uses`); a space keeps what it uses each channel for and its layout (`channels`, rule `spaces.channels`, route `POST /api/spaces/<space>/channels/<provider>` and `alta space channel`); the machine's document lists its channels, sources and accounts (`connections`, `todo[].connection`, rule `system.connection`) and how far its first setup is (`setup`, rule `system.setup`). The demo machine's document has them.
- The machine's main agent can lead the space `default` (RFC 0032). A system chart's `main.roles: { "default": "<role>" }` gives it that role (rule `chart.main-role`); a chart of space scope's `space.main` names a role of its own whose agent is the main agent where the main agent holds it. The machine's document says `spaces[].roles.<role>.through` and `spaces[].idle` (schema and descriptions). `spacesView` gives each space its `mainLead` and `idle`, and each instance `through`; a row of the catalog of a space says `onMain`. `alta status` names the main agent as the lead and whether its directing is on.
- A project's development team started on a request: `alta project ask <id> --space <space> "<request>"` (or `--file <path>`) shows the plan card of the new executor `project.run`, asks the owner's yes (or `--yes`), follows the run and prints the team's answer, whether it ends on a question, and the git state after. The server needs `--allow-projects`. The executors' reference describes `project.run`.
- Projects (RFC 0029): a space lists its projects (`spaces.projects`), a module or content chart may say `space.scope: "project"` and install a kit with `project.kit` (rules `chart.project-scope`, `chart.project-kit`, `chart.project-mark`), the machine's document says each space's projects and a release's project (`system.project`), the check types `project` and `project-kit`, the Alta tools `project.list` and `project.read`, and `alta project add|list|rename|remove` with `--project` on `alta install` and `alta uninstall`.
- A chart can fill a field from the computer: `suggest` on a text value (`computer.first_name`, `computer.full_name`, `answers.<key>`, `owner.<key>`). The question is still asked, with the suggestion in it.
- A mind need takes `tier` (`light`, `mid`, `strong`, `strongest`; never with `model`): rule `chart.need-tier`. The mind provider `gemini` (a Gemini API key, sign-in tool `gemini`) is in the schema's provider lists, and the check `model` takes `primary` (RFC 0028).
- An agent of a chart gets the chart's own skills its entry lists (`agents[].skills`, slugs of `skills` entries `{ slug, path }`), copied into its workspace when it is created. RFC 0027.
- Threads between agents of one space (RFC 0023) now run: the consent step lists, per agent, whom it may ask, who may ask it and the work it takes (`threadsConsentLines`, `PlanConsent.threads`); `alta template` suggests a `threads` block for each agent that holds a role in its space; `alta runtime test` checks the conformance charts of threads.
- RFC 0023, threads between agents of one space: the chart field `agents[].threads` (rules `chart.threads`, `chart.threads-tool`, `chart.threads-outward`, risk `risk.threads-outward`), the Alta tools `thread.open` and `thread.read`, the events `thread.opened`, `thread.answered` and `thread.closed`, and the format `alta.thread/0.1` (`checkThread`, `alta lint` and its JSON Schema).
- A chart that is `soon` is only its card: `capabilities`, `parts` and `proofs` are no longer required in the schema until its first ready version.
- A chart can show what it makes before it is added (`previews`: pictures and short sounds of the chart, each following a choice with `when`), need a voice (`speech`) or a transcription (`transcription`) on the machine or online, and be announced before it is ready (`"status": "soon"`, never installable). RFC 0019.
- Decisions (RFC 0022): `alta lint` reads the owner's queue of decisions (`alta.decisions/0.1`) and standing agreements (`alta.agreements/0.1`), with their JSON Schemas; a flow's human step may ask `pick` (`items`, `pick`) and a review may be marked `agreeable` (rules `flow.pick`, `flow.agreeable`); the warning `chart.owner-channel`; the events `decision.opened` and `decision.closed`, and the fact `picked` of `person.answered`. The flows API's `AskingRow` may carry `count`, and its `ask` may be `pick`.
- The queue of decisions (`alta.decisions/0.1`) says what waits: `waiting { total, spaces }`, the open items not put aside, counted by the server at each build, put aside and filter (`waitingOf`), so a page or a command line reads the count and never computes it. `alta lint` and the JSON Schema refuse a queue whose `waiting` is not its open items' (`decisions.format`).
- A flow's step may run once per item of a list an earlier step writes: `each` names what that step writes, and its folder holds `items.json`. The run keeps the items in `lists`; `itemLabel` takes them to show an item by its title, and `eachWords` gives the words of what a step runs for.
- A chart may give the page of its instance tabs of its own: the extension `alta.os` (`extensions["alta.os"].views`, alta-os-extension-0.1), each view a list of sections of a closed list of kinds (`documents`, `flows`, `decisions`, `values`) that name ids the chart declares. The SDK registers its validator (rules `os.extension`, `os.view`, `os.text`, `os.section`, `os.kind`, `os.flow`, `os.value`) and its schema `alta.os-extension`; `GET /api/charts` gives each row its checked `views`; the UI library reads them (`instanceTabs`, `viewOf`, `sectionDocuments`, `sectionFlows`, `sectionDecisions`, `sectionValues`).
- A flow may name the skills it delivers (`skills`: names its steps write, each a folder with a `SKILL.md`): the machine keeps each one by revision when the run ends (alta-skill-0.1). New rule `flow.skills`. New executor `skill.give`: gives a skill made on the machine to an agent, after the owner's agreement.
- `workflow.install` accepts the id `library`: the module that gives agents a library and the `learn-topic` flow (a topic, its reference books, one reading note per book, a skill kept by revision).
- The check `mcp` takes `url`: the address the MCP server must be saved at in the runtime (https, or http on 127.0.0.1); a server saved at another address fails. The proof `alta-mcp` uses it to fail when the runtime holds an older address of the owner's server.
- A step of a chart's removal is proven by its own run: the check `chart { id, undone }` passes once the release being removed notes the step, so a removal played from a page goes on to its end. The demo of the flows holds the two runs its queue of decisions points to, with what each pick offers.
- The check `agent` takes `server` (the agent reaches a tool of that MCP server), the executor `channel.group` routes a space's group to one agent, and `alta runtime test --live` checks that two instances of one space never reach each other's Alta server.
- A whole setup as a few screens: `<alta-setup>` plays the `screens` of a guide (`alta.onboarding/0.3`, RFC 0018), the questions first, then one list of what is installed, then the install and the end, beside a card of what is being made. A choice has an `icon` and can be announced (`soon`); a value reads several sources (`from`), another value included; a provider the machine is too small for stays in the question, greyed with what is missing.
   A sign-in or a key an answer brings is asked right after its question; a done choice of a chart says the answer it has, so a setup opened again keeps it; a pasted code is sent with "Validate".
   A value that can be made from another one is asked after it, so it has its answer by then.
- A chart is added to a space from the page: the catalog of a space (`spaceCatalogSource`, `addRows`: the role each chart brings, why it cannot be added yet), the setup's client for one space (`spaceClient`, the space named in every request about an instance, a channel group sent once its need is bound), and `chartGuideOf` takes the space of each chart. The machine's document lists a space's channel groups (`spaces[].talk`, alta-system-1 §3a), in its JSON Schema too.
- The knowledge of a space (`alta-knowledge-0.1`): `alta lint` checks a space's profile (`alta.profile/0.1`) and the header of its documents (`alta.document/0.1`), a chart's `knowledge { blocks, reads, writes }`, and `requires.blocks` on a flow and on an agent step. Four Alta tools join the closed list (`knowledge.read`, `knowledge.search`, `knowledge.write`, `knowledge.propose`), with the `knowledge.*` events. RFC 0021.
- A machine holds spaces (`alta.spaces/0.1`, checked by `alta lint`), and a chart says whether it is installed in each space or once per machine, the role of its agents in their space, and the connections of the space it uses (`space`; `mcp.<server>.share`; render marks `space` and `space_title`; rules `chart.space`, `chart.space-cross`, `chart.name-dash`, `spaces.format`, `spaces.id`, `system.space`). Breaking before 1.0: the machine's document lists its `spaces`, each release and todo says its `space`, and an object id carries it (`<target>/<space or machine>/<chart>/<kind>/<local id>`); an event may say its `space`. RFC 0020.
- RFC 0020, spaces: `emit` of `@altasystem/sdk/node` takes `space` (the space the event happened in; `ALTA_SPACE` of the environment when not given), and a said event may carry `space`.
- A runtime manifest no longer has `separation`, and the executor `runtime.config-unset` is gone. Installing a chart in a space changes nothing in the runtime's settings for every agent (OpenClaw's Gateway-wide `tools.sessions.visibility` is never written, and a value already there is left as it is) and adds nothing to an agent's tool policy beyond its chart's own. The agents of a space keep the runtime's own session tools: on OpenClaw they can read and write the sessions of the owner's other agents and of other spaces' agents. A space still keeps its files, its knowledge, its connections and Alta's own tools (held to the space by the instance's token) to itself.
- `channel.group` finds a space's Telegram group from the /start sent in it (no chat id to copy), makes a topic per agent (`topic: "new"`, `name`) and allows the sender; the check `channel` takes `agent` with `group`.

### Fixed

- A chart's own skill reaches an agent: in a chart with agents, a skill that no agent lists in its `skills` and no part `workflow.install` installs is refused (new rule `chart.skill-unlisted`). The check `skill` takes an optional `agent`, and the step of `agent.create` is proven only when the agent has each skill its entry lists. A todo of `alta.system/1` names the objects it is about (`objects`); `InstanceRow.todos` carries them for a page. `alta status --todo` says what each todo is about, and `alta status --space <id>` lists that space's releases.
- `alta flow` names a flow of a space by the key it is started with: `alta flow list` shows `<space>--<flow>` and the space, `show`, `start`, `runs` and `approve` take the key or the flow's id with `--space <space>`, and every command it prints (start a run, approve, show) works as printed.
- A step of an install plan that turns an automation on or off, and the todo and the decision that come from it (`alta install`, `alta status`, `alta decisions`), name the automation by the title its chart declares (`automations[].title`), its key only when it has none.
- A Postgres already on the machine says which one it is on its choice: its version, what installed it, its port.
- `alta upgrade` and `alta rollback` take `--space` and `--project`; a failed step prints its reason (the run's `message` or `error`) instead of "see the run journal"; a release whose steps did not all end well is said "recorded, not installed", never "installed".
- A chart's own skill (`skills[]` `{ slug, path }`) may carry a `when`: it is given to its agents only while its value holds (a mission turned on), and is neither checked nor wanted otherwise; a `when` on a pinned skill is `chart.when`. `alta uninstall` prints the removal's own summary, which names the folder of the archive, and `alta install --yes` prints a step's notice under it, also when the step is already there.
- `agent.archive` copies the agent's workspace into the archive of the removed instance before the runtime deletes the agent.

## 0.9.1

### Fixed

- `alta flow retry <run>`: a failed run goes on from the step that failed; what was done stays done.
- `alta lint` says when an agent step of a shipped flow needs a tool its agent's `permissions.tools` refuses (`chart.flows`).

## 0.9.0

### Added and changed

- `alta flow` starts, follows and answers the runs of a machine's flows from a terminal, through the machine's server (its flows API): `list`, `show`, `start <flow> name=value…` (a file input is a local path, streamed to the server first), `runs`, `status <run> [--watch]` (each step with its mark, what a waiting step asks and the exact command that answers it), `answer <run> <step[@item]> yes | no "<comment>" | --text | --files`, `cancel`, and `approve <flow> [--yes]` for a flow whose files changed since they were approved. `--json` prints the server's document.

### Fixed

- An installed chart no longer shows "Not read" because of a part that was already there when it was installed: the guard reads it. An automation whose last run failed shows as broken (`LastRunFailed`). A new chart's summary says that its author has not described it yet, instead of an instruction.
- `alta help` and the package description say what a chart is for: package an agent once; it runs anywhere, and keeps running.
- `alta flow show` lists the secrets a flow's script steps need and whether each is set on the machine (never its value), and `alta flow start` refuses a flow whose secret is missing before anything starts, naming each secret and the file it goes in (`~/.local/state/alta/flows/secrets.env`, a line NAME=value, mode 600).
- `alta upgrade` of a chart that ships a flow runs its `flow.add` part again when the flow's files changed (the proof `flow` compares the machine's copy with the release's chart), so the machine gets the new flow, approved. Agents an upgrade keeps stay "As wanted" at the new revision instead of "written for revision 1, not 2". The plan says, part by part, what is kept, changed, new or removed against the installed revision.

## 0.8.0

### Added and changed

- A chart service declares how it answers on its port, `"protocol": "http" | "tcp"` (default `http`): `alta lint` refuses another value or a protocol without a port, and the check `service { id }` proves a `tcp` service with a plain connection that sends nothing.

### Fixed

- An agent, an automation or an MCP server belongs to one installed chart: `alta install` refuses a chart that declares one another installed chart owns (naming the owner and what to rename) instead of saying "already there", and `alta uninstall` never puts away what another chart declares too. `alta chart new --kind agent` names the agent after the chart, its "next:" line says `alta lint ./<folder>` then `alta install ./<folder>`, and the proofs after `--yes` name the need a check proves instead of printing the chart's check twice.
- The consent step's lines no longer take the chart's title as their subject, so they read right for a plural title: "Asked by The core agents: …", "- Thinking with the Claude subscription", "- Messages sent to the local inbox" (French: « Demandé par … », « Réflexion avec … », « Messages envoyés … »). The `bindingLines` helper no longer takes a title.

## 0.7.0

### Added and changed

- alta install, upgrade and uninstall take a chart folder: `alta install ./morning-brief` lints it, copies it to `~/.local/share/alta/charts/local/<id>/` and installs it through the machine's server; an id the server already reads from another folder is refused before anything is copied.
- The executor `database.create { name, database, feature? }`: a chart creates its own database in the Postgres the owner's need `database` is bound to.

### Fixed

- `alta lint` warns (`chart.render-engine`) when an agent file of a community chart holds an engine render mark (`agents`, `engine`, `os_repo`, `model_primary`, `template_ref`, `telegram_group`, `telegram_topic`): only a machine the engine set up fills it. The owner marks (`owner_slug`, `owner_display`, `language`, `timezone`, `home`) are now filled on every machine when a revision is installed, upgraded or rolled back, and kept in its release record.

## 0.6.0

### Added and changed

- A `part` check may name the input `database` (`own`, `existing`, or `need:<id>`), next to `model`, `channel` and `embeddings`. A sign-in whose secret is a password says so: the secret field of `<alta-signin>` reads "password" in place of "key" when the card's sign-in carries `secret: "password"` (new strings `signin.password.label`, `signin.password.phrase`, `signin.ready.secret-password`).

## 0.5.0

### Added and changed

- A new kind of document, `alta.app/0.1`: the manifest of an app for Alta OS (`alta-app.json`: its id, name, summary, version, page, icon, the entries of its left bar, its register, its docs). The SDK validates it (`checkApp`, rules `app.schema`, `app.unknown-key`, `app.id`, `app.text`, `app.version`, `app.view`, `app.icon`, `app.nav`, `app.register`, `app.docs`, `app.duplicate`) and `alta lint` checks it with its folder; a page that is not built yet is a warning there. RFC 0017, `docs/standards/alta-app-0.1.md`.
- A chart can say it needs a database (RFC 0015): the need kind `database` with the feature `vector`, bound by the owner to `postgres-own` (a Postgres that is Alta's own) or `postgres-existing` (the one already on the machine), and the check `database { provider, feature?, name? }`. The schemas, the rule `check.database` and the reference pages know them.

### Fixed

- The READMEs no longer say the packages are not on the registry.

## 0.4.0

### Added and changed

- New format `alta.flow/0.1` (flows of work: steps done by agents, scripts and people, loops back and retries) and `alta.run/0.1`: `alta lint` checks a `flow.json` with the rules `flow.*`; `alta schemas` writes `alta.flow.schema.json`.
- Published on npm from the repository's CI, with a provenance statement: `npm install --global @altasystem/cli`, `npm install @altasystem/sdk`.
- `alta runtime test <id> --live` runs the conformance of `observe` (alta-runtime §3.2): once each conformance chart's agents are rendered, every agent is listed present and every automation listed, each with the chart's owner label (expect.json `observe.after`), or that list is `"unknown"`; two answers in a row are closed, equal and hold no model and no line of an agent's files. The executor `skill.install` takes an optional `chart` (the chart whose part runs it), so the runtime labels the skill.
- Repairs at install: `repairPlan` and `repairLines` say, under the machine's policy, what a chart repairs by itself and reports (`safe` under `auto`) and what is always asked, with why. The consent step shows that block in English and French; `alta template` prints it, and `--json` gives `repairPolicy` and `repairs` (`class`, `alone`, `asked`).
   The risk reason `risk.repair-grant` now says what runs without asking, then is reported, and what stays asked, in words (no longer "if you allow it").
- `alta repairs policy` shows the machine's repair policy (`auto` or `ask`, with what is wrong with the value in `system.toml` when it is neither: exit 1), and `alta repairs policy auto|ask` sets it through the machine's server (`POST /api/repairs/policy`), which writes the `repair` line of `~/.config/alta/system.toml` and nothing else. Next to the policy, `alta repairs policy` and `alta repairs list` show the machine switch as the guard job obeys it, `allow_repair = true` in `system.toml` (`allowRepair` in `GET /api/repairs`, which replaces `capOn`, the flag of the server that answered). `alta repairs list` shows each repair's class and the policy that applies to it; under `auto` a safe repair reads "repaired by itself, then reported".
- A runtime manifest says where the runtime keeps its state: `home` (required, such as `~/.openclaw`) and, for a runtime that can keep a named second install on the same account, `profile` (`{ "home": "~/.openclaw-{profile}", "env": "OPENCLAW_PROFILE" }`). New rule `runtime.home`; the JSON schema has both fields. Breaking before 1.0: a manifest without `home` no longer passes. `alta runtime new` writes `home`, and its skeleton's `locate` answers `{ runtime: { home, profile? } }`.
- `alta status` reads this machine's state document (`alta.system/1`) from its server (`GET /api/system`): sync and health per release, `alta status <chart>` one line per object with what differs, `--todo` what is left to do, always with the time the document was computed; `--json` prints the document as served. The output `alta.status/1` is removed, with no alias. `--history <chart>` is unchanged.
- A chart declares the events its agents and programs say: `events: [{ name, title, needs?, may? }]` (rule `chart.events`). On the machine the event is `chart.<chart id>.<name>`; it is accepted only while a chart that declares it is installed, with the facts that chart lists, and a flow may start on it (`on`).
- A chart ships its flows: `flows: ["flows/<flow id>"]` (rule `chart.flows`), each added to the machine by a part of the new executor `flow.add { flow }`, whose plan card lists the flow's files with their sha256 and what starts it; the owner's agreement is the approval of those files. New check type `flow { id }`: the flow is on the machine, valid and approved as it is now.
- A chart declares its MCP servers in `mcp` (npm, PyPI, an online address, or a server of Alta). Each one installs, proves, repairs and uninstalls as a part; `alta lint` checks the servers, their secrets and the `mcp.<server>.<tool>` tools.
- Charts: a part may say `"repair": "ask"` (never less careful than the machine's policy), an `alive` proof names the part it watches with `part`; new rules `chart.part-repair` and `chart.alive-part`.
- A chart's texts address nobody: new rule `chart.texts-address`, an error for tu or vous in French (tu, te, t', ton, ta, tes, toi, vous, votre, vos), a warning for you or your in English. The tone belongs to the journey that shows the chart. New helpers `chartTexts` (every Text of a chart, with its field) and `addressWords`.
- Agent Charts may give a skill a `title`, an agent a `summary` and an `alive` proof a `title`, each in English and French (`chart.texts`), so an interface shows words, not ids.
- New rule `beat.consent-hint`: a guide gives a chart's `consent` a title only, never a `hint` (the list of what the chart asks for). `journey()` shows the consent's hint as the server serves it, whatever the guide says.
- A check type `embeddings { provider: "ollama" }`: the embeddings model the memory indexes with is on the machine (not the runtime's mind, which `model { mind }` reads). In the check catalogue, the rule `check.embeddings` with its fix, and the JSON schemas.
- `emit(name, data?, { chart?, id?, source? })` in `@altasystem/sdk/node`: a program of a chart says an event on the owner's machine, through the new route `POST /api/events` of its server. No client or key of the flows engine in the chart's code; the machine checks that an installed chart declares the event, keeps it and passes it on. It never throws.
- Events of the machine (`alta.event/0.1`, schema `alta.event`): a closed catalog (`agent.asked`, `agent.answered`, `agent.failed`, `agent.refused`, `person.asked`, `person.answered`, `flow.run.*`, `flow.step.*`, `audio.received`, `audio.transcribed`) and `custom.<name>`. A flow may start on an event: `on: [{ event, when?, inputs?, batch? }]` (rule `flow.on`; `batch: { max, wait }` gives one run for several events). A step that will not do its work ends with `{"refused":"why"}`: it fails at once and is never tried again. Engine capability `start.event`.
- Flows: a service may set `limit: { atOnce }` (1 to 64), how many steps may call it at the same time over every run of the flow. New rule `flow.service-limit`; both engines hold the limit.
- A flow's trigger says how its starts are paced: `quiet` (one run once no such event came for that long), `limit` (`{ runs, per, over?: "wait" | "drop" }`), `key` (one count per value of a fact), and a trigger may be a `schedule` (five cron fields, with `tz`) instead of an event. Rules `flow.on-pace` and `flow.on-schedule`.
- A clean start on a machine that already has an install: the executor `setup.fresh-start` and the check type `fresh` are in the SDK's executor guide and check catalogue (and the JSON schemas). The agreement of `setup.fresh-start` says "Go ahead", not "Install": it installs nothing, it sets the previous install aside.
- Voice notes transcribed on the machine: the executor `transcription.connect` and the check type `transcription { local: true }` are in the SDK's executor guide and check catalogue (and the JSON schemas).
- A part is applied with inputs; when they change, it is no longer up to date. `part { id, inputs }`: `inputs` lists the needs a part is applied with (`{ "channel": "need:channel" }`, under the name of the argument that passes each), and the check passes only when the engine's marker kept those inputs as they are bound now (in the engine's words, `inbox` is `none`). The engine's marker keeps `inputs` (`--model`, `--channel`). The list is checked both ways: `chart.part-inputs-missing`, `chart.part-inputs-unused`, `chart.part-inputs`. alta-os 0.7.0: the parts `agents` and `mind` name their inputs.
- A new condition reason, `Unreadable`: an alive proof that has read `unverifiable` at every reading for 24 hours is `unknown` with this reason and a message that says since when, in `alta.system/1` and its JSON Schema. `REASONS` gains it, with its words in English and French.
   `<alta-system-drawer>` no longer shows a state's `message` (a technical detail, alta-system-1 §1): it shows the reason's words and the date. The part `why-message` and the item's `message` are removed.
- Each repair kind has a class (`safe`, `person`, `money`, `data`), and `decideRepair` takes the machine's policy (`auto` or `ask`): under `auto` only a `safe` repair runs by itself. New rule `repair.class` on the tables in code.
- A step of a flow says events when it is done: `emits: [{ event, data? }]` (rule `flow.emits`), a chart's event or a `custom.` one, with facts written in the flow or taken from a text or choice input. The schemas of a flow's `on` and of an event now accept a chart's event name (`chart.<chart id>.<name>`), as the validator already did.
- `alta lint` checks the state of a machine, `alta.system/1` (named by its `format` field): every problem of the document's own check gets its rule (`system.format`, `system.key`, `system.status`, `system.id`, `system.todo-step`, `system.diff`), its fix and its section on the errors page. The JSON Schema `alta.system.schema.json` describes its fields; the standard page is `docs/standards/alta-system-1.md`, with an example in `examples/system/`.
- A chart of kind `system` describes the runtime's own main agent with `main: { "name": "$name" }` (rules `chart.main-kind`, `chart.main-name`); it generates the part `main`, the executor `agent.render-main { name }` (the bound runtime's `agent.render` of its main agent), proven by `identity`. The executor `setup.daemon-name` is removed: use `agent.render-main`.
- An object of `alta.system/1` may carry a `summary` in English and French: an agent's, from its chart's `agents[].summary`. The JSON Schema and `checkSystem` accept it.

### Fixed

- A need's provider changes after the release is Ready by a new revision, by plan then agreement: `AltaClient.chartChangePlan` (POST /api/charts/change/plan, read only) and `chartChange` (POST /api/charts/change). `<alta-step-chain>` keeps the
  **Change** button of a need step after Ready; another provider picked there shows the plan of the new revision under the choice (the new binding, the steps that run again, what leaves the machine), then "Agree to this revision" or "Keep". A release history record keeps its revision's `bindings`, and `alta status --history` shows the reason `change`.
- `alta status` prints the words of the statuses and reasons ("Not as wanted", "Broken", "A sign-in is missing") instead of their ids.
- The alert channel is a need: an optional need never asks for a connection of its own (bound only to a provider already connected, or one another need of the chart goes with; else left out), and an optional need left unbound does not lower a chart's declared locality floor. A `when` on a need without `is` holds whenever the need is bound. New check `alert { provider? }` (rule `check.alert`), executor `alert.connect { provider }` (any provider id; one with no alert form makes the card `unsupported`, a new plan card field), a provider's `alert` word (`ALERT_PROVIDERS`), and the field `alert: { status, provider? }` of the `alta.system/1` document (`ready`, `none`, `unusable`; `provider` an open list) with its words (`alertWords`, `system.alert.<status>`).
- The check `automation`: `key` is the automation's key in the runtime (read from the verb `observe`), or a word of it; unverifiable when the runtime cannot tell.
- `runtime.bind { kind: "mind", provider: "claude" }` no longer opens a Terminal window on a Mac: the runtime's own login asks nothing, so the server runs it itself under a pseudo-terminal (Gateway stopped, then started again), with progress. The Terminal window stays as the fallback, and for `codex`.
- alta-os 0.8.0 needs `embeddings` (`default: "ollama"`): the part `memory` is applied with `need:embeddings` and names it in its proof's inputs; the alive proof and repair of the embeddings model come from the provider's row (`need-ollama`, `need-ollama-pull`). The executor `setup.alta-apply` takes `embeddings` as `ollama`, `openai` or `voyage`, and no longer takes `embeddings_key` or `embeddings_provider` (a cloud key is the provider's sign-in). The check `part { id, inputs }` takes `embeddings` among its inputs. `chart.capabilities` accepts the capability of a repair a need's provider carries. The engine's answers key `embeddings` is the owner's default of the kind.
- Flows: the warning about agents that are not checked names the flow's chart instead of saying no chart was given.
- Flows: a human step may say who is asked (`to`, a text; rule `flow.to`), in the `alta.flow` schema and its field descriptions. A run may carry a `title` of a few words (`alta.run/0.1`).
- Repairs: `decideRepair` applies a part's `"repair": "ask"` to the proof that names it (`proofPolicy`), and `stopReason` gives the reason a stop of the guard sets on the proof's object (`RepairGaveUp`, `RepairFlapping`, `RepairsPaused`).
- A fourth need kind, `embeddings` (how the memory indexes its pages for search), with three providers: `ollama` (on the machine), `openai` and `voyage` (cloud, a key signed in with the `secret` flow, sign-in tools `openai` and `voyage`). A need's optional `default` names a candidate bound with no question when the owner has no default of the kind (rule 4b of the binding). New rule `chart.need-default-provider`; `chart.need-kind` takes `embeddings`; the check `embeddings { provider }` takes `openai` and `voyage`. Schemas: a need's `default`, the kind `embeddings`.
- The words the library writes around a chart address nobody, like a chart's own texts: the steps `chartToQuests` generates (need titles, sign-ins, sites, the main agent, inputs, the consent), the provider table, the risk, locality and data words, and the copy of states and reasons. "How it sends its messages", not "How it writes to you"; "Name the main agent", not "Name your main agent".
- The system chart is found by its kind `system`, never by its id: `ROOT_CHARTS` is replaced by `rootFolder(chart)`, which lets an Alta chart of kind `system` live in the folder `engine/` whatever its id.

## 0.3.0

Charts for everyone: say what a chart needs of the network, publish it in a charts repository, sign it, check it,
find it and roll it back.

### Standards

- **Added** `locality` (`local`, `local-first`, `cloud`) and `external.services` on a chart: what it needs outside
  the machine, checked against what the chart names (its locality floor). A declaration, not a firewall. See
  [Locality](/charts/concepts/locality) and
  [Declare the services your chart uses](/charts/guides/declare-services).
- **Added** marketplace metadata on a chart: `publisher`, `homepage`, `keywords`, `categories`, `icon`, `changes`;
  a licence outside SPDX is a warning (`chart.license-spdx`).
- **Added** `alta.index/0.1`, the index of a charts repository, and `alta.repos/0.1`, the repositories a machine
  reads. `alta lint` checks both (rules `index.*` and `repos.*`, JSON schemas `alta.index.schema.json` and
  `alta.repos.schema.json`). The index builder recomputes a chart's locality (`localityCheck: linted`) and its risk.
- **Added** `alta.attestation/0.1`: DSSE envelopes around an in-toto statement, signed with Ed25519 (rules
  `attest.*`). A repository index is signed the same way.
- **Added** the risk level of a chart (`low`, `medium`, `high`) with its reasons, computed from the chart and shown
  in the consent step.
- **Added** release history: every install, upgrade and rollback is a revision; a release can be pinned.
- **Changed** a value that looks like a key only counts when `sk-` starts a word: `disk-cleanup` is no longer a
  `chart.privacy-secret` finding.

### CLI

- **Added** `alta search`, `alta pull`, `alta repo add|remove|update|index|sign`, `alta attest`, `alta verify`,
  `alta rollback`, `alta chart pin|unpin|inspect` and `alta status --history`.
- **Changed** `alta template` prints the risk level, its reasons and the network lines before the plan, as the
  consent step does.
- **Changed** `@altasystem/sdk` and `@altasystem/cli` are at 0.3.0.

### UI components

- **Added** French "vous" (`register: "formal"`) and neutral words (`words: "neutral"`), set by `configure()` or on
  `<alta-provider>`. French "tu" stays the default.

### Server

- **Added** `--ui <dir>`: the server serves another interface's static files instead of `dist/`, with the same
  token, Host and Origin checks and the same routes.

### Docs

- **Added** the Marketplace and Contribute sections, the locality concept and guide, the Catalogue window guide;
  every new page's output comes from a real run.

## 0.2.0

Agent Charts: one package format for everything Alta OS installs. See
[Agent Charts](/charts/).

### Standards

- **Added** `alta.chart/0.1`, the Agent Chart: one folder with `chart.json` that says what an agent, a module, a
  package or a pack needs (values, sign-ins, parts, proofs, repairs, the charts it requires) and how each change is
  undone. See [Every field of chart.json](/reference/standards/chart).
- **Added** repairs from a closed list (`service.restart`, `model.pull`, `gateway.recover`, …) and the owner's
  standing grant for each one. See [Repairs](/charts/concepts/repairs).
- **Breaking** `alta.item/0.1` is gone: a store item is now a chart. Move its `install`, `undo` and `verify` to
  `parts` and `proofs` (see [Coming from Helm](/charts/guides/from-helm) and
  [Package an agent](/charts/guides/agent)). The `item.*` rules and their anchors on the
  errors page are retired.
- **Breaking** `alta.catalog/0.2` and `alta.license/0.2` list charts (`charts`, with their `source`) instead of items.
- **Breaking** A machine installed before this version has no release records: reinstall it. Nothing is migrated in
  place.

### CLI

- **Added** `alta chart new`, `alta lint`, `alta package`, `alta template`, `alta install`,
  `alta upgrade`, `alta uninstall`, `alta status`, `alta repo list|search` and `alta repairs`. `alta install`,
  `alta upgrade` and `alta uninstall` print the plan; `--yes` runs it.
- **Changed** `alta check` is now `alta lint` and `alta pack` is now `alta package`; the old names still work.
- Not in this version: `alta rollback`, `alta repo add`.

### Docs

- **Added** the [Agent Charts](/charts/) section, in English and French: a
  five-minute quickstart, concepts, guides (an agent, a module, repairs, publishing, coming from Helm) and a reference.
  The home page and the quickstart start with charts.
- **Added** the [UI components](/ui/) section, in English and French: what the
  components are, a plan card on a page in five minutes, theming, secrets, and a generated page per component and
  for the tokens.

### UI components

- **Added** `@altasystem/ui-core` (the flows without DOM, the client of the owner's server, the words in English and
  French, a fake client for tests) and `@altasystem/ui` (the elements, two themes, a Tailwind preset). Private for
  now.

## 0.1.0

The first version of the tools, used from the repository. The first version on npm is 0.3.0.

### Standards

- **Added** executors to change the machine with the owner's agreement: connect a chat channel and approve its
  pairing, change an OpenClaw setting, install a program, sign in to a mind's own tool, name the main agent, open a
  System Settings pane. See [Executors](/reference/standards/executors).
- **Added** check types `bin`, `permission`, `channel`, `account`, `backup` and `host`, and `signin`, `model` and
  `seen` for sign-in steps. See [Check types](/reference/standards/checks).
- **Added** `alta.item/0.1`, `alta.catalog/0.1` and `alta.license/0.1` (store items, the catalog, a right of use).
- **Breaking** A check whose `type` is not in the closed list is refused (`check.type`); it used to pass, and the
  step could never be completed. Use a type of [Check types](/reference/standards/checks).

### SDK

- **Added** `@altasystem/sdk`: the types and validators of every standard, `validate` and `explain` (problems with
  the field, the rule, a fix and the page that explains it), the JSON Schemas, the skeletons of `alta new`, and
  deterministic packing (`pack`, `treeDigest`).
- **Added** for steps that do it: `actionStep`, `humanStep`, `fromInput`, `fromAnswer`, `stepProblems`, and the
  tables `executorTable`, `CHECK_TYPES`, `STEP_KIND_INFO`, `INPUT_KIND_INFO` and `HUMAN_INFO`.
- **Added** a `context` on each problem of a step that does something: where it is, which case, and what this file
  can write instead.
- **Added** `RULES`, `ruleInfo` and `ruleUrl`: every rule of `alta check`, with its summary, its fix and its page.

### CLI

- **Added** `alta new`, `alta check`, `alta pack`, `alta dev`, `alta publish` (a dry run that sends nothing) and
  `alta schemas`.
- **Added** `alta check` prints, under each problem, the fix and the link to the rule; for a step that does
  something, also `in`, `detail` and `hint`.
- **Added** `alta help --json`: every command, its arguments, options, examples and page.

### MCP

- **Added** the author MCP server, `alta mcp --author --root <dir>`: an agent scaffolds, reads, writes and checks
  content inside one folder, and nothing else. Its tools `executors`, `checks` and `step` cover steps that do it.

### Docs

- **Added** the documentation site, in English and French: a five-minute quickstart, guides, concepts, the reference
  of every standard, the [errors page](/reference/errors), recipes and troubleshooting.
