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

| Number | Title | State |
|---|---|---|
| [0001](0001-locality-and-external-services.md) | Locality and external services | comment |
| [0002](0002-onboarding-only.md) | A guide that shows some steps of a quest (`only`) | accepted |
| [0003](0003-onboarding-is-the-chart-install.md) | The onboarding is the install of the chart `alta-os` | accepted |
| [0004](0004-reconciliation.md) | Reconciliation: two axes, one document per machine, automatic repair | accepted |
| [0005](0005-onboarding-options.md) | Onboarding options: an `embeddings` need, a step "Options", two optional charts | accepted |
| [0006](0006-flows.md) | Flows: work that goes through steps done by agents, scripts and people | draft |
| [0007](0007-chart-extensions.md) | Chart extensions: a chart that does not derive from the game | accepted |
| [0008](0008-app-check-types.md) | Check types of an app, registered in code | accepted |
| [0009](0009-app-step-kinds.md) | Step kinds of an app, registered in code | accepted |
| [0010](0010-flows-console.md) | Flows on the machine, run titles, who is asked, and the flows API | draft |
| [0011](0011-inngest-engine.md) | Inngest is the engine of flows; other workflow tools are services | draft |
| [0012](0012-charts-ship-flows.md) | A chart ships its flows; a flow is started by what arrives | draft |
| [0013](0013-events.md) | Events of the machine, and a flow that starts on one | draft |
| [0014](0014-flow-starts.md) | How a flow's starts are paced, and a start at a time | draft |
| [0015](0015-database-need.md) | A `database` need: the store a chart keeps its data in | draft |
| [0016](0016-chart-mcp-servers.md) | A chart declares its MCP servers, and installs them like any part | draft |
| [0017](0017-alta-os-app-and-apps.md) | One desktop app, Alta OS; Alta World and Alta Company are apps on it (`alta.app/0.1`) | draft |
| [0018](0018-guide-screens.md) | A setup as a few screens, and choices that show what is coming | draft |
| [0019](0019-chart-previews-speech-soon.md) | What a catalog shows before a chart is added: previews, a voice and a transcription, and charts to come (`previews`, `speech`, `transcription`, `soon`) | accepted |
| [0020](0020-spaces-and-chart-instances.md) | Spaces, and a chart installed once per space | draft |
| [0021](0021-space-knowledge.md) | What a space knows: a profile of blocks the owner confirms, and documents its agents share | draft |
| [0022](0022-decisions-queue.md) | One queue of decisions, standing agreements with limits, and a budget of messages to the owner | draft |
| [0023](0023-agent-threads.md) | Threads between agents of different charts in the same space | draft |
| [0024](0024-each-over-a-list.md) | A step per item of a list a step writes (`each` on a name a step writes, `items.json`) | draft |
| [0025](0025-learned-skills.md) | A skill made on the machine, kept by revision, and the agent that gets it (`alta.skill/0.1`, a flow's `skills`, `skill.give`) | accepted |
| [0027](0027-agent-skills.md) | The skills an agent of a chart gets (`agents[].skills`) | accepted |
| [0028](0028-a-mind-per-agent.md) | A mind per agent: its tier, Gemini, and the model each agent is given (`tier`, the provider `gemini`, `bind { primary }`) | accepted |
| [0029](0029-projects.md) | Projects: the folders a space works on, and charts installed once per project (`projects`, scope `project`, kits) | accepted |
| [0030](0030-agent-skills-proven.md) | The skills of a chart reach an agent, and are proven (`chart.skill-unlisted`, `skill { agent }`, `todo[].objects`) | accepted |
| [0031](0031-machine-connections.md) | The connections of a machine: connectors, the channels a space uses, the machine's connections and first setup (`connects`, `channels`, `connections`, `setup`) | accepted |
| [0032](0032-main-agent-leads-default.md) | The machine's main agent leads the space `default`, and its directing is an option (`main.roles`, `space.main`, `through`, `idle`) | accepted |
| [0033](0033-a-lock-per-target.md) | A lock per target: the team of a project no longer stops the machine (`lock`) | accepted |
| [0034](0034-activity-and-cap.md) | What the agents of a space did on a day, and a cap on their messages (`alta.activity/0.1`, `agent.capped`, `[activity]`) | accepted |
| [0036](0036-phones.md) | Phones: an agent step drives one phone, through the engine's guards (`phones`, `phone.see`, `phone.act`, a step's `phone`, `alta.system/1` `phones`) | draft |
| [0037](0037-bundles.md) | Bundles: a whole service in one install (`kind: "bundle"`, `members` in `alta.system/1`) | accepted |
| [0035](0035-mcp-when-and-space-names.md) | An MCP server under a value reaches the network only then, and an agent names it by the space's name (`mcp.<server>.when`, `RenderInput.tools`) | accepted |
