# @altasystem/ui

## 0.12.0

### Minor Changes

- f611ad9: A line of the install can say the room it takes on the disk (`disk`), and the setup shows it beside what is downloaded.

### Patch Changes

- 993b013: The setup says what the machine lacks (free disk, memory) on the list of what is installed, before the install starts, and reads the machine again on demand.
- Updated dependencies [e1d09d7]
- Updated dependencies [5ae0e5a]
- Updated dependencies [f537b61]
- Updated dependencies [2462c28]
- Updated dependencies [caf0c84]
- Updated dependencies [993b013]
- Updated dependencies [f611ad9]
  - @altasystem/ui-core@0.12.0

## 0.11.1

### Patch Changes

- 9c4623c: The pages of a flow of a space other than `default` start it, list its runs and open its files: they name it by its key (`<space>--<id>`). "Approve and start" approves the folder as it was shown, not as it is when the button is pressed. A file of a run written again by another round is read again, what was typed for one item is not kept for the next one, and a pick has a button that opens it (`alta-flow-pick`) in place of a file field. A run that could not be read once is read again by itself.
- 32f883b: A button kept across renders does what is shown now: the switch of a chart's automatic updates turns them on again, and "Stop waiting" stops an action that was refused before.
- 73441ee: After `alta rollback`, the version left is not installed again by the automatic updates: a newer version is, or the owner's own update. The catalog and the page of the chart say it (`update: "left"`).
- bc5bd6a: Adding a chart: Back from the sign-in or the question a changed answer brought gives back the answer before, on the machine too. A number field keeps what was typed when it is not a number, a long list of answers follows the language, a rail moved in the page follows its steps again, and a new sign-in code is no longer said copied.
- c33bf28: The type declarations are found under `"moduleResolution": "nodenext"` too: their relative imports carry their extension.
- b146eee: `alta-agreed` reaches the page from the button of a plan card. The Tailwind durations (`duration-aui-base`) give their CSS in Tailwind v4. The package lists only the files it holds.
- d870403: "Change" on what a chart uses goes back to the list before the agreement, like "Change" on an answer. An answer of a chart that could not be kept is no longer shown as picked: the choice shows the answer that holds, and the same one can be picked again.
- Updated dependencies [9c4623c]
- Updated dependencies [73441ee]
- Updated dependencies [85638b1]
- Updated dependencies [abb46a6]
- Updated dependencies [eb41b32]
- Updated dependencies [c33bf28]
- Updated dependencies [71d003d]
  - @altasystem/ui-core@0.11.1

## 0.11.0

### Patch Changes

- 571e1f8: An agent to talk with gets its own place on its channel at the end of an install (step `place-<agent>`), and the setup shows what is left to do in the service first. A runtime manifest takes `places`; the check `channel` takes `agent` alone.
- 0d590a9: The preview of a chart names an online service only while the answer that uses it is the one picked.
- Updated dependencies [571e1f8]
- Updated dependencies [5f4d375]
- Updated dependencies [0d590a9]
  - @altasystem/ui-core@0.11.0

## 0.10.0

### Patch Changes

- Updated dependencies [296586a]
- Updated dependencies [2b60337]
- Updated dependencies [ee9a68c]
- Updated dependencies [055476a]
  - @altasystem/ui-core@0.10.0

## 0.9.0

### Patch Changes

- Updated dependencies [b64e528]
- Updated dependencies [1981946]
- Updated dependencies [eca25aa]
  - @altasystem/ui-core@0.9.0

## 0.8.0

### Minor Changes

- b7c1156: `<alta-flow-header>` and `<alta-run-header>` say that a flow or a run is not on this machine (a 404) instead of a server that did not answer, with nothing to try again. The rows of `<alta-flow-list>` waiting for an answer are read whole, on several lines when they need them. `titledSpaces()`: the spaces of the machine's document, the machine's own titled in the page's language until the owner renames it.

### Patch Changes

- ffe2504: An answer, a plan or a choice never goes back to an older one. The client's `changeSave(changes)` replaces `storeSave`: it sends only what changed (`POST /api/save/changes`), so two windows no longer erase each other's answers. A plan made for an older answer is stale, and an undo whose end is not known says so. In the setup, Back gives the earlier answers back, and an answer reopened by Change keeps the focus.
- b0a00b9: The setup opened again starts from what it showed last: a step stopped on a choice asks it at once instead of running the step again to ask the same, and the percentage never goes back.
- eb40105: A done step reopened with its Change button stays open when the server's word on its first answer arrives after the page drew the step done. The field folded before, and what was typed was lost.
- eea3f61: A choice that settles what stopped an install step runs that step again (`Target` takes `settle`), so the part it installs is known to be in place.
- 1bc3e0f: `KnowledgeTitles`: the profile, a page of documents and a document of a space carry the titles of what they name by id (kinds, charts, agents, blocks), and `kindTitle()` replaces `kindWord()`. The rows of `<alta-chart-detail>` keep a space around a long label; a sign-in of `<alta-connection-list>` shows its whole name, and its legend has more room.
- Updated dependencies [ffe2504]
- Updated dependencies [a6578c3]
- Updated dependencies [d3038c3]
- Updated dependencies [b7c1156]
- Updated dependencies [6df9963]
- Updated dependencies [eea3f61]
- Updated dependencies [eede61d]
- Updated dependencies [1bc3e0f]
  - @altasystem/ui-core@0.8.0

## 0.7.0

### Minor Changes

- 37040a0: A chart is added when the add is confirmed: the questions keep their answers, and leaving before the end leaves nothing installed (`<alta-setup adding>`, `chartConsent(id, { adding })`, `chart { id, adding }`).
- 37040a0: `<alta-setup>`: the answers are read again before the install, each one changed on the spot. A key the service refuses is said as a refused key and typed again. `channelSteps` plugs in the page's own steps to connect a channel. A key typed is sent at the agreement, never dropped. What a run waits for is named, and trying again keeps the way agreed to (a Terminal window). A plan card may say which optional arguments this machine needs typed (`fill`): the others are not asked. On a step alone on its screen, one press installs the missing program and goes on.
- a11bdc2: Briefs: what a brief holds is declared in sections and settled with the owner in a conversation (which sections, in which order, their own title, language, length and words), in place of one switch per section. The page is laid out by Alta like a newspaper, with pages to write on by hand: scores out of 10, yes or no questions, a ruled journal.
- 6342753: - `<alta-plan-card>` shows what a person does in the service first (`todo` of the plan card, RFC 0052), one step at a time, and sees each one done by itself.
  - An action whose turn has not come names the one it waits for and starts by itself; "Try again" starts the action again.
  - `channel.topics` makes a Telegram group with one topic per agent.
  - A channel has no direction any more: `connects.directions` is for a source only (`read`, `send`). `spaces[].channels`, `SpacesSource.channel` and `alta space channel` are removed.
- 28f7178: A channel whose bot answers while nobody is paired on it yet says so: the row of the machine's document carries `waits: "pairing"`, and the list of connections reads "Bot connected, phone to pair" with "Resume", in place of "Not connected".
- f42333e: `client.checkSecrets(target, secretsFrom)` asks the service whether a typed token is good before the agreement: nothing changes, and the secret field stays filled for `agree`.
  An accepted Slack bot token also lists the persons of its workspace (`people`), for the page to ask who talks with the agents.
  
  `channel.connect` takes `owner` for Slack (the person who talks with the agents, no pairing code), and `channel.rooms` makes a private channel per agent in Slack too.
- 004b29c: An install line of a guide may download before its turn (`ahead`, RFC 0072), beside the line being installed: each line shows its own progress. A module may declare a `download` script, run by the new executor `module.download`.
- 366dff7: The install follows the agent chosen in the setup: with Hermes, Alta OS installs it, gives it the memory and its rules, watches it and starts it again. Hermes stays announced (Soon) on the first screen until that install was played on a Mac. A guide may grey a choice an earlier answer rules out (`off` of an ask, RFC 0065). A need is only bound to a provider the machine's runtime `provides`. The system chart may repair a runtime with `runtime.recover`.
- 37040a0: A value and a field of the kind `time`: an hour picked, never typed (RFC 0059). A text value proposes names of the machine (`ideas`), a preview has a file per language (RFC 0060), and values are asked on one screen (`groups`, RFC 0055). `alta chart` starts an automation with an hour of the kind `time`. The page of a chart shows its settings under their groups, the advanced ones apart, and leaves out those another answer makes useless.
- 0c2a25e: The need kind `rerank` says who ranks what the memory's search finds (`memory-order`, `voyage-rerank`), with its check; an ask of a guide can be drawn as a `switch`, and `<alta-setup>` offers to continue without an optional key.
- caac970: An install line may be in the background (`background`, RFC 0051): nothing waits for it. `<alta-setup>` stays on the install until every other line is done, then says how far the background is (`rest`, the event `alta-setup-rest`), so a page opens the app and lets it go on behind. `readyOf()` reads it. An install agreed to is kept in the server's save and goes on by itself when the app is opened again. This replaces `screens.ready`. `saves` names what a machine may have already, left out of the time and of the size.
- 481e164: An install that a person settles says what can be chosen: a need of a run may carry `settle` (a need of the chart answered otherwise, or the same run with more arguments), which `stopReason` gives and the setup shows as buttons. A machine too slow for its own AI is said this way, with how long a first answer takes.
- 8a7119a: A new version of a chart that asks for more than the one installed says so (`update: "asks"`), and is updated from the chart's page: `<alta-chart-detail>` shows the version available with its Update button (`alta-chart-update`); `chartUpdatePlan` and `chartUpdate` read what it asks for and agree to it.
- 60d69b3: `channel.topics` accepts `whatsapp`: a community with one group per agent, made on the linked number, `agents` naming those that get one. A new action, `channel.read`, gives the main agent access to the owner's own WhatsApp messages, kept on their machine, or takes it back and deletes the copies. An item of a plan card may have an `id`, for a page that lets the owner choose among them.
- c120182: WhatsApp is linked closed: the contacts and the groups get no answer and no pairing code, and only the number's chat with itself reaches the main agent. The run of `channel.connect` says its parts for WhatsApp, and `runtime.bind` accepts `whatsapp` as the default channel: automatic messages go to the linked number's chat with itself.

### Patch Changes

- 2780b2f: The pane beside the drawer that adds a chart names the chart: "What Google tools adds", or "Briefs: preview" when it has pictures.
- 0c2a25e: A done step reopened with its Change button stays open, with what was typed, when the page draws the steps from a read made before its first answer was kept. It folded under the hands before.
- 5feecab: The minutes left of an install start from the network's speed already seen when the page is opened again and when the app opens: `installClock(seen)` takes it, `clock.seen()` gives it, `networkText()` and `networkSeen()` write and read it in the save (`answers.network.<chart>`).
- bb3dcc9: The install says how far each line is, the download of the agent's own AI included: it stands on the line that waits for it, and no line announces it again for later. An install line of a guide takes `models` (the local AI model by the machine's memory) and `there` (its words when nothing is left to download), RFC 0067; `onMachine(rows, memory, holds)` applies them.
- Updated dependencies [2780b2f]
- Updated dependencies [37040a0]
- Updated dependencies [2120dd2]
- Updated dependencies [9422c7a]
- Updated dependencies [37040a0]
- Updated dependencies [a11bdc2]
- Updated dependencies [6342753]
- Updated dependencies [28f7178]
- Updated dependencies [37040a0]
- Updated dependencies [5bd94fd]
- Updated dependencies [f42333e]
- Updated dependencies [06c0ac8]
- Updated dependencies [004b29c]
- Updated dependencies [37040a0]
- Updated dependencies [366dff7]
- Updated dependencies [37040a0]
- Updated dependencies [c0d9ebe]
- Updated dependencies [fb140fb]
- Updated dependencies [5feecab]
- Updated dependencies [bb3dcc9]
- Updated dependencies [8aafc6e]
- Updated dependencies [b22b7d8]
- Updated dependencies [deafd0a]
- Updated dependencies [e3c02b2]
- Updated dependencies [38180a0]
- Updated dependencies [0c2a25e]
- Updated dependencies [52af88d]
- Updated dependencies [274ea1b]
- Updated dependencies [caac970]
- Updated dependencies [481e164]
- Updated dependencies [73d2bf5]
- Updated dependencies [0af8c7b]
- Updated dependencies [8a7119a]
- Updated dependencies [60d69b3]
- Updated dependencies [c120182]
  - @altasystem/ui-core@0.7.0

## 0.6.0

### Minor Changes

- 22170fe: An account already connected on the machine is shown before a chart uses it, then kept or changed: in the drawer that adds a chart and in its list of steps, for every kind of account (a tool, Google, a chat channel, a site). `heldAccount()` names it; `trySignin()` now takes the sign-in's proof in place of a tool's id; a sign-in an answer brings comes right after its question.
- c8b1529: Sign-ins of a machine (RFC 0038): the check `browser { site }` and the executor `browser.signin { site, space? }` sign the owner in to a site in the agent's own browser and read until when its session is kept; `alta.system/1` connections list their `signins` (state `ok`, `expiring`, `expired`, `missing` or `unknown`, dates, the step that renews them); a space's site keeps `expires`. `<alta-connection-list>` shows each sign-in with a Renew button, and `SystemSource.checkSignins()` asks the server to read them again.
- 47666a8: Accounts list only what asks a sign-in: a local model, database, browser or service is a part of the machine (connection kind `machine`). A sign-in's `renew` is its own action (`{ use, args }`), played alone from the page: Connect on an available account, Renew on a sign-in, with no chart involved.
- ec724f1: A guide says from which step the agent answers (`screens.ready`, RFC 0051): `<alta-setup>` then tells how far the rest of the install is (`rest`, the event `alta-setup-rest`), so a page opens the agent at once and lets the install go on behind. An install agreed to goes on by itself when the screen is opened again within a day. `readyOf()` reads it. An executor that writes nothing may hold no target (`lock: "none"`): `app.open` starts during an install.
- e494f2d: `<alta-connection-list>` takes `pages`, the ids of the connections that have a page of their own: their row's button opens it ("Connect" until the connection is in place, "Manage" after; event `{ id, do: "page" }`). A channel chosen whose sign-in was never done reads `missing` with `SigninMissing` in the document, never "was working".
- 1066126: An account already connected is tested before a chart uses it, for every tool that can be asked: ChatGPT, Antigravity, GitHub, the OpenAI, Voyage and Gemini keys and the chat channels, as Claude, reMarkable and Google were. A chart can declare the same test: the checks `signin` and `channel` take `live: true`.
  
  A chart added again after it was removed asks about its accounts too: only an account confirmed for the install in progress is not asked twice.
- d08c1cd: `<alta-connection-list>`: a row says who uses a connection in one name or a count (`connection.usedByCount`), a button that unfolds who set it up and the list (parts `more`, `user`); the server's sentence stays on one line. `connection.usedBy` is gone.
- 4cb0aaa: The setup says how far the line going is and the minutes left at the pace measured (`<alta-setup>.rest`: `doing`, `percent`, `minutes`; `runMinutesLeft` in ui-core), so a large download on a slow network no longer looks stopped.
  
  The install of Alta OS has an eighth part, `upkeep`, played last: the model the memory sorts its notes with (5.2 GB) and its maintenance service. `setup.alta-apply` and the check `part` take it; its apply goes on as a job, so other actions stay possible.
- 1310ae6: A todo's action carries the connection it is about: `alta-connection-action` and `alta-system-action` give `connection`, `InstanceTodo` and `SystemAction` have it. `<alta-setup>`'s details keep what a step's last run printed once it stops, and say why it stopped (`setup.details.silent` when nothing was printed): a failed step never shows an empty log. `runPrinted` gives what a run printed: its command, its last lines, why it failed.
- fba7142: An install that stops on something only a person can settle says what it is (`stopReason`), and no longer tries again by itself. Claude signed in with its account refused (a payment past due, a usage limit, an access closed) is named as such, with the page where it is settled, instead of asking for a terminal, and another account can be connected from there. An account already signed in to on the machine (Claude, ChatGPT) is no longer used silently: the setup shows it, checks that Claude answers, then asks to keep it or to connect another (`trySignin`, `POST /api/system/signins/try`).
- 5b69096: A chart that sends to a tablet brings that tablet's source with it: Briefs installs the reMarkable's or the iPad's connector, whichever is picked, so System › Sources lists it as connected and used by Briefs, and a new machine has what the delivery needs. A chart asks for this with a `when` on an entry of `requires.charts`.
- a6b22f9: `installClock` in ui-core: the minutes left of `<alta-setup>` count the downloads still to come at the network's speed seen so far, and move slowly instead of jumping.
- 3e465a1: A todo of a chart installed in a space opens its step in that space: `SystemAction` carries `space`, and `alta-system-drawer` sends it in `alta-system-action`.
- c3650b5: `<alta-run-progress>` draws a QR code a run gives to scan with a phone (`live.qr`, phase `qr`, a PNG data URL only),
  replaced each time it is renewed. Linking WhatsApp shows its QR code in the page instead of a Terminal window.

### Patch Changes

- 54bd1ec: The setup reads an account already signed in once its missing program is installed, and shows it, instead of asking to sign in again.
- ae7c695: A list of steps reads an account already signed in once its missing program is installed, and shows it, instead of asking to sign in again. An account that could not be read is read again before a sign-in opens.
- d0dc663: A run whose Terminal window closed before the end, with nothing proven, says so ("The Terminal window closed before the end: nothing changed.") instead of "Done. Checking it worked…".
- f884959: A sign-in whose program is installed first shows that program's own card and Install button, not a bare Sign in; an account added from System › Accounts is proven from the machine's document, so a window closed with nothing added says so.
- 684c97c: The run progress says a Terminal window waits while the proof is read with the window still open, instead of "Done. Checking it worked…".
- e633b0f: Adding a chart: `<alta-chart-preview>` without previews is titled "What it adds", lists the chart's agents first and starts at the top of its pane; `<alta-setup>` says "Nothing will be asked" when the install asks nothing, instead of "What will be asked" over "The rest installs by itself".
- ed2df0d: A channel is one connection in `<alta-connection-list>`: one state, one button. The steps that connect it have no line of their own; only a sign-in whose session ends keeps one. A setup that ended stays ended when a channel is picked after it.
- b92c9b2: The page of a chart offers "Uninstall" ("Désinstaller"): a chart is installed on the machine or in a workspace, never in an agent. `<alta-chart-detail>` no longer takes an `agent` attribute, and `charts.detail.removePlain` is gone.
- fbd8b8f: `<alta-step-chain>` no longer moves the focus to the next step's action once a field has taken it: a password typed right after a step is done stays whole in its field.
- f8cbe27: A new mind, `antigravity`: Gemini through Google Antigravity, with the owner's Google account. Google's own Antigravity CLI (`agy`) signs in and keeps that sign-in (sign-in tool `antigravity`, flow `link-code`: `agy login --no-browser`, the Google link shown in the page and the code pasted there; package `agy` of `pkg.install`, Google's installer). `runtime.bind { kind: "mind", provider: "antigravity" }` adds OpenClaw's plugin `@openclaw/acpx`, which runs `agy acp`, and with `primary` makes `acp-antigravity/gemini-4-neon` the default model; `model { mind: "antigravity" }` reads the CLI's sign-in and the plugin. The runtime keeps no Antigravity token.
- e07cef9: A setting of a chart already added changes without asking again for the accounts it already uses (`accountsKept`, `kept` of `<alta-journey>`).
- b48ec4e: The setup reads a step just done again, twice, before it does it a second time: a runtime still busy with it no longer stops the install.
- 36fd0d9: The panel on demand opens while a step's plan is being read (`runNeed`, `signinNeed`: `planning` is `agree`): the card says the plan is read, where the agreement follows. A plan that takes seconds no longer leaves a page with nothing on it.
- e3c540d: A setup step that another run holds is read again and followed, instead of showing that the install stopped.
- a0046f6: The request that asks an agreed install to go on (`/api/charts/drive`) is sent with `keepalive`, and `<alta-setup>` asks the server to carry an agreed install on when the window closes or reloads (`pagehide`), as when the element is taken away.
- 5165419: A sign-in whose tool is not installed can change its kind again (the run store plans again from `missing`), and `<alta-signin>` takes a `prove` for a sign-in that has no step of a quest to prove.
- 32f209f: A sign-in left open by a setup page that was closed or loaded again no longer refuses the install that follows. The page stops it as it leaves, and the setup stops one that is still going. A refused agreement names the run going (`AltaError.run`, `RunS.holder`).
- Updated dependencies [22170fe]
- Updated dependencies [ae7c695]
- Updated dependencies [c8b1529]
- Updated dependencies [d0dc663]
- Updated dependencies [47666a8]
- Updated dependencies [e633b0f]
- Updated dependencies [bc3cdab]
- Updated dependencies [ec724f1]
- Updated dependencies [4faa741]
- Updated dependencies [ed2df0d]
- Updated dependencies [e494f2d]
- Updated dependencies [b92c9b2]
- Updated dependencies [774c4d8]
- Updated dependencies [1066126]
- Updated dependencies [d08c1cd]
- Updated dependencies [7f4edce]
- Updated dependencies [4cb0aaa]
- Updated dependencies [e07cef9]
- Updated dependencies [08c343a]
- Updated dependencies [36fd0d9]
- Updated dependencies [bc3cdab]
- Updated dependencies [6ebaaa7]
- Updated dependencies [1310ae6]
- Updated dependencies [63bf488]
- Updated dependencies [bc3cdab]
- Updated dependencies [bc3cdab]
- Updated dependencies [98b86db]
- Updated dependencies [fba7142]
- Updated dependencies [a0046f6]
- Updated dependencies [5165419]
- Updated dependencies [04d4232]
- Updated dependencies [32f209f]
- Updated dependencies [5b69096]
- Updated dependencies [a6b22f9]
- Updated dependencies [3e465a1]
- Updated dependencies [c3650b5]
  - @altasystem/ui-core@0.6.0

## 0.5.0

### Minor Changes

- bc87e68: A bundle chart (`"kind": "bundle"`, RFC 0037) installs a whole service in one go: its members, published charts listed in `requires.charts`, each as its own instance after one consent. New rules `chart.bundle` and `chart.bundle-roles`; `alta.system/1` lists a bundle's `members`; the store card says "Pack · N charts in one install".
- a63c91c: `<alta-connection-list>`: the connections of a machine of one kind (its channels, sources or accounts, alta.system/1
  `connections`), connected then available, each with what it is used for, its state, who set it up, who uses it and its
  one action (`alta-connection-action`). ui-core reads them with `connectionGroups`, `connectionRow`, `connectionById`
  and `loadConnections`, and has their words (`connection.*`) in English and French.
- 84a711d: The machine's default provider of each kind of account: `defaults` in `alta.system/1` (§3d, rule `system.defaults`), the routes `POST /api/system/binding/plan` and `POST /api/system/binding` (one agreement changes every agent that follows the default) and `alta system bind <kind> <provider>`. `accountsView`, `SystemSource.bindingPlan`/`bind` in ui-core. A catalog row says when a newer version waits (`update`); `<alta-chart-catalog>` has three tabs (Discover, Added, Updates) and a "Uses" line on each card (`useChips`); `<alta-setup>` says what a chart uses before its agreement (`uses`, `setupUses`). Removing a connector other charts use is refused (`409 InUse`).

### Patch Changes

- Updated dependencies [d8b47a0]
- Updated dependencies [bc87e68]
- Updated dependencies [bd7d92d]
- Updated dependencies [8db91dd]
- Updated dependencies [a63c91c]
- Updated dependencies [84a711d]
  - @altasystem/ui-core@0.5.0

## 0.4.0

### Minor Changes

- 55e79d3: A chart's page has an automatic-updates switch (`alta-chart-updates`, `chartUpdates`): off pins the release at its
  version. "Lately" says when an update was made by itself (`DetailLately.auto`).
- 629477f: The Charts view: `<alta-chart-catalog>` (the charts added on this machine, the one put forward, the catalog by category, greyed with the reason when this machine cannot take one, announced charts dashed), `<alta-chart-preview>` (what a chart makes, beside the questions that add it, following the answers; else what it takes of the machine) and `<alta-chart-detail>` (the page of a chart added). `catalogView`, `chartGuideOf` (the guide that adds a chart as screens) and `chartDetailOf` in ui-core. `<alta-setup>` takes the page's own view on the left (`data-slot="made"`). New line icons: sun, paper, wave, mail, people, tablet, drive, loop, search, key.
- 7ea63ce: A chart's page changes its values, not only its needs: `valueEditOf` and `valuesWith` (ui-core), the client's `chartInstall`, and `alta-chart-change` with `{ chart, value }` (ui). A new revision with the same version is listed as a settings change.
- dfb0d3c: A whole setup as a few screens: `<alta-setup>` plays the `screens` of a guide (`alta.onboarding/0.3`, RFC 0018), the questions first, then one list of what is installed, then the install and the end, beside a card of what is being made. A choice has an `icon` and can be announced (`soon`); a value reads several sources (`from`), another value included; a provider the machine is too small for stays in the question, greyed with what is missing.
  
  A sign-in or a key an answer brings is asked right after its question; a done choice of a chart says the answer it has, so a setup opened again keeps it; a pasted code is sent with "Validate".
  
  A value that can be made from another one is asked after it, so it has its answer by then.
- dfb0d3c: An interface names the charts it ships itself (`shipped`, in code): `journey()` and `<alta-journey>` leave out their consent step, and their release is written right before the first step the person starts.

### Patch Changes

- 05fbbef: An install goes on when its page goes away: `AltaClient.chartDrive(id)` asks the server to run the steps left of an
  install the owner agreed to (`POST /api/charts/drive`), and `<alta-setup>` calls it when it leaves its install phase
  before the end.
- b721e2b: What nothing has checked yet says "Not checked yet" and why, instead of "Not read".
  
  A step whose plan needs the release of a chart the interface ships (an MCP server) writes that release first.
- 5a64331: The guide that adds a chart shows the sign-in of each provider a need's question offers, once that provider is picked.
  `<alta-journey change="<step id>">` reopens that step once it is done (a page opened to change it).
- Updated dependencies [0139745]
- Updated dependencies [31c917a]
- Updated dependencies [55e79d3]
- Updated dependencies [629477f]
- Updated dependencies [7ea63ce]
- Updated dependencies [8e6d756]
- Updated dependencies [f21db1c]
- Updated dependencies [0139745]
- Updated dependencies [7eeeefa]
- Updated dependencies [05fbbef]
- Updated dependencies [323679c]
- Updated dependencies [0744e82]
- Updated dependencies [d65637b]
- Updated dependencies [b721e2b]
- Updated dependencies [2190db5]
- Updated dependencies [5a64331]
- Updated dependencies [610e3e8]
- Updated dependencies [dfb0d3c]
- Updated dependencies [dfb0d3c]
- Updated dependencies [8e6d756]
- Updated dependencies [f21db1c]
- Updated dependencies [8e6d756]
  - @altasystem/ui-core@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [1c3e996]
  - @altasystem/ui-core@0.3.1

## 0.3.0

### Minor Changes

- 2e98ec4: A `part` check may name the input `database` (`own`, `existing`, or `need:<id>`), next to `model`, `channel` and `embeddings`. A sign-in whose secret is a password says so: the secret field of `<alta-signin>` reads "password" in place of "key" when the card's sign-in carries `secret: "password"` (new strings `signin.password.label`, `signin.password.phrase`, `signin.ready.secret-password`).

### Patch Changes

- @altasystem/ui-core@0.3.0

## 0.2.0

### Minor Changes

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
- 5ecac0f: The journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in `@altasystem/ui-core`,
  and the element `<alta-journey>` in `@altasystem/ui`, for an interface that plays a guide's steps without the game.
  French "vous" (`register: "formal"`) and neutral words (`words: "neutral"`) as options; "tu" stays the default.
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

- 725d3e1: A clean start on a machine that already has an install: the executor `setup.fresh-start` and the check type `fresh`
  are in the SDK's executor guide and check catalogue (and the JSON schemas). The agreement of `setup.fresh-start` says
  "Go ahead", not "Install": it installs nothing, it sets the previous install aside.
- 887a751: <alta-journey panel>: the current row opens the panel again after it was closed (click or Enter).
- 7278aef: `<alta-step-chain>` says "Step 3 of 6 done" with the step's own place among the steps, not the number of steps done.
  The counter of `<alta-quest-rail mode="on-demand">` says the place of the first step not done when none is current
  (only steps set aside are left), not "Step 1". The consent of a chart's generated install lists in its risk only the
  parts that this host applies (a hosted world never sees `base`).
- aa661d1: A run that ended no longer says "Working…": the chip says its proof is being read. A proof that cannot be read yet (a program the run restarted) is read again, then said with "Check again", and the panel on demand opens for it. A step with a field has one button, the plan card's: before the fields are right it says what to fill and shows the form's problems when pressed.
- 235ff68: System view: the alert channel. `SystemView.alert` is the document's `alert`; `alta-system-list` says it in a line above the list (part `alert`, `data-status="none | unusable"`) with the standard's words (`alertText`), and nothing while it is `ready`. `syncReasonWords` becomes `systemReasonWords`: every reason says the standard's words; one the standard adds after this library says nothing rather than its id.
  
  The condition words are the standard's: `alta-condition` and the system drawer read `condition.state.<State>` and `condition.reason.<Reason>` from content/copy/<lang>/conditions.json, which address nobody; the library's own `condition.<word>` and `reason.<Reason>` strings, and their "vous" variants, are gone.
- b21f549: The System view says a status and a reason of `alta.system/1` in the standard's words (`content/copy/<lang>/system.json`
  through the core's `statusWords` and `reasonWords`: "As wanted", "Not as wanted", "Not read"), the same as the game
  and the command line (`statusWord`, `syncReasonWords` in ui-core); its marks are hidden from screen readers, the words
  beside them say the state. Checked against the document the server writes once a runtime is observed: modified,
  missing, extra, wanted and seen, the revision the objects carry, what is outside any chart.
- a2d8a7c: An element moved elsewhere in the page (disconnected, then connected again) takes the page's children once: what it
  drew itself is no longer taken for the page's extra children, so a part it stops drawing goes away.
- Updated dependencies [031fdaf]
- Updated dependencies [a93b34a]
- Updated dependencies [f3e2408]
- Updated dependencies [725c587]
- Updated dependencies [2dc4a45]
- Updated dependencies [82307b7]
- Updated dependencies [b92401b]
- Updated dependencies [f793a59]
- Updated dependencies [7a4ed86]
- Updated dependencies [3606d7f]
- Updated dependencies [bb86c82]
- Updated dependencies [a019abc]
- Updated dependencies [e45828c]
- Updated dependencies [3838f05]
- Updated dependencies [5ecac0f]
- Updated dependencies [7a492c1]
- Updated dependencies [607e921]
- Updated dependencies [7278aef]
- Updated dependencies [1b3fb32]
- Updated dependencies [0b2e5df]
- Updated dependencies [7ab322c]
- Updated dependencies [82bc988]
- Updated dependencies [27f39d0]
- Updated dependencies [aa661d1]
- Updated dependencies [235ff68]
- Updated dependencies [b21f549]
- Updated dependencies [e78779a]
  - @altasystem/ui-core@0.2.0

## 0.1.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
