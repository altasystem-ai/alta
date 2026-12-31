# RFCs: changing a format

The formats in [`docs/standards/`](../docs/standards/README.md) are a contract with every author and every program
that reads their files. A change to them starts as an RFC (request for comments), so that the people it affects can
read it before it lands.

## When you need one

- a new field, kind, value or rule in a format (`alta.chart`, `alta.game`, `alta.universe`, the index, ...);
- a new entry in a closed list (an executor, a check type, a route, an action);
- a new schema string, or a change of what a version means;
- anything that makes a file valid today invalid tomorrow.

You do not need one for a bug fix that makes the code match its format page, for a clearer error message, or for
docs.

## How it goes

1. **Open an issue** with the problem and a real example: what you wanted to write, and why the format cannot say it.
2. **Copy [`0000-template.md`](0000-template.md)** to `rfcs/0000-my-change.md` and open a pull request. Keep the
   number `0000`; a maintainer gives it its number when it is accepted for comment.
3. **Comment period**: at least two weeks from the moment a maintainer labels it ready for comment. Change the text
   as the discussion goes; say what changed at the bottom.
4. **Before it is merged**: a reference implementation (the validator in `core/`, the rule in the SDK with its fix
   and errors anchor, the JSON schema, the generated reference), conformance examples under `examples/`, the format
   page updated, and the versioning rule of [`docs/oss/SPEC-VERSIONING.md`](../docs/oss/SPEC-VERSIONING.md)
   respected. The implementation can be in the same pull request or a linked one.
5. **Decision** by the maintainers of the format, by lazy consensus; see [GOVERNANCE.md](../GOVERNANCE.md). A
   declined RFC is merged too, with status `declined` and the reason, so the idea is not lost.

## States

`draft` → `comment` → `accepted` → `implemented`, or `declined`, or `withdrawn`. The state is the first line of the
RFC's header table.

## Index

One row per RFC, in the order of their numbers. The state is the one its file gives. "Main formats" names the formats
an RFC is mostly about; its header lists every format it touches. No file carries the number 0026.

| RFC | The idea | Main formats | State |
|---|---|---|---|
| [0001](0001-locality-and-external-services.md) | Locality and external services | `alta.chart/0.1` | comment |
| [0002](0002-onboarding-only.md) | A guide shows some steps of a quest (`only`) | `alta.onboarding/0.3` | accepted |
| [0003](0003-onboarding-is-the-chart-install.md) | The onboarding is the install of the chart `alta-os` | `alta.chart/0.1`, `alta.onboarding/0.3` | accepted |
| [0004](0004-reconciliation.md) | Reconciliation: two axes, one document per machine, automatic repair | `alta.system/1` | accepted |
| [0005](0005-onboarding-options.md) | Onboarding options: an `embeddings` need, two optional charts | `alta.chart/0.1` | accepted |
| [0006](0006-flows.md) | Flows: steps done by agents, scripts and people | `alta.flow/0.1`, `alta.run/0.1` | draft |
| [0007](0007-chart-extensions.md) | Chart extensions: a chart no longer derives from the game | `alta.chart/0.1` | accepted |
| [0008](0008-app-check-types.md) | Check types of an app, registered in code | the steps' check types | accepted |
| [0009](0009-app-step-kinds.md) | Step kinds of an app, registered in code | the steps' kinds | accepted |
| [0010](0010-flows-console.md) | Flows on the machine: run titles, who is asked, the flows API | `alta.flow/0.1`, `alta.run/0.1` | draft |
| [0011](0011-inngest-engine.md) | Inngest is the engine of flows | `alta.flow/0.1` | draft |
| [0012](0012-charts-ship-flows.md) | A chart ships its flows (`flows`) | `alta.chart/0.1`, `alta.flow/0.1` | draft |
| [0013](0013-events.md) | Events of the machine, and a flow that starts on one | `alta.event/0.1`, `alta.flow/0.1` | draft |
| [0014](0014-flow-starts.md) | How a flow's starts are paced (`on[].quiet`, `on[].limit`, `on[].schedule`) | `alta.flow/0.1` | draft |
| [0015](0015-database-need.md) | A `database` need: the store a chart keeps its data in | `alta.chart/0.1` | draft |
| [0016](0016-chart-mcp-servers.md) | A chart declares its MCP servers (`mcp`) | `alta.chart/0.1`, `alta.runtime/0.1` | draft |
| [0017](0017-alta-os-app-and-apps.md) | One desktop app, Alta OS, and apps on it | `alta.app/0.1` | draft |
| [0018](0018-guide-screens.md) | A setup as a few screens (`screens`) | `alta.chart/0.1`, `alta.onboarding/0.3` | draft |
| [0019](0019-chart-previews-speech-soon.md) | What a catalog shows before a chart is added (`previews`, `speech`, `transcription`, `soon`) | `alta.chart/0.1` | accepted |
| [0020](0020-spaces-and-chart-instances.md) | Spaces, and a chart installed once per space | `alta.spaces/0.1` | draft |
| [0021](0021-space-knowledge.md) | What a space knows: a profile and documents | `alta.profile/0.1`, `alta.document/0.1` | draft |
| [0022](0022-decisions-queue.md) | One queue of decisions, standing agreements, a budget of messages | `alta.decisions/0.1`, `alta.agreements/0.1` | draft |
| [0023](0023-agent-threads.md) | Threads between agents of different charts | `alta.thread/0.1` | draft |
| [0024](0024-each-over-a-list.md) | A step per item of a list a step writes (`each`) | `alta.flow/0.1`, `alta.run/0.1` | draft |
| [0025](0025-learned-skills.md) | A skill made on the machine, kept by revision (`skill.give`) | `alta.skill/0.1` | accepted |
| [0027](0027-agent-skills.md) | The skills an agent of a chart gets (`agents[].skills`) | `alta.chart/0.1` | accepted |
| [0028](0028-a-mind-per-agent.md) | A mind per agent: its tier, and the provider `gemini` | `alta.chart/0.1`, `alta.runtime/0.1` | accepted |
| [0029](0029-projects.md) | Projects: the folders a space works on (`projects`) | `alta.spaces/0.1`, `alta.chart/0.1` | accepted |
| [0030](0030-agent-skills-proven.md) | The skills of a chart reach an agent, and are proven | `alta.chart/0.1`, `alta.system/1` | accepted |
| [0031](0031-machine-connections.md) | The connections of a machine (`connects`, `channels`) | `alta.chart/0.1`, `alta.spaces/0.1`, `alta.system/1` | accepted |
| [0032](0032-main-agent-leads-default.md) | The machine's main agent leads the space `default` | `alta.chart/0.1`, `alta.spaces/0.1` | accepted |
| [0033](0033-a-lock-per-target.md) | A lock per target (`lock`) | the table of executors | accepted |
| [0034](0034-activity-and-cap.md) | What the agents of a space did on a day, and a cap on their messages | `alta.activity/0.1` | accepted |
| [0035](0035-mcp-when-and-space-names.md) | An MCP server under a value reaches the network only then; an agent names it by the space's name (`mcp.<server>.when`) | `alta.chart/0.1`, `alta.runtime/0.1` | accepted |
| [0036](0036-phones.md) | Phones: an agent step drives one phone | `alta.runtime/0.1`, `alta.flow/0.1` | draft |
| [0037](0037-bundles.md) | Bundles: a whole service in one install (`kind: "bundle"`) | `alta.chart/0.1`, `alta.system/1` | accepted |
| [0038](0038-account-sign-ins.md) | The sign-ins of a machine: what a chart asks, their state, renewing them | `alta.system/1`, `alta.spaces/0.1` | accepted |
| [0039](0039-accounts-rotation-fallback.md) | Several accounts per provider used in turn, an agent's own fallback, providers (AIs and channels) a chart declares | `alta.system/1`, `alta.chart/0.1`, `alta.runtime/0.1` | draft |
| [0040](0040-channels-add-up.md) | The channels add up, one of them is the default | `alta.system/1`, `alta.spaces/0.1` | accepted |
| [0041](0041-alta-keeps-who-is-paired.md) | Alta keeps who is paired, and tells the runtime where automatic messages go | `alta.runtime/0.1`, `alta.chart/0.1` | accepted |
| [0042](0042-projects-context.md) | The context of a project: what its sessions share | `alta.spaces/0.1`, `alta.runtime/0.1` | accepted |
| [0043](0043-dashboards.md) | Dashboards made by agents | `alta.dashboard/0.1`, the table of routes | accepted |
| [0044](0044-sessions.md) | Sessions: an owner talks with an agent and follows it live; the runtime side is ACP | `alta.runtime/0.1`, the table of routes | accepted |
| [0045](0045-automations.md) | Automations: what the agents do on their own, seen, made and kept by project | `alta.runtime/0.1`, the table of routes | accepted |
| [0046](0046-agent-instructions-repair.md) | The engine's rules in the main agent's instructions, checked and put back by themselves (`instructions`, `instructions.restore`) | the steps' check types, the repair kinds of `alta.chart/0.1`, the table of executors | accepted |
| [0047](0047-project-chart-automations.md) | A chart installed in a project declares its automations (`agent: "role:<role>"`) | `alta.chart/0.1`, `alta.runtime/0.1`, the table of executors | accepted |
| [0048](0048-listen-to-the-runtime.md) | The engine listens to the runtime (`events`), and its caps hold inside it (`limits.set`) | `alta.runtime/0.1`, `alta.event/0.1`, `alta.activity/0.1`, the repair kinds of `alta.chart/0.1` | accepted |
| [0049](0049-learned-skills-come-up.md) | Skills the agents learn come into the store (`skill.learned`), by revision, and can be given to another agent | `alta.runtime/0.1`, `alta.skill/0.1`, `alta.event/0.1` | accepted |
| [0050](0050-back-to-a-runtime-that-worked.md) | A runtime that a new version broke goes back to the one that worked (`runtime.keep`, `runtime.rollback`) | `alta.runtime/0.1`, the repair kinds of `alta.chart/0.1`, the table of executors | accepted |
| [0051](0051-background-lines.md) | The app opens once everything it needs is there, a line in the background goes on behind (`background`, `lock: "none"`) | `alta.onboarding/0.3`, the table of executors | accepted |
| [0052](0052-several-actions-at-once.md) | Several actions at once, what a person does first (`todo`), one topic per agent (`channel.topics`), a channel without directions | the table of executors, the plan card, `alta.chart/0.1`, `alta.spaces/0.1`, `alta.system/1` | accepted |
| [0053](0053-one-channel-per-agent.md) | One channel per agent on the owner's own server (`channel.rooms`), what only a person may do or say first (`waits`, `choices`, `pairs`, `on`) | the table of executors, the plan card, `alta.runtime/0.1` | accepted |
| [0054](0054-the-owners-messages-on-a-channel.md) | The owner's own messages on a channel, read by their main agent (`channel.read`), and one WhatsApp group per agent (`channel.topics`) | the table of executors, the plan card, `alta.runtime/0.1` | accepted |
| [0055](0055-values-in-groups.md) | Values that go together under one title (`groups`) | `alta.chart/0.1` | accepted |
| [0056](0056-personalise-a-chart-in-conversation.md) | A chart is personalised in a conversation once it is installed (`personalize`) | `alta.chart/0.1` | accepted |
| [0057](0057-what-a-chart-makes.md) | What a chart makes, in blocks the engine lays out (`output`), and what its owner adds to it | `alta.chart/0.1` | accepted |
| [0058](0058-a-question-for-one-answer.md) | A question asked for one answer of another only (`values.<id>.when`, `screens.questions[].when`) | `alta.chart/0.1`, `alta.onboarding/0.3` | accepted |
| [0059](0059-a-time-of-day.md) | An hour of the day as a kind of value (`time`), and a question of a screen shown for one answer (`asks[].when`) | `alta.chart/0.1`, `alta.onboarding/0.3` | accepted |
| [0060](0060-what-the-machine-has.md) | What the machine has already, said in the question: folders (`ideas`), downloads, a preview per language | `alta.chart/0.1`, `alta.onboarding/0.3` | accepted |
| [0061](0061-partial-joins.md) | A join goes on without the items whose steps failed (`steps[].partial`) | `alta.flow/0.1` | accepted |
| [0062](0062-an-agent-made-by-talking.md) | An agent is made by talking: a draft the engine checks, then a chart of the owner's own | `alta.agent-draft/0.1`, `alta.runtime/0.1` | accepted |
| [0063](0063-pages-of-an-output.md) | Where a page of an output starts, and its title (`editions.<id>.sections[].page`) | `alta.chart/0.1` | accepted |
| [0064](0064-a-need-asked-by-a-value.md) | A need asked by a value of the chart, in its own words (`needs.<id>.from`) | `alta.chart/0.1` | accepted |
| [0065](0065-a-choice-another-answer-rules-out.md) | A choice of a guide an earlier answer rules out is greyed, with its reason (`off`) | `alta.onboarding/0.3` | accepted |
| [0066](0066-the-ranking-of-a-search.md) | Who ranks what the memory finds: the need kind `rerank`, a provider that works `beside` another, a question drawn as a switch | `alta.chart/0.1`, `alta.system/1`, `alta.onboarding/0.3` | accepted |
| [0067](0067-a-model-brought-by-a-line.md) | The local AI model a line of the install downloads, by the machine's memory, and a line whose download came before (`models`, `there`) | `alta.onboarding/0.3` | accepted |
| [0068](0068-where-a-section-is-shown.md) | A section of an output shown in some renderings only (`sections.<id>.renderings`) | `alta.chart/0.1` | accepted |
| [0069](0069-a-dashboard-a-flow-writes.md) | A dashboard in a chart instance's own folder, written by a script step of a flow (`c~<chart>~<name>`) | `alta.dashboard/0.1` | accepted |
| [0070](0070-the-sign-ins-of-a-chart-are-read.md) | A chart's own sign-ins read in the machine's document (`connection/signin-<id>`) | `alta.system/1` | accepted |
| [0071](0071-the-secrets-of-a-flow.md) | A password or key a flow needs is asked by the chart's install (`flow.secret`, `flow-secret`) | `alta.chart/0.1` | accepted |
| [0072](0072-downloads-before-their-turn.md) | What a line of the install downloads before its turn, beside the line being installed (`ahead`, `module.download`, a module's `download` script) | `alta.onboarding/0.3`, `alta.chart/0.1` | accepted |
| [0073](0073-agent-plugins.md) | Agent Plugins in a chart, and a plugin installed alone | `alta.chart/0.1` | draft |
| [0074](0074-more-breakdowns-repaired-alone.md) | More breakdowns repaired alone: settings that cannot be read (`runtime.settings`), a full disk (`disk`, `disk.clean`), a service the system dropped | `alta.chart/0.1`, `alta.runtime/0.1` | accepted |
| [0075](0075-a-program-from-npm.md) | A program that comes from npm (`pkg.install`, kind `npm`), and the sign-in tool `plaud` | the table of executors, the table of sign-in tools | accepted |
| [0076](0076-a-channel-that-gave-up-is-started-again.md) | A channel that gave up after an outage is started again (`channel.reconnect`), a channel says whether it runs, a proof that could not be read is read again at the next round | `alta.chart/0.1`, `alta.runtime/0.1`, `alta.system/1` | accepted |
| [0077](0077-the-memory-is-read-not-its-marker.md) | The memory is there, with its program, its brain and its models (`memory`), and a download of the engine that fails ends its step | the steps standard, used by `alta.chart/0.1` | accepted |
| [0078](0078-alta-automations-follow-its-versions.md) | Alta's own automations follow its versions: the text nobody changed is replaced alone (`automations.follow`), one more command waits for an agreement (`automations`, `UpdateAsks`) | `alta.chart/0.1`, `alta.system/1` | accepted |
| [0079](0079-a-need-kept-apart.md) | A need kept apart from another one of the same kind (`apart`): never its provider, and bound only by a pick when it is optional | `alta.chart/0.1` | accepted |
| [0080](0080-a-short-agent-chart.md) | A short core for Agent Chart: one page, everything else in extensions; the steps, proofs and repairs of an agent and of an automation are worked out | `alta.chart/0.2` | accepted |
| [0081](0081-sixteen-flows-in-a-chart.md) | A chart ships up to sixteen flows (`flows`, 1 to 16) | `alta.chart/0.2` | accepted |
| [0082](0082-the-voice-of-the-owner.md) | The voice of the owner is learnt and recognised on the machine (`owner-voice.learn`, `owner-voice.forget`, `ownerVoice`) | `alta.system/1` | accepted |
| [0083](0083-the-memory-a-chart-keeps.md) | The memory a chart keeps for its owner: one document its flows write, the flows its page starts (`extensions["alta.os"].memory`), and the page Memory of the app | `alta.memory/0.1`, `alta.os` | accepted |
| [0084](0084-the-memory-is-in-gbrain.md) | The memory of a space is in GBrain: how its pages are written there, the state a chart keeps beside them, and the page Memory reading both | `alta.memory/0.2` | accepted |
| [0085](0085-a-sentence-added-to-a-page.md) | A sentence the owner adds to a page of the memory: the other names and the facts of a page as GBrain keeps them, and the flow a chart names to keep what the owner adds (`extensions["alta.os"].memory.note`) | `alta.os`, `alta.memory/0.2` | accepted |
| [0086](0086-an-agent-that-answers-aloud.md) | An agent that answers aloud: the field `voice` of an agent names a speech need, the capability `voice` of a runtime, and the words of a video transcribed on the machine | `alta.chart/0.2`, `alta.runtime/0.1` | accepted |
| [0087](0087-an-agent-has-its-own-place-on-a-channel.md) | An agent has its own place on a channel: the step `place-<agent>` of an install, the channels where a runtime gives places (`places`), and the check `channel { id, agent }` | `alta.chart/0.2`, `alta.runtime/0.1` | accepted |
| [0088](0088-a-repair-is-tried-again-later.md) | A repair that failed three times is tried again every six hours, as long as its incident is open | `alta.chart/0.2` | accepted |
| [0089](0089-settings-of-a-mac-that-restarts-alone.md) | Four more panes of System Settings a step may open (`mac.open-pane`): `filevault`, `users`, `energy`, `login-items`; and whether macOS installs its new versions by itself (`mac.updates`) | the closed table of executors | accepted |
| [0090](0090-a-version-left-stays-left.md) | A version the owner went back from is not installed again by itself (`left` in the release record) | `alta.chart/0.2` | accepted |
| [0095](0095-alert-modes.md) | Alert modes: agents always write, and the owner's mode decides what alerts now, what waits for the next brief and what is only there to be read | `alta.alerts/0.1`, `alta.runtime/0.1` | draft |
| [0096](0096-what-a-step-says-in-both-languages.md) | What a step says, in both languages: its note, its refusal and why it failed (`Said`); the block a step waits for, the count of a pick and the step that failed have their own fields | `alta.flow/0.1`, `alta.run/0.1` | accepted |
| [0097](0097-a-backup-every-night.md) | A backup every night, turned on with the disk chosen, on or off by itself (`backup.schedule`) | the closed table of executors | accepted |
| [0098](0098-paired-devices.md) | A phone or another device paired with the server: a code shown once, a token per device, a host of its own that serves a closed list of paths | new `alta.devices/0.1` | draft |
| [0099](0099-the-room-an-install-takes.md) | The room a line of the install takes on the disk, beside what it downloads (`disk`) | `alta.onboarding/0.3` | accepted |
