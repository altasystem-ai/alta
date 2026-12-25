# RFC 0075: A channel that gave up is started again

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` §13 (the repair `channel.reconnect` becomes `safe`; when a proof is due), `alta.runtime/0.1` §3.9, `alta.system/1` §3b (the health of a channel no chart is bound to), the result of a check (`reason: "stopped"`) |
| Issue | none (two breakdowns seen on a Mac after an outage of the network) |
| Authors | the maintainers |

## Problem

The Internet was cut for more than 15 minutes on a machine that runs Alta. When it came back:

- **WhatsApp stayed stopped, and the app said "Connected".** The runtime had tried 12 times, then given up for good. The
  check read that the phone was still linked, which was true, and never that the channel ran. Starting the channel alone
  brought it back in two seconds. The repair for it was in the list, with no code. And as no chart was bound to WhatsApp,
  no proof read it at all.
- **Alta OS and Telegram stayed "Unknown" for close to an hour.** Their proofs, read during the outage, could not be. They
  were read again only at their own period.

## Proposal

### 1. The check says whether the channel runs

A channel that is signed in and does not run fails, with the reason `stopped`. It is not a sign-in that ended: the sign-in's
state stays `ok` and nobody is asked to scan a code again. While the service of the channel cannot be reached, or while the
channel tries again by itself, the check is `unverifiable`: no failure is counted, no repair is spent.

### 2. The repair `channel.reconnect`

It starts the accounts that gave up, with what they hold. Its class becomes `safe`. It leaves alone a channel somebody
stopped, one signed out and one whose place another session took: the guard passes over it and the owner is asked. WhatsApp,
Telegram, Slack and Discord declare it.

### 3. The channels no chart is bound to

The system chart as installed carries the proof and the repair of a channel that the machine holds and that no chart is
bound to. Its connection has the health of that proof. A channel signed out is held no more, and its proof goes.

### 4. A proof that could not be read

It is due at every round for 24 hours, then at its own period. The parts whose reading is `unknown` too. The proof of a
channel is read every 15 minutes, no longer every hour.

## Compatibility

No file changes. A chart that names `channel.reconnect` in a proof has it run without asking under the policy `auto`. An
adapter without the kind in its `repairs` works as before.

## Left out

- A channel that somebody signed out: a person signs in again.
- Two programs that take the same session from each other: starting one again would only stop the other.
