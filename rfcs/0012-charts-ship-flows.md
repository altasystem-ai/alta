# RFC 0012: A chart ships its flows; a flow is started by what arrives

| | |
|---|---|
| State | draft |
| Format | `alta.chart/0.1` (`flows`, new; provider `whatsapp`, new), `alta.flow/0.1` (`starts`, `Step.via`, `ask: "choose"`, `Run.key`, new) |
| Issue | none (asked by the owner on 2026-12-10) |
| Authors | the maintainers |

## Problem

The owner wants their voice notes turned into work. A voice note arrives from three places: a folder the phone syncs
to the Mac (Syncthing-Fork), WhatsApp, and Telegram. Each is transcribed on the machine, read with the context of the
memory (gbrain) and of the work in progress, and an agent finds what Alta could do about it. The owner gets one recap
on Telegram, grouped by topic ("three notes about the onboarding: launch a job on it?"), answers with buttons, and
the agent launches what was accepted with the tools it has: a task for an agent of the runtime, a run of a flow of the
machine, a card on the board.

Two things are needed at once, and today they cannot travel together:

- **What to install**: the transcription model, Syncthing and its receive folder, a channel with buttons, the memory.
  That is a chart: installed once, proven, repaired.
- **How it runs**: transcribe, gather context, find tasks, ask the owner, launch. That is a flow: one run per batch of
  notes, durable, waiting hours for an answer.

RFC 0006 left both links open: a chart cannot ship a flow (open question 1), and nothing starts a run when a file or
a message arrives (open question 2). A developer who writes a chart and its flow today ships two folders and a page of
instructions. The file the author wanted to write:

```
vocal-tasks/
  chart.json                       requires local-transcription, flows-inngest; needs channel { push, buttons }; flows: ["flows/vocal-tasks"]
  flows/vocal-tasks/flow.json      starts: folder + channel; transcribe → context → find → decide (via the channel) → launch
  flows/vocal-tasks/scripts/transcribe.mjs
  flows/vocal-tasks/briefs/{context,find,launch}.md
```

## Proposal

### 1. A chart ships flows; a flow depends on a chart

The chart is the unit that is shipped: the registry, signatures, digests, risk, consent, external services, proofs and
repairs are the chart's. So the chart contains the flow, never the other way round.

```
Chart { …, flows?: "flows/<id>"[] }      folders of the chart, each with a flow.json (alta.flow/0.1)
```

- Installing the chart adds each flow to the machine (`alta-flow add`) and approves its scripts: the plan card lists
  the flow, its scripts and their sha256, and the owner's consent to the install is the approval. Upgrading a chart
  whose flow changed shows the card again.
- A flow's `services` join the chart's external services (§8): one consent, one list of what leaves the machine.
- A flow inside a chart names that chart or none in `chart`; its agent steps use that chart's agents.
- Removing the chart removes its flows from the machine; their runs stay.
- The three cases stay: a chart alone (as today), a flow alone (a folder with a `flow.json`, depending on an installed
  chart with `chart: <id>`), and a chart with its flows.

### 2. `starts`: what starts a run

```
Flow { …, starts?: Start[] }
Start =
  | { on: "folder", path: "$<value>" | string, accept: string[], into: <input of kind files>,
      settle?: Duration (default 15s), batch?: Duration }
  | { on: "channel", need: <channel need of the chart>, kinds: ("voice" | "audio" | "file" | "text")[],
      into: <input of kind files | text>, batch?: Duration }
  | { on: "schedule", schedule: Schedule }          the automation's schedule form
```

- A file is taken once it has not changed for `settle`. With `batch`, what arrives is gathered and one run starts when
  nothing more arrived for `batch` (the owner's "group them"): the run gets every file in its `files` input.
- `channel`: a message of those kinds that the owner sends on the bound channel goes to the flow instead of the agent
  (the runtime's adapter hands it over: alta-runtime §3, a new `receive` binding).
- A start is created **off**, like an automation: a part `flow.start-enable` turns it on, with its plan card.
- Only a flow of the machine that is approved starts; a start never widens what the flow may do.
- The machine's server holds the starts (it already holds the local engine and the flows API); the run goes to Inngest
  when it is installed (RFC 0011).

### 3. `Run.key`: the same file is never done twice

A start gives each run a key: the sha256 of its files, sorted. A run with the same key as a run that is not failed or
cancelled is not started (`409 already`). `POST /api/flows/<id>/runs` takes an optional `key` too.

### 4. A person's step on the channel

```
Step { …, via?: "need:<channel need>" }        by human: the question is sent on that channel
Step { …, ask: "choose", from: <name> }        by human: pick among the items a step before wrote
```

- `via`: the engine sends the step's brief and the question on the bound channel; the answer (buttons, or a reply)
  comes back as `POST …/answer`. Without a channel that has `buttons`, the person answers in a reply or in the console.
  The console still shows the question.
- `choose`: the step before writes `<name>/items.json` (`[{ id, title, summary? }]`, at most 20); the person picks
  some, none or all; the step writes the picked ids. Grouping by topic is the agent's work: it writes one item per
  group.

### 5. Launching: the agent decides, with its tools

No new step kind: the last step is an agent step that reads the picked items and acts with the Alta tools its step
allows (`agent.start`, `agent.send`, `board.create`, and a new tool **`flow.start`**: start a run of a flow of the
machine that is approved, with inputs; never approve or add one). The engine never widens an agent's permissions; the
chart grants these tools to that agent and the consent shows them.

### 6. A WhatsApp provider

`whatsapp` is a channel provider (`PROVIDERS`): features `reply`, `files`, `voice`; service WhatsApp
(`web.whatsapp.com`), messages; sign-ins `channel.connect` (a linked device, by QR code); proof
`channel { id: whatsapp, state: paired }`. The chart says `needs: { "channel-inbox": { kind: "channel", accept:
["whatsapp", "telegram"] } }`, never the runtime's tool: on OpenClaw, the adapter binds it with wacli.

### The example: `vocal-tasks`

```
inputs:  notes (files: m4a, opus, ogg, wav, mp3)
starts:  folder $receive_folder (batch 30m), channel need:channel-inbox kinds [voice] (batch 30m)
steps:   transcribe  script  reads notes        writes transcripts      (whisper, local)
         context     agent   reads transcripts  writes context          tools memory.use, board.list
         find        agent   reads transcripts, context  writes groups  (items.json: one per topic)
         decide      human   ask choose from groups, via need:channel   (Telegram buttons)
         launch      agent   reads decide       writes launched         tools agent.start, flow.start, board.create
outputs: launched
```

## What works today, before this RFC

The same work in today's standard, with what the evolutions replace:

- the chart lists its flow in its README and the owner runs `alta-flow add` and `approve` (§1);
- a service of the chart (a LaunchAgent) watches the folder, gathers for 30 minutes and calls
  `POST /api/flows/vocal-tasks/runs` with the server's token (§2, §3 done by the service);
- the flow ends with an agent step that sends the recap on the channel (`channel.send`); the owner answers the main
  agent on Telegram, which launches with its own tools. The run does not hold the answer (§4, §5);
- Telegram voice notes reach the main agent, which transcribes them (local-transcription) but cannot hand them to the
  flow (§2 `channel`).

## Rules

- `chart.flows` (error): each entry is a folder of the chart with a valid `flow.json`; its `chart` is this chart or
  absent. Fix: move the flow under `flows/`, or remove `chart`.
- `flow.starts` (error): `into` names an input of a matching kind; `need` is a channel need of the flow's chart;
  `batch` and `settle` are durations from 5s to 24h. Fix: as the message says.
- `flow.via` (error): only on a human step; the need is a channel need of the chart.
- `flow.choose` (error): `from` is a name written by a step before it.

## Compatibility

All fields are optional: a chart or a flow without them is unchanged. A reader that does not know them refuses the
unknown key, so a chart with `flows` sets the `requires.alta` of the release that reads it. A chart that adds a flow
or a start in an upgrade widens what it does: the consent step shows it again.

## Security and privacy

- A start runs approved code on files and messages nobody chose one by one: it is off until a part turns it on, it
  takes only the accepted extensions in one folder, never follows a link out of it, and its runs are listed like any.
- A channel start takes only the owner's own messages on the paired channel, never a group's.
- `flow.start` starts approved flows only; it cannot add or approve one.
- Transcription stays local; the memory is read by the agent of the step, on the machine.

## How it is shown

The plan card of the chart: « Ce chart ajoute un flow : Vocaux vers chantiers (5 étapes, 1 script). Il démarre quand un
fichier arrive dans le dossier reçu du téléphone, ou quand un vocal est envoyé sur Telegram. » The flows console shows
the starts of a flow and the runs they began.

## Alternatives

- **A flow that contains a chart.** The install would move into the flow: signatures, consent, proofs and repairs
  written twice. Refused.
- **A bundle format above both.** A third file for what a chart with a `flows` field already says.
- **Starts as chart automations.** An automation sends a message to an agent; a start gives inputs to a run. They
  share the schedule form only.

## Implementation and examples

`core/charts` (`flows`, the install plan), `core/flows/flow.ts` (`starts`, `via`, `choose`, `key`), the SDK rules,
the server's start watcher, the Telegram binding of `via`, `examples/chart-flow/vocal-tasks`.

## Open questions

1. Batching across sources: one run for a folder note and a Telegram note that arrive together? (Proposed: yes, one
   batch per flow.)
2. `receive` in alta-runtime: which runtimes can hand a channel's message to a flow (OpenClaw first).
3. WhatsApp's terms for linked-device clients: the provider is opt-in, like `owner-chrome`.

## Changes during comment
