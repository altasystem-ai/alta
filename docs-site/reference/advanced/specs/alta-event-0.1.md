---
title: "alta.event/0.1: the events of a machine"
type: "reference"
---

# alta.event/0.1: the events of a machine

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-event-0.1.md"><code>docs/standards/alta-event-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/events/events.ts`](/reference/advanced/core-api/events-events) (the catalog, `checkEvent`, `checkEventData`), [`core/events/run-events.ts`](/reference/advanced/core-api/events-run-events) (what a run
says as it moves), [`server/events/emit.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/events/emit.mjs) (the journal and the send to Inngest), [`server/events/runs.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/events/runs.mjs),
[`server/events/cli.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/events/cli.mjs) (the `alta-event` command), [`server/routes/events.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/events.mjs) (the route),
`packages/sdk/src/node.ts` (`emit` of `@altasystem/sdk/node`), [`server/alta-mcp/tools/events.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/alta-mcp/tools/events.mjs) (the tools for agents, on Alta's own MCP server), [`docs/standards/schemas/alta.event.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.event.schema.json). Tests:
[`tests/events.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/events.test.ts). Example: [`examples/flow/voice-memo`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/voice-memo), [`examples/chart-team/studio`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-team/studio) (a chart that declares events). Proposal: RFC 0013 (`rfcs/0013-events.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

An **event** says that something happened on the machine: an agent was given work, it answered, it refused, a person
is asked, a run ended, a recording came in, it was transcribed. It is said once, kept in a journal, and given to
Inngest where Inngest is installed. A flow may start on an event ([alta-flow-0.1](alta-flow-0.1) §3.1), and
Inngest's own interface shows every event with what it started.

## 1. The event

```
Event {
  schema: "alta.event/0.1"
  id: ^[A-Za-z0-9][A-Za-z0-9._#@:-]{5,159}$   unique: the same id is the same event
  name: <a name of the catalog> | custom.<name> | chart.<chart id>.<name>
  at: ISO 8601                                 when it happened
  source: ^[a-z][a-z0-9-]{1,31}$               who says so: flows, missions, or the name a program gives itself
  space?: <space id>                           the space it happened in; absent for the machine scope
  data: { <key>: string | number | boolean }   the facts: 24 keys at most, a text of 500 characters at most
}
```

**The space** ([alta-spaces-0.1](alta-spaces-0.1)) is a field of the envelope, never a fact: a key `space` in
`data` is refused. `space` is a space id; given the machine's spaces, `checkEvent` refuses a space the machine does
not have, and, given its instances, an event `chart.<chart id>.<name>` said in a space where that chart has no
instance. An event of the machine scope has no `space`.

A key matches `^[a-z][A-Za-z0-9]{0,31}$`. **An event holds facts, never content**: who, which run, which step, how
long, a path. Never the words of a message, an agent's answer, a comment, the content of a file, a secret. A listener
that needs the content reads the file a fact points at (`file`), with the rights it has.

## 2. The catalog

Closed, in code (`EVENTS`). Each name has the facts it always carries and the ones it may carry; any other key is
refused.

| Name | When | Always | May carry |
|---|---|---|---|
| `agent.asked` | an agent is given work, by a step of a flow or by a mission | `agent`, `via` (`flow` or `mission`) | `run`, `flow`, `step`, `item`, `round`, `attempt`, `mission`, `chart`, `depth` |
| `agent.answered` | it did the work | the same | the same, and `ms`, `verdict` |
| `agent.failed` | it did not: no answer, an error, nothing written | the same | the same, and `ms`, `error`, `again` (true: the step is tried again) |
| `agent.refused` | it said it will not do the work (alta-flow-0.1 §5.3) | the same | the same, and `ms`, `reason` |
| `agent.messaged` | an agent gave it work with the runtime's own tools ([alta-runtime-0.1](alta-runtime-0.1) §3.7) | `agent`, `via` (`agent`), `from` (the runtime name of the one that gave it) | `chart` |
| `agent.turn.failed` | a turn of it failed in the runtime, whoever started it | `agent`, `reason` (`limit`, `signed-out` or `error`) | `chart`, `ms` |
| `agent.capped` | a message to it was held back: it, or its space, reached the cap of messages of the day ([alta-activity-0.1](alta-activity-0.1) §3) | `agent`, `via` (`flow`, `mission`, `thread` or `agent`), `cap`, `over` (`agent` or `space`) | `chart`, `from`, `used`, `run`, `flow`, `step`, `item`, `attempt`, `mission`, `thread` |
| `person.asked` | a run waits for a person | `run`, `flow`, `step`, `ask` | `item`, `round`, `attempt`, `depth` |
| `person.answered` | the person answered | the same | the same, and `ms`, `verdict`, `picked` (a pick: how many items were kept) |
| `approval.asked` | a run of the runtime waits for an approval before a command | `approval` (its id), `agent` | `chart` |
| `approval.closed` | it no longer waits, whatever was answered | the same | the same |
| `automation.done` | a run of an automation ended, its work done | `automation` (its key, alta-runtime-0.1 §3.6) | `agent`, `chart`, `ms` |
| `automation.failed` | a run of an automation failed | the same | the same |
| `skill.learned` | an agent learned a skill on its own, or changed one ([alta-skill-0.1](alta-skill-0.1) §3) | `skill` (its name), `revision`, `agent` | `chart` |
| `flow.run.started` | a run started | `run`, `flow` | `version`, `engine`, `depth`, `cause` (the event that started it) |
| `flow.run.done` | a run ended, its work done | `run`, `flow` | `version`, `engine`, `depth`, `ms` |
| `flow.run.failed` | a run failed | `run`, `flow` | the same, and `error` |
| `flow.run.cancelled` | a run was cancelled | `run`, `flow` | `version`, `engine`, `depth`, `ms` |
| `flow.step.started` | an agent's or a script's step started | `run`, `flow`, `step`, `by` | `item`, `round`, `attempt`, `agent`, `depth` |
| `flow.step.done` | it is done | the same | the same, and `ms`, `verdict` |
| `flow.step.failed` | it failed | the same | the same, and `ms`, `error`, `again` |
| `decision.opened` | an item enters the owner's queue of decisions ([alta-decisions-0.1](alta-decisions-0.1) §5) | `decision`, `kind`, `ask` | `chart`, `run`, `flow`, `step`, `count` |
| `decision.closed` | an item leaves it | `decision`, `kind`, `outcome`, `by` | the same, and `agreement`, `picked`, `ms` |
| `thread.opened` | a thread opened between two agents of a space ([alta-thread-0.1](alta-thread-0.1)) | `thread`, `from`, `to` (each `<chart>/<agent>`), `kind` | `task`, `depth`, `parent` |
| `thread.answered` | a turn of a thread was kept | `thread`, `by` (`<chart>/<agent>`), `turn` | `ms`, `files` (a count) |
| `thread.closed` | a thread closed | `thread`, `result` (how it ended), `turns` | `task`, `from`, `to`, `ms`, `reason`, `document` |
| `audio.received` | a recording came in | `audio` (its id) | `from` (where from: a channel), `file`, `seconds`, `bytes`, `kind` |
| `audio.transcribed` | a recording was transcribed | `audio` | `from`, `file` (the transcript), `seconds`, `chars`, `lang`, `by`, `ms` |
| `knowledge.block.proposed` | an agent proposed a text for a block of its space's profile ([alta-knowledge-0.1](alta-knowledge-0.1) §8) | `block` (its key), `chart` | `rev`, `change` (true: beside a confirmed text) |
| `knowledge.block.confirmed` | the owner confirmed a block, or wrote it | `block` | `rev`, `written` (true: the owner wrote it) |
| `knowledge.block.declined` | the owner declined a proposal, or a dispute | `block`, `chart` | `rev` |
| `knowledge.block.cleared` | the owner emptied a block | `block` | `rev` |
| `knowledge.document.added` | a document was added to the space | `document` (its id), `kind`, `by` | `about` (block keys joined by commas), `disputes`, `supersedes`, `bytes` |
| `knowledge.document.confirmed` | the owner confirmed a document, or took the confirmation back | `document`, `kind` | `confirmed` (false: taken back) |

`error` and `reason` are what the run keeps of a failure (alta-flow-0.1 §6), cut to 300 characters. The `thread.` events are said by the relay of threads (source `threads`) and never carry a thread's subject, the words of a turn or the content of a file; like `flow.`, `agent.`, `person.`, `approval.`, `automation.` and `skill.`, they are the engine's own (`saidByEngine`): refused on the route and from `event_emit`. `ms` is how long it
took. `depth` is how many runs started one another before this one (§4).

**Events of the owner's own programs.** A name `custom.` followed by one to three words
(`custom.shop.order-paid`) is an event too, with the facts its program gives, under the same limits.

**Events of a chart.** A chart declares the events its agents and programs say, in its `events`
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9): a name of one to three words, a title, the facts it always carries
(`needs`) and may carry (`may`).

```json
"events": [
  { "name": "order.paid", "title": { "en": "An order was paid", "fr": "Une commande a été payée" },
    "needs": ["order"], "may": ["total", "file"] }
]
```

On the machine its name is `chart.<chart id>.<name>`: `chart.shop-team.order.paid`. It exists while a chart that
declares it is installed: an event `chart.…` no installed chart declares is refused, and so is a fact its chart does
not list (`checkEventData(name, data, declared)`; the server reads the installed charts' own files). `alta-event
names` lists them after the catalog. A declaration is data: it adds a name and its facts, and runs nothing.

Nothing else adds a name: the engine's catalog grows in code, by an RFC.

## 3. Who says what

- **A run** says its events when it is saved ([`server/flows/store.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/store.mjs) `saveRun`, [`core/events/run-events.ts`](/reference/advanced/core-api/events-run-events)):
  the same on the local engine and on Inngest. Their ids are made of the run, the instance and its attempt
  (`<run>.<step>[@<item>]#<attempt>.<what>`), so a move seen twice is one event. Source `flows`.
- **A mission** (an agent sent with written instructions) says `agent.asked`, then `agent.answered` or
  `agent.failed`, by the source `missions`. A server started as a demo says none.
- **A step of a flow** that lists events in `emits` (alta-flow-0.1 §4) says them when it is done, with the facts the
  flow writes and `run`, `flow`, `step` and `depth`: a chart's event or a `custom.` one, by the source `flows`.
- **An agent, an automation or a program of a chart** says the events its chart declares: an agent with the tool of
  §7, a program with the command of §5 (the chart's id as `--source`) or from its code with the route and the SDK
  function of §6.
- **A program of the owner** says the events it knows of with the command of §5: the program that fetches recordings
  says `audio.received`, the one that transcribes says `audio.transcribed`. The engine does not listen to a
  microphone or a channel by itself.
- **The owner's server** says the `knowledge.…` events when a block or a document of a space changes
  ([alta-knowledge-0.1](alta-knowledge-0.1) §8), by the source `knowledge`: facts only, never a text. Like the
  events of a run, they are refused at the route (§6) and from an agent (§7).

An event that cannot be said never stops the work it tells of: nothing here throws into its caller.

## 4. Where events go

`ALTA_EVENTS_HOME`, else `~/.local/state/alta/events/` (with `ALTA_FLOWS_HOME` set to another place than the
machine's own flows home, `<ALTA_FLOWS_HOME>/events`):

```
events.jsonl             the journal: one event per line, newest last, mode 600; turned over at 4 MB (events.1.jsonl)
outbox/<id>.json         an event Inngest has not taken yet
```

**To Inngest**, where the module `flows-inngest` is installed (or the environment names a server:
`INNGEST_EVENT_KEY`, `INNGEST_DEV`): each event is sent as `alta/<name>`, with its `id` (Inngest keeps one event per
id), its time, and its facts as the event's data plus `source`. An event is written in `outbox/` before the send and
removed after it; what is left (Inngest was down, the command ended first) goes at the next emit and each time the
worker looks (a few seconds), oldest first. A send waits 20 seconds for Inngest's answer (`ALTA_INNGEST_TIMEOUT`, in
seconds). After seven days an event that never left is dropped. Inngest's own
names (`alta/flow.start`, `alta/flow.answer`, `alta/flow.cancel`, `alta/flow.service`) are the engine's commands,
not events of this catalog.

**Loops end.** A run started by an event carries `cause: { event, id, depth }`; its own events carry `depth`. An
event of a run never starts the same flow again, and an event five runs deep starts nothing (alta-flow-0.1 §3.1).

`ALTA_EVENTS=0` turns events off: nothing is written, nothing is sent.

## 5. Command line

```
alta-event emit <name> [key=value ...] [--source <name>] [--id <id>] [--space <id>] [--json]
alta-event list [name] [-n 20] [--space <id>] [--json]     the latest events (a name, or the start of one: agent)
alta-event names                            the catalog
alta-event flush                            give Inngest what it has not taken yet
```

`node server/events/cli.mjs` in a checkout; on a machine where the module `flows-inngest` is installed, the same
command is `flows-inngest event …`, on the PATH (and `flows-inngest flow …` is `alta-flow`). A value that reads as a number, `true` or `false` is one; anything else is a text.
`emit` checks the event, writes it, and waits a few seconds for Inngest. `--id` makes a fact said twice count once.
A secret, a password or the words of a message are never given as a value.

```sh
alta-event emit audio.received audio=memo-0412 from=telegram seconds=48 --source voice
alta-event emit audio.transcribed audio=memo-0412 file=/Users/me/memos/memo-0412.md lang=fr chars=612 --source voice
alta-event emit chart.shop-team.order.paid order=o-1042 total=30 --source shop-team
```

## 6. From a program: the route and the SDK

A program does not need a command line, and never needs Inngest's own client or key: it tells the server of the
owner's machine, which checks the event, keeps it and gives it to Inngest as §4 says.

```
GET  /api/events?name=<name or its start>&n=<1…200>&space=<id>   { events: Event[] }, oldest first, 50 by default
GET  /api/events/names                                { events: { <name>: { title, needs, may, chart? } } }
POST /api/events   { name, data?, id?, source?, space? }   201 { event, sent: true | false | null }
```

Behind the server's token (`X-Alta-Token`) and its exact Host and Origin checks, like every route. `POST` accepts a
chart's event, a `custom.` one and the events of the catalog a program says (`audio.…`). The events the engine
computes itself (`flow.…`, `agent.…`, `person.…`, `knowledge.…`, `decision.…`, `thread.…`, `approval.…`,
`automation.…`, `skill.…`) are refused (403): a program cannot say that a run ended. The rest
is §1 and §2: a name no installed chart declares, a fact it does not list or a value that is not a fact is refused
(400, with `problems`), and nothing is kept. `source` is the chart's id by default for a chart's event, else `api`.
`sent` is `null` where no Inngest is known, `false` when it did not answer now (the event is kept and goes later). A
server started as a demo keeps nothing and refuses (403). `space` is the space the event happened in (§1): a space of
the spaces file, and for a chart's event a space where that chart has an instance (else 400); `?space=` lists the events
of one space. Inngest receives `space` beside `source` in the event's data. The events of a run carry the run's `space`.

**From Node**, `emit` of `@altasystem/sdk/node` calls that route:

```js
import { emit } from "@altasystem/sdk/node";

const said = await emit("order.paid", { order: "o-1042", total: 30 }, { chart: "shop-team", id: "order-o-1042.paid" });
if (!said.ok) console.error(said.error, said.problems);
```

`emit(name, data?, { chart?, id?, source?, space? })` returns `{ ok: true, event, sent }` or `{ ok: false, error, problems?,
status? }`, and never throws: an event that cannot be said never stops the work it tells of. With `chart`, the name is
the one the chart declares (`order.paid`) and the full name is built. `space` is `ALTA_SPACE` of the environment when
not given (a script step of a run of a space gets it), else none. It finds the server by itself: `ALTA_SERVER` and
`ALTA_TOKEN` when the environment gives both, else the server this machine runs now, named in
`~/.local/share/alta/server.json` (a file only the user reads, a loopback address only). The token goes in a header
to that server, never in a URL, and is never returned.

Any other language sends the same `POST`, or runs the command of §5.

## 7. From an agent: the tools

An agent says an event with a tool, not with a shell. Alta's own MCP server ([alta-spaces-0.1](alta-spaces-0.1) §8,
[`server/alta-mcp/tools/events.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/alta-mcp/tools/events.mjs)) serves two tools, the Alta tools `mcp.alta.event_emit` and `mcp.alta.event_names`
(alta-runtime-0.1 §6), which a chart allows its agent like any tool, and which the install's consent shows:

```
event_emit { name, data?, id? }     says chart.<chart id>.<name> (declared by an installed chart) or custom.<name>
event_names {}                      the events the installed charts declare, each with its facts
```

- `event_emit` goes through the emitter of §4: the same checks, the journal, the send to Inngest. It answers the
  event's `id`, or the problems (a name no installed chart declares, a fact it does not list) as a tool error.
- **The space** of the event is the one the caller's token names: the server registers Alta's server once per chart
  instance, with a token of its own, so an agent never says an event in another space; no argument names one. A chart
  of the machine scope says events of the machine scope.
- An agent never says an event of the engine's catalog (`flow.…`, `agent.…`, `person.…`, `audio.…`, `knowledge.…`): refused.
- The tool's own description tells the agent what a fact is, and never to give the words of a message, the content
  of a file or a secret. The source of the events is `agent`.
- The server is the system chart's, not a module's: no chart declares it. A chart whose agents allow one of its tools
  gets the generated part `alta` (executor `alta.connect`, proof `alta-mcp`, alta-chart-extensions-0.2 §10a), and needs no
  other chart for it; the tools answer while the owner's server runs.

```json
"permissions": { "tools": { "allow": ["fs.read", "mcp.alta.event_emit"], "deny": ["shell.run"] } }
```

## 8. What an event is not

- Not a log: no message, no output. The run's folder keeps those (alta-flow-0.1 §7).
- Not a command: an event starts a flow only when the flow says so in `on` and the owner approved it.
- Not telemetry: nothing here leaves the machine. Inngest runs on the machine or on the owner's own server.
