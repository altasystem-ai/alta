# @altasystem/ui-core

## 0.12.0

### Minor Changes

- e1d09d7: Alert modes: the agents always write in their channels, and the owner's mode decides what alerts at once, what waits for the next brief and at which hours the briefs come. `alta alerts` shows the mode, changes it and gives the brief now; a runtime answers three verbs, `alerts.set`, `alerts` and `judge`.
- 5ae0e5a: Alert modes: a message no model could judge alerts and says so, instead of waiting for the brief, and `alta alerts` tells when the model does not answer. `Why` has `unjudged` in place of `unsure`.
- f537b61: `checkSignins({ ask: true })` has each account signed in asked to its provider before its sign-in is read again.
- caf0c84: `askingFlow` is gone: `flowKeyOf(row.flow, row.space)` gives the same key.
- f611ad9: A line of the install can say the room it takes on the disk (`disk`), and the setup shows it beside what is downloaded.

### Patch Changes

- 2462c28: An installed chart keeps the provider it goes with when the machine has less memory or less free disk than that provider asks for: an update no longer moves a memory indexed on the machine to an online service.
- 993b013: The setup says what the machine lacks (free disk, memory) on the list of what is installed, before the install starts, and reads the machine again on demand.

## 0.11.1

### Patch Changes

- 9c4623c: The pages of a flow of a space other than `default` start it, list its runs and open its files: they name it by its key (`<space>--<id>`). "Approve and start" approves the folder as it was shown, not as it is when the button is pressed. A file of a run written again by another round is read again, what was typed for one item is not kept for the next one, and a pick has a button that opens it (`alta-flow-pick`) in place of a file field. A run that could not be read once is read again by itself.
- 73441ee: After `alta rollback`, the version left is not installed again by the automatic updates: a newer version is, or the owner's own update. The catalog and the page of the chart say it (`update: "left"`).
- 85638b1: A run whose reads fail for a while (the server restarts, the network is away) is followed again when the server answers; only a run the server says it does not know is taken for lost.
- abb46a6: A sign-in asked for again just after its link expired starts over once the expired run has stopped, instead of being lost.
- eb41b32: The graph of a run shows a step done once per item as waiting until the list of its items is written. It read as skipped before the run reached it.
- c33bf28: The type declarations are found under `"moduleResolution": "nodenext"` too: their relative imports carry their extension.
- 71d003d: The times of an automation that runs once a day: once on the days the clock changes too, as the runtimes run it (the first of the two when the hour comes twice, the jump when the hour is skipped).

## 0.11.0

### Minor Changes

- 571e1f8: An agent to talk with gets its own place on its channel at the end of an install (step `place-<agent>`), and the setup shows what is left to do in the service first. A runtime manifest takes `places`; the check `channel` takes `agent` alone.

### Patch Changes

- 5f4d375: The hint of a step `place-<agent>` gives the one name the place has on its channel, and the recap of an install says when a Telegram group is still to be made.
- 0d590a9: The preview of a chart names an online service only while the answer that uses it is the one picked.

## 0.10.0

### Minor Changes

- 296586a: The memory of a space is in GBrain (`alta.memory/0.2`, RFC 0084, replaces `alta.memory/0.1`): its pages are read as GBrain keeps them, and `alta lint` checks the state a chart writes beside them (`memory/state.json`: the source of GBrain, how far the reading is, the sources followed, the questions).
- 2b60337: A chart that keeps a memory may name the flow that keeps a sentence the owner adds to a page (`extensions["alta.os"].memory.note`, inputs `page` and `said`); the page Memory starts it from an open page.
- ee9a68c: A page of the memory gives its other names (`names`) and the facts GBrain keeps of it (`facts`: what is said, by the owner or understood by a reader, and since when), read from the page's file (`alta.memory/0.2` §2).
- 055476a: A chart that keeps a memory may name the flow that settles a fact read in a source (`extensions["alta.os"].memory.settle`, inputs `page`, `row`, `decision` and `said`); the page Memory shows what waits on a page apart, and keeps, drops or corrects a line.

## 0.9.0

### Minor Changes

- b64e528: The memory a chart keeps for its owner (`alta.memory/0.1`, RFC 0083): one document its flows write, checked by `alta lint`, and `extensions["alta.os"].memory`, the flows its page starts. `memorySource` reads it, `recordVoice` records the microphone for a plan card, and the client sends that recording with `attach`.

### Patch Changes

- 1981946: A plan card's words to read aloud (`card.read`) may be given in both languages: the page says them in its own.
- eca25aa: A step of a run says when a try cut short by its account's limit began (`FlowStepRun.cutAt`): what it wrote since is kept.

## 0.8.0

### Minor Changes

- ffe2504: An answer, a plan or a choice never goes back to an older one. The client's `changeSave(changes)` replaces `storeSave`: it sends only what changed (`POST /api/save/changes`), so two windows no longer erase each other's answers. A plan made for an older answer is stale, and an undo whose end is not known says so. In the setup, Back gives the earlier answers back, and an answer reopened by Change keeps the focus.
- d3038c3: The check `automations { state }` and the repair `automations.follow`: Alta's own automations that nobody changed take the text of a new version by themselves; an agent that needs one more command waits for the owner's agreement (reason `UpdateAsks`).
- b7c1156: `<alta-flow-header>` and `<alta-run-header>` say that a flow or a run is not on this machine (a 404) instead of a server that did not answer, with nothing to try again. The rows of `<alta-flow-list>` waiting for an answer are read whole, on several lines when they need them. `titledSpaces()`: the spaces of the machine's document, the machine's own titled in the page's language until the owner renames it.
- 6df9963: Two repairs a system chart may declare: `runtime.settings` puts back the last settings the runtime could read, `disk.clean` frees disk space; and the check `disk { minFreeGb }`.
- eea3f61: A choice that settles what stopped an install step runs that step again (`Target` takes `settle`), so the part it installs is known to be in place.
- eede61d: An Agent Chart is shorter: `alta.chart/0.2` says who the agent is, when it works, what it needs and what to ask; the steps, their order, their undo and the usual proofs and repairs are worked out. What only Alta OS does goes in `extensions`. `alta.chart/0.1` is no longer read.
- 1bc3e0f: `KnowledgeTitles`: the profile, a page of documents and a document of a space carry the titles of what they name by id (kinds, charts, agents, blocks), and `kindTitle()` replaces `kindWord()`. The rows of `<alta-chart-detail>` keep a space around a long label; a sign-in of `<alta-connection-list>` shows its whole name, and its legend has more room.

### Patch Changes

- a6578c3: The event `agent.capped` may name the item of the step it held back (`item`), and the demo's ask is plain text, as every ask is shown.

## 0.7.0

### Minor Changes

- 37040a0: A chart is added when the add is confirmed: the questions keep their answers, and leaving before the end leaves nothing installed (`<alta-setup adding>`, `chartConsent(id, { adding })`, `chart { id, adding }`).
- 2120dd2: An agent is made by talking (RFC 0062, `alta.agent-draft/0.1`): the client's `agentsSource`. Runtime adapters may answer `skill.find` and `skill.read` (alta-runtime §3.10).
- 37040a0: `<alta-setup>`: the answers are read again before the install, each one changed on the spot. A key the service refuses is said as a refused key and typed again. `channelSteps` plugs in the page's own steps to connect a channel. A key typed is sent at the agreement, never dropped. What a run waits for is named, and trying again keeps the way agreed to (a Terminal window). A plan card may say which optional arguments this machine needs typed (`fill`): the others are not asked. On a step alone on its screen, one press installs the missing program and goes on.
- a11bdc2: Briefs: what a brief holds is declared in sections and settled with the owner in a conversation (which sections, in which order, their own title, language, length and words), in place of one switch per section. The page is laid out by Alta like a newspaper, with pages to write on by hand: scores out of 10, yes or no questions, a ruled journal.
- 6342753: - `<alta-plan-card>` shows what a person does in the service first (`todo` of the plan card, RFC 0052), one step at a time, and sees each one done by itself.
  - An action whose turn has not come names the one it waits for and starts by itself; "Try again" starts the action again.
  - `channel.topics` makes a Telegram group with one topic per agent.
  - A channel has no direction any more: `connects.directions` is for a source only (`read`, `send`). `spaces[].channels`, `SpacesSource.channel` and `alta space channel` are removed.
- 28f7178: A channel whose bot answers while nobody is paired on it yet says so: the row of the machine's document carries `waits: "pairing"`, and the list of connections reads "Bot connected, phone to pair" with "Resume", in place of "Not connected".
- 5bd94fd: A chart whose own account is not connected (Google, WhatsApp, the reMarkable) is no longer said to work: the machine's document reads each sign-in the chart declares, says it is missing, and gives the step that connects it.
- f42333e: `client.checkSecrets(target, secretsFrom)` asks the service whether a typed token is good before the agreement: nothing changes, and the secret field stays filled for `agree`.
  An accepted Slack bot token also lists the persons of its workspace (`people`), for the page to ask who talks with the agents.
  
  `channel.connect` takes `owner` for Slack (the person who talks with the agents, no pairing code), and `channel.rooms` makes a private channel per agent in Slack too.
- 06c0ac8: Discord connects in three steps: create the application, paste its token, add the bot to a server. The run turns on Message Content and lets the application's owner in, with no pairing code; the new executor `channel.rooms` makes one private channel per agent, an agent added later included. A plan card may carry `waits`, `choices`, `pairs`, `on` and `notice`: what a person still does elsewhere, asked again until it is done.
- 004b29c: An install line of a guide may download before its turn (`ahead`, RFC 0072), beside the line being installed: each line shows its own progress. A module may declare a `download` script, run by the new executor `module.download`.
- 366dff7: The install follows the agent chosen in the setup: with Hermes, Alta OS installs it, gives it the memory and its rules, watches it and starts it again. Hermes stays announced (Soon) on the first screen until that install was played on a Mac. A guide may grey a choice an earlier answer rules out (`off` of an ask, RFC 0065). A need is only bound to a provider the machine's runtime `provides`. The system chart may repair a runtime with `runtime.recover`.
- 37040a0: A value and a field of the kind `time`: an hour picked, never typed (RFC 0059). A text value proposes names of the machine (`ideas`), a preview has a file per language (RFC 0060), and values are asked on one screen (`groups`, RFC 0055). `alta chart` starts an automation with an hour of the kind `time`. The page of a chart shows its settings under their groups, the advanced ones apart, and leaves out those another answer makes useless.
- fb140fb: A session says why its last turn failed (`failed: { error, until? }` of a session read and followed, in place of `error`), and until when when the account the agent thinks with is at its limit.
- 5feecab: The minutes left of an install start from the network's speed already seen when the page is opened again and when the app opens: `installClock(seen)` takes it, `clock.seen()` gives it, `networkText()` and `networkSeen()` write and read it in the save (`answers.network.<chart>`).
- bb3dcc9: The install says how far each line is, the download of the agent's own AI included: it stands on the line that waits for it, and no line announces it again for later. An install line of a guide takes `models` (the local AI model by the machine's memory) and `there` (its words when nothing is left to download), RFC 0067; `onMachine(rows, memory, holds)` applies them.
- 8aafc6e: A choice value of a chart may ask a need in the chart's own words (`needs.<id>.from: "$<value>"`, RFC 0064, rule `chart.need-from`). ElevenLabs is a provider of `speech`.
- deafd0a: A chart is personalised in a conversation once it is installed: `personalize { about, agent? }` (RFC 0056, rule `chart.personalize`), and the client's `chartPreferences`, `chartPreferencesSave` and `chartPersonalize`. A chart declares what it makes in blocks the engine lays out: `output`, and an automation's `edition` (RFC 0057, rule `chart.output`).
- 38180a0: What the owner wants from a personalised chart keeps what it was before its last change, whoever made it: `chartPreferencesBack` brings it back, and `ChartPreferences.before` says there is something to bring back. On the command line, `alta-output back <chart>`.
- 0c2a25e: The need kind `rerank` says who ranks what the memory's search finds (`memory-order`, `voyage-rerank`), with its check; an ask of a guide can be drawn as a `switch`, and `<alta-setup>` offers to continue without an optional key.
- 274ea1b: `turnWait()`: what a page says of a session's turn that runs, from its items: when the owner's words went, whether anything of the agent came since, and whether it is the session's first turn.
- caac970: An install line may be in the background (`background`, RFC 0051): nothing waits for it. `<alta-setup>` stays on the install until every other line is done, then says how far the background is (`rest`, the event `alta-setup-rest`), so a page opens the app and lets it go on behind. `readyOf()` reads it. An install agreed to is kept in the server's save and goes on by itself when the app is opened again. This replaces `screens.ready`. `saves` names what a machine may have already, left out of the time and of the size.
- 481e164: An install that a person settles says what can be chosen: a need of a run may carry `settle` (a need of the chart answered otherwise, or the same run with more arguments), which `stopReason` gives and the setup shows as buttons. A machine too slow for its own AI is said this way, with how long a first answer takes.
- 73d2bf5: A step is proven by the checks of its own quest: `client.game(fresh, install, quests)` names the quests a page plays (`GET /api/game?quest=`), whose checks alone are waited for.
- 8a7119a: A new version of a chart that asks for more than the one installed says so (`update: "asks"`), and is updated from the chart's page: `<alta-chart-detail>` shows the version available with its Update button (`alta-chart-update`); `chartUpdatePlan` and `chartUpdate` read what it asks for and agree to it.
- 60d69b3: `channel.topics` accepts `whatsapp`: a community with one group per agent, made on the linked number, `agents` naming those that get one. A new action, `channel.read`, gives the main agent access to the owner's own WhatsApp messages, kept on their machine, or takes it back and deletes the copies. An item of a plan card may have an `id`, for a page that lets the owner choose among them.
- c120182: WhatsApp is linked closed: the contacts and the groups get no answer and no pairing code, and only the number's chat with itself reaches the main agent. The run of `channel.connect` says its parts for WhatsApp, and `runtime.bind` accepts `whatsapp` as the default channel: automatic messages go to the linked number's chat with itself.

### Patch Changes

- 2780b2f: The pane beside the drawer that adds a chart names the chart: "What Google tools adds", or "Briefs: preview" when it has pictures.
- 9422c7a: Making an agent by talking opens on a machine with a large catalog: the agent is told the agents and skills closest to the owner's words, not all of them. A draft whose agent did not answer says why (`why`).
- 37040a0: Adding a chart: the sign-ins another answer to a question brings (a channel picked for an audio) are announced and asked.
- 37040a0: `connector.connect` takes `services: "send"` (sending mail from the Google account, asked apart from reading it), and the `account` check the scope `gmail_send`. A chart required for one answer brings the charts it requires itself with that answer only.
- c0d9ebe: A chart just installed is no longer shown as failed for a few minutes: the proof of its install step reads the runtime's skills again, instead of the list kept from before the install.
- b22b7d8: A tool that comes with other charts (Google tools, Library tools) is no longer offered for installation on its own, where it installed nothing and was said added: the page and `alta install` say that it comes with the charts that use it.
- e3c02b2: A plan card carries the fields its action needs typed (`asks`), for a page that plays the action with no step.
- 52af88d: A chart removed no longer leaves the files of its version in the copy of Alta OS the Mac app runs: the version Alta OS carries is put back, and the next app update writes it again.
- 0af8c7b: `POST /api/charts/update` answers `driving: true`: the server runs the steps of an update from the agreement on, and takes it up again after a restart, so a page closed right after the click leaves nothing halfway.

## 0.6.0

### Minor Changes

- 22170fe: An account already connected on the machine is shown before a chart uses it, then kept or changed: in the drawer that adds a chart and in its list of steps, for every kind of account (a tool, Google, a chat channel, a site). `heldAccount()` names it; `trySignin()` now takes the sign-in's proof in place of a tool's id; a sign-in an answer brings comes right after its question.
- c8b1529: Sign-ins of a machine (RFC 0038): the check `browser { site }` and the executor `browser.signin { site, space? }` sign the owner in to a site in the agent's own browser and read until when its session is kept; `alta.system/1` connections list their `signins` (state `ok`, `expiring`, `expired`, `missing` or `unknown`, dates, the step that renews them); a space's site keeps `expires`. `<alta-connection-list>` shows each sign-in with a Renew button, and `SystemSource.checkSignins()` asks the server to read them again.
- 47666a8: Accounts list only what asks a sign-in: a local model, database, browser or service is a part of the machine (connection kind `machine`). A sign-in's `renew` is its own action (`{ use, args }`), played alone from the page: Connect on an available account, Renew on a sign-in, with no chart involved.
- bc3cdab: A new format, `alta.dashboard/0.1`: the manifest of a dashboard an agent writes beside its page
  (`dashboards/<name>.html` and `<name>.json`). `alta lint` checks it (`dashboard.schema`, `dashboard.field`), and the
  client lists the dashboards of a space (`dashboardsSource`).
- ec724f1: A guide says from which step the agent answers (`screens.ready`, RFC 0051): `<alta-setup>` then tells how far the rest of the install is (`rest`, the event `alta-setup-rest`), so a page opens the agent at once and lets the install go on behind. An install agreed to goes on by itself when the screen is opened again within a day. `readyOf()` reads it. An executor that writes nothing may hold no target (`lock: "none"`): `app.open` starts during an install.
- 4faa741: The automations of a workspace: what its agents do on their own and when. `automationsSource()` reads the routes `/api/automations` (the list, the times of a week, one automation with its runs) and makes, changes, runs, pauses and removes one, in a workspace or in one of its projects; `automationsDemo()` plays the same in memory. `shapeOf()` and `whenOfShape()` say a schedule as a form asks it, `weekOf()` and `weekCells()` lay a week out in the machine's time zone.
- e494f2d: `<alta-connection-list>` takes `pages`, the ids of the connections that have a page of their own: their row's button opens it ("Connect" until the connection is in place, "Manage" after; event `{ id, do: "page" }`). A channel chosen whose sign-in was never done reads `missing` with `SigninMissing` in the document, never "was working".
- 1066126: An account already connected is tested before a chart uses it, for every tool that can be asked: ChatGPT, Antigravity, GitHub, the OpenAI, Voyage and Gemini keys and the chat channels, as Claude, reMarkable and Google were. A chart can declare the same test: the checks `signin` and `channel` take `live: true`.
  
  A chart added again after it was removed asks about its accounts too: only an account confirmed for the install in progress is not asked twice.
- d08c1cd: `<alta-connection-list>`: a row says who uses a connection in one name or a count (`connection.usedByCount`), a button that unfolds who set it up and the list (parts `more`, `user`); the server's sentence stays on one line. `connection.usedBy` is gone.
- 7f4edce: What an agent learns on its own is kept: a skill it writes or changes in the runtime becomes a revision in the machine's store, with the agent that learned it, and says the event `skill.learned`. `skillsSource()` reads the skills as a workspace sees them. A skill's name may be 63 characters.
- 4cb0aaa: The setup says how far the line going is and the minutes left at the pace measured (`<alta-setup>.rest`: `doing`, `percent`, `minutes`; `runMinutesLeft` in ui-core), so a large download on a slow network no longer looks stopped.
  
  The install of Alta OS has an eighth part, `upkeep`, played last: the model the memory sorts its notes with (5.2 GB) and its maintenance service. `setup.alta-apply` and the check `part` take it; its apply goes on as a job, so other actions stay possible.
- bc3cdab: A project carries a context (`projects[].context` of `alta.spaces/0.1`: instructions, context files of its folder,
  its agents), given to the agent with the first turn of a session started in the project (`session.prompt`'s `context`).
  The spaces client reads and writes it (`projectContext`, `setProjectContext`, `projectFolder`).
- 1310ae6: A todo's action carries the connection it is about: `alta-connection-action` and `alta-system-action` give `connection`, `InstanceTodo` and `SystemAction` have it. `<alta-setup>`'s details keep what a step's last run printed once it stops, and say why it stopped (`setup.details.silent` when nothing was printed): a failed step never shows an empty log. `runPrinted` gives what a run printed: its command, its last lines, why it failed.
- 63bf488: Alta listens to the runtime: the check `runtime` takes the state `linked`, and the repair kind `runtime.link` (executor of the same name) puts Alta's own plugin in it. A turn that fails, an automation that ends, a command that waits for an approval and a message between two agents become events of the machine (`agent.turn.failed`, `automation.done`, `automation.failed`, `approval.asked`, `approval.closed`, `agent.messaged`), and the daily cap of messages holds inside the runtime too.
- bc3cdab: The sessions of a space: `sessionsSource` calls the routes of `/api/sessions` (the list, a session started, one session, send, answer, mode, stop, the changes) and follows a session's live stream, opened again when it is lost; `sessionReduce` applies the stream's events to a session read, `sessionGroups` and `recentSessions` arrange the list; `sessionsDemo` (testing) plays the example space's sessions with no server.
- bc3cdab: Sessions: `parsePatch` reads the unified diff of a file into hunks and numbered lines, `writtenPaths` lists the files a session wrote, `tilesWith`, `tilesWithout`, `tilesOf` and `openTiles` hold the sessions shown side by side (four at most), `sessionTail` gives the end of a session for a tile, and `homeSessions` gathers the sessions that wait, those that run and the newest others. `sessionsDemo` (testing) answers the changes of its sessions on a branch, with the patch of each file.
- 98b86db: Sessions: the client can rename a session (`rename`) and close it (`close`).
- fba7142: An install that stops on something only a person can settle says what it is (`stopReason`), and no longer tries again by itself. Claude signed in with its account refused (a payment past due, a usage limit, an access closed) is named as such, with the page where it is settled, instead of asking for a terminal, and another account can be connected from there. An account already signed in to on the machine (Claude, ChatGPT) is no longer used silently: the setup shows it, checks that Claude answers, then asks to keep it or to connect another (`trySignin`, `POST /api/system/signins/try`).
- 5b69096: A chart that sends to a tablet brings that tablet's source with it: Briefs installs the reMarkable's or the iPad's connector, whichever is picked, so System › Sources lists it as connected and used by Briefs, and a new machine has what the delivery needs. A chart asks for this with a `when` on an entry of `requires.charts`.
- a6b22f9: `installClock` in ui-core: the minutes left of `<alta-setup>` count the downloads still to come at the network's speed seen so far, and move slowly instead of jumping.
- 3e465a1: A todo of a chart installed in a space opens its step in that space: `SystemAction` carries `space`, and `alta-system-drawer` sends it in `alta-system-action`.
- c3650b5: `<alta-run-progress>` draws a QR code a run gives to scan with a phone (`live.qr`, phase `qr`, a PNG data URL only),
  replaced each time it is renewed. Linking WhatsApp shows its QR code in the page instead of a Terminal window.

### Patch Changes

- ae7c695: A list of steps reads an account already signed in once its missing program is installed, and shows it, instead of asking to sign in again. An account that could not be read is read again before a sign-in opens.
- d0dc663: A run whose Terminal window closed before the end, with nothing proven, says so ("The Terminal window closed before the end: nothing changed.") instead of "Done. Checking it worked…".
- e633b0f: Adding a chart: `<alta-chart-preview>` without previews is titled "What it adds", lists the chart's agents first and starts at the top of its pane; `<alta-setup>` says "Nothing will be asked" when the install asks nothing, instead of "What will be asked" over "The rest installs by itself".
- ed2df0d: A channel is one connection in `<alta-connection-list>`: one state, one button. The steps that connect it have no line of their own; only a sign-in whose session ends keeps one. A setup that ended stays ended when a channel is picked after it.
- b92c9b2: The page of a chart offers "Uninstall" ("Désinstaller"): a chart is installed on the machine or in a workspace, never in an agent. `<alta-chart-detail>` no longer takes an `agent` attribute, and `charts.detail.removePlain` is gone.
- 774c4d8: The Added tab of the charts catalog lists every chart installed on the machine, listed by the store or not (the system chart, the modules it brought), each with its state. Connectors stay with the machine's connections.
- e07cef9: A setting of a chart already added changes without asking again for the accounts it already uses (`accountsKept`, `kept` of `<alta-journey>`).
- 08c343a: Adding a chart no longer agrees to one that another answer brings, when that chart's files are already on the machine.
- 36fd0d9: The panel on demand opens while a step's plan is being read (`runNeed`, `signinNeed`: `planning` is `agree`): the card says the plan is read, where the agreement follows. A plan that takes seconds no longer leaves a page with nothing on it.
- 6ebaaa7: A removal refused because other charts use it names them: `AltaError.usedBy`.
- a0046f6: The request that asks an agreed install to go on (`/api/charts/drive`) is sent with `keepalive`, and `<alta-setup>` asks the server to carry an agreed install on when the window closes or reloads (`pagehide`), as when the element is taken away.
- 5165419: A sign-in whose tool is not installed can change its kind again (the run store plans again from `missing`), and `<alta-signin>` takes a `prove` for a sign-in that has no step of a quest to prove.
- 04d4232: A sign-in that changes its kind sends `hosts` only for a kind that shows a link (the page's hosts that kind's link may point at, else its own); a run store value given as undefined takes the argument away.
- 32f209f: A sign-in left open by a setup page that was closed or loaded again no longer refuses the install that follows. The page stops it as it leaves, and the setup stops one that is still going. A refused agreement names the run going (`AltaError.run`, `RunS.holder`).

## 0.5.0

### Minor Changes

- d8b47a0: `activitySource` and `activityDemo`: the activity of a space and the cap of messages to its agents (GET /api/activity, GET and POST /api/activity/cap), with `agentTitle`, `dayShift`, `capShare` and `eventTitle`.
- bc87e68: A bundle chart (`"kind": "bundle"`, RFC 0037) installs a whole service in one go: its members, published charts listed in `requires.charts`, each as its own instance after one consent. New rules `chart.bundle` and `chart.bundle-roles`; `alta.system/1` lists a bundle's `members`; the store card says "Pack · N charts in one install".
- bd7d92d: A space's search by meaning (alta-knowledge-0.1 §4): the executor `knowledge.meaning { space, state, provider? }`, the machine's document's `knowledge.meaning { provider, since?, pending }` with its JSON Schema, and a document row's `found: "meaning"` (`DocumentRow`).
- 8db91dd: The documents of a space are read page by page, past 20: `GET /api/spaces/<space>/documents` and the tool `knowledge_search` take `from` and answer `total` and `next` (alta-knowledge-0.1 §4). `SpacesSource.documentPage` gives one page with the filters' choices; `alta knowledge search --from <n>` shows the next 20.
- a63c91c: `<alta-connection-list>`: the connections of a machine of one kind (its channels, sources or accounts, alta.system/1
  `connections`), connected then available, each with what it is used for, its state, who set it up, who uses it and its
  one action (`alta-connection-action`). ui-core reads them with `connectionGroups`, `connectionRow`, `connectionById`
  and `loadConnections`, and has their words (`connection.*`) in English and French.
- 84a711d: The machine's default provider of each kind of account: `defaults` in `alta.system/1` (§3d, rule `system.defaults`), the routes `POST /api/system/binding/plan` and `POST /api/system/binding` (one agreement changes every agent that follows the default) and `alta system bind <kind> <provider>`. `accountsView`, `SystemSource.bindingPlan`/`bind` in ui-core. A catalog row says when a newer version waits (`update`); `<alta-chart-catalog>` has three tabs (Discover, Added, Updates) and a "Uses" line on each card (`useChips`); `<alta-setup>` says what a chart uses before its agreement (`uses`, `setupUses`). Removing a connector other charts use is refused (`409 InUse`).

## 0.4.0

### Minor Changes

- 0139745: A chart's own skill reaches an agent: in a chart with agents, a skill that no agent lists in its `skills` and no part
  `workflow.install` installs is refused (new rule `chart.skill-unlisted`). The check `skill` takes an optional `agent`,
  and the step of `agent.create` is proven only when the agent has each skill its entry lists. A todo of `alta.system/1`
  names the objects it is about (`objects`); `InstanceRow.todos` carries them for a page. `alta status --todo` says what
  each todo is about, and `alta status --space <id>` lists that space's releases.
- 55e79d3: A chart's page has an automatic-updates switch (`alta-chart-updates`, `chartUpdates`): off pins the release at its
  version. "Lately" says when an update was made by itself (`DetailLately.auto`).
- 629477f: The Charts view: `<alta-chart-catalog>` (the charts added on this machine, the one put forward, the catalog by category, greyed with the reason when this machine cannot take one, announced charts dashed), `<alta-chart-preview>` (what a chart makes, beside the questions that add it, following the answers; else what it takes of the machine) and `<alta-chart-detail>` (the page of a chart added). `catalogView`, `chartGuideOf` (the guide that adds a chart as screens) and `chartDetailOf` in ui-core. `<alta-setup>` takes the page's own view on the left (`data-slot="made"`). New line icons: sun, paper, wave, mail, people, tablet, drive, loop, search, key.
- 7ea63ce: A chart's page changes its values, not only its needs: `valueEditOf` and `valuesWith` (ui-core), the client's `chartInstall`, and `alta-chart-change` with `{ chart, value }` (ui). A new revision with the same version is listed as a settings change.
- 8e6d756: The decisions as a page opens and answers them: `decisionsSource` (a run, a file of it, what a pick offers, the answer of a step, "Later", the budget of messages, the standing agreements: offer, give, revoke, pause, resume), `decisionsDemo` in `testing`, and helpers that arrange the queue without counting it (`queueView`, `bySpace`, `targetOf`), list the files an instance reads (`readFilesOf`) and check a pick (`pickAnswerProblem`) and an agreement's limits (`limitProblems`) with the core's rules. The flows API says what a pick offers: `GET /api/flows/runs/<run>/pick?key=` (alta-flow-0.1 §12).
- f21db1c: Decisions (RFC 0022): `alta lint` reads the owner's queue of decisions (`alta.decisions/0.1`) and standing agreements
  (`alta.agreements/0.1`), with their JSON Schemas; a flow's human step may ask `pick` (`items`, `pick`) and a review may
  be marked `agreeable` (rules `flow.pick`, `flow.agreeable`); the warning `chart.owner-channel`; the events
  `decision.opened` and `decision.closed`, and the fact `picked` of `person.answered`. The flows API's `AskingRow` may
  carry `count`, and its `ask` may be `pick`.
- 7eeeefa: A flow's step may run once per item of a list an earlier step writes: `each` names what that step writes, and its
  folder holds `items.json`. The run keeps the items in `lists`; `itemLabel` takes them to show an item by its title,
  and `eachWords` gives the words of what a step runs for.
- 05fbbef: An install goes on when its page goes away: `AltaClient.chartDrive(id)` asks the server to run the steps left of an
  install the owner agreed to (`POST /api/charts/drive`), and `<alta-setup>` calls it when it leaves its install phase
  before the end.
- 323679c: A chart may give the page of its instance tabs of its own: the extension `alta.os` (`extensions["alta.os"].views`,
  alta-os-extension-0.1), each view a list of sections of a closed list of kinds (`documents`, `flows`, `decisions`,
  `values`) that name ids the chart declares. The SDK registers its validator (rules `os.extension`, `os.view`,
  `os.text`, `os.section`, `os.kind`, `os.flow`, `os.value`) and its schema `alta.os-extension`; `GET /api/charts` gives
  each row its checked `views`; the UI library reads them (`instanceTabs`, `viewOf`, `sectionDocuments`, `sectionFlows`,
  `sectionDecisions`, `sectionValues`).
- 0744e82: The connections of a machine (RFC 0031): a module chart may say it is a connector (`connects { kind, directions? }`, rule `chart.connects`), and a catalog row says `listed`, `connects` and what the chart uses (`uses`); a space keeps what it uses each channel for and its layout (`channels`, rule `spaces.channels`, route `POST /api/spaces/<space>/channels/<provider>` and `alta space channel`); the machine's document lists its channels, sources and accounts (`connections`, `todo[].connection`, rule `system.connection`) and how far its first setup is (`setup`, rule `system.setup`). The demo machine's document has them.
- d65637b: The machine's main agent can lead the space `default` (RFC 0032). A system chart's `main.roles: { "default": "<role>" }`
  gives it that role (rule `chart.main-role`); a chart of space scope's `space.main` names a role of its own whose agent
  is the main agent where the main agent holds it. The machine's document says `spaces[].roles.<role>.through` and
  `spaces[].idle` (schema and descriptions). `spacesView` gives each space its `mainLead` and `idle`, and each instance
  `through`; a row of the catalog of a space says `onMain`. `alta status` names the main agent as the lead and whether
  its directing is on.
- dfb0d3c: A whole setup as a few screens: `<alta-setup>` plays the `screens` of a guide (`alta.onboarding/0.3`, RFC 0018), the questions first, then one list of what is installed, then the install and the end, beside a card of what is being made. A choice has an `icon` and can be announced (`soon`); a value reads several sources (`from`), another value included; a provider the machine is too small for stays in the question, greyed with what is missing.
  
  A sign-in or a key an answer brings is asked right after its question; a done choice of a chart says the answer it has, so a setup opened again keeps it; a pasted code is sent with "Validate".
  
  A value that can be made from another one is asked after it, so it has its answer by then.
- dfb0d3c: An interface names the charts it ships itself (`shipped`, in code): `journey()` and `<alta-journey>` leave out their consent step, and their release is written right before the first step the person starts.
- 8e6d756: A chart is added to a space from the page: the catalog of a space (`spaceCatalogSource`, `addRows`: the role each chart brings, why it cannot be added yet), the setup's client for one space (`spaceClient`, the space named in every request about an instance, a channel group sent once its need is bound), and `chartGuideOf` takes the space of each chart. The machine's document lists a space's channel groups (`spaces[].talk`, alta-system-1 §3a), in its JSON Schema too.
- f21db1c: A machine holds spaces (`alta.spaces/0.1`, checked by `alta lint`), and a chart says whether it is installed in each space or once per machine, the role of its agents in their space, and the connections of the space it uses (`space`; `mcp.<server>.share`; render marks `space` and `space_title`; rules `chart.space`, `chart.space-cross`, `chart.name-dash`, `spaces.format`, `spaces.id`, `system.space`). Breaking before 1.0: the machine's document lists its `spaces`, each release and todo says its `space`, and an object id carries it (`<target>/<space or machine>/<chart>/<kind>/<local id>`); an event may say its `space`. RFC 0020.
- 8e6d756: `knowledgeSource` sends the owner's gestures on what a space knows through the routes of alta-knowledge-0.1 §9: a block confirmed, declined or written with the revision the page showed (a lost race is the server's 409 in its own words), a note or a file added, a document confirmed, taken back, marked out of date or removed, and reads the agent steps held for a block (`heldRows` of GET /api/flows). `knowledgeDemo` (testing) refuses every gesture.

### Patch Changes

- 31c917a: A value the chart does not require is answered with its default during the install, even when it has choices: an
  on/off option is changed later on the chart's page.
- 0139745: The queue of decisions is read only as `alta.decisions/0.1` writes it: `spacesSource().decisions()` checks the answer with core's own check and refuses any other as `bad-queue` with its first problems, so a page shows a notice instead of reading a field that is not there. The server never serves a queue file that fails the standard (a file an earlier version wrote without `waiting`): it builds the queue again and serves that build, or answers 503 `QueueInvalid`.
- b721e2b: What nothing has checked yet says "Not checked yet" and why, instead of "Not read".
  
  A step whose plan needs the release of a chart the interface ships (an MCP server) writes that release first.
- 2190db5: An optional need none of whose providers is connected is asked unticked ("Not used" first); ticked, its provider's
  connection comes with it. Every optional need can be left unticked.
- 5a64331: The guide that adds a chart shows the sign-in of each provider a need's question offers, once that provider is picked.
  `<alta-journey change="<step id>">` reopens that step once it is done (a page opened to change it).
- 610e3e8: A step of a chart's removal is proven by its own run: the check `chart { id, undone }` passes once the release being
  removed notes the step, so a removal played from a page goes on to its end. The demo of the flows holds the two runs
  its queue of decisions points to, with what each pick offers.

## 0.3.1

### Patch Changes

- 1c3e996: The note beside the action of the system drawer says what the button opens: the plan, which lists every change.

## 0.3.0

No changes in this release.

## 0.2.0

### Minor Changes

- 031fdaf: Breaking: the server's HTTP headers are named after Alta, not after the game. The token header `X-World-Token` is now `X-Alta-Token` (`alta` and `createAltaClient` send it), the signed header of hosted mode `X-World-Auth` is now `X-Alta-Auth` (same value, same signed string), and the page keeps its token in `sessionStorage["alta.token"]` instead of `"world.token"`. The old names are no longer read.
- a93b34a: A need's provider changes after the release is Ready by a new revision, by plan then agreement: `AltaClient.chartChangePlan`
  (POST /api/charts/change/plan, read only) and `chartChange` (POST /api/charts/change). `<alta-step-chain>` keeps the
  **Change** button of a need step after Ready; another provider picked there shows the plan of the new revision under
  the choice (the new binding, the steps that run again, what leaves the machine), then "Agree to this revision" or
  "Keep". A release history record keeps its revision's `bindings`, and `alta status --history` shows the reason
  `change`.
- f3e2408: A step a chart generates for a quest with `from` sends its answer to the chart's release: `AltaClient.chartConsent`
  and `chartAnswer` (POST /api/charts/consent, /api/charts/answer); `releaseOf`, `releaseAnswerOf` and `changeable`
  read it from the served step's id, `selector` and `chart` check. `<alta-step-chain>` shows a chart's consent (what it
  asks for, then an explicit yes), posts a need's provider or a value, says a refusal under the step, and, once done,
  draws a **Change** button on a need with more than one provider or a value (`alta-step-change`, `change(id)`).
  `<alta-journey>` has the same button on a done row and plays that step's beat to change it. `alta world dev` stages the
  engine's chart, so the quests rendered from it are there in its demo.
- 725c587: Breaking: `alta.chart/0.1` no longer carries the game (RFC 0007). The kinds `quest-pack`, `universe` and `cosmetic`, the fields `spawn`, `branch`, `universe` and `scene`, the folders `quests/` and `universe/`, the category `game` and `requires.skills` are gone, with the rules `chart.spawn`, `chart.quest-uid` and `chart.quest-override`. A chart carries an app's data in `extensions: { "<app id>": { … } }` (files under `extensions/<app id>/`): the protocol checks only the envelope (rule `chart.extension`), an app registers a validator for what is inside (`registerExtension`), and an extension no app here reads is left out with the warning `chart.extension-unknown`, never failing an install. Extensions never change a chart's risk or locality. New kind `content` (data only, at least one extension; `alta chart new --kind content`, and `--kind quest-pack|universe` now writes a content chart). Alta World's data moves to `extensions["alta.world"]` (`spawn`, `quests`, `universe`, `scene`, `requires.skills`, and `words`, the game's words for the steps of the install plan), checked by the rules `world.*`. Its JSON Schema is a schema of its own, `alta.world-extension.schema.json` (`SCHEMAS["alta.world-extension"]`, `alta schemas`): the schema of `alta.chart` checks the envelope of `extensions` and names no app. `ENTITY_KINDS` and `AGENT_ROLES` are exported from `core/platform/entities`. In `@altasystem/ui-core`, the strings `system.chartKind.quest-pack|universe|cosmetic` become `system.chartKind.content` ("Content pack" / « Pack de contenu »).
- f793a59: A guide plays the install of any chart of the catalog: `client.game(fresh, install)` asks GET /api/game?install=<chart>, the journey store asks for the charts its beats play (`guideInstalls`).
- 7a4ed86: `journey()` lists the needs a guide does not show (`binds`): its store sends each one's recommended answer once the beat's quest is open (alta-onboarding 0.3).
- 3606d7f: The register `impersonal` replaces `formal`: the library's words address nobody (no "you", "tu" or "vous", no "I";
  French instructions in the infinitive), for an interface that is not the game, as the server's own words do. "tu"
  stays the default, for the game. `REGISTERS` is `["informal", "impersonal"]`; `frFormal` and `frFormalNeutral` become
  `enImpersonal`, `frImpersonal` and `frImpersonalNeutral`.
- bb86c82: A guide (`alta.onboarding/0.3`) can reword a step's choices and fields: `steps.<id>.choices.<choice id>` and
  `steps.<id>.inputs.<input id>` take a `label` and a `hint` (rules `beat.step-choice`, `beat.step-input`). `journey()`
  puts them in place of the quest's words, and `<alta-step-chain>` and `<alta-journey>` take `line="plain"`: the step's
  line as a plain sentence, without the guide's name, avatar or typing.
- a019abc: The journey respects the quests' locks: a step of a quest that waits for another quest of the guide (or for a level)
  is `locked`, never current, and says what comes first (`after`, in the guide's words). An action its owner turned off
  on the server (403 `turned off`, or `caps` of GET /api/game) has its own state: `off` in the run flow and
  `<alta-plan-card>`, `block: "off"` in the sign-in, `off` on a journey step; "unavailable" now means only that this
  version cannot do it. The check `fresh` passes only with a marker: the fresh start's, or the clean-start note the install's first part writes on a machine with no previous install; unmarked, it fails over a previous install and is unverifiable on a clean machine.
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
- 5ecac0f: The journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in `@altasystem/ui-core`,
  and the element `<alta-journey>` in `@altasystem/ui`, for an interface that plays a guide's steps without the game.
  French "vous" (`register: "formal"`) and neutral words (`words: "neutral"`) as options; "tu" stays the default.
- 7a492c1: Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In
  `~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the
  server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC
  message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts`
  is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the
  condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type
  `seen`) is described by `@altasystem/sdk/world`.
- 0b2e5df: A plan card that could not be prepared says why: the problems the server listed, the first line of each
  (`planProblems`). A step of a journey proven before the person did anything in this session says "Already in place"
  ("Déjà en place, repris"): `JourneyStep.already`, decided by the journey store at its first read.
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
- 27f39d0: The panel on demand: `panelMachine`, `runNeed`, `signinNeed`, `subSteps`, `minutesLeftOf`, `runGlance`, `maskLine`,
  `terminalMark`, `terminalPieces` and `qrMatrix` in `@altasystem/ui-core`; `<alta-quest-rail mode="on-demand">` (closed
  while the guide talks, opens when a step needs the person, a chip while a run goes, the seal), the brief density of
  the step chain and what it hosts, and the new `<alta-terminal>` in `@altasystem/ui`. A plan card may carry `notice`,
  a run's result `changed`.
- e78779a: The System view, provisional: `<alta-system-list>` (tabs by kind with their counts, rows grouped to do, installed,
  available and, with `outside`, outside any chart) and `<alta-system-drawer>` (one drawer for every kind: the two states
  sync and health, why and since when, its todos with why and what they need, the last repair in words, and "Comes from"
  and the contents that navigate), over `systemView()` of ui-core and the `alta.system/1` document (its shapes
  re-exported from the core): "to do" is "has a todo", a todo goes to the object its step names exactly, no repair is
  picked; when the document was read, "demo" or "out of date". `systemSource()` reads GET /api/system and GET
  /api/charts, `liveOrDemo()` shows the demo until the route answers; `systemDemo()` in `@altasystem/ui-core/testing`
  serves the demo world's document as it is. ui-core's conditions are
  now the core's: `REASONS` gains `NeedUnmet`, `RuntimeMissing`, `RuntimeLacks` and `RuntimeDegraded`, with their words,
  and the words of the reasons RFC 0004 adds (`ObjectMissing`, `ObjectModified`, `ObjectExtra`, `PartDrift`, `NotObserved`).

### Patch Changes

- 2dc4a45: New rule `beat.consent-hint`: a guide gives a chart's `consent` a title only, never a `hint` (the list of what the chart asks for). `journey()` shows the consent's hint as the server serves it, whatever the guide says.
- 82307b7: The flows client sends a file with the token header `X-Alta-Token`: it still sent `X-World-Token`, which the server no longer reads, so a file given to a flow from a page was refused.
- b92401b: Flows: an engine of `GET /api/flows` may be marked `default` (the engine a run starts on when the page asks for none: Inngest where the module `flows-inngest` is installed and answers, else the local engine).
- 607e921: A chart's install is computed as an install plan made of steps (`installPlan`, `core/charts/plan.ts`), which knows nothing of quests; the game renders it as its quests (`chartToQuests`, `planToQuests`, `core/quests/from-chart.ts`). The step ids, the order and the words are the same. `isGeneratedStepId` moves to `core/charts/plan-ids.ts` (the SDK exports it as before). The server's `POST /api/charts/template` and `POST /api/charts/rollback/plan` return the install plan as `plan` (in place of the quest fragment `fragment`), and `alta install`, `alta upgrade`, `alta rollback` and `alta uninstall` read it.
- 7278aef: `<alta-step-chain>` says "Step 3 of 6 done" with the step's own place among the steps, not the number of steps done.
  The counter of `<alta-quest-rail mode="on-demand">` says the place of the first step not done when none is current
  (only steps set aside are left), not "Step 1". The consent of a chart's generated install lists in its risk only the
  parts that this host applies (a hosted world never sees `base`).
- 1b3fb32: The panel on demand no longer closes while the person types in a step's form: the step planned again (its values
  changed) keeps open the panel that asked.
- aa661d1: A run that ended no longer says "Working…": the chip says its proof is being read. A proof that cannot be read yet (a program the run restarted) is read again, then said with "Check again", and the panel on demand opens for it. A step with a field has one button, the plan card's: before the fields are right it says what to fill and shows the form's problems when pressed.
- 235ff68: System view: the alert channel. `SystemView.alert` is the document's `alert`; `alta-system-list` says it in a line above the list (part `alert`, `data-status="none | unusable"`) with the standard's words (`alertText`), and nothing while it is `ready`. `syncReasonWords` becomes `systemReasonWords`: every reason says the standard's words; one the standard adds after this library says nothing rather than its id.
  
  The condition words are the standard's: `alta-condition` and the system drawer read `condition.state.<State>` and `condition.reason.<Reason>` from content/copy/<lang>/conditions.json, which address nobody; the library's own `condition.<word>` and `reason.<Reason>` strings, and their "vous" variants, are gone.
- b21f549: The System view says a status and a reason of `alta.system/1` in the standard's words (`content/copy/<lang>/system.json`
  through the core's `statusWords` and `reasonWords`: "As wanted", "Not as wanted", "Not read"), the same as the game
  and the command line (`statusWord`, `syncReasonWords` in ui-core); its marks are hidden from screen readers, the words
  beside them say the state. Checked against the document the server writes once a runtime is observed: modified,
  missing, extra, wanted and seen, the revision the objects carry, what is outside any chart.

## 0.1.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
