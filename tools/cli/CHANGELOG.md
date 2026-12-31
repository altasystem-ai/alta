# @altasystem/cli

## 0.19.0

### Minor Changes

- e1d09d7: An alert mode can name who takes first what matters, one after the other (`before`): an agent, then a person in a Telegram group, who answers with a button. Taken care of in time, the message waits for the brief with what was done; if not, it alerts. Only what the owner's words allow is passed on to a person: in doubt, nothing leaves. `alta alerts` says who has a message and what became of it.
- e1d09d7: Alert modes: the agents always write in their channels, and the owner's mode decides what alerts at once, what waits for the next brief and at which hours the briefs come. `alta alerts` shows the mode, changes it and gives the brief now; a runtime answers three verbs, `alerts.set`, `alerts` and `judge`.
- 5ae0e5a: Alert modes: a message no model could judge alerts and says so, instead of waiting for the brief, and `alta alerts` tells when the model does not answer. `Why` has `unjudged` in place of `unsure`.

### Patch Changes

- 1838e23: `alta install <folder>` on a machine whose app is older than the chart's format says so, with the app's version and what to do, instead of "no chart here".
- a2478da: `alta install` of a chart that requires a newer version of an installed one says which version is there and gives `alta upgrade`, not `alta install`.

## 0.18.0

### Minor Changes

- 9d1816e: `alta lint` warns about what a quest file got wrong without a word until now: a `requires` that names no quest and no skill (`quest.requires`), a field of a quest or a step the format does not know (`quest.unknown-field`), a `giver`, an `act` or a skill that does not exist (`quest.unknown-name`). The JSON Schemas of the steps have the field `host`.

### Patch Changes

- 72979fd: `alta chart inspect <id>` shows the version an install takes: the newer one pulled from Alta's registry, not the older one the app carries.
- bb3e8ee: `alta lint` names a field of the wrong type (a number where a list goes, an empty entry) where it is written, in the
  extensions Alta OS reads as in the core, instead of stopping on an exception. A folder with a link that loops is read
  once. An archive that is not one is refused.
- b00d3af: The state of a memory (`alta.memory/0.2`) says why the last look at a source failed in English and in French: `followed[].problem` is `{ "en": "…", "fr": "…" }`, or one text when the words are the same in both.
- b00d3af: What a step of a flow says (its note, its refusal, why it failed) is in English and in French: `{"note":{"en":"…","fr":"…"}}`, and `{"error":{"en":"…","fr":"…"}}` for a script that fails. The page of a run shows the reader's language.
- a2e8dec: A plugin listed alone says its title, its description and its categories in English and French (`extensions["ai.altasystem"]`), and a library shows it even without a category.
- 73441ee: After `alta rollback`, the version left is not installed again by the automatic updates: a newer version is, or the owner's own update. The catalog and the page of the chart say it (`update: "left"`).
- b146eee: `alta world dev` stages the quests and the universe a chart folder carries. `alta world new onboarding` writes `alta.onboarding/0.3`. Every rule the World's errors cite has its line in the errors page. `alta rollback` shows the needs of the release and only the sign-ins of its providers. `alta runtime test <id> --live` registers each instance's own Alta server before it checks that the agents are kept apart.

## 0.17.0

No changes in this release.

## 0.16.0

### Patch Changes

- d8f72a6: Adding a module says what goes on for that module only (its files, then the last checks), no longer the task boards and the automations of the others. While a program installs without a word, the bar goes on with the time, and the time left goes down to "less than a minute". The button that adds a chart names the agent from the start.
- 0799c68: `alta upgrade <folder>` without `--yes` only shows the plan: the copy of the folder it reads is taken back, so an automatic update no longer installs that version without a yes.

## 0.15.0

### Patch Changes

- 33b67db: The machine's document says a Google account is used to send only when it was allowed to: the check `account` says what the account allowed, and a connection's `uses` follows it.
- f6de8c6: The step that checks a chart says what it does ("Check Google mail") in place of "proven" or "proof 1 of 2", and what to do when a check does not pass no longer points at a step "above".
- 209b5b6: The sessions the agents open for a flow or a thread are no longer listed among the owner's sessions, unless one waits for the owner. The question on an optional need says the chart's own reason, and never that the need is required.

## 0.14.0

### Minor Changes

- ab9d629: A chart can connect Plaud's own program: the sign-in tool `plaud` (`signin.cli`, flow `tool-browser`, proven by `signin { tool: "plaud" }`), installed first by `pkg.install { pkg: "plaud" }`, a package of the npm registry at a pinned version.
- cd95160: `alta install <plugin> --agent <name>` gives an Agent Plugin to another agent than the main one: its skills, and the tools of its servers beside those the agent has. A text value may propose the agents of the machine (`ideas: { "agents": true }`).
- 8f791ab: `alta install` takes an Agent Plugin: its folder, or the https address of its Git repository. It is read, judged, its versions fixed, and installed for the main agent as a chart made for it. A chart may give another name to a skill or a server of a plugin (`plugins.<name>.names`). An MCP server from npm starts from what the install downloaded, with no network.
- a17ab41: A chart can give Agent Plugins to its agents: the field `plugins`, and `agents[].plugins`.
- 8f791ab: The index of a charts repository says which charts are Agent Plugins, what is taken of each and what is left out. `alta repo index` also takes a folder that holds a plugin alone, and counts the plugins of a chart in its services, its capabilities and its risk.
- eede61d: An Agent Chart is shorter: `alta.chart/0.2` says who the agent is, when it works, what it needs and what to ask; the steps, their order, their undo and the usual proofs and repairs are worked out. What only Alta OS does goes in `extensions`. `alta.chart/0.1` is no longer read.
- 598cbfb: A plugin may name its skills and its servers for people (`extensions["ai.altasystem"]`), a chart may share a plugin's servers with its space (`plugins.<name>.share`), and an agent that names tools of a plugin's server gets those only.

### Patch Changes

- cf85a7b: On OpenClaw, the file tools of an agent that runs no program stay in its own folder: they no longer open another agent's files, the owner's or OpenClaw's settings. A flow's step works in the folder of its run.
- 53f7f44: A step of a flow whose agent reached its cap of messages of the day waits for the next day and goes on by itself, instead of failing the run.
- ca362b9: A step of a flow whose agent cannot reach its service (the Internet is cut) waits and begins again every five minutes, instead of failing the run.
- ec685ca: A flow whose account is at its limit asks again before the end the limit announced: one step tries sooner, and the others begin as soon as it worked. The conversation that personalises a chart does the same.
- af7acfe: `alta status` no longer says that the skills of a chart placed on the main agent, such as Lead of a workspace, are missing when the agent has them.
- a6b321e: `alta install --yes` no longer stops on an optional sign-in: it says the sign-in is left out, and the install ends.
- a17ab41: A chart refused because its plugin brings an MCP server another installed chart has now says what the owner can do.
- 7673c68: A chart already pulled is no longer installed, updated or gone back to once its repository withdraws or blocks that version: the page and `alta install` say why. A chart of another author that says `"origin": "alta"` is refused by `alta repo index`, `alta pull` and the server. An installed chart is updated from the repository it came from only, and `alta install` and `alta upgrade` name the repository and the author.
- cc20a53: `alta pull` writes a script (a file that begins with `#!`) with the right to run. The archive keeps no rights, so a module downloaded from a repository could not be installed: the engine refused its scripts.
- 1083815: `alta install <folder>` (or a plugin) that is refused leaves nothing: the copy it made is taken back, and the chart is read as before. It stayed until `alta chart drop`, and was read in place of the chart Alta OS carries.
- a6b321e: `alta uninstall` names what stays on the machine when a part of the chart has no undo, such as the transcription settings of `local-transcription`.
- 9d6dbd0: `alta repo add` takes `--key` or `--insecure-unsigned`, not both, and a repository with a key never takes an index whose signature is missing. An install that stops at a question says how to go on. `alta mcp --help` prints the help. `alta repairs log` no longer prints "undefined".
- 9575a81: The errors pages list every tool, scope, provider and part a rule accepts, and `step.host` has its section. The help of `alta` names `--replace-edited` and the folder `alta mcp` needs, and says that `alta chart plan` refuses `--consent`.
- 9575a81: `alta runtime new` names the command that adds an adapter to the registry, and the command that runs the skeleton's own test.
- d4f82e3: A skill a flow wrote with a colon in its description is kept with that description between quotes: a strict YAML reader refused its front matter.
- 49e128b: `alta install` says "done" only when a step is: it waits for the Terminal window a sign-in is finished in and for a download that goes on, and it fails, saying what is left, when the step is not finished.
- a17ab41: Several charts with no agent can give their plugins to the main agent; two that bring it the same skill are refused.
- 6f29439: An agent step that judges a work done again is told what it asked in the earlier rounds.

## 0.13.0

### Minor Changes

- 6342753: - `<alta-plan-card>` shows what a person does in the service first (`todo` of the plan card, RFC 0052), one step at a time, and sees each one done by itself.
  - An action whose turn has not come names the one it waits for and starts by itself; "Try again" starts the action again.
  - `channel.topics` makes a Telegram group with one topic per agent.
  - A channel has no direction any more: `connects.directions` is for a source only (`read`, `send`). `spaces[].channels`, `SpacesSource.channel` and `alta space channel` are removed.
- 1a45919: `alta install <folder>` and `alta upgrade <folder>` replace any chart of the same id, one Alta OS carries included, with no new version of the app. `alta chart drop <id>` puts the copy away.
- 808594a: A chart asks the passwords and keys its flows need at install: the sign-in `flow.secret`, proven by the check `flow-secret`. `alta lint` refuses a chart whose flow needs a secret no sign-in asks.
- 366dff7: The install follows the agent chosen in the setup: with Hermes, Alta OS installs it, gives it the memory and its rules, watches it and starts it again. Hermes stays announced (Soon) on the first screen until that install was played on a Mac. A guide may grey a choice an earlier answer rules out (`off` of an ask, RFC 0065). A need is only bound to a provider the machine's runtime `provides`. The system chart may repair a runtime with `runtime.recover`.
- 90efc87: Hermes: its main agent takes a name, its conversations are held in the app, a chart's MCP servers are given to its agents (Alta's own tools included), a Telegram pairing code is approved from the page, and `runtime.update` brings it to the version Alta was checked with.
- caac970: An install line may be in the background (`background`, RFC 0051): nothing waits for it. `<alta-setup>` stays on the install until every other line is done, then says how far the background is (`rest`, the event `alta-setup-rest`), so a page opens the app and lets it go on behind. `readyOf()` reads it. An install agreed to is kept in the server's save and goes on by itself when the app is opened again. This replaces `screens.ready`. `saves` names what a machine may have already, left out of the time and of the size.

### Patch Changes

- 59f2295: `alta repairs again <chart> <repair>` tries again a repair that stopped, without waiting for the next day.
- 25e8d43: The password or key of a flow is kept for one space: another space is asked for its own, and the check `flow-secret` reads the secrets file every engine reads, never the environment of the server.
- 37040a0: `alta install <folder>` refuses an id the server reads from another folder even when that chart has a value to answer.
- a32f3e1: `chart.part-os`: an optional sign-in that runs on some of the chart's systems only is no longer a warning, since the chart already works without it. The fix of `chart.threads-outward` says what clears it: the outward tools go to an agent of the chart that answers no thread.
- b22b7d8: A tool that comes with other charts (Google tools, Library tools) is no longer offered for installation on its own, where it installed nothing and was said added: the page and `alta install` say that it comes with the charts that use it.
- b9fd916: A site the agent's browser only visited is no longer said connected: for Facebook, Instagram, LinkedIn, X, TikTok, Reddit, Google, YouTube, Pinterest and Threads, the check `browser` looks for the session kept once signed in.

## 0.12.0

### Minor Changes

- 02972ea: The engine's rules in the main agent's instructions are checked and put back by themselves (RFC 0046): a check type `instructions` and a repair kind `instructions.restore` (class `safe`, the system chart only). Alta OS declares the proof `agent-instructions`, read every 15 minutes: a block of its rules missing or damaged in the main agent's AGENTS.md is written again by the guard, the previous text copied first.
- ec724f1: A guide says from which step the agent answers (`screens.ready`, RFC 0051): `<alta-setup>` then tells how far the rest of the install is (`rest`, the event `alta-setup-rest`), so a page opens the agent at once and lets the install go on behind. An install agreed to goes on by itself when the screen is opened again within a day. `readyOf()` reads it. An executor that writes nothing may hold no target (`lock: "none"`): `app.open` starts during an install.
- d1caac2: `alta help <command>`, `alta <command> --help` and `-h` print the help of one command: its usage, arguments, options and examples. Before, `--help` after a command was refused as an unknown option.
- 4cb0aaa: The setup says how far the line going is and the minutes left at the pace measured (`<alta-setup>.rest`: `doing`, `percent`, `minutes`; `runMinutesLeft` in ui-core), so a large download on a slow network no longer looks stopped.
  
  The install of Alta OS has an eighth part, `upkeep`, played last: the model the memory sorts its notes with (5.2 GB) and its maintenance service. `setup.alta-apply` and the check `part` take it; its apply goes on as a job, so other actions stay possible.
- 63bf488: Alta listens to the runtime: the check `runtime` takes the state `linked`, and the repair kind `runtime.link` (executor of the same name) puts Alta's own plugin in it. A turn that fails, an automation that ends, a command that waits for an approval and a message between two agents become events of the machine (`agent.turn.failed`, `automation.done`, `automation.failed`, `approval.asked`, `approval.closed`, `agent.messaged`), and the daily cap of messages holds inside the runtime too.
- 924aaea: The install of Alta OS has a part of its own for the tools (`tools`): the command line packages and the apps come after the first agent answers, no longer before it. `setup.alta-apply` and the check `part` take it; `apps` and `remote` are its arguments.

### Patch Changes

- df5a641: `alta install <bundle>` lists each member and its state, and the one consent of the bundle; a bundle whose member is missing here is greyed (`RequiresMissing`), and the command fails when a member could not be recorded.
- 3aaa570: `--name=value` keeps the whole value when it holds an `=` (`--bind=mind=claude`, `--values=a=b.json`).
- cd4f488: `alta lint` refuses a flow whose service names one of the engine's own variables (`ALTA_*`, `INNGEST_*`) as its
  secret, and the engine never gives one to a step.
- cb1eced: An automation a chart gives the machine's main agent (`agent: "main"`, what `alta chart new --kind module` writes) is made by the step that turns it on, and taken away with the chart: it had nothing to turn on, so the install failed. `alta lint` refuses such an automation when no part turns it on.
- e537848: A runtime that stops answering after a new version goes back to the last one that worked: the repair `runtime.rollback` (RFC 0050). While OpenClaw works, its data is copied once a day; when a new version no longer starts after three restarts, the guard puts the earlier version back, with data it can read, and keeps the current data aside.
- 917ac23: The READMEs of the two packages are rewritten: an example that runs as written, with the output it prints; the commands by what each one needs (Node only, the network, Alta OS running); what each import of the SDK holds; links to the reference and to the errors page.
- cb6bd56: `alta publish` gives the digest the import computes when the folder tracks a file a pack leaves out (`.DS_Store`, an earlier archive) or a link to a folder. `alta pull` leaves nothing behind when an archive cannot be written on the disk.
- 5f17062: The `account` check takes the scopes `search_console` and `analytics`; `connector.connect` takes `services` (`search-console`, `search-console-analytics`), with the address then optional; a sign-in whose executor runs on some of the chart's systems only is a warning (`chart.part-os`), left out on the others.
- 17c4d39: `alta lint` warns (`chart.render-skill`) when a skill file of a chart holds a render mark such as `{{owner_display}}`: a skill is copied as it is, so the mark would reach the agent as written. `alta install <chart> --values <file>` no longer stops on "a value is needed" when the chart asks values (alta-os): its first read of what is installed takes the values as partial.

## 0.11.0

### Minor Changes

- bc87e68: A bundle chart (`"kind": "bundle"`, RFC 0037) installs a whole service in one go: its members, published charts listed in `requires.charts`, each as its own instance after one consent. New rules `chart.bundle` and `chart.bundle-roles`; `alta.system/1` lists a bundle's `members`; the store card says "Pack · N charts in one install".
- 8db91dd: The documents of a space are read page by page, past 20: `GET /api/spaces/<space>/documents` and the tool `knowledge_search` take `from` and answer `total` and `next` (alta-knowledge-0.1 §4). `SpacesSource.documentPage` gives one page with the filters' choices; `alta knowledge search --from <n>` shows the next 20.
- 84a711d: The machine's default provider of each kind of account: `defaults` in `alta.system/1` (§3d, rule `system.defaults`), the routes `POST /api/system/binding/plan` and `POST /api/system/binding` (one agreement changes every agent that follows the default) and `alta system bind <kind> <provider>`. `accountsView`, `SystemSource.bindingPlan`/`bind` in ui-core. A catalog row says when a newer version waits (`update`); `<alta-chart-catalog>` has three tabs (Discover, Added, Updates) and a "Uses" line on each card (`useChips`); `<alta-setup>` says what a chart uses before its agreement (`uses`, `setupUses`). Removing a connector other charts use is refused (`409 InUse`).

### Patch Changes

- ea12351: `alta repo update` refuses an index generated before the one already cached, even when its signature holds: an old
  signed index can no longer bring back a version withdrawn since.
- b9027fe: `alta lint` checks a flow with the chart whose folder holds it (`<chart>/flows/<id>/`) before any other chart of the same id: a flow's agents and the blocks it requires are no longer read from an example that shares its chart's id.
- 6588a7e: `alta lint` refuses an MCP server whose `env` points npx or uvx at another registry or index, loads code first or
  trusts another certificate authority: every `NPM_CONFIG_*`, `UV_*`, `PIP_*`, `PYTHON*`, `LD_*`, `DYLD_*` variable and
  the proxy and certificate variables, so the consent's "runs <package>@<version> from npm" stays true.

## 0.10.0

### Minor Changes

- f21db1c: `alta decisions` (the owner's queue of decisions, `later`, `notify`) and `alta agreements` (`list`, `give`, `revoke`,
  `pause`, `resume`), through the machine's server (RFC 0022). `alta flow answer --pick <id,id>` keeps some of the
  items a step proposed; `--by` is gone: who answered is set by the server.
- 0744e82: The connections of a machine (RFC 0031): a module chart may say it is a connector (`connects { kind, directions? }`, rule `chart.connects`), and a catalog row says `listed`, `connects` and what the chart uses (`uses`); a space keeps what it uses each channel for and its layout (`channels`, rule `spaces.channels`, route `POST /api/spaces/<space>/channels/<provider>` and `alta space channel`); the machine's document lists its channels, sources and accounts (`connections`, `todo[].connection`, rule `system.connection`) and how far its first setup is (`setup`, rule `system.setup`). The demo machine's document has them.
- d65637b: The machine's main agent can lead the space `default` (RFC 0032). A system chart's `main.roles: { "default": "<role>" }`
  gives it that role (rule `chart.main-role`); a chart of space scope's `space.main` names a role of its own whose agent
  is the main agent where the main agent holds it. The machine's document says `spaces[].roles.<role>.through` and
  `spaces[].idle` (schema and descriptions). `spacesView` gives each space its `mainLead` and `idle`, and each instance
  `through`; a row of the catalog of a space says `onMain`. `alta status` names the main agent as the lead and whether
  its directing is on.
- 4b13289: A project's development team started on a request: `alta project ask <id> --space <space> "<request>"` (or `--file
  <path>`) shows the plan card of the new executor `project.run`, asks the owner's yes (or `--yes`), follows the run and
  prints the team's answer, whether it ends on a question, and the git state after. The server needs `--allow-projects`.
  The executors' reference describes `project.run`.
- eec455a: Projects (RFC 0029): a space lists its projects (`spaces.projects`), a module or content chart may say `space.scope: "project"` and install a kit with `project.kit` (rules `chart.project-scope`, `chart.project-kit`, `chart.project-mark`), the machine's document says each space's projects and a release's project (`system.project`), the check types `project` and `project-kit`, the Alta tools `project.list` and `project.read`, and `alta project add|list|rename|remove` with `--project` on `alta install` and `alta uninstall`.
- 5453cfb: A chart can fill a field from the computer: `suggest` on a text value (`computer.first_name`, `computer.full_name`, `answers.<key>`, `owner.<key>`). The question is still asked, with the suggestion in it.

### Patch Changes

- 0139745: A chart's own skill reaches an agent: in a chart with agents, a skill that no agent lists in its `skills` and no part
  `workflow.install` installs is refused (new rule `chart.skill-unlisted`). The check `skill` takes an optional `agent`,
  and the step of `agent.create` is proven only when the agent has each skill its entry lists. A todo of `alta.system/1`
  names the objects it is about (`objects`); `InstanceRow.todos` carries them for a page. `alta status --todo` says what
  each todo is about, and `alta status --space <id>` lists that space's releases.
- 0139745: `alta flow` names a flow of a space by the key it is started with: `alta flow list` shows `<space>--<flow>` and the space, `show`, `start`, `runs` and `approve` take the key or the flow's id with `--space <space>`, and every command it prints (start a run, approve, show) works as printed.
- 0139745: A step of an install plan that turns an automation on or off, and the todo and the decision that come from it (`alta install`, `alta status`, `alta decisions`), name the automation by the title its chart declares (`automations[].title`), its key only when it has none.
- 88e08d6: A Postgres already on the machine says which one it is on its choice: its version, what installed it, its port.
- a99d7e5: `alta upgrade` and `alta rollback` take `--space` and `--project`; a failed step prints its reason (the run's `message` or `error`) instead of "see the run journal"; a release whose steps did not all end well is said "recorded, not installed", never "installed".
- e651e01: A chart's own skill (`skills[]` `{ slug, path }`) may carry a `when`: it is given to its agents only while its value
  holds (a mission turned on), and is neither checked nor wanted otherwise; a `when` on a pinned skill is `chart.when`.
  `alta uninstall` prints the removal's own summary, which names the folder of the archive, and `alta install --yes`
  prints a step's notice under it, also when the step is already there.

## 0.9.1

### Patch Changes

- f2db1a6: `alta flow retry <run>`: a failed run goes on from the step that failed; what was done stays done.
- 44ed86e: `alta lint` says when an agent step of a shipped flow needs a tool its agent's `permissions.tools` refuses (`chart.flows`).

## 0.9.0

### Minor Changes

- a7700bc: `alta flow` starts, follows and answers the runs of a machine's flows from a terminal, through the machine's server (its flows API): `list`, `show`, `start <flow> name=value…` (a file input is a local path, streamed to the server first), `runs`, `status <run> [--watch]` (each step with its mark, what a waiting step asks and the exact command that answers it), `answer <run> <step[@item]> yes | no "<comment>" | --text | --files`, `cancel`, and `approve <flow> [--yes]` for a flow whose files changed since they were approved. `--json` prints the server's document.

### Patch Changes

- 7c83467: An installed chart no longer shows "Not read" because of a part that was already there when it was installed: the guard
  reads it. An automation whose last run failed shows as broken (`LastRunFailed`). A new chart's summary says that its
  author has not described it yet, instead of an instruction.
- 8d85983: `alta help` and the package description say what a chart is for: package an agent once; it runs anywhere, and keeps running.
- be6325e: `alta flow show` lists the secrets a flow's script steps need and whether each is set on the machine (never its value),
  and `alta flow start` refuses a flow whose secret is missing before anything starts, naming each secret and the file
  it goes in (`~/.local/state/alta/flows/secrets.env`, a line NAME=value, mode 600).
- 839017e: `alta upgrade` of a chart that ships a flow runs its `flow.add` part again when the flow's files changed (the proof
  `flow` compares the machine's copy with the release's chart), so the machine gets the new flow, approved. Agents an
  upgrade keeps stay "As wanted" at the new revision instead of "written for revision 1, not 2". The plan says, part by
  part, what is kept, changed, new or removed against the installed revision.
- 5ecb49f: `alta upgrade <chart> --yes` drives every part of the new revision of a chart the setup installed (one a quest of the
  game plays with `from`): it asks the server for the chart's install plan by name instead of stopping at "the server
  does not hold the release plan". `alta uninstall` stops before archiving a record whose undo plan the server does not
  serve. The server records no revision whose plan it would not serve (`PlanNotServed`).

## 0.8.0

### Patch Changes

- 032358d: An agent, an automation or an MCP server belongs to one installed chart: `alta install` refuses a chart that declares one another installed chart owns (naming the owner and what to rename) instead of saying "already there", and `alta uninstall` never puts away what another chart declares too. `alta chart new --kind agent` names the agent after the chart, its "next:" line says `alta lint ./<folder>` then `alta install ./<folder>`, and the proofs after `--yes` name the need a check proves instead of printing the chart's check twice.
- 37c989f: The consent step's lines no longer take the chart's title as their subject, so they read right for a plural title:
  "Asked by The core agents: …", "- Thinking with the Claude subscription", "- Messages sent to the local inbox"
  (French: « Demandé par … », « Réflexion avec … », « Messages envoyés … »). The `bindingLines` helper no longer takes a
  title.

## 0.7.0

### Minor Changes

- 793bc60: alta install, upgrade and uninstall take a chart folder: `alta install ./morning-brief` lints it, copies it to
  `~/.local/share/alta/charts/local/<id>/` and installs it through the machine's server; an id the server already reads
  from another folder is refused before anything is copied.

## 0.6.0

No changes in this release.

## 0.5.0

### Minor Changes

- d90bc7f: A new kind of document, `alta.app/0.1`: the manifest of an app for Alta OS (`alta-app.json`: its id, name, summary, version, page, icon, the entries of its left bar, its register, its docs). The SDK validates it (`checkApp`, rules `app.schema`, `app.unknown-key`, `app.id`, `app.text`, `app.version`, `app.view`, `app.icon`, `app.nav`, `app.register`, `app.docs`, `app.duplicate`) and `alta lint` checks it with its folder; a page that is not built yet is a warning there. RFC 0017, `docs/standards/alta-app-0.1.md`.

### Patch Changes

- aa8d371: The READMEs no longer say the packages are not on the registry.

## 0.4.0

### Minor Changes

- 98cd9d3: Breaking: the environment variables are named after Alta, not after the game. Every `WORLD_*` variable is now `ALTA_*`: `alta` reads `ALTA_TOKEN` and `ALTA_PORT` to reach a machine's server, `ALTA_CHARTS` for more chart folders, and `ALTA_SANDBOX`, `ALTA_BIN_PATH` and `ALTA_OPENCLAW` in the sandbox. `WORLD_HOME`, the home folder used in place of yours, becomes `ALTA_USER_HOME` (`ALTA_HOME` keeps its meaning). The old names are no longer read.
- 031fdaf: Breaking: the server's HTTP headers are named after Alta, not after the game. The token header `X-World-Token` is now `X-Alta-Token` (`alta` and `createAltaClient` send it), the signed header of hosted mode `X-World-Auth` is now `X-Alta-Auth` (same value, same signed string), and the page keeps its token in `sessionStorage["alta.token"]` instead of `"world.token"`. The old names are no longer read.
- 127a69c: Breaking: the protocol's check types are its own (RFC 0008). `entity`, `world`, `mission`, `seen` and `item` are Alta World's: `@altasystem/sdk/world` registers them on import, with their rules (`check.entity`, `check.world`, `check.seen`, now on World's errors page) and their descriptions; `@altasystem/sdk` alone refuses them with the entry to import (`check.type`). An app adds its own check types in code with `registerCheckType(def, info?)` (`AppCheckType`: `type`, `app`, `entry`, `answeredBy`, `problems`, …); nothing from a file adds one, and a chart's proof never uses one. `CHECK_TYPES` lists the protocol's types and the registered ones, each with its `space`. The executor `item.data`, which never ran, is removed.
  
  In `@altasystem/cli`, `alta template` shows the consent of a chart's install as the protocol gives it: `--consent` prints its words, and `--json` carries `consent` (title, text, asks, risk, needs, online services, repairs). The page of `alta lint` in the protocol's reference no longer lists World's `--game` option.
- 0a814ca: The channel provider `world` is now `inbox`: the local inbox, the messages a renderer on the machine shows, with no
  account and nothing leaving the machine. Its words no longer name a game ("The local inbox" / « La boîte de réception
  locale », "will send its messages to the local inbox"). A chart writes `"prefer": ["inbox"]`, `"accept": ["inbox"]`,
  `--bind channel=inbox`; the JSON schema, the fix of `chart.need-accept` and the provider table say `inbox`. The told
  journal's line for an inbox the owner saw says `where: "inbox"`. The engine's word stays `none`. `world` is no longer
  a provider: there is no alias.
- aff4f92: New format `alta.flow/0.1` (flows of work: steps done by agents, scripts and people, loops back and retries) and
  `alta.run/0.1`: `alta lint` checks a `flow.json` with the rules `flow.*`; `alta schemas` writes `alta.flow.schema.json`.
- 7a492c1: Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In
  `~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the
  server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC
  message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts`
  is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the
  condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type
  `seen`) is described by `@altasystem/sdk/world`.
- fa9b0d5: Published on npm from the repository's CI, with a provenance statement: `npm install --global @altasystem/cli`, `npm install @altasystem/sdk`.
- 83a3de7: `alta runtime test <id> --live` runs the conformance of `observe` (alta-runtime §3.2): once each conformance chart's
  agents are rendered, every agent is listed present and every automation listed, each with the chart's owner label
  (expect.json `observe.after`), or that list is `"unknown"`; two answers in a row are closed, equal and hold no model
  and no line of an agent's files. The executor `skill.install` takes an optional `chart` (the chart whose part runs
  it), so the runtime labels the skill.
- 92dea67: A quest may render a chart's install with `from` (`alta.game/0.3`, RFC 0003 §4): its steps are the chart's generated steps for the parts, sign-ins, needs, values and ready proofs it names, after its own steps, with its own words. New rules `quest.from`, `quest.from-step`, `quest.from-cover`, `quest.from-order` and the warning `env.charts`; `alta lint` checks `from` against the charts of the build's catalog and of the files checked.
- 044a548: Repairs at install: `repairPlan` and `repairLines` say, under the machine's policy, what a chart repairs by itself and reports (`safe` under `auto`) and what is always asked, with why. The consent step shows that block in English and French; `alta template` prints it, and `--json` gives `repairPolicy` and `repairs` (`class`, `alone`, `asked`).
  
  The risk reason `risk.repair-grant` now says what runs without asking, then is reported, and what stays asked, in words (no longer "if you allow it").
- 6c9d6cc: `alta repairs policy` shows the machine's repair policy (`auto` or `ask`, with what is wrong with the value in `system.toml` when it is neither: exit 1), and `alta repairs policy auto|ask` sets it through the machine's server (`POST /api/repairs/policy`), which writes the `repair` line of `~/.config/alta/system.toml` and nothing else. Next to the policy, `alta repairs policy` and `alta repairs list` show the machine switch as the guard job obeys it, `allow_repair = true` in `system.toml` (`allowRepair` in `GET /api/repairs`, which replaces `capOn`, the flag of the server that answered). `alta repairs list` shows each repair's class and the policy that applies to it; under `auto` a safe repair reads "repaired by itself, then reported".
- 6a24f81: A runtime manifest says where the runtime keeps its state: `home` (required, such as `~/.openclaw`) and, for a runtime
  that can keep a named second install on the same account, `profile` (`{ "home": "~/.openclaw-{profile}", "env":
  "OPENCLAW_PROFILE" }`). New rule `runtime.home`; the JSON schema has both fields. Breaking before 1.0: a manifest
  without `home` no longer passes. `alta runtime new` writes `home`, and its skeleton's `locate` answers
  `{ runtime: { home, profile? } }`.
- 54dd278: `alta status` reads this machine's state document (`alta.system/1`) from its server (`GET /api/system`): sync and health per release, `alta status <chart>` one line per object with what differs, `--todo` what is left to do, always with the time the document was computed; `--json` prints the document as served. The output `alta.status/1` is removed, with no alias. `--history <chart>` is unchanged.
- 66a709c: Breaking: the tools say which product they serve. `@altasystem/sdk` exports only the protocol (charts, steps, catalogs, repositories, runtimes, flows, the machine's document): `validate`, `explain`, `chartScaffold`, `CHART_SCAFFOLD_KINDS`, the registries (`registerKind`, `registerRules`, `registerSchemas`, …) and the protocol's rules and schemas. Alta World's formats move to `@altasystem/sdk/world`, which registers its kinds, rules, schemas, descriptions and explanations on import: `scaffold`, `GENRES`, `assemblePack`, `splitPack`, `signinPack`, `WORLD_RULES`, `WORLD_SCHEMAS`, `withFragments`, … Every rule carries its space (`RuleInfo.space`: `protocol` or `world`) and `ruleUrl` points to the errors page of that space. The protocol's texts name owners, steps and install plans, not the game.
  
  In `@altasystem/cli`, the World commands move under their app: `alta new` becomes `alta world new`, `alta dev` becomes `alta world dev`, and `alta template --renderer game` becomes `alta world template`; the old forms are gone. `alta chart new --kind` takes only the protocol's kinds (agent, team, module, skill, content). `alta lint` stays one command and links each problem to the errors page of its rule's space; its `--game` option is listed by `alta world help`. In the author MCP server, `genres` becomes `world_genres`, the World `scaffold` becomes `world_scaffold`, and `scaffold` now writes a chart.

### Patch Changes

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
- 607e921: A chart's install is computed as an install plan made of steps (`installPlan`, `core/charts/plan.ts`), which knows nothing of quests; the game renders it as its quests (`chartToQuests`, `planToQuests`, `core/quests/from-chart.ts`). The step ids, the order and the words are the same. `isGeneratedStepId` moves to `core/charts/plan-ids.ts` (the SDK exports it as before). The server's `POST /api/charts/template` and `POST /api/charts/rollback/plan` return the install plan as `plan` (in place of the quest fragment `fragment`), and `alta install`, `alta upgrade`, `alta rollback` and `alta uninstall` read it.
- 7278aef: `<alta-step-chain>` says "Step 3 of 6 done" with the step's own place among the steps, not the number of steps done.
  The counter of `<alta-quest-rail mode="on-demand">` says the place of the first step not done when none is current
  (only steps set aside are left), not "Step 1". The consent of a chart's generated install lists in its risk only the
  parts that this host applies (a hosted world never sees `base`).
- a7f8860: `alta status` prints the words of the statuses and reasons ("Not as wanted", "Broken", "A sign-in is missing") instead of their ids.

## 0.3.0

Not published yet. What changed since 0.2.0:

- `locality` and `external.services` on a chart (what it needs of the network), marketplace metadata (`publisher`,
  `homepage`, `keywords`, `categories`, `icon`, `changes`) and their lint rules.
- The index of a charts repository (`alta.index/0.1`) and the repositories file (`alta.repos/0.1`): rules `index.*` and
  `repos.*`, JSON schemas, read by `alta lint`.
- Attestations (`alta.attestation/0.1`) and their rules `attest.*`; the risk level computed from a chart.
- Commands: `alta search`, `alta pull`, `alta repo add|remove|update|index|sign`, `alta attest`, `alta verify`,
  `alta rollback`, `alta chart pin|unpin|inspect`, `alta status --history`. `alta template` prints the risk level and
  the network lines.

## 0.2.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
