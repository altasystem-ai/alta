# flows-inngest: the engine of flows on this machine

Runs the flows of this machine ([alta-flow-0.1](../../docs/standards/alta-flow-0.1.md)) on
[Inngest](https://www.inngest.com), hosted here. A run survives a restart of the machine, waits days for a person
without holding a process, and shows each step in Inngest's dashboard. Without this module, flows run on the local
engine inside the server (RFC 0011).

## What it installs

| What | Where |
|---|---|
| The Inngest server, version pinned in `lib.sh`, checked by its sha256 | `~/.local/share/alta/flows-inngest/<version>/inngest` |
| The worker's packages (the Inngest SDK, from its lock file; installed again when the lock file changes) | `runners/inngest/node_modules` of the checkout, or of the copy of Alta OS a Mac app made (`~/alta_system/alta-os`) |
| Its store | a database `inngest` in the machine's Postgres (127.0.0.1:5432, next to the brain's, never inside it) when the memory part installed one; else `~/.local/state/alta/flows/inngest/` (SQLite). Chosen once |
| The address and two keys made on the machine | `~/.local/state/alta/flows/inngest.env`, mode 600 |
| The command | `~/.local/bin/flows-inngest` |
| Two LaunchAgents, 127.0.0.1 only | `ai.altasystem.flows-inngest` (port 8288: API and dashboard), `ai.altasystem.flows-worker` (port 3939) |

No Redis: Inngest snapshots its queue into its own store.

## Commands

```sh
flows-inngest status      # both services, the store, the flows served
flows-inngest dashboard   # the address of Inngest's interface
scripts/install.sh [--dry-run] [--no-service] [--store auto|postgres|sqlite]
scripts/check.sh [--install-only]
tests/selftest.sh         # temp HOME, fakes, no network
```

The worker serves the flows added with `alta-flow add` and approved with `alta-flow approve`; a flow added later is
served within a few seconds. Logs: `~/Library/Logs/alta-flows-inngest.log`, `alta-flows-worker.log`.

## Good to know

- The keys never appear in a LaunchAgent, an argument or a log: `flows-inngest server` reads them from the settings
  file and gives them to Inngest in its environment.
- Inngest is started with `--host 127.0.0.1` and `DO_NOT_TRACK=1`. Its internal gRPC port (50053) still listens on
  every address in version 1.53: keep the machine behind its firewall or a private network.
- Inngest's server is under the Server Side Public License (Apache 2.0 after a delay); it is downloaded from its own
  release, not shipped in this repository.
- Its database is not trimmed by Inngest: old events and traces stay until someone removes them.
- macOS only for now.
