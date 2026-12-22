# RFC 0050: A runtime that a new version broke goes back to the one that worked

| | |
|---|---|
| State | accepted |
| Format | one verb of `alta.runtime/0.1` (`runtime.keep`), the repair kinds of `alta.chart/0.1` §13 (`runtime.rollback`), the table of executors |
| Issue | none (from a comparison with what owners of runtimes complain about most) |
| Authors | the maintainers |

## Problem

A runtime updates itself, from its app, its command or a package manager. When the new version does not start, the
guard restarts it three times, then asks a person. The agents stay down until someone installs the earlier version, and
that is not enough: the new version has migrated the runtime's data, and the earlier one refuses it.

Runtimes begin to undo a failed update themselves. They do it for an update they ran, while it is tried. A version put
in by a package manager, or one that starts once and no more, is left as it is.

## Proposal

### 1. The verb `runtime.keep`

`runtime.keep {}` makes a copy of the runtime's data while it works, when one is due: once a day, and at a new version.
The guard calls it after the runtime's proof passed. It writes nothing in the runtime's home and stops nothing.

### 2. The repair `runtime.rollback`

It puts the runtime back to the last version that worked. The adapter asks the runtime whether that version reads the
data as it is. If so only the version changes. If not, the copy takes the place of the data, which is kept aside.

It does nothing when no version is known to have worked, when the present one worked for more than a day (its version is
then not the cause), when an update is under way, or when the runtime answers.

Its class is `safe`: nothing typed, nothing paid, nothing deleted. In a chart, it comes after the restarts in the list of
the proof. While there is no version to go back to, the guard passes over it: no run, no line in the journal.

## Compatibility

No file changes. An adapter without the verb, or without the kind in its `repairs`, works as before. `repair.kind`
accepts `runtime.rollback`; `repair.target` refuses it outside the system chart and a runtime chart.

## Security

The copy holds what the runtime's data holds, its sign-ins included: a folder of mode 700 on the same disk, never sent
anywhere. The version comes from what the machine itself ran, never from a chart.

## Alternatives

- **Go back to the version alone.** Refused by the runtime as soon as the new one has migrated its data.
- **Update from Alta only, with a copy just before.** Safer by a few hours of data, but an owner updates from the
  runtime's own app or command, and that is where it breaks.
- **Ask a turn of the agent to decide that it works.** It costs a model call, and a model at its limit or a network that
  is down would undo a good version.
