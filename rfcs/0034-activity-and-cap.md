# RFC 0034: What the agents of a space did on a day, and a cap on their messages

| | |
|---|---|
| State | accepted |
| Format | `alta.activity/0.1` (new), `alta.event/0.1` §2 (the event `agent.capped`), `[activity]` of `system.toml` |
| Issue | none (asked by the owner after the audit of 2026-12-15) |
| Authors | the maintainers |

## Problem

A machine runs agents in several spaces: steps of flows, missions, threads between agents. Each of these is a message
to a model, so it costs. The owner cannot see, in one place, what each agent of a space did today, and nothing stops an
agent that loops: a flow that retries, two agents that answer each other until their thread's limit, every day.

The facts exist. The machine's journal of events (alta-event-0.1) holds every `agent.asked`, `agent.answered`,
`thread.answered`, `flow.run.*` and `decision.*`, each with its space. The queue of decisions bounds the messages to the
owner (alta-decisions-0.1 §4), but nothing bounds the messages to the agents, and no page reads the journal by agent.

## Proposal

**1. What a message is.** A message to an agent is an `agent.asked` (a step of a flow, a mission) or a turn of a thread
after the first (`thread.answered`, `turn` ≥ 2), counted for `<chart>/<agent>` in the space of its event.

**2. A cap held by the code.** `[activity]` of `system.toml`: `per_agent` (default 200) and `per_space` (default 1000)
messages a day of the owner. Before the engine gives a message, it counts the day's messages in the journal; at the cap,
the message is not sent: the step waits for the next day, the mission is refused (429), the thread stops. The event
`agent.capped` says it, facts only.

**3. A document, `alta.activity/0.1`.** Built by the engine from the journal, for a space (or the machine scope) and a
day: per agent its messages, its work (asked, answered, failed, refused), its threads; per chart its runs and
decisions; the latest 50 events; one line of words in English and French. A page reads it from `GET /api/activity` and
counts nothing.

**4. Routes.** `GET /api/activity?space=&day=`, `GET /api/activity/cap`, `POST /api/activity/cap`.

The format page is [alta-activity-0.1](../docs/standards/alta-activity-0.1.md).

## Rules

No rule of `alta lint`: the document is the engine's, never an author's. `checkActivity` checks its shape and
`capProblems` the table of `system.toml`.

## Compatibility

New format and new routes. The event `agent.capped` is a new name of the catalog, said by the engine only
(`saidByEngine`: `agent.`). A machine that had no cap now has the defaults: 200 messages a day to one agent is far above
what a day of the charts shipped today asks; an owner raises it in `system.toml`.

## Security and privacy

The document holds facts of the journal and never the words of a message, a turn, a file or a secret. The cap can only
hold a message back, never send one. Writing the cap needs the server's token like every route and touches only
`[activity]` of `system.toml`.

## How it is shown

A page "Activity" per space, under the space's menu once the new menu of Alta OS lands: one row per agent (messages
against its cap, work done, threads), the runs and decisions per chart, the latest events. Its words come from the
document and the event catalog's titles; impersonal, in English and French.

## Alternatives

- **Count the tokens and the price.** The runtimes do not say them the same way, and some never say them. Messages are
  what the engine itself sends, so it can count and bound them exactly. Tokens can come later, as a fact of
  `agent.answered`.
- **A cap per chart, written by the author.** An author would set it to suit their chart; the owner pays. The owner's
  cap applies to every chart alike.
- **A counter of its own.** A second store would drift from the journal; the journal already holds every fact.

## Implementation and examples

`core/activity/activity.ts`, `server/activity/activity.mjs`, `server/routes/activity.mjs`, the checks in
`server/flows/doers.mjs`, `server/missions/missions.mjs` and `server/threads/relay.mjs`, the schema in
`packages/sdk/src/schemas.ts`, `content/demo/activity.demo.json`, `tests/activity.test.ts`.

## Open questions

- A cap per space set apart from the others (a space of tests, a busy space).
- Tokens and a price per runtime, where the runtime says them.

## Changes during comment
