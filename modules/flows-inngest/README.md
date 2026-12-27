# flows-inngest: the engine of flows on this machine

Runs the flows of this machine ([alta-flow-0.1](../../docs/standards/alta-flow-0.1.md)) on
[Inngest](https://www.inngest.com), hosted here. A run survives a restart of the machine, waits days for a person
without holding a process, and shows each step in Inngest's dashboard. It is the engine of an installed machine
(RFC 0011). Without it, flows run on the local engine inside the server, which is meant for offline use, a first try
and tests: it keeps its runs on disk but is not durable.

## What it installs

| What | Where |
|---|---|
| The Inngest server, version pinned in `lib.sh`, checked by its sha256 | `~/.local/share/alta/flows-inngest/<version>/inngest` |
| The worker's packages (the Inngest SDK, from its lock file; installed again when the lock file changes) | `runners/inngest/node_modules` of the checkout, or of the copy of Alta OS a Mac app made (`~/alta_system/alta-os`) |
| Its store | a database `inngest` in the machine's Postgres: the one the need `database` is bound to, Alta's own or the one already on the machine (next to the brain's database, never inside it). `alta-database` knows its address; Inngest reads it at each start, the password (when there is one) in its environment. A machine with no database yet: the install fails and names the memory part |
| The queue: Valkey from Homebrew, or the `valkey-server` or `redis-server` the machine already has | its file (append-only) in `~/.local/state/alta/flows/queue/` |
| The address, two keys and the queue's password, made on the machine | `~/.local/state/alta/flows/inngest.env`, mode 600 |
| The command | `~/.local/bin/flows-inngest` |
| Three LaunchAgents, 127.0.0.1 only | `ai.altasystem.flows-queue` (port 8287), `ai.altasystem.flows-inngest` (port 8288: API and dashboard), `ai.altasystem.flows-worker` (port 3939) |

**Why a queue.** Inngest keeps its history in its store (Postgres) but its queue and the state of its runs
in progress in a Redis. Without one it holds them in memory, and Inngest 1.53.0 never writes them to its store
(checked: its table `queue_snapshot_chunks` stays empty): a restart of Inngest or of the
machine then loses every run in progress. With the queue a run goes on after Inngest is stopped, even killed, and
after the worker restarts. `scripts/install.sh` on a machine installed before the queue adds it and restarts Inngest.

**Why these priorities.** Inngest 1.53.0 waits 10 seconds for its queue, with no setting to change it, then stops with
`i/o timeout`; launchd starts it again. macOS slows a LaunchAgent of type `Background` when the machine is busy, which can be enough
for the queue to miss those 10 seconds. The queue and Inngest are therefore of type `Interactive` and the worker of type
`Standard`. `flows-inngest status` and `scripts/check.sh` say how many times Inngest stopped by itself in the last 7 days.

## Commands

```sh
flows-inngest status      # the three services, the store, the flows served
flows-inngest dashboard   # the address of Inngest's interface
flows-inngest event emit <name> key=value …   # say an event of this machine (alta-event: emit | list | names | flush)
flows-inngest flow list   # the flows of this machine (alta-flow: add | approve | start | status | answer | …)
scripts/install.sh [--dry-run] [--no-service]
scripts/check.sh [--install-only]
tests/selftest.sh         # temp HOME, fakes, no network
```

The worker serves the flows added with `alta-flow add` and approved with `alta-flow approve`; a flow added later is
served within a few seconds. Logs: `~/Library/Logs/alta-flows-queue.log`, `alta-flows-inngest.log`,
`alta-flows-worker.log`. `scripts/install.sh` waits until the three services answer (up to 90 s on a busy machine) and fails when they do not: an
install never ends well with its services down. When a plist changes (the engine moved), each service is stopped,
waited for, then loaded again from the new one.

## Good to know

- The keys and the queue's password never appear in a LaunchAgent, an argument or a log: `flows-inngest server` reads
  them from the settings file and gives them to Inngest in its environment; `flows-inngest queue` gives the queue its
  settings on standard input.
- Inngest is started with `--host 127.0.0.1` and `DO_NOT_TRACK=1`. Three of its ports still listen on every address
  in version 1.53, with no option to bind them: its connect gateway (8289) and two internal gRPC ports (50052,
  50053). Keep the machine behind its firewall or a private network.
- A step that was running when the worker or Inngest stopped runs again: a step must be safe to run twice.
- `scripts/install.sh` run again (an update of Alta) restarts the worker, so that it runs the code as it is now; the
  runs in progress go on.
- Valkey is under the BSD license.
- Inngest's server is under the Server Side Public License (Apache 2.0 after a delay); it is downloaded from its own
  release, not shipped in this repository.
- Its database is not trimmed by Inngest: old events and traces stay until someone removes them.
- macOS only for now.
