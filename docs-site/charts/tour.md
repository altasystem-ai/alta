---
title: Deploy a team chart
type: tutorial
description: "A real team chart, end to end: two agents, MCP tools, events and two flows. Check it, read its install plan, package it, then install it and run it."
---

# Deploy a team chart

By the end of this page, a real team chart is on your disk, `alta lint` passes it, and you have read its install plan and packaged it. With a machine that runs Alta OS, it is installed and one of its flows has run.

The chart is a **support desk**. Every hour, an agent reads the new tickets in Linear through its MCP server and sorts them. Each sorted ticket becomes an event. A flow starts on every urgent ticket: an agent drafts the reply, a script checks it, the owner approves it. On Fridays, a second flow sums up the week.

<Prereqs time="30 minutes">

- Node 20 or later, and the `alta` command: [install the CLI](/start/install).
- `git`, to copy the example folder.
- To read, check and package (steps 1 to 11): nothing else. `alta lint` and `alta template` write nothing; `alta package` writes one archive next to the folder.
- To install and run (steps 12 and 13): a Mac where Alta OS runs ([Install a chart on a Mac](/start/first-install)) with the OpenClaw runtime, and the `flows-inngest` module installed on it. The module starts flows on events and at times, and runs on macOS only for now.

</Prereqs>

## 1. Get the folder and check it

The finished chart is in the repository's examples. Copy it, then check it:

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cp -r alta/examples/chart-team/support-desk .
alta lint support-desk
```

<!-- example: docs-site/.generated/tour/lint.txt -->
```text [Output]
(drawn from the CLI)
```

`alta lint` reads the chart and its two flows. It also says which runtimes the chart runs on, and what each one leaves out.

```text [support-desk/]
chart.json                                  what it is, asks for, does
README.md                                   for people; never parsed
agents/triage/SOUL.md, AGENTS.md            the triage agent
agents/writer/SOUL.md, AGENTS.md            the agent that drafts the replies
automations/triage-hourly.message.md        the hourly instruction
plugins/linear/plugin.json, mcp.json        the plugin that connects Linear
flows/answer-ticket/flow.json               the flow that starts on an urgent ticket
flows/answer-ticket/briefs/draft.md         the agent step's instruction
flows/answer-ticket/scripts/check-reply.mjs the script that checks the reply
flows/weekly-digest/flow.json               the Friday flow
flows/weekly-digest/briefs/sum-up.md
```

To start a team of your own instead, `alta chart new <name> --kind team` writes a skeleton with two sample agents. The steps below are the fields to fill in.

## What a chart does with MCP

A chart **holds** its MCP servers in plugins, and **gives** them to its agents. A server installs with the rest of the chart.

- A server comes in an [Agent Plugin](/marketplace/install-a-plugin), a folder under `plugins/`. Its `mcp.json` says where the server comes from (an npm or PyPI package at an exact version, or an online address) and which variables the owner must give. A plugin is found by being there, and each agent of the chart gets it. See [Install MCP servers](/charts/guides/mcp-servers).
- Each server becomes a step `mcp-<server>`, worked out by the engine: a proof that the runtime knows it, a repair, an undo. A secret goes from the page to the runtime's secret store, never in a command line or a file of the chart.
- An MCP tool is written `mcp.<server>.<tool>` in an agent's `tools`, like any other tool: `mcp.linear.list_issues`. The runtime turns it into its own name (OpenClaw: `linear__list_issues`). An agent that names tools of a server gets those and no other; one that names none gets them all. `alta lint` checks that a plugin brings the server.
- The address of an online server is declared by itself. What it sends off the machine is said in `external.services`, in the engine's extension: the consent step shows it.
- `mcp.alta.event_emit` is a tool of Alta's own MCP server, which no chart declares. It is given in the engine's extension, since only Alta OS has it. A chart whose agents have one of its tools gets a step, `alta`, placed first: it connects that server to the chart's agents. The tool lets an agent say an event without `shell.run`.

The limits are at the end of the page, in [What is missing today](#what-is-missing-today).

## 2. What it needs

Open `support-desk/chart.json`. Its first half is the [short format](/charts/concepts/anatomy); the second, under `extensions["ai.altasystem.engine"]`, holds what only Alta OS does: events, flows, required charts.

<!-- example: examples/chart-team/support-desk/chart.json#/extensions/ai.altasystem.engine/requires -->
```json [chart.json: extensions → ai.altasystem.engine → requires]
(drawn from the example)
```

`alta-os` is the base system. `flows-inngest` is the engine that listens to events and times: without it, a flow starts only by hand.

<!-- example: examples/chart-team/support-desk/plugins/linear/mcp.json -->
```json [plugins/linear/mcp.json]
(drawn from the example)
```

<!-- example: examples/chart-team/support-desk/plugins/linear/plugin.json -->
```json [plugins/linear/plugin.json]
(drawn from the example)
```

Linear's MCP server, online, in a plugin of its own. Its key is a secret: the header leaves its place open (`Bearer ${LINEAR_API_KEY}`), `asks` gives the words to ask for it with, and the install step asks for it.

<!-- example: examples/chart-team/support-desk/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

A channel that can write first. The chart names neither Telegram nor a model: the owner's choice is reused, and the sign-ins come with it. See [Needs](/charts/concepts/needs).

<!-- example: examples/chart-team/support-desk/chart.json#/extensions/ai.altasystem.engine/external -->
```json [chart.json: extensions → ai.altasystem.engine → external]
(drawn from the example)
```

Linear, what leaves the machine (messages, identifiers), and that a paid account is needed. The id `plugin-linear` makes it the service of the server `linear`, in place of the general one Alta would write.

## 3. The agents and their tools, MCP included

<!-- example: examples/chart-team/support-desk/chart.json#/agents -->
```json [chart.json: agents]
(drawn from the example)
```

Both agents get the plugin, and `tools` keeps what each one needs. The triage agent reads Linear and writes on the channel. The writer reads a ticket and writes a draft, but writes to nobody: `"channel": false`. `deny` always wins over `tools`.

One right is not in this list: saying an event. It is added to the triage agent in the engine's extension, `"agents": { "triage": { "tools": ["mcp.alta.event_emit"] } }`.

What the agent does with its tools is in its own files, as text:

<!-- example: examples/chart-team/support-desk/agents/triage/AGENTS.md -->
```md [agents/triage/AGENTS.md]
(drawn from the example)
```

`{{owner}}` in `SOUL.md` is replaced at install: a mark from a closed list of names, with no logic.

## 4. The hourly wake-up

<!-- example: examples/chart-team/support-desk/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

The engine turns it on at install and watches that it runs. A run may cost a model call: running it again is always asked.

## 5. The events the chart says

<!-- example: examples/chart-team/support-desk/chart.json#/extensions/ai.altasystem.engine/events -->
```json [chart.json: extensions → ai.altasystem.engine → events]
(drawn from the example)
```

On the machine, their name carries the chart's id: `chart.support-desk.ticket.triaged`. The machine refuses an event no installed chart declares, and a fact the chart does not list. An event holds facts (an id, a priority), never the text of a ticket or a secret.

Four ways to say it, all checked the same way:

| From | How |
|---|---|
| An agent | the tool `mcp.alta.event_emit` (step 3) |
| A flow step | `emits` in `flow.json` (step 6) |
| Your Node code | `emit("ticket.triaged", { ticket: "SUP-42", priority: "urgent" }, { chart: "support-desk" })` from `@altasystem/sdk/node` |
| A terminal or another language | `flows-inngest event emit …`, or `POST /api/events` on the machine's server |

The details are in [Emit events](/charts/guides/emit-events).

## 6. The flow that reacts to urgent tickets

A flow is work in steps done by agents, scripts and people. This one lives in the chart's folder:

<!-- example: examples/chart-team/support-desk/flows/answer-ticket/flow.json -->
```json [flows/answer-ticket/flow.json]
(drawn from the example)
```

**The trigger (`on`).** The flow starts on every `ticket.triaged` whose priority is `urgent`, with the ticket's id as its input. The pace settings become Inngest's:

| In the trigger | What it does | On Inngest |
|---|---|---|
| `"when": { "priority": "urgent" }` | only the events that hold these facts | the function's filter |
| `"key": "ticket"` | one count per ticket: each has its own `quiet` and its own limit | `key: event.data.ticket` |
| `"quiet": "2m"` | a ticket sorted three times in a minute starts one run, with the last event | `debounce` |
| `"limit": { "runs": 20, "per": "1h" }` | at most 20 starts per hour; the rest wait. `"over": "drop"` drops them | `throttle` (or `rateLimit`) |
| `"batch": { "max": 10, "wait": "60s" }` | one run for several events (never with `quiet`); not used here | `batchEvents` |

**The three steps.** The `writer` agent writes `reply`. The script reads the draft and gives a verdict: on a no, the `draft` step runs again with the comment (twice at most). The owner approves; their no also sends the run back to the draft. When they say yes, the step says `reply.approved`. A step that fails says nothing, and an event of a run never starts again the flow that said it.

The script gets a JSON document on its input and ends with a verdict line:

<!-- example: examples/chart-team/support-desk/flows/answer-ticket/scripts/check-reply.mjs -->
```js [flows/answer-ticket/scripts/check-reply.mjs]
(drawn from the example)
```

It runs with a constant argv (`node scripts/check-reply.mjs`), in the run's folder, without the rest of the engine's environment. A script is code: the owner approves it at install, file by file (step 12).

## 7. A flow at a set time

A trigger takes a schedule instead of an event:

<!-- example: examples/chart-team/support-desk/flows/weekly-digest/flow.json#/on -->
```json [flows/weekly-digest/flow.json: on]
(drawn from the example)
```

<!-- example: examples/chart-team/support-desk/flows/weekly-digest/flow.json#/steps -->
```json [flows/weekly-digest/flow.json: steps]
(drawn from the example)
```

Every Friday at 17:00, Paris time, the triage agent sums up the week. The inputs of a schedule are written in the flow: a flow that asks for a file does not start at a time. On Inngest, it is a `cron` trigger.

## 8. The steps, the proofs, a repair

The engine works out the steps for the plugin, the two agents and the automation, each with its proof and its repair. It cannot guess what to do of a flow, so the chart lists its two flows in one line, `"flows": ["flows/answer-ticket", "flows/weekly-digest"]`, and writes one part for each:

<!-- example: examples/chart-team/support-desk/chart.json#/extensions/ai.altasystem.engine/parts -->
```json [chart.json: extensions → ai.altasystem.engine → parts]
(drawn from the example)
```

- Each part names an action from a [closed list](/reference/standards/executors) and says how to undo it. A chart cannot add one.
- `"last": true` puts it after the steps worked out: `agent-writer` is the one that creates the writer. Each flow listed in `flows` has its part.
- Its `flow` proof holds while the flow is on the machine, valid and approved as it is. If a file changes, it fails and the agreement is asked again.

One check says more than the engine would:

<!-- example: examples/chart-team/support-desk/chart.json#/checks -->
```json [chart.json: checks]
(drawn from the example)
```

A triage that did not start two hours after its time is told to the owner, who is offered to run it again. See [Declare repairs](/charts/guides/repairs).

## 9. Break it to see what lint says

`alta lint` already passed in step 1. Two mistakes show what it catches. First, in `chart.json`, write a tool of the triage agent the way OpenClaw names it: `linear__get_issue` in place of `mcp.linear.get_issue`.

```sh [Terminal]
alta lint support-desk
```

<!-- example: docs-site/.generated/tour/lint-tool.txt -->
```text [Output]
(drawn from the CLI)
```

The `detail` line names the tool to write. Put `mcp.linear.get_issue` back, then have the last step of `flows/answer-ticket/flow.json` say an event the chart does not declare: `chart.support-desk.reply.sent`.

<!-- example: docs-site/.generated/tour/lint-event.txt -->
```text [Output]
(drawn from the CLI)
```

Put `chart.support-desk.reply.approved` back: `alta lint support-desk` ends again with `0 errors`.

## 10. See what installing does

`alta template` reads the chart and prints the plan, with no server and without writing anything:

```sh [Terminal]
alta template support-desk
alta template support-desk --consent
```

`--consent` prints the consent step, the one an app shows first. The risk level is computed from what the chart asks for, never declared:

<!-- example: docs-site/.generated/tour/consent.en.txt -->
```text [Output]
(drawn from the CLI)
```

The risk is high because the triage agent runs by itself every hour with an online model, and more than prompts leaves the machine. With no machine to read, `alta template` shows each need with the first provider that fits: Claude for the model, and Telegram for the channel.

To see which runtime it runs on, `alta chart plan` tries another one. Its first five lines say it:

```sh [Terminal]
alta chart plan support-desk --runtime hermes | head -5
```

<!-- example: docs-site/.generated/tour/plan-hermes.txt -->
```text [Output]
(drawn from the CLI)
```

`degraded` means that the chart installs, without the parts it names. On Hermes Agent, the triage agent loses `channel.send`, which that runtime does not have, and the writer loses `fs.read` and `fs.write`, which it gives only together with `fs.edit` and `fs.patch`. A permission is left out, never widened. On OpenClaw, the same command ends with `result: ok`. See [Degradation](/runtimes/#degradation).

## 11. Package it

```sh [Terminal]
alta package support-desk
```

<!-- example: docs-site/.generated/tour/package.txt -->
```text [Output]
(drawn from the CLI)
```

The tree digest is what the library pins for a published chart, with a full commit. It depends only on the files of the folder: an unchanged copy of the example gives the same one. The command prints the archive's full path; it is shortened to `./` here.

## 12. Install it

On the Mac that runs Alta OS:

**a. Read the plan, then run it.**

```sh [Terminal]
alta install ./support-desk          # copies the folder for the server, prints the plan, installs nothing
alta install ./support-desk --yes    # runs each part, in order
```

Write `./support-desk`: a bare `support-desk` is read as the name of a chart in a catalog, not as this folder.

The plan lists the charts it requires, the sign-ins of the providers bound (Claude, Telegram), then the parts: `alta`, which connects Alta's own MCP server, the `linear` MCP server, the agents, the automation and the two flows. The card of each `flow.add` part lists every file of the flow with its digest, and says what starts it (the event, the schedule). Agreeing approves those files: the script and the triggers then run without a second question.

The command does not take a secret or a code. At a step that asks for one (here the Linear API key of the `linear` server, and a provider's sign-in when it is not connected yet), it stops and says to give it in the app. Type it in the app's password field, then run the command again: the steps already done answer `already there`.

**b. Look at the state.**

```sh [Terminal]
alta status support-desk     # each part, MCP servers included: as installed? working?
flows-inngest status         # the engine, and the flows it serves
```

## 13. Run it

No need to wait for a real ticket: say the event yourself.

```sh [Terminal]
flows-inngest event emit chart.support-desk.ticket.triaged ticket=SUP-42 priority=urgent customer=c_981 --source support-desk
```

Two minutes later (`quiet`), a run of `answer-ticket` starts. Follow it, then answer the owner's step:

```sh [Terminal]
alta flow runs                                 # the runs, and the one waiting for a person
alta flow answer <run> approve yes             # or: no "Too long, get to the point."
flows-inngest event list chart.support-desk    # ticket.triaged, then reply.approved
flows-inngest dashboard                        # the address of Inngest's interface, run by run
```

A no sends the run back to the `draft` step with your comment. The Friday flow can also be started by hand: `alta flow start weekly-digest period="the last 7 days"`.

To remove the chart: `alta uninstall support-desk` undoes each part in reverse order. The runs stay.

## Write the chart with your coding agent

`alta mcp --author --root <folder>` runs an MCP server for your coding agent (Claude Code, Cursor…): it creates, writes and checks charts in that folder, without running a command, without the network and without writing anywhere else. It is not in the npm package yet: it runs from a clone of the repository. See [Use with an AI agent](/start/agents).

## If something fails

| What you see | Why | What to do |
|---|---|---|
| `[chart.core]`, `… is not a tool` | a tool is written with the runtime's own name | write `mcp.<server>.<tool>` (<ErrorRef id="chart.core" />) |
| `[chart.flows]` | a flow names an event the chart does not declare, or has no `flow.add` part | read the `detail` line (<ErrorRef id="chart.flows" />) |
| `result: degraded` in the plan | the runtime does not give an agent every tool the chart allows | read the tools it names; install it on a machine whose runtime is OpenClaw to keep them all |
| `alta install` stops at a required chart | `flows-inngest` is not on the machine | install the module first, then run the command again |
| the event is said and no run starts | no engine listens: the local engine starts a flow only by hand | `flows-inngest status` |

## What is missing today

- **An MCP server that signs in with OAuth** is not covered: the plugin asks for a key (a header or a variable). A server whose only sign-in is in a browser is still registered by hand.
- **`alta lint` does not know the tools of an MCP server.** A mistyped server is a warning (<ErrorRef id="chart.mcp-tool" />), but a mistyped tool (`mcp.linear.list_issue`) passes, and the mistake is found when the agent runs.
- **A flow starts by itself only with Inngest.** The local engine runs the same steps, but only when a person starts the run. The `flows-inngest` module runs on macOS only for now.
- **Hermes Agent runs this team with fewer tools.** `alta lint` names them after `runs on:`. OpenClaw gives them all.

<NextSteps :items="[
  { title: 'Emit events', text: 'Declare an event, say it from an agent, a flow or code, and set the pace of the starts.', link: '/charts/guides/emit-events', kind: 'guide' },
  { title: 'Ship flows and triggers', text: 'The flow in the folder, its part, its agreement.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a chart repository.', link: '/marketplace/publish', kind: 'guide' },
]" />
