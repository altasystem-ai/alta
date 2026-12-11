---
title: Deploy your first chart with Alta
type: tutorial
description: "A real team chart, end to end: two agents, MCP tools, events, two flows (one that starts by itself), the pace of the starts, the consent step, then lint, template, package and install."
---

# Deploy your first chart with Alta

[Your first chart in 5 minutes](/charts/quickstart) shows the shape of a chart. Here you build a chart that does real work: a **support desk**. Every hour, an agent reads the new tickets in Linear through its MCP server and sorts them. Each sorted ticket becomes an event. A flow starts on every urgent ticket: an agent drafts the reply, a script checks it, the owner approves it. On Fridays, a second flow sums up the week.

The whole folder is in the repository's examples, under `examples/chart-team/support-desk/`, and passes `alta lint`.

```text [support-desk/]
chart.json                                  what it is, asks for, does
agents/triage/SOUL.md, AGENTS.md            the triage agent
agents/writer/SOUL.md, AGENTS.md            the agent that drafts the replies
automations/triage-hourly.message.md        the hourly instruction
flows/answer-ticket/flow.json               the flow that starts on an urgent ticket
flows/answer-ticket/briefs/draft.md         the agent step's instruction
flows/answer-ticket/scripts/check-reply.mjs the script that checks the reply
flows/weekly-digest/flow.json               the Friday flow
flows/weekly-digest/briefs/sum-up.md
```

<Prereqs time="30 minutes">

- Node 20 or later, and the `alta` command: [install the CLI](/start/install).
- To write and check: nothing else. `alta lint`, `alta template` and `alta package` change nothing on your machine.
- To install and run: a machine with Alta OS ([install the app](/start/alta-os) and run its Setup), the OpenClaw runtime (this chart has two agents that talk to each other), and the `flows-inngest` module, which starts flows on events and at times.

</Prereqs>

## What a chart does with MCP

A chart **declares** its MCP servers, and **allows** their tools to its agents. A server installs like any other part.

- A server is declared in the chart's `mcp` field: where it comes from (an npm or PyPI package at an exact version, an online address, or a server of Alta itself), its configuration, and the secrets the owner must type. See [MCP servers](/charts/guides/mcp-servers).
- Each server becomes a part `mcp-<server>`: a plan card, the owner's agreement, a proof that the runtime knows it, a repair, an undo. A secret goes from the page to the runtime's secret store, never in a command line or a file of the chart.
- An MCP tool is written `mcp.<server>.<tool>` in an agent's `permissions.tools.allow`, like any Alta tool: `mcp.linear.list_issues`. The runtime turns it into its own name (OpenClaw: `linear__list_issues`). A tool that is not listed is refused, and `alta lint` checks that the server is declared.
- What the server sends off the machine is declared in `external.services`: the consent step shows it, and `alta lint` checks it against `locality`.
- `mcp.alta.event_emit` is a tool of Alta itself: the machine's events server. The `flows-inngest` module (0.3.0 and later) declares it under the name `alta`, so it installs with the module. It lets an agent say an event without `shell.run`.

The limits are at the end of the page, in [What is missing today](#what-is-missing-today).

## 1. Start from the skeleton

```sh [Terminal]
alta chart new support-desk --kind team
```

The command writes `chart.json`, a README and two sample agents. The rest of the page replaces their content.

## 2. What it needs

```json [chart.json]
"requires": { "charts": [
  { "id": "alta-os", "version": ">=0.1.0 <1.0.0" },
  { "id": "flows-inngest", "version": ">=0.3.0" }
] },
"mcp": {
  "linear": {
    "title": { "en": "The tickets in Linear", "fr": "Les tickets dans Linear" },
    "from": { "url": "https://mcp.linear.app/mcp" },
    "headers": { "Authorization": "Bearer secret:key" },
    "secrets": { "key": {
      "label": { "en": "A Linear API key", "fr": "Une clé d'API Linear" },
      "hint": { "en": "Linear, Settings, Security & access, Personal API keys.", "fr": "Linear, Settings, Security & access, Personal API keys." }
    } }
  }
},
"capabilities": ["ask", "install"],
"locality": "cloud",
"needs": {
  "mind": {},
  "channel": { "features": ["push"] }
},
"external": { "services": [
  { "id": "linear", "name": "Linear",
    "purpose": { "en": "Reads the new tickets through its MCP server.", "fr": "Lit les nouveaux tickets par son serveur MCP." },
    "homepage": "https://linear.app", "hosts": ["mcp.linear.app"],
    "phase": ["run"], "account": "paid", "data": ["messages", "identifiers"] }
] }
```

- **`needs`**: a mind to think with, a channel that can write first. You name neither Claude nor Telegram: the owner's choice is reused, and the sign-ins come with it. See [Needs](/charts/concepts/needs).
- **`requires`**: `flows-inngest` is the engine that listens to events and times. Without it, a flow starts only by hand. From 0.3.0, it also brings the `alta` MCP server.
- **`mcp`**: Linear's MCP server, online. Its key is a secret: the header says where it goes (`Bearer secret:key`), the install step asks for it.
- **`external`**: Linear, what leaves the machine (messages, identifiers), and that a paid account is needed. The chart does not work without it, so `locality` is `cloud`.
- **`capabilities`**: what the machine's server must be allowed to do. `alta lint` asks for the exact list your parts and repairs need.

## 3. The agents and their tools, MCP included

```json [chart.json: agents]
"agents": [
  { "id": "triage",
    "name": { "en": "Triage", "fr": "Tri" },
    "summary": { "en": "Reads the new tickets and says which ones are urgent.", "fr": "Lit les nouveaux tickets et dit lesquels sont urgents." },
    "files": ["SOUL.md", "AGENTS.md"],
    "model": "need:mind",
    "channel": "need:channel",
    "permissions": {
      "tools": {
        "allow": ["mcp.linear.list_issues", "mcp.linear.get_issue", "mcp.alta.event_emit", "channel.send"],
        "deny": ["fs.write", "fs.edit", "shell.run", "web.browse"]
      },
      "channels": ["need:channel"]
    },
    "wake": ["triage-hourly"] },
  { "id": "writer",
    "name": { "en": "Writer", "fr": "Rédacteur" },
    "summary": { "en": "Drafts a reply to a ticket, never sends it.", "fr": "Prépare une réponse à un ticket, sans jamais l'envoyer." },
    "files": ["SOUL.md", "AGENTS.md"],
    "model": "need:mind",
    "permissions": {
      "tools": {
        "allow": ["fs.read", "fs.write", "mcp.linear.get_issue"],
        "deny": ["shell.run", "web.browse", "channel.send"]
      }
    } }
]
```

The triage agent reads Linear and says events, but writes no file. The writer reads a ticket and writes a draft, but writes to nobody. `deny` always wins over `allow`.

What the agent does with its tools is in its own files, as text:

```md [agents/triage/AGENTS.md]
# How Triage works

1. List the tickets created since your last run with `list_issues` of the `linear` server.
2. For each one, decide its priority: `urgent`, `normal` or `low`.
3. For each ticket, call `event_emit` of the `alta` server with the name `chart.support-desk.ticket.triaged`
   and the facts `ticket` (its id), `priority` and `customer` (the customer's id, never their name or email).
4. When a ticket is urgent, write one line to the owner on the channel.

An event holds ids, never the words of a ticket.
```

`{{owner_display}}` and `{{language}}` in `SOUL.md` are replaced at install (a closed list of names, no logic).

## 4. The hourly wake-up

```json [chart.json: automations]
"automations": [
  { "key": "triage-hourly",
    "title": { "en": "Hourly triage", "fr": "Tri de l'heure" },
    "agent": "triage",
    "schedule": { "every": "1h" },
    "message": "automations/triage-hourly.message.md",
    "spends": "model" }
]
```

An automation is created off. A part turns it on, after the owner's yes (step 8). `spends: "model"` says a run may cost a model call: running it again is always asked.

## 5. The events the chart says

```json [chart.json: events]
"events": [
  { "name": "ticket.triaged",
    "title": { "en": "A ticket was sorted", "fr": "Un ticket a été trié" },
    "needs": ["ticket", "priority"], "may": ["customer"] },
  { "name": "reply.approved",
    "title": { "en": "A reply was approved", "fr": "Une réponse a été validée" },
    "needs": ["ticket"] }
]
```

On the machine, their name carries the chart's id: `chart.support-desk.ticket.triaged`. The machine refuses an event no installed chart declares, and a fact the chart does not list. An event holds facts (an id, a priority), never the text of a ticket or a secret.

Four ways to say it, all checked the same way:

| From | How |
|---|---|
| An agent | the tool `mcp.alta.event_emit` (step 3) |
| A flow step | `emits` in `flow.json` (step 6) |
| Your Node code | `emit("ticket.triaged", { ticket: "SUP-42", priority: "urgent" }, { chart: "support-desk" })` from `@altasystem/sdk/node` |
| A terminal or another language | `flows-inngest event emit …`, or `POST /api/events` on the machine's server |

The details are in [Say what happens with events](/charts/guides/emit-events).

## 6. The flow that reacts to urgent tickets

A flow is work in steps done by agents, scripts and people. This one lives in the chart's folder:

```json [flows/answer-ticket/flow.json]
{
  "schema": "alta.flow/0.1",
  "id": "answer-ticket",
  "version": "0.1.0",
  "title": { "en": "Answer an urgent ticket", "fr": "Répondre à un ticket urgent" },
  "chart": "support-desk",
  "inputs": {
    "ticket": { "kind": "text", "label": { "en": "The ticket id", "fr": "L'identifiant du ticket" } }
  },
  "on": [
    { "event": "chart.support-desk.ticket.triaged",
      "when": { "priority": "urgent" },
      "inputs": { "ticket": { "from": "ticket" } },
      "key": "ticket",
      "quiet": "2m",
      "limit": { "runs": 20, "per": "1h" } }
  ],
  "steps": [
    { "id": "draft", "title": { "en": "Draft the reply", "fr": "Préparer la réponse" },
      "by": "agent", "agent": "writer", "brief": "briefs/draft.md",
      "writes": ["reply"], "tools": ["fs.read", "fs.write", "mcp.linear.get_issue"],
      "spends": "model", "timeout": "15m", "retry": { "times": 1, "wait": "30s" } },
    { "id": "check", "title": { "en": "Check the reply", "fr": "Vérifier la réponse" },
      "by": "script", "run": "scripts/check-reply.mjs", "after": ["draft"], "reads": ["reply"],
      "verdict": { "back": "draft", "max": 2 }, "timeout": "1m" },
    { "id": "approve", "title": { "en": "Approve the reply", "fr": "Valider la réponse" },
      "by": "human", "ask": "review", "to": { "en": "the owner", "fr": "le propriétaire" },
      "after": ["check"], "reads": ["reply"], "verdict": { "back": "draft", "max": 3 }, "timeout": "2d",
      "emits": [{ "event": "chart.support-desk.reply.approved", "data": { "ticket": { "from": "ticket" } } }] }
  ],
  "outputs": ["reply"]
}
```

**The trigger (`on`).** The flow starts on every `ticket.triaged` whose priority is `urgent`, with the ticket's id as its input. The pace settings become Inngest's:

| In the trigger | What it does | On Inngest |
|---|---|---|
| `"when": { "priority": "urgent" }` | only the events that hold these facts | the function's filter |
| `"key": "ticket"` | one count per ticket: each has its own `quiet` and its own limit | `key: event.data.ticket` |
| `"quiet": "2m"` | a ticket sorted three times in a minute starts one run, with the last event | `debounce` |
| `"limit": { "runs": 20, "per": "1h" }` | at most 20 starts per hour; the rest wait. `"over": "drop"` drops them | `throttle` (or `rateLimit`) |
| `"batch": { "max": 10, "wait": "60s" }` | one run for several events (never with `quiet`) | `batchEvents` |

**The three steps.** The `writer` agent writes `reply`. The script reads the draft and gives a verdict: on a no, the `draft` step runs again with the comment (twice at most). The owner approves; their no also sends the run back to the draft. When they say yes, the step says `reply.approved`. A step that fails says nothing, and an event of a run never starts again the flow that said it.

The script gets a JSON document on its input and ends with a verdict line:

```js [flows/answer-ticket/scripts/check-reply.mjs]
// Reads the step's JSON on stdin, checks the draft, and ends with a verdict line.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const step = JSON.parse(readFileSync(0, "utf8"));
const folder = step.reads.reply;
const file = readdirSync(folder).find(f => f.endsWith(".md"));
const text = file ? readFileSync(join(folder, file), "utf8") : "";

const problems = [];
if (!text.trim()) problems.push("the reply is empty");
if (text.length > 1500) problems.push("the reply is longer than 1500 characters");
if (/\b(api[_-]?key|password|token)\b/i.test(text)) problems.push("the reply names a secret");

console.log(JSON.stringify(problems.length
  ? { verdict: "no", comment: problems.join("; ") }
  : { verdict: "yes", note: `${text.length} characters` }));
```

It runs with a constant argv (`node scripts/check-reply.mjs`), in the run's folder, without the rest of the engine's environment. A script is code: the owner approves it at install, file by file (step 10).

## 7. A flow at a set time

A trigger takes a schedule instead of an event:

```json [flows/weekly-digest/flow.json : on and steps]
"on": [
  { "schedule": "0 17 * * 5", "tz": "Europe/Paris", "inputs": { "period": "the last 7 days" } }
],
"steps": [
  { "id": "sum-up", "title": { "en": "Sum up the week", "fr": "Résumer la semaine" },
    "by": "agent", "agent": "triage", "brief": "briefs/sum-up.md",
    "writes": ["digest"], "tools": ["mcp.linear.list_issues"], "spends": "model", "timeout": "20m" }
]
```

Every Friday at 17:00, Paris time, the triage agent sums up the week. The inputs of a schedule are written in the flow: a flow that asks for a file does not start at a time. On Inngest, it is a `cron` trigger.

## 8. The parts, the proofs, a repair

```json [chart.json]
"flows": ["flows/answer-ticket", "flows/weekly-digest"],
"parts": [
  { "id": "triage", "do": "agent.create", "args": { "agent": "triage" }, "requires": ["need:mind", "need:channel"],
    "undo": "archive", "proof": [{ "type": "agent", "id": "triage" }] },
  { "id": "writer", "do": "agent.create", "args": { "agent": "writer" }, "requires": ["need:mind"],
    "undo": "archive", "proof": [{ "type": "agent", "id": "writer" }] },
  { "id": "hourly", "do": "automation.enable", "args": { "key": "triage-hourly" }, "requires": ["triage"],
    "undo": "auto", "proof": [{ "type": "automation", "key": "triage-hourly", "enabled": true }] },
  { "id": "answer-flow", "do": "flow.add", "args": { "flow": "answer-ticket" }, "requires": ["writer"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "answer-ticket" }] },
  { "id": "digest-flow", "do": "flow.add", "args": { "flow": "weekly-digest" }, "requires": ["triage"],
    "undo": "auto", "proof": [{ "type": "flow", "id": "weekly-digest" }] }
],
"proofs": {
  "ready": [
    { "type": "need", "id": "channel" },
    { "type": "automation", "key": "triage-hourly", "enabled": true },
    { "type": "flow", "id": "answer-ticket" }
  ],
  "alive": [
    { "id": "sorted", "title": { "en": "The triage ran this morning", "fr": "Le tri a tourné ce matin" },
      "check": { "type": "automation", "key": "triage-hourly", "ranWithinHours": 3 },
      "every": "1h", "repair": ["rerun"], "part": "hourly" }
  ]
},
"repairs": [
  { "id": "rerun", "kind": "automation.rerun", "args": { "key": "triage-hourly" } }
]
```

- Each part names an action from a [closed list](/reference/standards/executors) and says how to undo it. A chart cannot add one.
- `flow.add` comes after the parts that create the agents the flow needs. Each flow listed in `flows` has its part.
- The `flow` proof holds while the flow is on the machine, valid and approved as it is. If a file changes, it fails and the agreement is asked again.
- `alive` checks every hour that the triage ran in the last three hours, and offers to run it again. See [Say how your chart repairs itself](/charts/guides/repairs).

## 9. Check it

```sh [Terminal]
alta lint support-desk
```

```text [Output]
ok   support-desk (chart)
     runs on: openclaw
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
ok   support-desk/flows/answer-ticket/flow.json (flow)
ok   support-desk/flows/weekly-digest/flow.json (flow)
3 checked, 0 errors, 1 warning
```

`alta lint` reads the flows too: each flow is valid, has its `flow.add` part, names agents of the chart and events the chart declares. The warning goes away when you [publish from git](/marketplace/publish).

Break it to see. Write the tool the way OpenClaw names it, `linear__list_issues`:

```text [Output]
error: agents[0].permissions.tools.allow[0]: permissions.tools names a tool that is not an Alta tool (a runtime's own name, such as read or exec). [chart.tool]
  detail: agents[0].permissions.tools.allow[0]: linear__list_issues is not an Alta tool: write mcp.linear.list_issues (chart.tool)
```

Or have the flow say an event the chart does not declare (`reply.sent`):

```text [Output]
error: flows[0]: … [chart.flows]
  detail: flows[0]: the flow names the event chart.support-desk.reply.sent, which this chart does not declare in events (chart.flows)
```

## 10. See what installing does

`alta template` reads the chart and prints the plan, with no server and without writing anything:

```sh [Terminal]
alta template support-desk
alta template support-desk --consent
```

`--consent` prints the consent step, the one an app shows first. The risk level is computed from what the chart asks for, never declared:

```text [The consent step]
Support desk asks for: 2 agents: Triage, Writer; 3 sign-ins; 1 MCP server. Each change shows its own card before it runs.

- Support desk will think with the Claude subscription · change
- Support desk will send its messages on Telegram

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

The risk is high because the triage agent runs by itself every hour with an online model, and messages leave the machine. Without the automation, it drops to medium.

To see which runtime it runs on, `alta chart plan` tries another one:

```sh [Terminal]
alta chart plan support-desk --runtime hermes
```

```text [Output]
runtime: none — Needs agents that talk to each other; Hermes Agent cannot connect them. (RuntimeLacks)
```

## 11. Package it

```sh [Terminal]
alta package support-desk
```

```text [Output]
packaged 12 files into support-desk.alta.tar
  archive sha256: …
  tree digest (the source.sha256 of a chart): …
```

The tree digest is what a published chart pins in `source.sha256`, with a full commit.

## 12. Install it

On the machine that runs Alta OS:

**a. Read the plan, then run it.**

```sh [Terminal]
alta install support-desk            # prints the plan, changes nothing
alta install support-desk --yes      # runs each part, in order
```

The `alta` MCP server comes with the `flows-inngest` module. Then the sign-ins (Claude, Telegram), the `linear` MCP server, whose step asks for the Linear API key in a password field, the agents, the automation and the two flows. The card of each `flow.add` part lists every file of the flow with its digest, and says what starts it (the event, the schedule). Agreeing approves those files: the script and the triggers then run without a second question.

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
flows-inngest flow status                      # the runs, and the one waiting for a person
flows-inngest flow answer <run> approve yes    # or: no "Too long, get to the point."
flows-inngest event list chart.support-desk    # ticket.triaged, puis reply.approved
flows-inngest dashboard                        # the address of Inngest's interface, run by run
```

A no sends the run back to the `draft` step with your comment. The Friday flow can also be started by hand: `flows-inngest flow start weekly-digest period="the last 7 days"`.

To remove the chart: `alta uninstall support-desk` undoes each part in reverse order. The runs stay.

## Write the chart with your coding agent

`alta mcp --author --root <folder>` runs an MCP server for your coding agent (Claude Code, Cursor…): it creates, writes and checks charts in that folder, without running a command, without the network and without writing anywhere else. See [MCP](/reference/mcp/).

## What is missing today

- **An MCP server that signs in with OAuth** is not covered: the chart gives a key (a header or a variable). A server whose only sign-in is in a browser is still registered by hand.
- **Only OpenClaw installs MCP servers.** Hermes Agent does not offer the `mcp` capability yet.
- **`alta lint` knows the tools of an MCP server only when the chart lists them.** With `tools` in the server's entry, a mistyped name (`mcp.linear.list_issue`) is an error; without it, any well-formed `mcp.<server>.<tool>` passes and the mistake is found when the agent runs.
- **A flow starts by itself only with Inngest.** The local engine runs the same steps, but only when a person starts the run.
- **`alta template` prints "no undo" for `flow.add`**, while the standard says the undo removes the flow. To check before relying on it.

<NextSteps :items="[
  { title: 'Say what happens with events', text: 'Declare, say from an agent, a flow or code, and set the pace of the starts.', link: '/charts/guides/emit-events', kind: 'guide' },
  { title: 'Ship a flow with your chart', text: 'The flow in the folder, its part, its agreement.', link: '/charts/guides/ship-flows', kind: 'guide' },
  { title: 'Say what your chart uses online', text: 'Declare a service, with lint telling you what is missing.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a chart repository.', link: '/marketplace/publish', kind: 'guide' },
]" />
