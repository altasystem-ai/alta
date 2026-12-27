# RFC 0074: More breakdowns repaired alone

| | |
|---|---|
| State | accepted |
| Format | two repair kinds of `alta.chart/0.1` §13 (`runtime.settings`, `disk.clean`), one check type (`disk`), the repairs of `alta.runtime/0.1`, the table of executors |
| Issue | none (from a list of the breakdowns the guard did not see, or saw and left) |
| Authors | the maintainers |

## Problem

The guard restarts a service that stopped. Several common breakdowns were outside what it could do:

- **The runtime's settings cannot be read.** A disk that filled up, a power loss or an edit by hand leaves a file cut in
  the middle. The runtime does not start, and a restart changes nothing.
- **The disk is full.** Databases refuse their writes and files are cut. Only the nightly cleanup, led by an agent,
  freed some room, and an agent does not run on a full disk.
- **The system dropped a service.** On a Mac, a service that launchd no longer holds cannot be restarted: it must be
  loaded again.
- **The memory.** Its server was watched by no proof, and its database, when it did not answer, was read as "not known"
  instead of "stopped", so its restart never ran.
- **A repair cut in the middle.** A download the guard started ended with the guard's round, and its record, left
  `running`, held every other repair back for two hours.

## Proposal

### 1. The repair `runtime.settings`

The adapter asks the runtime whether it reads its settings. If not, it asks which of the earlier copies it accepts, puts
the latest of them in place, keeps the broken file aside and starts the runtime again. The engine never reads the settings.

Its class is `safe`: nothing typed, nothing paid, nothing deleted. In the list of a proof it comes before the restarts,
which settings that cannot be read make useless. While the settings are read, the guard passes over it.

### 2. The check `disk { minFreeGb }` and the repair `disk.clean`

The check reads the free room of the disk of the owner's home folder. The repair runs the engine's own cleanup, the one of
the night, with its veto on each path. It removes only what programs make again. Its class is `safe` for that reason, and
the definition of the class says so.

### 3. A service the system dropped

`service.restart` loads the service's own file again when launchd no longer holds it. A service its owner paused stays
paused.

### 4. The guard's own round

- Alta's own Postgres that does not answer is a failure: Alta runs it and can start it. The owner's own stays unknown.
- A job whose server process is gone runs no more, and holds nothing back.
- A round waits for the jobs it started. One that never ends is stopped after four hours.
- The circuit breaker goes from 10 to 20 automatic runs a day: one breakdown may now go through three repairs of three
  attempts each, and must not pause the repairs of everything else.

## Compatibility

No file changes. `repair.kind` accepts the two kinds; `repair.target` keeps `disk.clean` to the system chart and
`runtime.settings` to the system chart and a runtime chart. An adapter without the kind in its `repairs` works as before.

## Left out

- What a person must do: a sign-in that ended, a key refused, a channel to pair again. They stay todos.
- An automation that missed its time: running it again may cost money.
- Restarting a program Alta did not install.
