---
title: How it fits together
type: concept
description: "Charts, agents, skills, automations, events, flows, packages and apps: what holds what, when to make which, and what each one makes possible."
---

# How it fits together

A **chart** is the package that holds everything else: the agents, the skills they are given, the automations that wake them, the events they say and the flows that react to them. Alta OS installs it part by part, proves each part, then runs it and repairs what breaks: the runtime runs the agents, the flow engine moves the runs. Apps built on Alta OS read what is installed and show it.

<svg class="alta-diagram" viewBox="0 0 680 540" role="img" aria-labelledby="oc-title-en">
  <title id="oc-title-en">How a chart nests everything: an app reads the machine; a chart holds agents, skills, automations, packages, extensions, flows and events; its parts install them on the machine, whose runtime runs the agents and whose flow engine moves the runs.</title>
  <defs><marker id="oc-arrow-en" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="arrow" d="M0 0L10 5L0 10z"/></marker></defs>
  <rect class="box" x="10" y="8" width="660" height="56" rx="8"/>
  <text x="22" y="30">Apps built on Alta OS</text>
  <text class="dim" x="22" y="48">read the machine's document and the extensions they know</text>
  <rect class="box owner" x="10" y="90" width="430" height="440" rx="10"/>
  <text x="26" y="114">Chart: one folder, one chart.json</text>
  <rect class="box" x="26" y="130" width="186" height="74" rx="8"/>
  <text x="38" y="152">Agent</text>
  <text class="dim" x="38" y="170">files, need:mind,</text>
  <text class="dim" x="38" y="187">allowed tools</text>
  <rect class="box" x="26" y="226" width="186" height="68" rx="8"/>
  <text x="38" y="248">Skill</text>
  <text class="dim" x="38" y="266">skills/&lt;slug&gt;/SKILL.md</text>
  <text class="dim" x="38" y="283">given to an agent</text>
  <rect class="box" x="26" y="306" width="186" height="74" rx="8"/>
  <text x="38" y="328">Package</text>
  <text class="dim" x="38" y="346">a command or MCP server</text>
  <text class="dim" x="38" y="363">its tools: mcp.*</text>
  <rect class="box" x="26" y="392" width="186" height="64" rx="8"/>
  <text x="38" y="414">Extensions</text>
  <text class="dim" x="38" y="432">data for one app</text>
  <text class="dim" x="38" y="449">never run</text>
  <rect class="box" x="238" y="130" width="186" height="74" rx="8"/>
  <text x="250" y="152">Automation</text>
  <text class="dim" x="250" y="170">a schedule wakes</text>
  <text class="dim" x="250" y="187">one agent</text>
  <rect class="box" x="238" y="232" width="186" height="92" rx="8"/>
  <text x="250" y="254">Flow</text>
  <text class="dim" x="250" y="272">steps: an agent,</text>
  <text class="dim" x="250" y="289">a script, a person</text>
  <text class="dim" x="250" y="306">a no sends work back</text>
  <rect class="box" x="238" y="380" width="186" height="74" rx="8"/>
  <text x="250" y="402">Events</text>
  <text class="dim" x="250" y="420">chart.&lt;id&gt;.&lt;name&gt;</text>
  <text class="dim" x="250" y="437">facts, never content</text>
  <rect class="box" x="26" y="466" width="398" height="50" rx="8"/>
  <text x="38" y="488">Needs, sign-ins, parts, proofs, repairs</text>
  <text class="dim" x="38" y="506">plan, yes, apply, check: on the machine</text>
  <path class="line" d="M238 167H216" marker-end="url(#oc-arrow-en)"/>
  <path class="line" d="M238 252H226V190H216" marker-end="url(#oc-arrow-en)"/>
  <path class="line" d="M119 226V208" marker-end="url(#oc-arrow-en)"/>
  <path class="line" d="M290 380V328" marker-end="url(#oc-arrow-en)"/>
  <path class="line" d="M380 324V376" marker-end="url(#oc-arrow-en)"/>
  <text class="dim" x="296" y="358">on: starts</text>
  <text class="dim" x="386" y="358">emits</text>
  <rect class="box" x="460" y="90" width="210" height="440" rx="10"/>
  <text x="476" y="114">The machine: Alta OS</text>
  <rect class="box" x="476" y="130" width="178" height="74" rx="8"/>
  <text x="488" y="152">Runtime</text>
  <text class="dim" x="488" y="170">OpenClaw, Hermes…</text>
  <text class="dim" x="488" y="187">runs agents, skills</text>
  <rect class="box" x="476" y="230" width="178" height="74" rx="8"/>
  <text x="488" y="252">Flow engine</text>
  <text class="dim" x="488" y="270">Inngest, or the local one</text>
  <text class="dim" x="488" y="287">moves the runs</text>
  <rect class="box" x="476" y="330" width="178" height="56" rx="8"/>
  <text x="488" y="352">Event journal</text>
  <text class="dim" x="488" y="370">every event said</text>
  <rect class="box" x="476" y="412" width="178" height="56" rx="8"/>
  <text x="488" y="434">System document</text>
  <text class="dim" x="488" y="452">alta.system/1</text>
  <path class="line" d="M424 491H458" marker-end="url(#oc-arrow-en)"/>
  <path class="line" d="M654 440H664V68" marker-end="url(#oc-arrow-en)"/>
</svg>


There are three layers: the protocol (Agent Charts), the engine (Alta OS) and the apps built on the engine. Each layer knows only itself and the layers below it, so a chart never names an app.

## Each piece in one line

| Piece | What it is | Where it lives | What it makes possible |
|---|---|---|---|
| Chart | A versioned folder an owner installs, with a closed `kind`: `agent`, `team`, `module`, `package`, `skill`, `system`, `runtime`, `content`, `bundle` | `chart.json` | Install, prove, repair and remove as one unit |
| Agent | An entry of `agents` and its text files. It names a need (`need:mind`), never a provider, and lists the tools it may use | `agents/<id>/` | An assistant that answers and acts within its permissions |
| Skill | A `SKILL.md` shipped with the chart, or a pinned reference (version, sha256). The runtime installs it and gives it to an agent | `skills/<slug>/SKILL.md` | Reuse know-how without copying instructions |
| Automation | A schedule, an agent, a message. Created off; a part `automation.enable` turns it on | `automations` in `chart.json`, its message in `automations/<key>.message.md` | "Every evening at six, do this" |
| Event | A named fact, `chart.<chart id>.<name>` with its facts. The chart declares its names; the machine refuses the others | `events` in `chart.json` | React to what happens, without wiring pieces to each other |
| Flow | Work that goes through steps done by an agent, a script or a person, where a no sends it back. Starts by hand, on an event or at a time | `flows/<id>/flow.json` | A process followed run by run, with a person's approval |
| Package | A standalone tool a module uses: a command, an MCP server. Its tools reach an agent as `mcp.<server>.<tool>` | `package` | Give agents tools without writing code in the chart |
| Needs, sign-ins | What the chart needs (a mind, a channel, a browser, a runtime) and the accounts it connects. The owner binds each kind once | `needs`, `signins` | A chart that runs on anyone's machine |
| Parts, proofs, repairs | Each part plans, waits for a yes, applies, then checks with a read-only proof. A repair is a named fix from a closed list | `parts`, `proofs`, `repairs` | Know at any time whether it is installed, ready and alive |
| Extension | Data for one app, under `extensions["<app id>"]`. Checked by the app, never run, never widens the chart | `extensions/<app id>/` | An app shows more of a chart than its install plan |
| App | Built on Alta OS and shown in its window. It registers its own formats, validators and routes in code, and reads the machine's document (`alta.system/1`) | `alta-app.json` in the app's folder ([alta.app/0.1](/reference/advanced/specs/alta-app-0.1)) and the app's code | New views on the same machine |

## What to make, and when

Start from the need, not from the format. One chart can hold several of these pieces.

| The need | What to make |
|---|---|
| An assistant that answers | A chart of kind `agent` with one agent |
| Several agents that hand work to each other | A chart of kind `team` |
| Know-how an agent reuses | A skill, in the agent's chart, or in a chart of kind `skill` when several charts use it |
| A task at a fixed time for one agent | An automation, and a part that turns it on |
| Work in steps, with a person's review or scripts | A flow shipped in the chart, and a part `flow.add` ([guide](/charts/guides/ship-flows)) |
| React when something happens | Declare the event in `events`, then `on` in the flow ([guide](/charts/guides/emit-events)) |
| A standalone tool or MCP server | A chart of kind `package` |
| Data for an app, with nothing installed | A chart of kind `content` with an extension |

## Automation or flow

An **automation** wakes one agent at a time with a message. Nothing is followed beyond its answer.

A **flow** follows a piece of work from end to end: several steps, files passed from one to the next, a person who says yes or no, a run kept on disk. It starts by hand, on an event or at a time (`on`).

Starting on an event or at a time needs a flow engine that listens: Inngest, which the `flows-inngest` module installs. On the local engine, a person starts each run.

## Agent, skill, tool

The **agent** is who works. A **skill** is what it knows how to do, in text. A **tool** is what it is allowed to do: an Alta tool (`fs.read`, `channel.send`) or a tool of an MCP server (`mcp.<server>.<tool>`). A tool not in `allow` does not exist for it, and `deny` always wins.

## A whole example: the team chart `studio`

It is in the repository, in `examples/chart-team/studio`: two agents, an automation, two events, a flow.

```text [studio/]
chart.json                      kind: team, needs: { mind }
agents/writer/SOUL.md, AGENTS.md
agents/editor/SOUL.md, AGENTS.md
automations/studio-review.message.md
flows/review-draft/flow.json
flows/review-draft/briefs/notes.md
```

At install:

1. The need `mind` is bound to the provider the owner already chose, and the runtime to the machine's.
2. Each part shows its plan: `writer` and `editor` (`agent.create`), `review` (`automation.enable`), `review-flow` (`flow.add`). The card of `review-flow` lists every file of the flow with its sha256 and the event that starts it; one yes approves them.
3. The proofs pass: the agents exist, the automation is on, the flow is on the machine and approved as it is.

At work:

1. A draft is ready: the event `chart.studio.draft.ready` is said with the draft's file, for example with `flows-inngest event emit`.
2. The flow `review-draft` starts: the editor writes its notes, then the owner approves them. A no sends the notes back to the editor, three times at most.
3. The approval says `chart.studio.review.done`. On weekdays at six in the evening, the automation wakes the editor for the evening review.

## The rules that hold it together

- **Data, not code.** A chart and a flow are JSON: no templates, no loops. A flow's scripts run only once approved, file by file.
- **Closed lists.** Executors, check types, repair kinds and the event catalog are added in code, never by a downloaded file.
- **Every write has a plan.** A part shows its plan card before it changes anything. A new version that widens what the chart may do asks again.
- **The protocol knows no app.** A chart never names an app. What an app shows of a chart goes through its extension, which the app checks.

<NextSteps :items="[
  { title: 'Anatomy of a chart', text: 'chart.json, section by section, on a real agent chart.', link: '/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Deploy a team chart', text: 'Build a team with MCP tools, events and flows, step by step.', link: '/charts/tour', kind: 'tutorial' },
  { title: 'Runtimes', text: 'What runs the agents, and how a chart is matched to one.', link: '/runtimes/', kind: 'concept' },
]" />
