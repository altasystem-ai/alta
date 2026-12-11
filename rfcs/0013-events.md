# RFC 0013: Events of the machine, and a flow that starts on one

| | |
|---|---|
| State | draft |
| Format | `alta.event/0.1` (new), `alta.flow/0.1` (`on`, new; a refusal `{"refused"}` in §5.3), `alta.run/0.1` (`cause`, `StepRun.refused`, new), `alta.flow-engine/0.1` (capability `start.event`, new), `alta.chart/0.1` (`events`, new) |
| Issue | none (asked by the owner on 2026-12-11) |
| Authors | the maintainers |

## Problem

Things happen on a machine that other work should follow: a recording comes in and is transcribed, an agent answers,
an agent refuses, a run ends. Today nothing says so. A run moves inside its engine and writes its file; a mission
keeps its answer in a store; a program that fetches recordings tells nobody. Inngest is installed (RFC 0011) and is
built to start work on events, but the only events it gets are the engine's own commands (`alta/flow.start`,
`alta/flow.answer`…), and a flow starts only when a person starts it (alta-flow-0.1 §10 said so: "not a schedule").

So an owner cannot say "when a voice memo is transcribed, turn it into tasks", "when an agent refuses, ask a person",
or "when this run is done, start that one", and Inngest's interface shows runs with nothing around them.

## Proposal

### 1. An event format and a closed catalog

`alta.event/0.1` ([alta-event-0.1](../docs/standards/alta-event-0.1.md)): `{ schema, id, name, at, source, data }`.
The names are a closed catalog in code, each with the facts it carries: `agent.asked`, `agent.answered`,
`agent.failed`, `agent.refused`, `person.asked`, `person.answered`, `flow.run.started|done|failed|cancelled`,
`flow.step.started|done|failed`, `audio.received`, `audio.transcribed`. A program of the owner may say events of its
own under `custom.<name>`.

**Facts, never content.** An event says who, which run, which step, how long, a path. It never holds the words of a
message, an answer, a comment or a secret: every listener reads an event, and Inngest keeps it. The validator refuses
a key the name does not list, a nested value, a text over 500 characters.

### 2. One place where a run speaks

Every engine saves a run each time it moves. The events of a run are computed there, from the run as it was kept and
the run as it is saved (`core/events/run-events.ts`, pure): one rule for the local engine and Inngest, no emit call
scattered in the engines, and ids made of the run, the instance and its attempt so the same move is one event.
A mission says its three events where it is sent and where it comes back.

### 3. A journal, then Inngest

Events are appended to a journal on the machine (mode 600) and, where Inngest is installed, sent to it as
`alta/<name>` with the event's id. The send goes through an outbox on disk, so an event said while Inngest is down,
or by a command that ends at once, leaves later (the worker gives what is left each time it looks). At least once,
and Inngest keeps one event per id.

### 4. What the engine does not hear, a program says

The engine has no microphone and reads no channel. `alta-event emit <name> key=value…` lets the owner's programs say
what they know: the one that fetches recordings says `audio.received`, the one that transcribes says
`audio.transcribed`. The same command says `custom.` events.

### 5. A refusal is not a failure like the others

An agent that will not do its work ends its answer with `{"refused":"why"}` (the engine's message tells it so). The
step fails at once, is never tried again whatever its `retry`, keeps `refused: true` and the reason, and the event is
`agent.refused`, apart from `agent.failed`. Before this, an agent that may not write left an empty folder and the run
said only "the step wrote nothing".

### 6. A flow starts on an event: `on`

```json
"on": [{ "event": "audio.transcribed", "when": { "lang": "fr" }, "inputs": { "memo": { "from": "file" } } }]
```

`when` is equality on facts; `inputs` gives each input a value written in the flow or a fact of the event. A file
input takes its path from the event only. Rule `flow.on`.

- **Batch.** `batch: { max, wait }` gives one run for the events that came together (ten voice notes, one recap):
  the run starts at `max` events or `wait` after the first. An input of several files gets the file of each event.
- **Approval.** A flow with `on` is approved by the owner as a flow with scripts is, even when it has none: nothing
  starts paid or acting work by itself without a yes, and a change to the flow asks again.
- **Loops.** A run started by an event keeps `cause { event, id, depth }`, and its events carry `depth`. An event
  of a run never starts the same flow, and nothing starts past five runs deep.
- **Engines.** A new capability `start.event`: Inngest has it (one function per trigger, the trigger's `when` as
  Inngest's filter), the local engine does not. A flow with `on` is still started by a person on both.

### 7. A chart declares the events it says

A chart lists `events: [{ name, title, needs?, may? }]` (alta-chart-0.1 §9, rule `chart.events`). On the machine the
name is `chart.<chart id>.<name>`, so a chart cannot take a name of the catalog or of another chart. Its agents,
automations and programs say it with the events command; the emitter accepts a `chart.` event only when an installed
chart declares it, with the facts that chart lists. A flow starts on it with `on`. The declaration is data: the
catalog of the engine stays closed, and a chart adds names only under its own id, for as long as it is installed.

### 8. Saying an event from a program

A chart's code does not use Inngest's client: it would hold Inngest's event key (a secret in downloaded code), say
names no chart declared, skip the journal and the outbox, and tie the chart to one engine. It tells the machine
instead, three ways that end in the same emitter: the command (`alta-event emit`), a route of the owner's server
(`POST /api/events`, behind its token; the engine's own events are refused there), and a function of the SDK for
Node that calls the route and never throws (`emit` of `@altasystem/sdk/node`, alta-event-0.1 §6).

### 9. A step says an event when it is done: `emits`

`Step.emits: [{ event, data? }]` (alta-flow-0.1 §4, rule `flow.emits`): no code. The event is a chart's or a
`custom.` one; a fact is written in the flow or taken from a text or choice input. It is computed with the run's
other events (`runEvents`), so both engines say it, once, and it carries `run`, `flow`, `step` and `depth`: these
four facts are accepted on any chart's event, whatever the chart lists.

### 10. An agent says an event with a tool

No new word in the closed list of Alta tools: no runtime has a unit of its own for it. The engine serves two tools
over MCP (`alta-event mcp`: `event_emit`, `event_names`), registered in the runtime as the server `alta`; a chart
allows `mcp.alta.event_emit` to its agent, which the existing rules already validate and the consent already shows.
An agent says a chart's event or a `custom.` one, never one of the catalog (alta-event-0.1 §7).

### Not proposed

- No schedule (`cron`) in a flow: an automation of a chart or the owner's own scheduler says a `custom.` event.
  (Changed by RFC 0014: a trigger may be a `schedule`.)
- No expression language in `when`: equality on facts. Inngest's own functions remain for anything richer.
- No name outside its own: a chart adds events only under `chart.<its id>.`, and a flow adds none.

## Compatibility

Additive. A flow without `on` is unchanged; a run without `cause` is one a person started. An engine manifest gains
one capability (both manifests are in this repository). The agent's message has one more line; an answer that does
not use it is read as before.

## Open questions

1. The install card does not list the events a chart says yet, and a flow cannot require the chart that says the
   event it starts on.
2. The events server is registered in the runtime by the owner, by hand (§10): a verb of the runtime adapters that
   connects it, with a plan card, is not written yet.
3. The flows console does not show a flow's triggers or a run's cause yet.
4. Should `on` also be heard without Inngest (the server reading the journal)? Today: no.
