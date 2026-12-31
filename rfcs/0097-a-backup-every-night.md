# RFC 0097: A backup every night (`backup.schedule`)

| | |
|---|---|
| State | accepted |
| Format | the closed table of executors (`backup.schedule`; what `backup.init` ends with), [runs-routes-checks](../docs/standards/runs-routes-checks.md) |
| Issue | none |
| Authors | the maintainers |

## Problem

The engine ships the job of the night (`alta-backup tick`: a backup at 1 am, a restore tested each Friday), and no part of an install
ever puts it in place. An owner who prepared a disk with `backup.init` and made a first backup believes the machine is
backed up, and no other backup is ever made.

## Proposal

- `backup.init` ends with `alta-backup schedule on`: a target prepared is written every night. Its card says it.
- `backup.schedule { state: "on" | "off" }` turns it off and on again. Capability `setup`, macOS, a plan card, never hosted. The
  argv is one of two constants. Undo: the other value.
- `alta-backup schedule [on|off]` does both. The job is rendered and loaded like the engine's other jobs; turned off, it
  is stopped and its file goes to the archive.

## What does not change

The lists stay closed. The check `backup` is the same. The backup itself, its scope and its password are the same.

## Security and privacy

The job runs as the owner, with the password of the Keychain. Nothing is erased: a backup is only added.

## Alternatives

- **The job in place on every install**: it would run each night on a machine with no target, for nothing.
- **The night asked as another step**: a backup that is made only once is what nobody wants.

## Implementation and examples

`engine/scripts/backup/alta-backup`, `core/runs/executors.ts`, `server/exec/backup.mjs`, `server/lib/backup-state.mjs`;
`engine/tests/test-alta-backup-schedule.sh`, `tests/exec-alta.test.ts`, `tests/restart.test.ts`.
