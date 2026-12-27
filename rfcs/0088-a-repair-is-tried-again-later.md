# RFC 0088: A repair is tried again later

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.2` §13 (the decision table of the guard: the rule Later) |
| Issue | none (a machine left alone for days) |
| Authors | the maintainers |

## Problem

A repair has three attempts within about six minutes. When they fail, the guard gives up and tries nothing more until the
owner asks for it. What makes them fail is often gone an hour later: an unstable connection, a service of the network
that is down, a machine too busy. On a machine whose owner is away, a channel that three attempts did not bring back stays
silent until somebody is there.

## Proposal

After `give-up`, each allowed repair of the proof is tried once more 6 hours after its last attempt, then every 6 hours, as
long as the incident is open.

- One attempt, not three: at most four a day for a repair, so that a few breakdowns that last do not reach the circuit
  breaker, which pauses every repair until the owner looks.
- The policy, the switch, the pause, the daily cap, flapping, the circuit breaker, the settle time and a busy machine hold
  as for any attempt. A repair with nothing to do is passed over.
- The owner is asked once per incident, at the first `give-up`. Each later attempt has its line in the journal.
- The proof stays `degraded` with the reason `RepairGaveUp` between two attempts.

## Compatibility

No file changes, and no field.

## Left out

- A distance the chart chooses: no need seen.
