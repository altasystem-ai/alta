# RFC 0014: How a flow's starts are paced, and a start at a time

| | |
|---|---|
| State | draft |
| Format | `alta.flow/0.1` (`on[].quiet`, `on[].limit`, `on[].key`, `on[].schedule`, `on[].tz`, new) |
| Issue | none (asked by the owner on 2026-12-11) |
| Authors | the maintainers |

## Problem

RFC 0013 lets a flow start on an event, filtered (`when`) and grouped (`batch`). An author of a chart who ships a
flow needs three more things the engine behind already does, and cannot write them:

- thirty events in a row should start one run, after the last one (a folder that syncs, a document saved again
  and again);
- a flow that calls a paid service should not start more than so many times per hour, whatever arrives;
- a flow should start every morning, without a program that says an event for it.

Today the author writes an Inngest function by hand, beside the flow: nothing of it is in the chart, the owner
approves nothing, and `alta lint` sees nothing.

## Proposal

Four fields of a trigger, in the flow's own words; the engine that listens (`start.event`) holds them.

```
Trigger {
  …
  quiet?: Duration (1s to 7d)            one run once no such event came for this long, with the last one's facts
  limit?: { runs: 1…1000, per: Duration, over?: "wait" | "drop" }
  key?: <fact>                           each value of this fact has its own quiet, limit and batch
  schedule?: <five cron fields>, tz?: <time zone>     instead of `event`
}
```

- `quiet` never goes with `batch`: one keeps the last event, the other keeps all of them.
- `limit.over` is `wait` by default (the events beyond wait their turn; `per` up to 7d) or `drop` (they start
  nothing; `per` up to 24h; never with `batch`).
- `key` is a fact of the event, never an expression.
- A `schedule` gives the run values written in the flow only; its run's `cause` names the event `schedule`. It
  takes none of `when`, `batch`, `quiet`, `limit`, `key`.

On Inngest: `quiet` is `debounce`, `limit` is `throttle` or `rateLimit`, `key` is their `key` and the batch's
(`event.data.<fact>`), `schedule` is a `cron` trigger. A flow with any trigger is approved by the owner before it is
served, as RFC 0013 says, and a change asks again.

### Not proposed

- No expression language: a `key` is one fact, `when` stays equality.
- No priority between runs and no limit on the runs of a flow in progress: a service's `limit.atOnce` (alta-flow §4)
  already holds what a paid account allows.
- No step that waits for an event inside a run: it changes how a run moves on both engines, and is its own proposal.

## Rules

- `flow.on-pace` (error): `quiet`, `limit` or `key` is malformed, or two of them cannot go together.
- `flow.on-schedule` (error): `schedule` is not five cron fields, `tz` is not a time zone name, or the trigger has a
  field of a start on an event.

## Compatibility

Additive: a trigger without these fields is unchanged. `Trigger.event` is no longer required by the schema (a
trigger has `event` or `schedule`). A reader that does not know the fields refuses the unknown key.

## Security and privacy

A schedule starts work nobody asked for at that moment: the owner approves the flow first, its runs are listed like
any, and removing the flow or its approval stops the starts. The cron text and the time zone are checked by a
closed pattern before they reach the engine; a key is a fact's name, checked the same way.

## Checked on a live engine

Inngest 1.53.0, self-hosted: three events of one key then one of another, with `quiet: 5s` and `key`, started two
runs, each with its key's last event; three events with `limit { runs: 1, per: 10s }` started three runs ten seconds
apart; the same three with `over: "drop"` started one; `schedule: "* * * * *"` started one run a minute.

## Open questions

1. Should the local engine hold `schedule` (the server is not always running)? Today: no.
2. A step that waits for an event (`by: "event"`), with a time limit.
