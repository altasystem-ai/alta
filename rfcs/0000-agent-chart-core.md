# RFC 0000: A short core for Agent Chart

| | |
|---|---|
| State | draft |
| Format | `alta.chart/0.2`, in place of `alta.chart/0.1` |
| Issue | none |
| Authors | the maintainers |

## Problem

The page of `alta.chart/0.1` has more than 43,000 words. It mixes what any agent program can do, what only the engine
Alta OS does, and what an app or a shop shows. An author cannot tell which part they need, and nobody but Alta can support it.

A chart is also longer than what it says. The agent `doctor` has one agent, six skills and one morning message. It takes
6,625 bytes of `chart.json`: the author lists the steps, their order, their undo and their proofs.

## Proposal

Three floors, each readable without the one above:

1. **Agent Plugins**, as it is, for skills and MCP servers.
2. **[The core](0000-agent-chart-core/core.md)**: agents, needs, questions, automations, checks. One page.
3. **[The extensions](0000-agent-chart-core/extensions/README.md)**: everything else, in `extensions`, under a domain name.

What the author no longer writes, because the host works it out: the steps, their order and undo, the proofs that an
agent or an automation is there, the usual repairs, the capabilities, the locality, the list of skills, a second language.

**What enters the core** is only what has run on two agent programs of different makers, OpenClaw and Hermes today. This
draft follows the adapters of both; it was only tried on OpenClaw.

| Today | In the core |
|---|---|
| `id`, `title`, `summary` | `name`, `displayName`, `description`, the names of Agent Plugins |
| `values` (`kind`, `label`) | `questions` (`type`, `ask`) |
| `permissions.tools` | `tools`, `deny` |
| `needs.mind`, `tier` | `needs.model`, `strength` |
| `automations[]`, `message` files in a fixed place | `automations.<id>`, `prompt`: a text or a file |
| `when: { value, is }` | `when: { "<question>": <answer> }` |
| `parts`, `proofs`, `repairs` | worked out; `checks` for what only the author knows |
| `skills`, `plugins` | the folders of `plugins/` |
| sign-ins, flows, services, spaces, other needs, required charts, packages | `ai.altasystem.engine` |
| `output`, `personalize` | `ai.altasystem.output` |
| price, categories, previews, why | `ai.altasystem.store` |

## Rules

The prototype gives each rule an id and says what to write instead (`prototype/reader.mjs`). The ids take the prefix
`chart.` when the rules enter `core/`. A field the page does not name is an error.

## Compatibility

None. `alta.chart/0.2` replaces `alta.chart/0.1`: every chart of this repository moves at once, and nothing reads the old
format.

## Security and privacy

- An agent gets what `tools` lists and no more. What is not listed is refused, instead of what `deny` lists.
- Secrets are only asked for an MCP server, and go to that server only.
- `requires` refuses a chart on a host that lacks what it cannot work without.
- An extension that gives a right is shown with the others before installing.
- **Found on the way:** the file tools are meant for the agent's folder, but OpenClaw as the engine sets it up does not keep
  an agent inside it (`tools.fs.workspaceOnly` exists there, and is not set). Until it is, the host has to say so before installing.

## How it is shown

As today: the plan before installing does not change. The pages are in English until the wording is agreed, then in French.

## Alternatives

- **Do nothing.** The format stays Alta's own.
- **Shorten the page, keep the format.** The length comes from the fields.
- **Drop the chart and use Agent Plugins alone.** It has no agent, no schedule, no question and no check.
- **Keep the steps in the core.** Every chart written so far with only agents and automations has the same ones.

## Implementation and examples

Beside this file, in `0000-agent-chart-core/`: the pages, a [JSON Schema](0000-agent-chart-core/schemas/agent-chart-0.2.schema.json),
two examples, three charts of this repository written again (`translated/`), and a prototype.

The prototype reads the new format and writes a chart of today's, which the engine installs through its usual path. So it
proves that the short format says enough; it is not yet an engine that reads it. When the RFC is accepted, the reader goes to
`core/` and the SDK, and the prototype is deleted.

| Chart | `chart.json` today | In the short format | What it loses |
|---|---|---|---|
| `clock` | 2,479 bytes | 723 bytes | the automation is no longer optional on a program with no schedules |
| `doctor` | 6,625 bytes | 3,179 bytes | nothing; two details of the engine stay in an extension |
| `briefing` | 30,196 bytes | 32,367 bytes, of which 7,849 are the core | nothing |

`briefing` does not get shorter. It is a module of the engine: scripts, sign-ins, hooks, a page layout. Its core part can be
read by anyone, and it cannot be installed elsewhere.

**What was tried on a real OpenClaw** (2026.12.19, Linux, a home of its own): the two examples were installed, with an agent,
a skill, an MCP server, questions and an automation, and removed; no agent, automation or server was left. Their automations
ran with models of 1.7 and 4 billion parameters. One run called the tool of the plugin's server with the answer of the question
and wrote its file, but not the right hour. No run managed to use the skill. So the installation is proven, and the work of
the agent is not: that takes a stronger model. The three charts written again were checked, not installed. Nothing was tried on Hermes.

What the engine would have to learn, seen by the prototype:

- keeping an agent to the tools named of an MCP server (done on the branch `charts-to-plugins`, with the same rule as the core);
- a check that counts from the run that was due (today: "ran in the last N hours", blind to nights and weekends);
- keeping the file tools in the agent's folder.

## Open questions

1. Is a document laid out by the host (`output`) an extension, or part of the core?
2. Do sign-ins to an account stay out of the core? A chart then reaches an account through an MCP server only.
3. Should a need take a `when`? Today a channel wanted only after a "yes" is an optional need.
4. Does `agent.send` belong in the core? On Hermes it goes through Alta's own server, not through Hermes.

5. The branch `charts-to-plugins` adds `names` and `share` to a plugin of a chart. `share` is about spaces and goes with the
   engine's extension; does `names` (another name for a skill or a server) belong in the core?

## Changes during comment

Three readers who did not know Alta were given the core page alone: two wrote a chart, one wrote a validator. One of the
two charts was right the first time; the other missed the `$schema` of `mcp.json`, which the page did not show. Their
remarks changed the page: an example of `mcp.json`, where a path starts, what a question not asked answers, which cron, how
late is late (`late`, in place of `within`), what the agent's folder is. The new wording was not read again by a new reader.
