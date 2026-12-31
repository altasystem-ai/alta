# @altasystem/sdk

## 0.19.0

### Minor Changes

- e1d09d7: An alert mode can name who takes first what matters, one after the other (`before`): an agent, then a person in a Telegram group, who answers with a button. Taken care of in time, the message waits for the brief with what was done; if not, it alerts. Only what the owner's words allow is passed on to a person: in doubt, nothing leaves. `alta alerts` says who has a message and what became of it.
- e1d09d7: Alert modes: the agents always write in their channels, and the owner's mode decides what alerts at once, what waits for the next brief and at which hours the briefs come. `alta alerts` shows the mode, changes it and gives the brief now; a runtime answers three verbs, `alerts.set`, `alerts` and `judge`.
- 0307dd9: A new action, `devices.access`, opens and closes the address through which the devices paired with a Mac reach it, in the owner's Tailscale network.
- f611ad9: A line of the install can say the room it takes on the disk (`disk`), and the setup shows it beside what is downloaded.

### Patch Changes

- 1fae7d1: A new action, `backup.schedule`, turns the backup of every night on or off, and `backup.init` turns it on for the disk it prepares.
- 4e8c582: The check `database` takes `answers: true`: it passes when the Postgres answers, whatever it lets Alta do, and fails when it does not, also for a Postgres that was on the machine before Alta.
- 2462c28: An installed chart keeps the provider it goes with when the machine has less memory or less free disk than that provider asks for: an update no longer moves a memory indexed on the machine to an online service.

## 0.18.0

### Minor Changes

- 9d1816e: `alta lint` warns about what a quest file got wrong without a word until now: a `requires` that names no quest and no skill (`quest.requires`), a field of a quest or a step the format does not know (`quest.unknown-field`), a `giver`, an `act` or a skill that does not exist (`quest.unknown-name`). The JSON Schemas of the steps have the field `host`.

### Patch Changes

- bb3e8ee: `alta lint` names a field of the wrong type (a number where a list goes, an empty entry) where it is written, in the
  extensions Alta OS reads as in the core, instead of stopping on an exception. A folder with a link that loops is read
  once. An archive that is not one is refused.
- c4eb05d: The runtime contract gives the name for people of the agent that gets a plugin (`host.name`).
- a2e8dec: A plugin listed alone says its title, its description and its categories in English and French (`extensions["ai.altasystem"]`), and a library shows it even without a category.
- c33bf28: The type declarations are found under `"moduleResolution": "nodenext"` too: their relative imports carry their extension.
- b146eee: `alta world dev` stages the quests and the universe a chart folder carries. `alta world new onboarding` writes `alta.onboarding/0.3`. Every rule the World's errors cite has its line in the errors page. `alta rollback` shows the needs of the release and only the sign-ins of its providers. `alta runtime test <id> --live` registers each instance's own Alta server before it checks that the agents are kept apart.

## 0.17.0

### Minor Changes

- 571e1f8: An agent to talk with gets its own place on its channel at the end of an install (step `place-<agent>`), and the setup shows what is left to do in the service first. A runtime manifest takes `places`; the check `channel` takes `agent` alone.
- 1b19c66: `mac.open-pane` opens four more panes of System Settings: `filevault`, `users`, `energy` and `login-items`. A new action, `mac.updates`, holds the new versions of macOS until a person installs them, or lets macOS install them by itself.
- 3c59aaf: A new module, `remarkable-channel`, can be installed by a chart (`workflow.install`): the owner writes to the agents by hand on the reMarkable, and reads their answers on it.

### Patch Changes

- 5f4d375: The hint of a step `place-<agent>` gives the one name the place has on its channel, and the recap of an install says when a Telegram group is still to be made.
- c20b2d7: The standard's page on repairs says the new rule of the guard: a repair whose three attempts failed is tried once more every six hours, as long as its proof fails.

## 0.16.0

### Minor Changes

- 53f1744: An agent may answer aloud: its field `voice` names a speech need (`"need:<id>"`), and the runtime capability `voice` says whether a runtime can do it. `transcription.connect` and the check `transcription` cover the words of a video as well as voice notes.
- 296586a: The memory of a space is in GBrain (`alta.memory/0.2`, RFC 0084, replaces `alta.memory/0.1`): its pages are read as GBrain keeps them, and `alta lint` checks the state a chart writes beside them (`memory/state.json`: the source of GBrain, how far the reading is, the sources followed, the questions).
- 2b60337: A chart that keeps a memory may name the flow that keeps a sentence the owner adds to a page (`extensions["alta.os"].memory.note`, inputs `page` and `said`); the page Memory starts it from an open page.
- 055476a: A chart that keeps a memory may name the flow that settles a fact read in a source (`extensions["alta.os"].memory.settle`, inputs `page`, `row`, `decision` and `said`); the page Memory shows what waits on a page apart, and keeps, drops or corrects a line.

## 0.15.0

### Minor Changes

- b64e528: The memory a chart keeps for its owner (`alta.memory/0.1`, RFC 0083): one document its flows write, checked by `alta lint`, and `extensions["alta.os"].memory`, the flows its page starts. `memorySource` reads it, `recordVoice` records the microphone for a plan card, and the client sends that recording with `attach`.
- cd17dea: A chart may ship up to 16 flows (`flows`, 1 to 16; it was 8).
- cd8bff9: A machine's document may say how far it knows its owner's voice (`ownerVoice`, RFC 0082), with the rule `system.owner-voice`; the executors `owner-voice.learn` and `owner-voice.forget` and the module `owner-voice` are known to `alta lint`.

### Patch Changes

- 639f64b: Accounts: an empty `connections[].accounts` says the runtime keeps this AI's logins and holds none (the account is then not connected); `account.add` takes an optional `account` to sign that login in again; `account.remove` signs a sign-in of another program out in that program.

## 0.14.0

### Minor Changes

- 7673c68: `alta lint` and `alta package --public` refuse a file of secrets in a shareable chart (`.env`, `.npmrc`, a private key, a key store: rule `chart.privacy-secret`) and any text file above 256 KB. `alta publish` never prints the user name or the token of the git remote and refuses a link in the folder; `alta attest` never writes inside the folder it signs; `alta repo list`, `search` and `pull` say when `repos.json` cannot be read. A charts repository serves no archive of a withdrawn version, and keeps the ones of the older versions it lists.
- d3038c3: The check `automations { state }` and the repair `automations.follow`: Alta's own automations that nobody changed take the text of a new version by themselves; an agent that needs one more command waits for the owner's agreement (reason `UpdateAsks`).
- eeb6776: The repair `channel.reconnect` starts a chat channel again when it gave up after an Internet outage, with the account it already holds. It is of the class `safe`: it runs without asking under the policy `auto`.
- 6df9963: Two repairs a system chart may declare: `runtime.settings` puts back the last settings the runtime could read, `disk.clean` frees disk space; and the check `disk { minFreeGb }`.
- 2528125: A need may be kept apart from another one of the same kind (`apart`): it never goes with that one's provider, and an optional need kept apart is bound only when the owner picks its provider (`chart.need-apart`).
- ab9d629: A chart can connect Plaud's own program: the sign-in tool `plaud` (`signin.cli`, flow `tool-browser`, proven by `signin { tool: "plaud" }`), installed first by `pkg.install { pkg: "plaud" }`, a package of the npm registry at a pinned version.
- cd95160: `alta install <plugin> --agent <name>` gives an Agent Plugin to another agent than the main one: its skills, and the tools of its servers beside those the agent has. A text value may propose the agents of the machine (`ideas: { "agents": true }`).
- 8f791ab: `alta install` takes an Agent Plugin: its folder, or the https address of its Git repository. It is read, judged, its versions fixed, and installed for the main agent as a chart made for it. A chart may give another name to a skill or a server of a plugin (`plugins.<name>.names`). An MCP server from npm starts from what the install downloaded, with no network.
- a17ab41: A chart can give Agent Plugins to its agents: the field `plugins`, and `agents[].plugins`.
- 8f791ab: The index of a charts repository says which charts are Agent Plugins, what is taken of each and what is left out. `alta repo index` also takes a folder that holds a plugin alone, and counts the plugins of a chart in its services, its capabilities and its risk.
- eede61d: An Agent Chart is shorter: `alta.chart/0.2` says who the agent is, when it works, what it needs and what to ask; the steps, their order, their undo and the usual proofs and repairs are worked out. What only Alta OS does goes in `extensions`. `alta.chart/0.1` is no longer read.
- 694c438: A chart may ship up to 16 flows (`flows`, 1 to 16; it was 8).
- 7d4d27b: A check type `memory { provider?, upkeep? }` (RFC 0077): the memory's program is installed, it holds a brain, and its models are on this machine. The parts that set the memory up have it in their proofs, beside the marker of their step. Rule `check.memory`.
- 598cbfb: A plugin may name its skills and its servers for people (`extensions["ai.altasystem"]`), a chart may share a plugin's servers with its space (`plugins.<name>.share`), and an agent that names tools of a plugin's server gets those only.
- 8d5f9d0: Exports nothing used are gone: `extensionFolder`, `unknownExtensions`, `VERSION_PATTERN`, `TARGET_OS` and the type `InstallOutput`. The folder of an extension is `extensions/<app id>/`, and `parseVersion` checks a version.
- 1289ada: `@altasystem/sdk/world` no longer exports `UniverseError`: nothing ever threw it. Remove it from your imports; `checkUniverse` returns the list of problems.

### Patch Changes

- a6578c3: The event `agent.capped` may name the item of the step it held back (`item`), and the demo's ask is plain text, as every ask is shown.
- a6578c3: `alta lint` refuses a flow whose schedule cannot exist (a value out of its field, an unknown time zone) and a step's `timeout` or `retry.wait` above 24 days, which the engines cannot hold.
- 9575a81: `CHECK_TYPES` describes every provider, tool, scope and part a check takes, the field `live`, and an agent's file in the check `file`.
- a17ab41: A chart refused because its plugin brings an MCP server another installed chart has now says what the owner can do.
- 7673c68: A chart already pulled is no longer installed, updated or gone back to once its repository withdraws or blocks that version: the page and `alta install` say why. A chart of another author that says `"origin": "alta"` is refused by `alta repo index`, `alta pull` and the server. An installed chart is updated from the repository it came from only, and `alta install` and `alta upgrade` name the repository and the author.
- 9575a81: The README says which `moduleResolution` the TypeScript types need, and no longer names an older version.
- 9575a81: The errors pages list every tool, scope, provider and part a rule accepts, and `step.host` has its section. The help of `alta` names `--replace-edited` and the folder `alta mcp` needs, and says that `alta chart plan` refuses `--consent`.
- 5c88c29: The standard says where a plugin's server shared by a space keeps its data: with the space, until the last chart that has it is removed.
- a17ab41: Several charts with no agent can give their plugins to the main agent; two that bring it the same skill are refused.

## 0.13.0

### Minor Changes

- 6342753: - `<alta-plan-card>` shows what a person does in the service first (`todo` of the plan card, RFC 0052), one step at a time, and sees each one done by itself.
  - An action whose turn has not come names the one it waits for and starts by itself; "Try again" starts the action again.
  - `channel.topics` makes a Telegram group with one topic per agent.
  - A channel has no direction any more: `connects.directions` is for a source only (`read`, `send`). `spaces[].channels`, `SpacesSource.channel` and `alta space channel` are removed.
- 28f7178: A channel whose bot answers while nobody is paired on it yet says so: the row of the machine's document carries `waits: "pairing"`, and the list of connections reads "Bot connected, phone to pair" with "Resume", in place of "Not connected".
- f42333e: `client.checkSecrets(target, secretsFrom)` asks the service whether a typed token is good before the agreement: nothing changes, and the secret field stays filled for `agree`.
  An accepted Slack bot token also lists the persons of its workspace (`people`), for the page to ask who talks with the agents.
  
  `channel.connect` takes `owner` for Slack (the person who talks with the agents, no pairing code), and `channel.rooms` makes a private channel per agent in Slack too.
- 06c0ac8: Discord connects in three steps: create the application, paste its token, add the bot to a server. The run turns on Message Content and lets the application's owner in, with no pairing code; the new executor `channel.rooms` makes one private channel per agent, an agent added later included. A plan card may carry `waits`, `choices`, `pairs`, `on` and `notice`: what a person still does elsewhere, asked again until it is done.
- 004b29c: An install line of a guide may download before its turn (`ahead`, RFC 0072), beside the line being installed: each line shows its own progress. A module may declare a `download` script, run by the new executor `module.download`.
- 808594a: A chart asks the passwords and keys its flows need at install: the sign-in `flow.secret`, proven by the check `flow-secret`. `alta lint` refuses a chart whose flow needs a secret no sign-in asks.
- 366dff7: The install follows the agent chosen in the setup: with Hermes, Alta OS installs it, gives it the memory and its rules, watches it and starts it again. Hermes stays announced (Soon) on the first screen until that install was played on a Mac. A guide may grey a choice an earlier answer rules out (`off` of an ask, RFC 0065). A need is only bound to a provider the machine's runtime `provides`. The system chart may repair a runtime with `runtime.recover`.
- 37040a0: A value and a field of the kind `time`: an hour picked, never typed (RFC 0059). A text value proposes names of the machine (`ideas`), a preview has a file per language (RFC 0060), and values are asked on one screen (`groups`, RFC 0055). `alta chart` starts an automation with an hour of the kind `time`. The page of a chart shows its settings under their groups, the advanced ones apart, and leaves out those another answer makes useless.
- bb3dcc9: The install says how far each line is, the download of the agent's own AI included: it stands on the line that waits for it, and no line announces it again for later. An install line of a guide takes `models` (the local AI model by the machine's memory) and `there` (its words when nothing is left to download), RFC 0067; `onMachine(rows, memory, holds)` applies them.
- 8aafc6e: A choice value of a chart may ask a need in the chart's own words (`needs.<id>.from: "$<value>"`, RFC 0064, rule `chart.need-from`). ElevenLabs is a provider of `speech`.
- c4c9ad3: An edition of a chart's `output` says where its pages start and what their titles are: `sections[].page`, true or a title (RFC 0063). The preferences of a chart hold up to 12,000 characters, measured as they are kept.
- f7a48cc: A step of a flow that joins the items of a list may go on without the ones that failed (`"partial": true`, RFC 0061): it is told which are missing and why, and the run ends done with their errors kept.
- deafd0a: A chart is personalised in a conversation once it is installed: `personalize { about, agent? }` (RFC 0056, rule `chart.personalize`), and the client's `chartPreferences`, `chartPreferencesSave` and `chartPersonalize`. A chart declares what it makes in blocks the engine lays out: `output`, and an automation's `edition` (RFC 0057, rule `chart.output`).
- 0c2a25e: The need kind `rerank` says who ranks what the memory's search finds (`memory-order`, `voyage-rerank`), with its check; an ask of a guide can be drawn as a `switch`, and `<alta-setup>` offers to continue without an optional key.
- caac970: An install line may be in the background (`background`, RFC 0051): nothing waits for it. `<alta-setup>` stays on the install until every other line is done, then says how far the background is (`rest`, the event `alta-setup-rest`), so a page opens the app and lets it go on behind. `readyOf()` reads it. An install agreed to is kept in the server's save and goes on by itself when the app is opened again. This replaces `screens.ready`. `saves` names what a machine may have already, left out of the time and of the size.
- 6da785d: A todo of the machine's document whose last run failed carries `message`, what the program said when it stopped. System shows it under the todo, so the list says why a step did not install.
- 60d69b3: `channel.topics` accepts `whatsapp`: a community with one group per agent, made on the linked number, `agents` naming those that get one. A new action, `channel.read`, gives the main agent access to the owner's own WhatsApp messages, kept on their machine, or takes it back and deletes the copies. An item of a plan card may have an `id`, for a page that lets the owner choose among them.
- c120182: WhatsApp is linked closed: the contacts and the groups get no answer and no pairing code, and only the number's chat with itself reaches the main agent. The run of `channel.connect` says its parts for WhatsApp, and `runtime.bind` accepts `whatsapp` as the default channel: automatic messages go to the linked number's chat with itself.
- 4cf3d2c: A section of an `output` says where it is shown (`sections.<id>.renderings`, RFC 0068): sources on the page and not said aloud.

### Patch Changes

- 37040a0: A chart is added when the add is confirmed: the questions keep their answers, and leaving before the end leaves nothing installed (`<alta-setup adding>`, `chartConsent(id, { adding })`, `chart { id, adding }`).
- 25e8d43: The password or key of a flow is kept for one space: another space is asked for its own, and the check `flow-secret` reads the secrets file every engine reads, never the environment of the server.
- 7fbcb79: A flow has one owner: two installed charts never ship the same flow id in one space.
- 37040a0: `connector.connect` takes `services: "send"` (sending mail from the Google account, asked apart from reading it), and the `account` check the scope `gmail_send`. A chart required for one answer brings the charts it requires itself with that answer only.
- 7e55a06: An agent whose need asks for a strong model, the default, thinks with the model the machine is set on when it is one of the provider picked, and follows that setting. The Claude models of the tiers are Sonnet 5.6 and Opus 5.6.
- 9671511: A check that fails may say `reason: "outdated"`: what is there works and an update is due. The guard brings it at once and never counts it as a breakdown.
- a32f3e1: `chart.part-os`: an optional sign-in that runs on some of the chart's systems only is no longer a warning, since the chart already works without it. The fix of `chart.threads-outward` says what clears it: the outward tools go to an agent of the chart that answers no thread.
- b376e19: The message of a chart's automation reaches the agent whole, up to 16000 characters (it was cut at 4000 without a word); `alta lint` refuses a longer one.

## 0.12.0

### Minor Changes

- c8b1529: Sign-ins of a machine (RFC 0038): the check `browser { site }` and the executor `browser.signin { site, space? }` sign the owner in to a site in the agent's own browser and read until when its session is kept; `alta.system/1` connections list their `signins` (state `ok`, `expiring`, `expired`, `missing` or `unknown`, dates, the step that renews them); a space's site keeps `expires`. `<alta-connection-list>` shows each sign-in with a Renew button, and `SystemSource.checkSignins()` asks the server to read them again.
- 47666a8: Accounts list only what asks a sign-in: a local model, database, browser or service is a part of the machine (connection kind `machine`). A sign-in's `renew` is its own action (`{ use, args }`), played alone from the page: Connect on an available account, Renew on a sign-in, with no chart involved.
- bc3cdab: A new format, `alta.dashboard/0.1`: the manifest of a dashboard an agent writes beside its page
  (`dashboards/<name>.html` and `<name>.json`). `alta lint` checks it (`dashboard.schema`, `dashboard.field`), and the
  client lists the dashboards of a space (`dashboardsSource`).
- 02972ea: The engine's rules in the main agent's instructions are checked and put back by themselves (RFC 0046): a check type `instructions` and a repair kind `instructions.restore` (class `safe`, the system chart only). Alta OS declares the proof `agent-instructions`, read every 15 minutes: a block of its rules missing or damaged in the main agent's AGENTS.md is written again by the guard, the previous text copied first.
- ec724f1: A guide says from which step the agent answers (`screens.ready`, RFC 0051): `<alta-setup>` then tells how far the rest of the install is (`rest`, the event `alta-setup-rest`), so a page opens the agent at once and lets the install go on behind. An install agreed to goes on by itself when the screen is opened again within a day. `readyOf()` reads it. An executor that writes nothing may hold no target (`lock: "none"`): `app.open` starts during an install.
- 163d837: The check `channel` takes `state: "default"`, and `runtime.bind` takes `kind: "channel"` with `primary: true`: a system chart's channel need tells the runtime where automatic messages go, to the person Alta kept as paired (RFC 0041).
- c621f1b: The machine's document lists a default channel (`defaults[].kind: "channel"`, RFC 0040): the channels connected add up, and the default one is where an agent writes when nobody wrote first.
- ccc01f0: Channels: WhatsApp, Slack and Discord are channel providers of the table, carried by the bound runtime. `channel.connect` takes the channels `slack` and `discord` and the secret `app_token` (Slack's app-level token); an agent's `permissions.channels` may pin `slack` or `discord`. The announced chart `slack` is gone.
- 1066126: An account already connected is tested before a chart uses it, for every tool that can be asked: ChatGPT, Antigravity, GitHub, the OpenAI, Voyage and Gemini keys and the chat channels, as Claude, reMarkable and Google were. A chart can declare the same test: the checks `signin` and `channel` take `live: true`.
  
  A chart added again after it was removed asks about its accounts too: only an account confirmed for the install in progress is not asked twice.
- 102924b: Hermes Agent 1.0: the runtimes `alta lint` knows say that a team of agents that write to each other runs on Hermes (`multi-agent`: assisted).
- 7f4edce: What an agent learns on its own is kept: a skill it writes or changes in the runtime becomes a revision in the machine's store, with the agent that learned it, and says the event `skill.learned`. `skillsSource()` reads the skills as a workspace sees them. A skill's name may be 63 characters.
- 4cb0aaa: The setup says how far the line going is and the minutes left at the pace measured (`<alta-setup>.rest`: `doing`, `percent`, `minutes`; `runMinutesLeft` in ui-core), so a large download on a slow network no longer looks stopped.
  
  The install of Alta OS has an eighth part, `upkeep`, played last: the model the memory sorts its notes with (5.2 GB) and its maintenance service. `setup.alta-apply` and the check `part` take it; its apply goes on as a job, so other actions stay possible.
- f8cbe27: A new mind, `antigravity`: Gemini through Google Antigravity, with the owner's Google account. Google's own Antigravity CLI (`agy`) signs in and keeps that sign-in (sign-in tool `antigravity`, flow `link-code`: `agy login --no-browser`, the Google link shown in the page and the code pasted there; package `agy` of `pkg.install`, Google's installer). `runtime.bind { kind: "mind", provider: "antigravity" }` adds OpenClaw's plugin `@openclaw/acpx`, which runs `agy acp`, and with `primary` makes `acp-antigravity/gemini-4-neon` the default model; `model { mind: "antigravity" }` reads the CLI's sign-in and the plugin. The runtime keeps no Antigravity token.
- dbf3bbf: The OpenClaw app is installed by the part tools, once the first agent answers; the part machine installs OpenClaw's command line only.
- 39ec56f: A chart of scope `project` may declare `automations`: each names a role of its space as its agent (`"agent": "role:lead"`, the role in `space.requires`) and a part `automation.enable` creates it in the project. `chart.project-scope` checks both (RFC 0047).
- bc3cdab: A project carries a context (`projects[].context` of `alta.spaces/0.1`: instructions, context files of its folder,
  its agents), given to the agent with the first turn of a session started in the project (`session.prompt`'s `context`).
  The spaces client reads and writes it (`projectContext`, `setProjectContext`, `projectFolder`).
- 63bf488: Alta listens to the runtime: the check `runtime` takes the state `linked`, and the repair kind `runtime.link` (executor of the same name) puts Alta's own plugin in it. A turn that fails, an automation that ends, a command that waits for an approval and a message between two agents become events of the machine (`agent.turn.failed`, `automation.done`, `automation.failed`, `approval.asked`, `approval.closed`, `agent.messaged`), and the daily cap of messages holds inside the runtime too.
- a0be9fd: Several accounts of one AI (RFC 0039): the document's `connections[].accounts`, the runtime capability `accounts`, the executors `account.add`, `account.order` and `account.remove`, with their schemas and descriptions.
- 5b69096: A chart that sends to a tablet brings that tablet's source with it: Briefs installs the reMarkable's or the iPad's connector, whichever is picked, so System › Sources lists it as connected and used by Briefs, and a new machine has what the delivery needs. A chart asks for this with a `when` on an entry of `requires.charts`.
- 924aaea: The install of Alta OS has a part of its own for the tools (`tools`): the command line packages and the apps come after the first agent answers, no longer before it. `setup.alta-apply` and the check `part` take it; `apps` and `remote` are its arguments.

### Patch Changes

- 684c97c: Adding an account with the real OpenClaw: the Terminal window asks the token or key itself, hidden, before the Gateway stops, and gives it to OpenClaw on its standard input, so the agents stop only for the seconds of the write.
- 2d42ee1: Accounts with the real OpenClaw: the logins are read at the server's start and after each account run, keys are named by their profile, a cancelled Claude sign-in leaves the Gateway running, and a Gateway that does not come back fails the run.
- 9744aea: Accounts with the real OpenClaw: an AI the runtime holds logins of is shown with them, the logins are read at the first start and on "Check the sign-ins", a command met by OpenClaw's maintenance is run again, and the Gateway stops only once Claude Code has given its token.
- 427b9ff: Accounts with the real OpenClaw: a route through another program's sign-in is listed as `<provider>:route-<runtime>`; the executors' descriptions are unchanged.
- 3424f4e: The package of `pkg.install` that installs the Antigravity CLI is `antigravity`, the sign-in tool's own id, so the sign-in card offers "Install it first" when `agy` is missing.
- 3ff3f1f: The network check counts an MCP server installed under a value (`mcp.<server>.when`) only for the choices where it
  holds (RFC 0035).
- cb1eced: An automation a chart gives the machine's main agent (`agent: "main"`, what `alta chart new --kind module` writes) is made by the step that turns it on, and taken away with the chart: it had nothing to turn on, so the install failed. `alta lint` refuses such an automation when no part turns it on.
- 26d04fb: A new step `workflow.remove { id }`: the inverse of `workflow.install` in a chart's removal. The commands a module linked in `~/.local/bin` and the skills it copied go to the archive; what it requires stays.
- e537848: A runtime that stops answering after a new version goes back to the last one that worked: the repair `runtime.rollback` (RFC 0050). While OpenClaw works, its data is copied once a day; when a new version no longer starts after three restarts, the guard puts the earlier version back, with data it can read, and keeps the current data aside.
- 917ac23: The READMEs of the two packages are rewritten: an example that runs as written, with the output it prints; the commands by what each one needs (Node only, the network, Alta OS running); what each import of the SDK holds; links to the reference and to the errors page.
- 5f17062: The `account` check takes the scopes `search_console` and `analytics`; `connector.connect` takes `services` (`search-console`, `search-console-analytics`), with the address then optional; a sign-in whose executor runs on some of the chart's systems only is a warning (`chart.part-os`), left out on the others.
- 17c4d39: `alta lint` warns (`chart.render-skill`) when a skill file of a chart holds a render mark such as `{{owner_display}}`: a skill is copied as it is, so the mark would reach the agent as written. `alta install <chart> --values <file>` no longer stops on "a value is needed" when the chart asks values (alta-os): its first read of what is installed takes the values as partial.

## 0.11.0

### Minor Changes

- 39a51d4: The JSON schema `alta.activity/0.1`: what the agents of a space did on a day, and the cap of their messages (RFC 0034); the event `agent.capped` in the catalog.
- bc87e68: A bundle chart (`"kind": "bundle"`, RFC 0037) installs a whole service in one go: its members, published charts listed in `requires.charts`, each as its own instance after one consent. New rules `chart.bundle` and `chart.bundle-roles`; `alta.system/1` lists a bundle's `members`; the store card says "Pack · N charts in one install".
- bd7d92d: A space's search by meaning (alta-knowledge-0.1 §4): the executor `knowledge.meaning { space, state, provider? }`, the machine's document's `knowledge.meaning { provider, since?, pending }` with its JSON Schema, and a document row's `found: "meaning"` (`DocumentRow`).
- 480ed0d: Phones (RFC 0036 §7): the step field `phone.files` (the agreed files the engine puts in the phone's gallery before the agent is asked), `phone.node: { item }` (the phone named by the step's list item), and `files: true` on a phone of `alta.system/1` linked to the machine, in rule `flow.phone` and the JSON schemas.
- 7284135: Phones (RFC 0036): the step field `phone` (rule `flow.phone`), the tools `phone.see` and `phone.act`, and the optional `phones` list of `alta.system/1` (rule `system.phone`), in the JSON schemas.
- 84a711d: The machine's default provider of each kind of account: `defaults` in `alta.system/1` (§3d, rule `system.defaults`), the routes `POST /api/system/binding/plan` and `POST /api/system/binding` (one agreement changes every agent that follows the default) and `alta system bind <kind> <provider>`. `accountsView`, `SystemSource.bindingPlan`/`bind` in ui-core. A catalog row says when a newer version waits (`update`); `<alta-chart-catalog>` has three tabs (Discover, Added, Updates) and a "Uses" line on each card (`useChips`); `<alta-setup>` says what a chart uses before its agreement (`uses`, `setupUses`). Removing a connector other charts use is refused (`409 InUse`).

### Patch Changes

- 59dcdcf: `agent.create` on OpenClaw puts the chart's texts back after the runtime adds the agent, so its files no longer read as edited by hand; an upgrade with "replace edited" writes again every agent whose files differ on the machine.

## 0.10.0

### Minor Changes

- 2bc29fb: A mind need takes `tier` (`light`, `mid`, `strong`, `strongest`; never with `model`): rule `chart.need-tier`. The mind
  provider `gemini` (a Gemini API key, sign-in tool `gemini`) is in the schema's provider lists, and the check `model`
  takes `primary` (RFC 0028).
- 0139745: A chart's own skill reaches an agent: in a chart with agents, a skill that no agent lists in its `skills` and no part
  `workflow.install` installs is refused (new rule `chart.skill-unlisted`). The check `skill` takes an optional `agent`,
  and the step of `agent.create` is proven only when the agent has each skill its entry lists. A todo of `alta.system/1`
  names the objects it is about (`objects`); `InstanceRow.todos` carries them for a page. `alta status --todo` says what
  each todo is about, and `alta status --space <id>` lists that space's releases.
- c0308b0: An agent of a chart gets the chart's own skills its entry lists (`agents[].skills`, slugs of `skills` entries `{ slug, path }`), copied into its workspace when it is created. RFC 0027.
- f21db1c: Threads between agents of one space (RFC 0023) now run: the consent step lists, per agent, whom it may ask, who may ask it and the work it takes (`threadsConsentLines`, `PlanConsent.threads`); `alta template` suggests a `threads` block for each agent that holds a role in its space; `alta runtime test` checks the conformance charts of threads.
- f21db1c: RFC 0023, threads between agents of one space: the chart field `agents[].threads` (rules `chart.threads`, `chart.threads-tool`, `chart.threads-outward`, risk `risk.threads-outward`), the Alta tools `thread.open` and `thread.read`, the events `thread.opened`, `thread.answered` and `thread.closed`, and the format `alta.thread/0.1` (`checkThread`, `alta lint` and its JSON Schema).
- 19c0a23: A chart that is `soon` is only its card: `capabilities`, `parts` and `proofs` are no longer required in the schema
  until its first ready version.
- 6046df8: A chart can show what it makes before it is added (`previews`: pictures and short sounds of the chart, each following a choice with `when`), need a voice (`speech`) or a transcription (`transcription`) on the machine or online, and be announced before it is ready (`"status": "soon"`, never installable). RFC 0019.
- f21db1c: Decisions (RFC 0022): `alta lint` reads the owner's queue of decisions (`alta.decisions/0.1`) and standing agreements
  (`alta.agreements/0.1`), with their JSON Schemas; a flow's human step may ask `pick` (`items`, `pick`) and a review may
  be marked `agreeable` (rules `flow.pick`, `flow.agreeable`); the warning `chart.owner-channel`; the events
  `decision.opened` and `decision.closed`, and the fact `picked` of `person.answered`. The flows API's `AskingRow` may
  carry `count`, and its `ask` may be `pick`.
- 8e6d756: The queue of decisions (`alta.decisions/0.1`) says what waits: `waiting { total, spaces }`, the open items not put aside, counted by the server at each build, put aside and filter (`waitingOf`), so a page or a command line reads the count and never computes it. `alta lint` and the JSON Schema refuse a queue whose `waiting` is not its open items' (`decisions.format`).
- 7eeeefa: A flow's step may run once per item of a list an earlier step writes: `each` names what that step writes, and its
  folder holds `items.json`. The run keeps the items in `lists`; `itemLabel` takes them to show an item by its title,
  and `eachWords` gives the words of what a step runs for.
- 323679c: A chart may give the page of its instance tabs of its own: the extension `alta.os` (`extensions["alta.os"].views`,
  alta-os-extension-0.1), each view a list of sections of a closed list of kinds (`documents`, `flows`, `decisions`,
  `values`) that name ids the chart declares. The SDK registers its validator (rules `os.extension`, `os.view`,
  `os.text`, `os.section`, `os.kind`, `os.flow`, `os.value`) and its schema `alta.os-extension`; `GET /api/charts` gives
  each row its checked `views`; the UI library reads them (`instanceTabs`, `viewOf`, `sectionDocuments`, `sectionFlows`,
  `sectionDecisions`, `sectionValues`).
- ac55474: A flow may name the skills it delivers (`skills`: names its steps write, each a folder with a `SKILL.md`): the machine
  keeps each one by revision when the run ends (alta-skill-0.1). New rule `flow.skills`. New executor `skill.give`: gives
  a skill made on the machine to an agent, after the owner's agreement.
- bb56197: `workflow.install` accepts the id `library`: the module that gives agents a library and the `learn-topic` flow
  (a topic, its reference books, one reading note per book, a skill kept by revision).
- 0744e82: The connections of a machine (RFC 0031): a module chart may say it is a connector (`connects { kind, directions? }`, rule `chart.connects`), and a catalog row says `listed`, `connects` and what the chart uses (`uses`); a space keeps what it uses each channel for and its layout (`channels`, rule `spaces.channels`, route `POST /api/spaces/<space>/channels/<provider>` and `alta space channel`); the machine's document lists its channels, sources and accounts (`connections`, `todo[].connection`, rule `system.connection`) and how far its first setup is (`setup`, rule `system.setup`). The demo machine's document has them.
- d65637b: The machine's main agent can lead the space `default` (RFC 0032). A system chart's `main.roles: { "default": "<role>" }`
  gives it that role (rule `chart.main-role`); a chart of space scope's `space.main` names a role of its own whose agent
  is the main agent where the main agent holds it. The machine's document says `spaces[].roles.<role>.through` and
  `spaces[].idle` (schema and descriptions). `spacesView` gives each space its `mainLead` and `idle`, and each instance
  `through`; a row of the catalog of a space says `onMain`. `alta status` names the main agent as the lead and whether
  its directing is on.
- 0139745: The check `mcp` takes `url`: the address the MCP server must be saved at in the runtime (https, or http on 127.0.0.1); a server saved at another address fails. The proof `alta-mcp` uses it to fail when the runtime holds an older address of the owner's server.
- eec455a: Projects (RFC 0029): a space lists its projects (`spaces.projects`), a module or content chart may say `space.scope: "project"` and install a kit with `project.kit` (rules `chart.project-scope`, `chart.project-kit`, `chart.project-mark`), the machine's document says each space's projects and a release's project (`system.project`), the check types `project` and `project-kit`, the Alta tools `project.list` and `project.read`, and `alta project add|list|rename|remove` with `--project` on `alta install` and `alta uninstall`.
- 610e3e8: A step of a chart's removal is proven by its own run: the check `chart { id, undone }` passes once the release being
  removed notes the step, so a removal played from a page goes on to its end. The demo of the flows holds the two runs
  its queue of decisions points to, with what each pick offers.
- f21db1c: The check `agent` takes `server` (the agent reaches a tool of that MCP server), the executor `channel.group` routes a space's group to one agent, and `alta runtime test --live` checks that two instances of one space never reach each other's Alta server.
- dfb0d3c: A whole setup as a few screens: `<alta-setup>` plays the `screens` of a guide (`alta.onboarding/0.3`, RFC 0018), the questions first, then one list of what is installed, then the install and the end, beside a card of what is being made. A choice has an `icon` and can be announced (`soon`); a value reads several sources (`from`), another value included; a provider the machine is too small for stays in the question, greyed with what is missing.
  
  A sign-in or a key an answer brings is asked right after its question; a done choice of a chart says the answer it has, so a setup opened again keeps it; a pasted code is sent with "Validate".
  
  A value that can be made from another one is asked after it, so it has its answer by then.
- e651e01: A chart's own skill (`skills[]` `{ slug, path }`) may carry a `when`: it is given to its agents only while its value
  holds (a mission turned on), and is neither checked nor wanted otherwise; a `when` on a pinned skill is `chart.when`.
  `alta uninstall` prints the removal's own summary, which names the folder of the archive, and `alta install --yes`
  prints a step's notice under it, also when the step is already there.
- 8e6d756: A chart is added to a space from the page: the catalog of a space (`spaceCatalogSource`, `addRows`: the role each chart brings, why it cannot be added yet), the setup's client for one space (`spaceClient`, the space named in every request about an instance, a channel group sent once its need is bound), and `chartGuideOf` takes the space of each chart. The machine's document lists a space's channel groups (`spaces[].talk`, alta-system-1 §3a), in its JSON Schema too.
- f21db1c: The knowledge of a space (`alta-knowledge-0.1`): `alta lint` checks a space's profile (`alta.profile/0.1`) and the header of its documents (`alta.document/0.1`), a chart's `knowledge { blocks, reads, writes }`, and `requires.blocks` on a flow and on an agent step. Four Alta tools join the closed list (`knowledge.read`, `knowledge.search`, `knowledge.write`, `knowledge.propose`), with the `knowledge.*` events. RFC 0021.
- f21db1c: A machine holds spaces (`alta.spaces/0.1`, checked by `alta lint`), and a chart says whether it is installed in each space or once per machine, the role of its agents in their space, and the connections of the space it uses (`space`; `mcp.<server>.share`; render marks `space` and `space_title`; rules `chart.space`, `chart.space-cross`, `chart.name-dash`, `spaces.format`, `spaces.id`, `system.space`). Breaking before 1.0: the machine's document lists its `spaces`, each release and todo says its `space`, and an object id carries it (`<target>/<space or machine>/<chart>/<kind>/<local id>`); an event may say its `space`. RFC 0020.
- f21db1c: RFC 0020, spaces: `emit` of `@altasystem/sdk/node` takes `space` (the space the event happened in; `ALTA_SPACE` of the environment when not given), and a said event may carry `space`.
- 2bff638: A runtime manifest no longer has `separation`, and the executor `runtime.config-unset` is gone. Installing a chart in a space changes nothing in the runtime's settings for every agent (OpenClaw's Gateway-wide `tools.sessions.visibility` is never written, and a value already there is left as it is) and adds nothing to an agent's tool policy beyond its chart's own. The agents of a space keep the runtime's own session tools: on OpenClaw they can read and write the sessions of the owner's other agents and of other spaces' agents. A space still keeps its files, its knowledge, its connections and Alta's own tools (held to the space by the instance's token) to itself.
- fb29bbd: `channel.group` finds a space's Telegram group from the /start sent in it (no chat id to copy), makes a topic per agent (`topic: "new"`, `name`) and allows the sender; the check `channel` takes `agent` with `group`.
- 5453cfb: A chart can fill a field from the computer: `suggest` on a text value (`computer.first_name`, `computer.full_name`, `answers.<key>`, `owner.<key>`). The question is still asked, with the suggestion in it.

### Patch Changes

- 88e08d6: A Postgres already on the machine says which one it is on its choice: its version, what installed it, its port.
- 4b13289: A project's development team started on a request: `alta project ask <id> --space <space> "<request>"` (or `--file
  <path>`) shows the plan card of the new executor `project.run`, asks the owner's yes (or `--yes`), follows the run and
  prints the team's answer, whether it ends on a question, and the git state after. The server needs `--allow-projects`.
  The executors' reference describes `project.run`.
- 0139745: `agent.archive` copies the agent's workspace into the archive of the removed instance before the runtime deletes the agent.

## 0.9.1

### Patch Changes

- f2db1a6: `alta flow retry <run>`: a failed run goes on from the step that failed; what was done stays done.
- 44ed86e: `alta lint` says when an agent step of a shipped flow needs a tool its agent's `permissions.tools` refuses (`chart.flows`).

## 0.9.0

### Patch Changes

- 7c83467: An installed chart no longer shows "Not read" because of a part that was already there when it was installed: the guard
  reads it. An automation whose last run failed shows as broken (`LastRunFailed`). A new chart's summary says that its
  author has not described it yet, instead of an instruction.

## 0.8.0

### Minor Changes

- a8adab9: A chart service declares how it answers on its port, `"protocol": "http" | "tcp"` (default `http`): `alta lint` refuses another value or a protocol without a port, and the check `service { id }` proves a `tcp` service with a plain connection that sends nothing.

### Patch Changes

- 032358d: An agent, an automation or an MCP server belongs to one installed chart: `alta install` refuses a chart that declares one another installed chart owns (naming the owner and what to rename) instead of saying "already there", and `alta uninstall` never puts away what another chart declares too. `alta chart new --kind agent` names the agent after the chart, its "next:" line says `alta lint ./<folder>` then `alta install ./<folder>`, and the proofs after `--yes` name the need a check proves instead of printing the chart's check twice.

## 0.7.0

### Minor Changes

- 55266de: The executor `database.create { name, database, feature? }`: a chart creates its own database in the Postgres the owner's need `database` is bound to.

### Patch Changes

- c5b0542: `alta lint` warns (`chart.render-engine`) when an agent file of a community chart holds an engine render mark
  (`agents`, `engine`, `os_repo`, `model_primary`, `template_ref`, `telegram_group`, `telegram_topic`): only a machine the
  engine set up fills it. The owner marks (`owner_slug`, `owner_display`, `language`, `timezone`, `home`) are now filled
  on every machine when a revision is installed, upgraded or rolled back, and kept in its release record.

## 0.6.0

### Minor Changes

- 2e98ec4: A `part` check may name the input `database` (`own`, `existing`, or `need:<id>`), next to `model`, `channel` and `embeddings`. A sign-in whose secret is a password says so: the secret field of `<alta-signin>` reads "password" in place of "key" when the card's sign-in carries `secret: "password"` (new strings `signin.password.label`, `signin.password.phrase`, `signin.ready.secret-password`).

## 0.5.0

### Minor Changes

- d90bc7f: A new kind of document, `alta.app/0.1`: the manifest of an app for Alta OS (`alta-app.json`: its id, name, summary, version, page, icon, the entries of its left bar, its register, its docs). The SDK validates it (`checkApp`, rules `app.schema`, `app.unknown-key`, `app.id`, `app.text`, `app.version`, `app.view`, `app.icon`, `app.nav`, `app.register`, `app.docs`, `app.duplicate`) and `alta lint` checks it with its folder; a page that is not built yet is a warning there. RFC 0017, `docs/standards/alta-app-0.1.md`.
- 76b20b8: A chart can say it needs a database (RFC 0015): the need kind `database` with the feature `vector`, bound by the owner to `postgres-own` (a Postgres that is Alta's own) or `postgres-existing` (the one already on the machine), and the check `database { provider, feature?, name? }`. The schemas, the rule `check.database` and the reference pages know them.

### Patch Changes

- aa8d371: The READMEs no longer say the packages are not on the registry.

## 0.4.0

### Minor Changes

- 5121ef8: `all { of }` is a standard check type an author can declare: 1 to 16 checks that must all pass, in one list (none of
  them `all`, rule `check.all`), each validated as a proof of its own (its `"need:<id>"` arguments included). It fails
  with the first check that fails, named `of[<i>] <type>`, with that check's reason and message. A chart's proof may be
  an `all` (`chart.proof-check` no longer refuses it); what the game builds for the step of a part is an `all` a chart
  could have written.
- 127a69c: Breaking: the protocol's check types are its own (RFC 0008). `entity`, `world`, `mission`, `seen` and `item` are Alta World's: `@altasystem/sdk/world` registers them on import, with their rules (`check.entity`, `check.world`, `check.seen`, now on World's errors page) and their descriptions; `@altasystem/sdk` alone refuses them with the entry to import (`check.type`). An app adds its own check types in code with `registerCheckType(def, info?)` (`AppCheckType`: `type`, `app`, `entry`, `answeredBy`, `problems`, …); nothing from a file adds one, and a chart's proof never uses one. `CHECK_TYPES` lists the protocol's types and the registered ones, each with its `space`. The executor `item.data`, which never ran, is removed.
  
  In `@altasystem/cli`, `alta template` shows the consent of a chart's install as the protocol gives it: `--consent` prints its words, and `--json` carries `consent` (title, text, asks, risk, needs, online services, repairs). The page of `alta lint` in the protocol's reference no longer lists World's `--game` option.
- ed8dad6: Breaking: the protocol's step kinds are its own (RFC 0009): `manual`, `choice`, `check`, `action`, `command` and `link`. `mission` is Alta World's: `@altasystem/sdk/world` registers it on import, with its field (`mission`, no longer on the protocol's `Step` nor in its step schema), its rules (`step.mission-brief`, `step.mission-kind`, now on World's errors page with `mission.agent` and `mission.text`, checked by the validator itself) and its proof (the check `mission`); `@altasystem/sdk` alone refuses a `mission` step with the entry to import (`step.kind`). An app adds its own step kinds in code with `registerStepKind(def, info?)` (`AppStepKind`: `kind`, `app`, `entry`, `field`, `problems`, `proof`); nothing from a file adds one. `STEP_KIND_INFO` is now a list of `{ kind, means, space, field? }`, with the protocol's kinds and the registered ones; `stepProof(step)` says what proves a step; `MissionSpec` moves to the World entry.
- 0a814ca: The channel provider `world` is now `inbox`: the local inbox, the messages a renderer on the machine shows, with no
  account and nothing leaving the machine. Its words no longer name a game ("The local inbox" / « La boîte de réception
  locale », "will send its messages to the local inbox"). A chart writes `"prefer": ["inbox"]`, `"accept": ["inbox"]`,
  `--bind channel=inbox`; the JSON schema, the fix of `chart.need-accept` and the provider table say `inbox`. The told
  journal's line for an inbox the owner saw says `where: "inbox"`. The engine's word stays `none`. `world` is no longer
  a provider: there is no alias.
- c412ca0: A chart declares the events its agents and programs say: `events: [{ name, title, needs?, may? }]` (rule `chart.events`). On the machine the event is `chart.<chart id>.<name>`; it is accepted only while a chart that declares it is installed, with the facts that chart lists, and a flow may start on it (`on`).
- 725c587: Breaking: `alta.chart/0.1` no longer carries the game (RFC 0007). The kinds `quest-pack`, `universe` and `cosmetic`, the fields `spawn`, `branch`, `universe` and `scene`, the folders `quests/` and `universe/`, the category `game` and `requires.skills` are gone, with the rules `chart.spawn`, `chart.quest-uid` and `chart.quest-override`. A chart carries an app's data in `extensions: { "<app id>": { … } }` (files under `extensions/<app id>/`): the protocol checks only the envelope (rule `chart.extension`), an app registers a validator for what is inside (`registerExtension`), and an extension no app here reads is left out with the warning `chart.extension-unknown`, never failing an install. Extensions never change a chart's risk or locality. New kind `content` (data only, at least one extension; `alta chart new --kind content`, and `--kind quest-pack|universe` now writes a content chart). Alta World's data moves to `extensions["alta.world"]` (`spawn`, `quests`, `universe`, `scene`, `requires.skills`, and `words`, the game's words for the steps of the install plan), checked by the rules `world.*`. Its JSON Schema is a schema of its own, `alta.world-extension.schema.json` (`SCHEMAS["alta.world-extension"]`, `alta schemas`): the schema of `alta.chart` checks the envelope of `extensions` and names no app. `ENTITY_KINDS` and `AGENT_ROLES` are exported from `core/platform/entities`. In `@altasystem/ui-core`, the strings `system.chartKind.quest-pack|universe|cosmetic` become `system.chartKind.content` ("Content pack" / « Pack de contenu »).
- d398d7c: A chart ships its flows: `flows: ["flows/<flow id>"]` (rule `chart.flows`), each added to the machine by a part of the new executor `flow.add { flow }`, whose plan card lists the flow's files with their sha256 and what starts it; the owner's agreement is the approval of those files. New check type `flow { id }`: the flow is on the machine, valid and approved as it is now.
- 6f6985a: A chart declares its MCP servers in `mcp` (npm, PyPI, an online address, or a server of Alta). Each one installs, proves, repairs and uninstalls as a part; `alta lint` checks the servers, their secrets and the `mcp.<server>.<tool>` tools.
- 3d72246: Charts: a part may say `"repair": "ask"` (never less careful than the machine's policy), an `alive` proof names the part it watches with `part`; new rules `chart.part-repair` and `chart.alive-part`.
- 31df40c: A chart's generated install has a step per need (`need-<id>`, a choice of provider ids, answered with no question
  when the player's own pick, default or only candidate fits) and per value (`value-<id>`, kept in the release), in the
  install order of RFC 0003 (each part preceded by what it waits for). A part may carry `host` (rule `chart.part-host`);
  `chart.part-os` is a warning when the executor runs on some of the chart's systems only. The check `chart` takes
  `value` or `need` (rule `check.chart`); `saves: "values.<id>"` is refused in a file (rule `step.saves`).
- ab62271: A chart's texts address nobody: new rule `chart.texts-address`, an error for tu or vous in French (tu, te, t', ton, ta, tes, toi, vous, votre, vos), a warning for you or your in English. The tone belongs to the journey that shows the chart. New helpers `chartTexts` (every Text of a chart, with its field) and `addressWords`.
- 479d5ff: Agent Charts may give a skill a `title`, an agent a `summary` and an `alive` proof a `title`, each in English and French (`chart.texts`), so an interface shows words, not ids.
- 2dc4a45: New rule `beat.consent-hint`: a guide gives a chart's `consent` a title only, never a `hint` (the list of what the chart asks for). `journey()` shows the consent's hint as the server serves it, whatever the guide says.
- 93dadf5: A check type `embeddings { provider: "ollama" }`: the embeddings model the memory indexes with is on the machine (not
  the runtime's mind, which `model { mind }` reads). In the check catalogue, the rule `check.embeddings` with its fix,
  and the JSON schemas.
- 035d2be: `emit(name, data?, { chart?, id?, source? })` in `@altasystem/sdk/node`: a program of a chart says an event on the owner's machine, through the new route `POST /api/events` of its server. No client or key of the flows engine in the chart's code; the machine checks that an installed chart declares the event, keeps it and passes it on. It never throws.
- 8b05539: Events of the machine (`alta.event/0.1`, schema `alta.event`): a closed catalog (`agent.asked`, `agent.answered`, `agent.failed`, `agent.refused`, `person.asked`, `person.answered`, `flow.run.*`, `flow.step.*`, `audio.received`, `audio.transcribed`) and `custom.<name>`. A flow may start on an event: `on: [{ event, when?, inputs?, batch? }]` (rule `flow.on`; `batch: { max, wait }` gives one run for several events). A step that will not do its work ends with `{"refused":"why"}`: it fails at once and is never tried again. Engine capability `start.event`.
- f6cdb3b: Flows: a service may set `limit: { atOnce }` (1 to 64), how many steps may call it at the same time over every run of the flow. New rule `flow.service-limit`; both engines hold the limit.
- 7a239ad: A flow's trigger says how its starts are paced: `quiet` (one run once no such event came for that long), `limit` (`{ runs, per, over?: "wait" | "drop" }`), `key` (one count per value of a fact), and a trigger may be a `schedule` (five cron fields, with `tz`) instead of an event. Rules `flow.on-pace` and `flow.on-schedule`.
- aff4f92: New format `alta.flow/0.1` (flows of work: steps done by agents, scripts and people, loops back and retries) and
  `alta.run/0.1`: `alta lint` checks a `flow.json` with the rules `flow.*`; `alta schemas` writes `alta.flow.schema.json`.
- 725d3e1: A clean start on a machine that already has an install: the executor `setup.fresh-start` and the check type `fresh`
  are in the SDK's executor guide and check catalogue (and the JSON schemas). The agreement of `setup.fresh-start` says
  "Go ahead", not "Install": it installs nothing, it sets the previous install aside.
- bb86c82: A guide (`alta.onboarding/0.3`) can reword a step's choices and fields: `steps.<id>.choices.<choice id>` and
  `steps.<id>.inputs.<input id>` take a `label` and a `hint` (rules `beat.step-choice`, `beat.step-input`). `journey()`
  puts them in place of the quest's words, and `<alta-step-chain>` and `<alta-journey>` take `line="plain"`: the step's
  line as a plain sentence, without the guide's name, avatar or typing.
- e45828c: A guide (`alta.onboarding/0.3`) names what a quest with `from` renders of a chart instead of its generated step ids:
  each step the game generates from a chart carries the selector it comes with (`selector`, computed with the
  install order from the chart and its bindings; refused in a file, rule `step.selector`), and `only` takes the selectors `part:<id>`, `need:<id>` (the need step, its provider's sign-ins and sites, the bind),
  `value:<id>` (with `part-main` when the main agent's name references it), `signin:<id>` and `ready`; `consent` is shown
  with any generated step. `journey()` and the core's `beatShown` match them against the steps' `selector`. `alta lint`
  (`beat.only`, `beat.step-choice`) refuses an ill-formed selector, a selector on a quest without `from` or naming what
  its `from` does not, a required value with neither `from` nor `default` left out, and, on a need step, a choice that is
  not a provider of the need's kind.
- 3838f05: A guide (`alta.onboarding/0.3`) may give a step its own `lead`, the sentence that opens the step's card, in place of
  the quest step's: an interface that is not the game says it without addressing anyone.
- 6168343: Voice notes transcribed on the machine: the executor `transcription.connect` and the check type
  `transcription { local: true }` are in the SDK's executor guide and check catalogue (and the JSON schemas).
- 7a492c1: Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In
  `~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the
  server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC
  message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts`
  is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the
  condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type
  `seen`) is described by `@altasystem/sdk/world`.
- 266000e: A mind need bound to Claude or ChatGPT now also binds it into the runtime: the new executor `runtime.bind { kind:
  "mind", provider }` (the runtime's verb `bind`) is generated after the provider's sign-in, proven by `model { mind }`.
  Breaking, before 1.0: the executors `setup.claude-signin` and `setup.openai-signin` are removed; a quest step names
  `runtime.bind { kind: "mind", provider: "claude" | "codex" }` instead.
- b995ec3: Changing a need's provider runs again what depends on it. A chart's proof may name a need in its arguments
  (`{ "type": "model", "mind": "need:mind" }`): it reads the provider the need is bound to, so after a change the proof
  fails by itself and its step is to do again (`chart.ref-unknown` for an unknown need, `chart.need-kind` for an argument
  that would refuse one of the need's providers). Every mind is bound into the runtime, the local one included
  (`runtime.bind { kind: "mind", provider: "local" }`), proven by `model { mind: "need:<id>" }`. The step of a part is
  proven by its first proof and by each proof that names a need: the new check type `all { of }`, generated by the game,
  never declared.
- fa9b0d5: Published on npm from the repository's CI, with a provenance statement: `npm install --global @altasystem/cli`, `npm install @altasystem/sdk`.
- 5ecac0f: `alta lint` reads `alta.onboarding/0.3`: `only` on a quest beat and the guide's own `title` and `hint` for a step
  (rules `onboarding.v3-field`, `beat.only`, `beat.step-title`).
- 1cc1963: A part is applied with inputs; when they change, it is no longer up to date. `part { id, inputs }`: `inputs` lists
  the needs a part is applied with (`{ "channel": "need:channel" }`, under the name of the argument that passes each),
  and the check passes only when the engine's marker kept those inputs as they are bound now (in the engine's words,
  `inbox` is `none`). The engine's marker keeps `inputs` (`--model`, `--channel`). The list is checked both ways:
  `chart.part-inputs-missing`, `chart.part-inputs-unused`, `chart.part-inputs`. alta-os 0.7.0: the parts `agents`
  and `mind` name their inputs.
- 7ab322c: The plan card says its verb, its sentence, what is kept, and its phases. A quest step (alta.game/0.3) and an
  executor's card may say the verb of the button that agrees (`cta`) and the one sentence of a brief view (`lead`); the
  step's come first (SDK rule `step.words`). A card may list what stays as it is (`kept`, shown under "Kept as it is")
  and the milestones of its run (`phases`). A run going reports `{ phase, percent }`: `runNow` gives the one state the
  quest, the panel, the chip and `<alta-run-progress>` say (the phase's title and the percent of the whole run), and
  `subSteps` lists the card's phases; the guess from log lines is only a fallback before the first phase. Breaking: the
  card's `progress` flag and the run's `progress.label` are gone.
- 82bc988: A new condition reason, `Unreadable`: an alive proof that has read `unverifiable` at every reading for 24 hours is
  `unknown` with this reason and a message that says since when, in `alta.system/1` and its JSON Schema. `REASONS`
  gains it, with its words in English and French.
  
  `<alta-system-drawer>` no longer shows a state's `message` (a technical detail, alta-system-1 §1): it shows the
  reason's words and the date. The part `why-message` and the item's `message` are removed.
- 92dea67: A quest may render a chart's install with `from` (`alta.game/0.3`, RFC 0003 §4): its steps are the chart's generated steps for the parts, sign-ins, needs, values and ready proofs it names, after its own steps, with its own words. New rules `quest.from`, `quest.from-step`, `quest.from-cover`, `quest.from-order` and the warning `env.charts`; `alta lint` checks `from` against the charts of the build's catalog and of the files checked.
- 2b107d4: Each repair kind has a class (`safe`, `person`, `money`, `data`), and `decideRepair` takes the machine's policy
  (`auto` or `ask`): under `auto` only a `safe` repair runs by itself. New rule `repair.class` on the tables in code.
- 6a24f81: A runtime manifest says where the runtime keeps its state: `home` (required, such as `~/.openclaw`) and, for a runtime
  that can keep a named second install on the same account, `profile` (`{ "home": "~/.openclaw-{profile}", "env":
  "OPENCLAW_PROFILE" }`). New rule `runtime.home`; the JSON schema has both fields. Breaking before 1.0: a manifest
  without `home` no longer passes. `alta runtime new` writes `home`, and its skeleton's `locate` answers
  `{ runtime: { home, profile? } }`.
- 17bdda0: A step of a flow says events when it is done: `emits: [{ event, data? }]` (rule `flow.emits`), a chart's event or a `custom.` one, with facts written in the flow or taken from a text or choice input. The schemas of a flow's `on` and of an event now accept a chart's event name (`chart.<chart id>.<name>`), as the validator already did.
- d49dbc2: `alta lint` checks the state of a machine, `alta.system/1` (named by its `format` field): every problem of the
  document's own check gets its rule (`system.format`, `system.key`, `system.status`, `system.id`, `system.todo-step`,
  `system.diff`), its fix and its section on the errors page. The JSON Schema `alta.system.schema.json` describes its
  fields; the standard page is `docs/standards/alta-system-1.md`, with an example in `examples/system/`.
- ceb3cf9: A chart of kind `system` describes the runtime's own main agent with `main: { "name": "$name" }` (rules
  `chart.main-kind`, `chart.main-name`); it generates the part `main`, the executor `agent.render-main { name }` (the
  bound runtime's `agent.render` of its main agent), proven by `identity`. The executor `setup.daemon-name` is removed:
  use `agent.render-main`.
- 6b762c3: An object of `alta.system/1` may carry a `summary` in English and French: an agent's, from its chart's `agents[].summary`. The JSON Schema and `checkSystem` accept it.
- 66a709c: Breaking: the tools say which product they serve. `@altasystem/sdk` exports only the protocol (charts, steps, catalogs, repositories, runtimes, flows, the machine's document): `validate`, `explain`, `chartScaffold`, `CHART_SCAFFOLD_KINDS`, the registries (`registerKind`, `registerRules`, `registerSchemas`, …) and the protocol's rules and schemas. Alta World's formats move to `@altasystem/sdk/world`, which registers its kinds, rules, schemas, descriptions and explanations on import: `scaffold`, `GENRES`, `assemblePack`, `splitPack`, `signinPack`, `WORLD_RULES`, `WORLD_SCHEMAS`, `withFragments`, … Every rule carries its space (`RuleInfo.space`: `protocol` or `world`) and `ruleUrl` points to the errors page of that space. The protocol's texts name owners, steps and install plans, not the game.
  
  In `@altasystem/cli`, the World commands move under their app: `alta new` becomes `alta world new`, `alta dev` becomes `alta world dev`, and `alta template --renderer game` becomes `alta world template`; the old forms are gone. `alta chart new --kind` takes only the protocol's kinds (agent, team, module, skill, content). `alta lint` stays one command and links each problem to the errors page of its rule's space; its `--game` option is listed by `alta world help`. In the author MCP server, `genres` becomes `world_genres`, the World `scaffold` becomes `world_scaffold`, and `scaffold` now writes a chart.

### Patch Changes

- 9c96f25: The alert channel is a need: an optional need never asks for a connection of its own (bound only to a provider already connected, or one another need of the chart goes with; else left out), and an optional need left unbound does not lower a chart's declared locality floor. A `when` on a need without `is` holds whenever the need is bound. New check `alert { provider? }` (rule `check.alert`), executor `alert.connect { provider }` (any provider id; one with no alert form makes the card `unsupported`, a new plan card field), a provider's `alert` word (`ALERT_PROVIDERS`), and the field `alert: { status, provider? }` of the `alta.system/1` document (`ready`, `none`, `unusable`; `provider` an open list) with its words (`alertWords`, `system.alert.<status>`).
- 20ba3c4: The check `automation`: `key` is the automation's key in the runtime (read from the verb `observe`), or a word of it; unverifiable when the runtime cannot tell.
- 0f9caaf: `runtime.bind { kind: "mind", provider: "claude" }` no longer opens a Terminal window on a Mac: the runtime's own
  login asks nothing, so the server runs it itself under a pseudo-terminal (Gateway stopped, then started again), with
  progress. The Terminal window stays as the fallback, and for `codex`.
- 43b55b0: alta-os 0.8.0 needs `embeddings` (`default: "ollama"`): the part `memory` is applied with `need:embeddings` and names
  it in its proof's inputs; the alive proof and repair of the embeddings model come from the provider's row
  (`need-ollama`, `need-ollama-pull`). The executor `setup.alta-apply` takes `embeddings` as `ollama`, `openai` or
  `voyage`, and no longer takes `embeddings_key` or `embeddings_provider` (a cloud key is the provider's sign-in). The
  check `part { id, inputs }` takes `embeddings` among its inputs. `chart.capabilities` accepts the capability of a
  repair a need's provider carries. The engine's answers key `embeddings` is the owner's default of the kind.
- cbf9332: Flows: the warning about agents that are not checked names the flow's chart instead of saying no chart was given.
- 84a4c8c: Flows: a human step may say who is asked (`to`, a text; rule `flow.to`), in the `alta.flow` schema and its field descriptions. A run may carry a `title` of a few words (`alta.run/0.1`).
- 8715a0d: Repairs: `decideRepair` applies a part's `"repair": "ask"` to the proof that names it (`proofPolicy`), and `stopReason` gives the reason a stop of the guard sets on the proof's object (`RepairGaveUp`, `RepairFlapping`, `RepairsPaused`).
- a019abc: The journey respects the quests' locks: a step of a quest that waits for another quest of the guide (or for a level)
  is `locked`, never current, and says what comes first (`after`, in the guide's words). An action its owner turned off
  on the server (403 `turned off`, or `caps` of GET /api/game) has its own state: `off` in the run flow and
  `<alta-plan-card>`, `block: "off"` in the sign-in, `off` on a journey step; "unavailable" now means only that this
  version cannot do it. The check `fresh` passes only with a marker: the fresh start's, or the clean-start note the install's first part writes on a machine with no previous install; unmarked, it fails over a previous install and is unverifiable on a clean machine.
- 38a622c: A fourth need kind, `embeddings` (how the memory indexes its pages for search), with three providers: `ollama` (on the machine), `openai` and `voyage` (cloud, a key signed in with the `secret` flow, sign-in tools `openai` and `voyage`). A need's optional `default` names a candidate bound with no question when the owner has no default of the kind (rule 4b of the binding). New rule `chart.need-default-provider`; `chart.need-kind` takes `embeddings`; the check `embeddings { provider }` takes `openai` and `voyage`. Schemas: a need's `default`, the kind `embeddings`.
- 607e921: A chart's install is computed as an install plan made of steps (`installPlan`, `core/charts/plan.ts`), which knows nothing of quests; the game renders it as its quests (`chartToQuests`, `planToQuests`, `core/quests/from-chart.ts`). The step ids, the order and the words are the same. `isGeneratedStepId` moves to `core/charts/plan-ids.ts` (the SDK exports it as before). The server's `POST /api/charts/template` and `POST /api/charts/rollback/plan` return the install plan as `plan` (in place of the quest fragment `fragment`), and `alta install`, `alta upgrade`, `alta rollback` and `alta uninstall` read it.
- 044a548: Repairs at install: `repairPlan` and `repairLines` say, under the machine's policy, what a chart repairs by itself and reports (`safe` under `auto`) and what is always asked, with why. The consent step shows that block in English and French; `alta template` prints it, and `--json` gives `repairPolicy` and `repairs` (`class`, `alone`, `asked`).
  
  The risk reason `risk.repair-grant` now says what runs without asking, then is reported, and what stays asked, in words (no longer "if you allow it").
- 4276895: The words the library writes around a chart address nobody, like a chart's own texts: the steps `chartToQuests` generates (need titles, sign-ins, sites, the main agent, inputs, the consent), the provider table, the risk, locality and data words, and the copy of states and reasons. "How it sends its messages", not "How it writes to you"; "Name the main agent", not "Name your main agent".
- 05a59dd: The types and validators of steps and checks (`Step`, `Choice`, `Check`, `checkProblems`, `STEP_KINDS`, the check type lists, …) now live in `core/steps/`, below the quest standard; the package exports the same names as before.
- 837b70e: The system chart is found by its kind `system`, never by its id: `ROOT_CHARTS` is replaced by `rootFolder(chart)`, which lets an Alta chart of kind `system` live in the folder `engine/` whatever its id.

## 0.3.0

Not published yet. What changed since 0.2.0:

- `locality` and `external.services` on a chart (what it needs of the network), marketplace metadata (`publisher`,
  `homepage`, `keywords`, `categories`, `icon`, `changes`) and their lint rules.
- The index of a charts repository (`alta.index/0.1`) and the repositories file (`alta.repos/0.1`): rules `index.*` and
  `repos.*`, JSON schemas, read by `alta lint`.
- Attestations (`alta.attestation/0.1`) and their rules `attest.*`; the risk level computed from a chart.

## 0.2.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
