# RFC 0080: A short core for Agent Chart

| | |
|---|---|
| State | accepted |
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
2. **[The core](../docs/standards/alta-chart-0.2.md)**: agents, needs, questions, automations, checks. One page.
3. **[The extensions](../docs/standards/alta-chart-extensions-0.2.md)**: everything else, in `extensions`, under a domain name.

What the author no longer writes, because the host works it out: the steps, their order and undo, the proofs that an
agent or an automation is there, the usual repairs, the capabilities, the locality, the list of skills, a second language.

**What enters the core** is only what the adapters of two agent programs of different makers do, OpenClaw and Hermes today.
A field of an extension enters it when three charts need it and it has run on both.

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
| `skills` and `mcp` written in a chart | gone: they are in a plugin |
| `publisher`, `verified`, `source`, `wake`, `capabilities` | gone: the library says the first three, the engine works out the others |
| price, categories, previews, why, `privacy`, `connects`, `status` | `ai.altasystem.store` |

## Rules

One rule, `chart.core`, for every mistake against the core page: its message names the field and says what to write. The
rules of the engine's own checks stay, and name the field the author wrote. Removed with what they checked:
`chart.source`, `chart.community-source`, `chart.community-verified`, `chart.publisher`, `chart.locality-required`,
`chart.source-placeholder`.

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

As before: the plan before installing does not change.

## Alternatives

- **Do nothing.** The format stays Alta's own.
- **Shorten the page, keep the format.** The length comes from the fields.
- **Drop the chart and use Agent Plugins alone.** It has no agent, no schedule, no question and no check.
- **Keep the steps in the core.** Every chart written so far with only agents and automations has the same ones.

## Implementation and examples

`core/charts/short.ts` reads the file, checks it against the core page, and gives the engine the shape it works with; the
engine's Python reader does the same through it. The JSON Schema is `alta.chart.schema.json`. Every chart of this
repository is written in the new format.

## Found on the way

- An agent needs its three texts on OpenClaw. The engine writes the short `SOUL.md` and `IDENTITY.md` beside the
  instructions when the chart gives none.
- A check that said "ran in the last N hours" did not see nights and weekends. Lateness is now counted from the longest wait
  between two planned runs.
- `needs`, a question and an automation of the core can receive fields from the engine's extension, by their id: without it,
  half of Alta's own charts would have left the core for one field each.
- The app's own extensions (`alta.os`, `alta.world`) keep their names: they are data for one app, not a way to install.
- A chart that names an extension the engine does not know in `requires` is refused, and the message names it.
