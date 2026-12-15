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

```text [Output]
ok   support-desk (chart)
     runs on: openclaw
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 0 errors, 1 warning
```

`alta lint` reads the chart and its two flows. The warning is expected: the example's `source` holds zeros until the chart is published from git ([Publish a chart](/marketplace/publish)).

```text [support-desk/]
chart.json                                  what it is, asks for, does
README.md                                   for people; never parsed
agents/triage/SOUL.md, AGENTS.md            the triage agent
agents/writer/SOUL.md, AGENTS.md            the agent that drafts the replies
automations/triage-hourly.message.md        the hourly instruction
flows/answer-ticket/flow.json               the flow that starts on an urgent ticket
flows/answer-ticket/briefs/draft.md         the agent step's instruction
flows/answer-ticket/scripts/check-reply.mjs the script that checks the reply
flows/weekly-digest/flow.json               the Friday flow
flows/weekly-digest/briefs/sum-up.md
```

To start a team of your own instead, `alta chart new <name> --kind team` writes a skeleton with two sample agents. The steps below are the sections to fill in.

## What a chart does with MCP

A chart **declares** its MCP servers, and **allows** their tools to its agents. A server installs like any other part.

- A server is declared in the chart's `mcp` field: where it comes from (an npm or PyPI package at an exact version, or an online address), its configuration, and the secrets the owner must type. See [Install MCP servers](/charts/guides/mcp-servers).
- Each server becomes a part `mcp-<server>`: a plan card, the owner's agreement, a proof that the runtime knows it, a repair, an undo. A secret goes from the page to the runtime's secret store, never in a command line or a file of the chart.
- An MCP tool is written `mcp.<server>.<tool>` in an agent's `permissions.tools.allow`, like any Alta tool: `mcp.linear.list_issues`. The runtime turns it into its own name (OpenClaw: `linear__list_issues`). A tool that is not listed is refused, and `alta lint` checks that the server is declared.
- What the server sends off the machine is declared in `external.services`: the consent step shows it, and `alta lint` checks it against `locality`.
- `mcp.alta.event_emit` is a tool of Alta's own MCP server, which no chart declares. A chart whose agents allow one of its tools gets a generated part, `alta`, placed before every other part: it connects that server to the chart's agents. The tool lets an agent say an event without `shell.run`.

The limits are at the end of the page, in [What is missing today](#what-is-missing-today).

## 2. What it needs

Open `support-desk/chart.json`. Five sections say what the chart needs before it does anything.

<!-- example: examples/chart-team/support-desk/chart.json#/requires -->
```json [chart.json: requires]
(drawn from the example)
```

`alta-os` is the base system. `flows-inngest` is the engine that listens to events and times: without it, a flow starts only by hand.

<!-- example: examples/chart-team/support-desk/chart.json#/mcp -->
```json [chart.json: mcp]
(drawn from the example)
```

Linear's MCP server, online. Its key is a secret: the header says where it goes (`Bearer secret:key`), and the install step asks for it.

<!-- example: examples/chart-team/support-desk/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

A mind to think with, and a channel that can write first. The chart names neither Claude nor Telegram: the owner's choice is reused, and the sign-ins come with it. See [Needs](/charts/concepts/needs).

<!-- example: examples/chart-team/support-desk/chart.json#/external -->
```json [chart.json: external]
(drawn from the example)
```

Linear, what leaves the machine (messages, identifiers), and that a paid account is needed. The chart does not work without it, so it says `"locality": "cloud"`.

The fifth section is one line: `"capabilities": ["ask", "install"]`, what the machine's server must be allowed to do. `alta lint` asks for the exact list the parts and the repairs need (<ErrorRef id="chart.capabilities" />).

## 3. The agents and their tools, MCP included

<!-- example: examples/chart-team/support-desk/chart.json#/agents -->
```json [chart.json: agents]
(drawn from the example)
```

The triage agent reads Linear and says events, but writes no file. The writer reads a ticket and writes a draft, but writes to nobody. `deny` always wins over `allow`.

What the agent does with its tools is in its own files, as text:

<!-- example: examples/chart-team/support-desk/agents/triage/AGENTS.md -->
```md [agents/triage/AGENTS.md]
(drawn from the example)
```

`{{owner_display}}` in `SOUL.md` is replaced at install: a mark from a closed list of names, with no logic.

## 4. The hourly wake-up

<!-- example: examples/chart-team/support-desk/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

An automation is created off. A part turns it on, after the owner's yes (step 8). `spends: "model"` says a run may cost a model call: running it again is always asked.

## 5. The events the chart says

<!-- example: examples/chart-team/support-desk/chart.json#/events -->
```json [chart.json: events]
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

## 8. The parts, the proofs, a repair

The chart lists its two flows in one line, `"flows": ["flows/answer-ticket", "flows/weekly-digest"]`, then says what changes on the machine:

<!-- example: examples/chart-team/support-desk/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

- Each part names an action from a [closed list](/reference/standards/executors) and says how to undo it. A chart cannot add one.
- `flow.add` comes after the parts that create the agents the flow needs. Each flow listed in `flows` has its part.

<!-- example: examples/chart-team/support-desk/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

- The `flow` proof holds while the flow is on the machine, valid and approved as it is. If a file changes, it fails and the agreement is asked again.
- `alive` checks every hour that the triage ran in the last three hours, and names the repair to offer.

<!-- example: examples/chart-team/support-desk/chart.json#/repairs -->
```json [chart.json: repairs]
(drawn from the example)
```

Running the triage again may cost a model call, so this repair is always asked. See [Declare repairs](/charts/guides/repairs).

## 9. Break it to see what lint says

`alta lint` already passed in step 1. Two mistakes show what it catches. First, in `chart.json`, write a tool of the triage agent the way OpenClaw names it: `linear__get_issue` in place of `mcp.linear.get_issue`.

```sh [Terminal]
alta lint support-desk
```

```text [Output]
FAIL support-desk (chart)
     runs on: openclaw (without agents[0].permissions.tools.allow[1])
     error: agents[0].permissions.tools.allow[1]: permissions.tools names a tool that is not an Alta tool (a runtime's own name, such as read or exec), or names a knowledge tool or thread.open or thread.read by its MCP name (mcp.alta.knowledge_read, mcp.alta.thread_open). [chart.tool]
       detail: agents[0].permissions.tools.allow[1]: linear__get_issue is not an Alta tool: write mcp.linear.get_issue (chart.tool)
       fix: Write the Alta tool: fs.read, fs.write, shell.run, web.browse, channel.send, agent.send, knowledge.read, thread.open, mcp.<server>.<tool>… (alta-runtime §6); never mcp.alta.knowledge_read or mcp.alta.thread_open, which are the Alta tools knowledge.read and thread.open. The message names the one to write.
       docs: https://docs.altasystem.ai/reference/errors#chart-tool
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 1 error, 1 warning
```

The `detail` line names the tool to write. Put `mcp.linear.get_issue` back, then have the last step of `flows/answer-ticket/flow.json` say an event the chart does not declare: `chart.support-desk.reply.sent`.

```text [Output]
FAIL support-desk (chart)
     runs on: openclaw
     error: flows[0]: A flow the chart ships is malformed: its folder is not flows/<flow id>, its flow.json is missing or not valid, it names another chart, no part flow.add adds it, it names an event of the chart that events does not declare, or an agent step needs a tool its agent's permissions.tools refuses. [chart.flows]
       detail: flows[0]: the flow names the event chart.support-desk.reply.sent, which this chart does not declare in events (chart.flows)
       fix: List the folder in flows, keep a valid flow.json in it, add a part { "do": "flow.add", "args": { "flow": "<flow id>" } }, and give each agent the tools its steps need.
       docs: https://docs.altasystem.ai/reference/errors#chart-flows
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 1 error, 1 warning
```

Put `chart.support-desk.reply.approved` back: `alta lint support-desk` ends again with `0 errors`.

## 10. See what installing does

`alta template` reads the chart and prints the plan, with no server and without writing anything:

```sh [Terminal]
alta template support-desk
alta template support-desk --consent
```

`--consent` prints the consent step, the one an app shows first. The risk level is computed from what the chart asks for, never declared:

```text [Output]
What this asks for

Asked by Support desk: 2 agents: Triage, Writer; 3 sign-ins; 1 MCP server. Each change shows its own card before it runs.

- Thinking with the Claude subscription, a strong model · change
- Messages sent on Telegram

Risk: high. It can change this machine or act on its own. The reasons are below.
- Automations call an online model on their own (triage-hourly), and more than prompts leaves this machine (messages, identifiers).
- It installs programs on this machine.
- It needs a sign-in (Claude, Telegram).
- An agent writes on a messaging channel (Telegram).
- An agent may reach the network where it chooses (channel.send).
- Its agents send tool calls to online MCP servers (linear: mcp.linear.app).
- It talks to online services while it runs (linear, Claude, Telegram).

Tools it connects to the agents:
- MCP server linear: connects to https://mcp.linear.app/mcp. Asks for: A Linear API key (kept in the runtime's secret store).

Needs online services to work.
- Linear: Reads the new tickets through its MCP server. A paid account is needed. What leaves this machine: messages, who the owner is (an account, an address).
- Claude: It thinks with the Claude subscription: what it is asked goes to Claude. A paid account is needed. What leaves this machine: what it is asked.
- Telegram: It sends its messages on Telegram. An account is needed. What leaves this machine: messages.

Always asked:
- Run triage-hourly again: it may cost money.
- Sign in to Claude again: a person must act.
- Reconnect Telegram: a person must act.
- Pair Telegram again: a person must act.
```

The risk is high because the triage agent runs by itself every hour with an online model, and more than prompts leaves the machine. With no machine to read, `alta template` shows each need with the first provider that fits: Claude for the mind, and Telegram, the only channel that can write first.

To see which runtime it runs on, `alta chart plan` tries another one. Its first three lines say it:

```sh [Terminal]
alta chart plan support-desk --runtime hermes | head -3
```

```text [Output]
support-desk 0.1.0 (team) on local: installable
runtime: none — Needs agents that talk to each other; Hermes Agent cannot connect them. (RuntimeLacks)
  requires: agent.persistent, agent.files, schedule, channel, mcp, multi-agent, permissions.tools
```

## 11. Package it

```sh [Terminal]
alta package support-desk
```

```text [Output]
packaged 12 files into ./support-desk.alta.tar (24064 bytes)
  archive sha256: 20a4b102659419893e70acfb6d540c05fa8d228dd4393e4ee47989943563a8fa
  tree digest (the source.sha256 of a chart): 01a693d6df9d0187796b5a53981bf592166731cd638821ba9488d4c45c6af980
  source block (the commit and the address come from `alta publish`):
    {
      "git": "https://<your repository>",
      "commit": "<full commit of the push>",
      "sha256": "01a693d6df9d0187796b5a53981bf592166731cd638821ba9488d4c45c6af980"
    }
```

The tree digest is what a published chart pins in `source.sha256`, with a full commit. It depends only on the files of the folder: an unchanged copy of the example gives the same one. The command prints the archive's full path; it is shortened to `./` here.

## 12. Install it

On the Mac that runs Alta OS:

**a. Read the plan, then run it.**

```sh [Terminal]
alta install ./support-desk          # copies the folder for the server, prints the plan, installs nothing
alta install ./support-desk --yes    # runs each part, in order
```

Write `./support-desk`: a bare `support-desk` is read as the id of a chart in a catalog, not as this folder.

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
| `[chart.tool]` | a tool is written with the runtime's own name | write `mcp.<server>.<tool>` (<ErrorRef id="chart.tool" />) |
| `[chart.flows]` | a flow names an event the chart does not declare, or has no `flow.add` part | read the `detail` line (<ErrorRef id="chart.flows" />) |
| `runtime: none` … `(RuntimeLacks)` | the runtime cannot connect two agents | install it on a machine whose runtime is OpenClaw |
| `alta install` stops at a required chart | `flows-inngest` is not on the machine | install the module first, then run the command again |
| the event is said and no run starts | no engine listens: the local engine starts a flow only by hand | `flows-inngest status` |

## What is missing today

- **An MCP server that signs in with OAuth** is not covered: the chart gives a key (a header or a variable). A server whose only sign-in is in a browser is still registered by hand.
- **`alta lint` knows the tools of an MCP server only when the chart lists them.** With `tools` in the server's entry, a mistyped name (`mcp.linear.list_issue`) is an error (<ErrorRef id="chart.mcp-tool" />); without it, any well-formed `mcp.<server>.<tool>` passes and the mistake is found when the agent runs.
- **A flow starts by itself only with Inngest.** The local engine runs the same steps, but only when a person starts the run. The `flows-inngest` module runs on macOS only for now.
- **A team needs a runtime that connects its agents.** Today that is OpenClaw: `alta lint` says `runs on: openclaw` for this chart.

<NextSteps :items="[
  { title: 'Emit events', text: 'Declare an event, say it from an agent, a flow or code, and set the pace of the starts.', link: '/charts/guides/emit-events', kind: 'guide' },
  { title: 'Ship flows and triggers', text: 'The flow in the folder, its part, its agreement.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a chart repository.', link: '/marketplace/publish', kind: 'guide' },
]" />
