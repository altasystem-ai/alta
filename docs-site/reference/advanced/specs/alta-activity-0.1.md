---
title: "alta.activity/0.1: what the agents of a space did on a day, and a cap on their messages"
type: "reference"
---

# alta.activity/0.1: what the agents of a space did on a day, and a cap on their messages

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-activity-0.1.md"><code>docs/standards/alta-activity-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/activity/activity.ts`](/reference/advanced/core-api/activity-activity) (what a message is, `messagesOn`, `capCheck`, `buildActivity`, `activityWords`,
`checkActivity`, `capProblems`), [`server/activity/activity.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/activity/activity.mjs) (the journal read, `[activity]` of system.toml,
`holdBack`), [`server/routes/activity.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/activity.mjs) (the routes), [`server/flows/doers.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/doers.mjs), [`server/missions/missions.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/missions/missions.mjs) and
[`server/threads/relay.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/threads/relay.mjs) (where a message is held back), [`docs/standards/schemas/alta.activity.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.activity.schema.json). Tests:
[`tests/activity.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/activity.test.ts). Proposal: RFC 0034 (`rfcs/0034-activity-and-cap.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

The **activity** of a space says, for one day of the owner, what each agent of the space did: the work flows and
missions gave it, how that ended, the threads it opened and answered, and how many messages the engine gave it. It
also says, per chart, the runs of its flows and the decisions it asked. It is built from the machine's events
([alta-event-0.1](alta-event-0.1)), never from the words of a message: it holds facts only.

A **cap** bounds the messages the engine gives an agent in a day, and those of a whole space. It is held by the code
that sends: a message over the cap is never sent.

## 1. A message to an agent

A message is work the engine, or another agent, gives an agent, which costs it a turn of its model. Counted from the journal:

| Event | Counted for | How (`via`) |
|---|---|---|
| `agent.asked` | `<chart>/<agent>` (its `chart` and `agent`), or `<agent>` alone when it names no chart (a mission) | `flow`, or `mission` when `via` is `mission` |
| `thread.answered` with `turn` 2 or more | its `by` (`<chart>/<agent>`) | `thread` |
| `agent.messaged` | `<chart>/<agent>`: another agent gave it work with the runtime's own tools ([alta-runtime-0.1](alta-runtime-0.1) §3.7) | `agent` |

The first turn of a thread is written by its opener in its own work: it is not a message to it. A step tried again
is asked again (a new `agent.asked`), so it counts again. The `agent.asked` of a step whose message was held back (an
`agent.capped` with the same `run`, `step`, `item` and `attempt`) is not a message: no agent got it. A message is counted in the scope of its event: a space, or
the machine scope for an event without `space` (a mission).

## 2. The cap

`[activity]` of `~/.config/alta/system.toml`, each key optional (`capProblems`, defaults `CAP_DEFAULTS`):

```toml
[activity]
per_agent = 200    # messages a day to one agent of a space, 0 to 10000 (0: none)
per_space = 1000   # messages a day to all the agents of a space together, 0 to 10000
```

The day is the owner's, in their time zone (the one the engine's alerts use). The same cap applies to every space and
to the machine scope; a wrong table is never used (the defaults apply, and `GET /api/activity/cap` says its problems).

## 3. Holding a message back

Before it gives an agent a message, the engine asks `capCheck(events, { space, agent, now, tz, settings, counted })`:
the message is held back when the messages of the owner's day, this one left out, have reached the agent's cap
(`over: "agent"`) or the space's (`over: "space"`). `counted` says that the message being checked is already in the
journal (a step's `agent.asked` is said when the step begins, before the agent is reached).

| Where | What happens to a message held back |
|---|---|
| a step of a flow ([`server/flows/doers.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/doers.mjs), both engines) | the agent is not reached; the step waits for the owner's next day (`until`, alta-flow-0.1 §4: no try is counted, what is done stays done, one step asks again sooner in case the cap was raised) and its `error` says the cap. A cap of 0 is lifted by no day: the step fails with no retry (`final`) |
| a mission (`POST /api/missions`) | refused, 429 `{ reason: "Capped" }`; nothing is sent |
| a turn of a thread ([`server/threads/relay.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/threads/relay.mjs)) | the turn is not sent; the thread closes `stopped` with the cap as its reason, and its opener is not told (that would be one more message) |
| a message an agent gives another with the runtime's own tools | the runtime refuses the call and tells the agent that gives it why; the other one is not reached (alta-runtime-0.1 §3.7, for a runtime that is linked) |

Each message held back says the event `agent.capped` (source `activity`, or `runtime` when the runtime held it; said by the engine only), with `agent`,
`via`, `cap`, `over` and, when known, `chart`, `used`, `run`, `flow`, `step`, `item`, `attempt`, `mission`, `thread`, `from`. Facts, never words.

The count is the journal's: with events turned off (`ALTA_EVENTS=0`) nothing is counted and nothing is held back. A
count that cannot be made (a journal that cannot be read) holds nothing back either: the cap never stops the work by
mistake.

## 4. The document

```
Activity {
  schema: "alta.activity/0.1"
  space?: <space id>             absent: the machine scope (the events without space)
  day: YYYY-MM-DD                the owner's day
  tz: <time zone>                the owner's, an IANA name
  at: ISO 8601                   when it was built
  cap: { perAgent, perSpace, used, reached }   the cap of §2; used: the messages of the scope that day;
                                 reached: used >= perSpace
  agents: AgentActivity[]        the most messages first, then by key
  charts: ChartActivity[]        by chart id
  events: integer                every event of the scope that day
  recent: RecentEvent[]          the latest 50 events of the scope that day, newest first
  words: { en, fr }              one line that says the day, addressing nobody
}
AgentActivity {
  agent: "<chart>/<agent>" | "<agent>"
  chart?: <chart id>
  messages: integer              §1
  capped: boolean                messages >= perAgent
  asked, answered, failed, refused: integer   agent.asked (those of §1), agent.answered, agent.failed, agent.refused
  threads: { opened, turns }     thread.opened by it, thread.answered by it (every turn, the first included)
  last?: ISO 8601                its latest event of the day
}
ChartActivity {
  chart: <chart id>
  runs: { started, done, failed, cancelled }   flow.run.* of its flows
  decisions: { opened, closed }                decision.opened, decision.closed that name it
}
RecentEvent { at, name, agent?, chart?, run?, flow?, thread?, decision?, outcome?, by? }
                                 outcome, by: of a decision.closed (its `outcome` and `by`)
```

**A decision in the events.** A page names the decision of a `decision.` event by its title in the queue
(alta-decisions-0.1: what waits and what closed in the last 7 days), with its chart and, once closed, its outcome and
who closed it, and links to it; the id alone is shown when the queue no longer holds it.

**The team.** The agents of the space's instances now are listed even when they did nothing (all counts 0); an agent
that did something that day and has since left the space is listed too.

**The chart of a run.** A run's events name its flow only: its chart is the one the `agent.` and `decision.` events of
the same flow name that day.

**The words.** `activityWords`: "12 messages to 3 agents. 1 agent reached its cap." / « 12 messages à 3 agents. 1 agent
a atteint son plafond. »; with none: "No message to an agent." / « Aucun message à un agent. »; a space at its cap: "The
space reached its cap." / « L'espace a atteint son plafond. » The day is the page's to say.

**How far back.** The journal turns over at 4 MB and keeps one older file: a day older than what it holds is empty.

`checkActivity(doc)` is the reference; the JSON schema is `alta.activity.schema.json`.

## 5. Routes

All behind the server's token and exact Host and Origin checks ([`server/routes/activity.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/activity.mjs)).

```
GET  /api/activity[?space=<id>][&day=YYYY-MM-DD]   Activity; 400 for a malformed space or day; 404 { reason: "NoSpace" }
                                                   for a space the machine does not have
GET  /api/activity/cap                             { cap: { perAgent, perSpace }, problems }
POST /api/activity/cap { perAgent?, perSpace? }    writes [activity] of system.toml, nothing else of the file;
                                                   400 { problems }
```

In demo (`--demo`), the document is built from [`content/demo/activity.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/activity.demo.json) (the events of the example space
`bakery` on one day, its team) and writing the cap answers 403.
