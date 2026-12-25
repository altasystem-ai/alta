---
title: Package an agent
type: guide
description: "Turn the skeleton of alta chart new into a complete agent chart: its needs, a value, the agent, a daily schedule, two parts, the proofs and a repair."
---

# Package an agent

By the end of this page, the skeleton that `alta chart new` writes is a complete agent chart: a morning brief that writes to its owner every day, at the hour they choose, on the channel they chose. `alta lint` passes it and `alta template` prints its install plan.

<Prereqs time="20 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.
- For the last step only, Alta OS running on the machine: [Install a chart on a Mac](/start/first-install).

</Prereqs>

<Steps>

<Step title="Start from the skeleton" id="skeleton">

```sh [Terminal]
alta chart new morning-brief --kind agent
```

The command writes `morning-brief/` with one agent, one need (a mind) and one part. Skip it if the folder of the Quickstart is still there.

The finished chart is in the repository, at `examples/chart-agent/morning-brief`: every `chart.json` block below is drawn from it. Its folder holds:

```text
morning-brief/
  chart.json                            what it is, needs, does
  README.md                             what the owner reads first
  agents/brief/SOUL.md                  who the agent is
  agents/brief/IDENTITY.md              its name and voice
  agents/brief/AGENTS.md                what it does
  automations/morning-brief.message.md  what it is asked daily
```

</Step>

<Step title="Say what it needs" id="needs">

Replace `needs` in `chart.json`: a mind to think with, a channel that can write first (`push`), and an optional browser signed in to the inbox.

<!-- example: examples/chart-agent/morning-brief/chart.json#/needs -->
```json [chart.json: needs]
(drawn from the example)
```

The chart names neither Claude nor Telegram: the owner's own choices are reused, and the engine adds the sign-ins of the provider bound to each need. See [Needs](/charts/concepts/needs).

A channel that must write first can only be bound to an online provider. Change `"locality": "local-first"` to `"locality": "cloud"`, or `alta lint` refuses the chart (<ErrorRef id="chart.locality-floor" />).

</Step>

<Step title="Add the owner's choice" id="values">

Add `values`: the owner picks an hour, asked once at install.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

`pattern` refuses an answer that is not `HH:MM`. A value holds what is the chart's own; it never picks a provider, which is a need. See [Values](/charts/concepts/values).

</Step>

<Step title="Describe the agent" id="agent">

Replace `agents`. `"need:mind"` gives the agent the mind bound to that need, `"need:channel"` its channel. `allow` is the whole list of its tools, and `deny` always wins.

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents -->
```json [chart.json: agents]
(drawn from the example)
```

The agent's id is now `brief`, so its files live in `agents/brief/`. Move the folder and write the third file the chart lists:

```sh [Terminal]
mv morning-brief/agents/morning-brief morning-brief/agents/brief
echo "Name: Brief. Role: the morning note." > morning-brief/agents/brief/IDENTITY.md
```

`wake` names the automation of the next step: until it exists, `alta lint` reports <ErrorRef id="chart.agent" />.

</Step>

<Step title="Schedule it" id="schedule">

Add `automations`. Every day at the owner's hour, the agent receives the message of a file of the chart. `"$hour"` is the value, written as the whole string.

<!-- example: examples/chart-agent/morning-brief/chart.json#/automations -->
```json [chart.json: automations]
(drawn from the example)
```

Write the message file the automation names:

```sh [Terminal]
mkdir morning-brief/automations
echo "Write today's morning brief and send it." > morning-brief/automations/morning-brief.message.md
```

`"spends": "model"` says that a run may cost a model call. An automation is created off: a part turns it on.

</Step>

<Step title="List the parts, in order" id="parts">

Replace `parts`. Each part names an executor of the [closed list](/reference/standards/executors), what it waits for, how it is undone, and the read-only check that proves it.

<!-- example: examples/chart-agent/morning-brief/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the example)
```

`agent` waits for the mind and the channel to be connected; `schedule` waits for `agent`. `"undo": "archive"` moves the agent to the archive, and `"undo": "auto"` turns the automation off. See [Parts](/charts/concepts/parts).

</Step>

<Step title="Prove it, and offer a repair" id="proofs">

Replace `proofs`. `ready` holds when the channel works and the schedule is on: `{ "type": "need", "id": "channel" }` is the proof of whichever provider is bound. `alive` checks every hour that the brief ran in the last 26 hours.

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs -->
```json [chart.json: proofs]
(drawn from the example)
```

The `alive` proof names a repair, `rerun`. Declare it in `repairs`:

<!-- example: examples/chart-agent/morning-brief/chart.json#/repairs -->
```json [chart.json: repairs]
(drawn from the example)
```

Running an automation again needs the capability `ask`: write `"capabilities": ["ask", "install"]`. How a repair is run or asked: [Declare repairs](/charts/guides/repairs).

</Step>

<Step title="Check it and read the plan" id="lint">

```sh [Terminal]
alta lint morning-brief
```

The first line starts with `ok` and the last one reads `1 checked, 0 errors, 1 warning`. The warning is the placeholder `source`, filled when you [publish](/marketplace/publish).

Then print the install plan with an owner's answers:

```sh [Terminal]
echo '{ "hour": "06:45" }' > values.json
alta template morning-brief --values values.json --bind mind=local
```

`--bind` picks a provider for a need, as the owner's "change" does. The plan shows `hour = "06:45"` under `values`, the parts `agent` and `schedule` with their undo, and `Run morning-brief again` under `Always asked`. Nothing is installed.

</Step>

<Step title="Install it" id="install">

With Alta OS running on the machine:

```sh [Terminal]
alta install ./morning-brief --values values.json
```

The `./` matters: a bare `morning-brief` is read as the id of a chart of the catalog, not as this folder. `alta install` prints the plan; with `--yes`, each part runs in order and its proofs are shown. `alta status morning-brief` then reads the state of the release.

A sign-in that asks for a code, such as the pairing with a messaging service, stops the command: finish it in the app, then run the rest with `alta upgrade morning-brief --yes`, which keeps the parts already there.

</Step>

</Steps>

## If alta lint refuses the chart

`alta lint morning-brief --json` gives the validator's full message for each problem, with the field it is about.

| Rule | Cause on this page | Fix |
|---|---|---|
| <ErrorRef id="chart.locality-floor" /> | `locality` still says `local-first` | `"locality": "cloud"` |
| <ErrorRef id="chart.agent" /> | a file of `files` is not in `agents/brief/`, or `wake` names an automation not declared yet | move the folder, write `IDENTITY.md`, add `automations` |
| <ErrorRef id="chart.automation" /> | `automations/morning-brief.message.md` is missing | write the file |
| <ErrorRef id="repair.proof" /> | the `alive` proof names `rerun` and `repairs` is missing | add `repairs` |
| <ErrorRef id="chart.capabilities" /> | `capabilities` lacks `ask` | `"capabilities": ["ask", "install"]` |

<NextSteps :items="[
  { title: 'Declare repairs', text: 'What is fixed without asking, and what is always asked.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Anatomy of a chart', text: 'Every section, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
]" />
