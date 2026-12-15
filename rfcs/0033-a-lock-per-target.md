# RFC 0033: A lock per target: the team of a project no longer stops the machine

| | |
|---|---|
| State | accepted |
| Format | the closed table of executors (`lock`, [runs-routes-checks](../docs/standards/runs-routes-checks.md) "Executors" and "Locks"), the run engine's 409 (`{ run, target }`) |
| Issue | none (from the audit of 2026-12-15: the run engine runs one action at a time) |
| Authors | the maintainers |

## Problem

The run engine (`server/runs/engine.mjs`) holds one run at a time for the whole machine. That was right while every
executor changed the machine's own setup: two installs, or an install and a restart of the runtime, must not cross.

`project.run` (RFC 0029 §6) changed that. It starts the development team of a project in the project's own folder
and may work up to 60 minutes. While it works, nothing else can run: not a message to an agent, not a sign-in, not
the team of another project, not even opening a System Settings pane. RFC 0029 wrote it down as a known limit ("One
run at a time: while the team works, the engine's other actions wait"). An owner with two projects waits for one team
to finish before asking the other, and the machine looks frozen for an hour.

What the owner wants: the teams of two projects at work at once, and the machine's own actions going on beside them,
without weakening anything of the agreement before action.

## Proposal

### Targets

A run holds **targets** while it goes:

- `machine`: the machine's own setup (programs, the runtime, its configuration, sign-ins, channels, agents);
- `space:<space>`: a space;
- `project:<space>/<project>`: a project of a space.

Two targets **clash** when they are the same, or when one is a space and the other a project of that space. A machine
target clashes only with a machine target.

### What a run holds

The closed table of executors gains one field:

| Field | Values | Meaning |
|---|---|---|
| `lock` | `machine` (default), `project` | what its run holds while it goes |

The targets come from `lock` and from the executor's `where(args)`, the ids of the space and the project it acts in
(already used by the run journal):

| `lock` | `where` names | Targets held |
|---|---|---|
| absent (`machine`) | nothing | `machine` |
| absent (`machine`) | a space | `machine`, `space:<space>` |
| absent (`machine`) | a space and a project | `machine`, `project:<space>/<project>` |
| `project` | a space and a project | `project:<space>/<project>` |
| `project` | no project | `machine` |

Today:

- `project.run` has `lock: "project"`: it holds only its project.
- `project.kit` gains a `where` (its space and project): it holds the machine and its project, so a project's kit and
  its team never work at once.
- Every other executor keeps the machine, as before.

### The engine

A run starts only when none of its targets clashes with a target of a run going. Otherwise `run` and `undo` answer
**409 `a run is already going` `{ run, target }`**: the run going, and the target of the refused run that it holds.
Nothing is queued: the plan stays unused until it expires; the page or the caller plans again. The check and the
taking of the targets happen with no wait in between, so two agreements given at the same moment never both pass.

A plan card's `following` (the page follows a run going instead of showing a second card) names only a run of the
same executor **on the same targets**: the team of another project is another run.

## Rules

`executorTableProblems()`:

- `lock is "machine", "project" or absent`;
- `lock "project" needs a project argument`;
- `a repair holds the machine`: an executor that may run under a standing grant (`repair: "auto"`) never has
  `lock: "project"`.

No rule of `alta lint`: the table is closed and in code; a chart or a content file cannot declare a lock.

## Compatibility

Not additive for a caller that counted on "one run at a time": a second run may now start while `project.run` goes.
The 409 body gains `target`. There is no older reader to keep: the engine and its pages ship together.

## Security and privacy

The agreement before action is unchanged and is not shared between runs: every run has its own plan card, its own
explicit agreement (`agree: true`, a plan used once, for these arguments only, five minutes at most), its own secrets
(held as Buffers for that run alone and zeroed when it ends), its own cancel, journal lines and result. A lock decides
when a run may start, never whether it needs the owner's yes.

What runs in parallel is bounded:

- Only `project.run` leaves the machine free, and it acts in the project's own folder (its working directory, the
  team's own `.claude/settings.json` permissions, never a bypass of them, RFC 0029 §6). It does not change the
  machine's setup.
- Two runs that change the machine never cross: both hold `machine`.
- A project's kit and its team never cross: both hold the project.
- A target nobody named stays the machine: an executor whose `where` fails, or names no project, holds `machine`.

The owner may now have several teams spending the model of their subscription at once. Each started from its own card
("spends the model of the owner's subscription", "Risk: high."), and each can be cancelled on its own.

## How it is shown

Nothing new on a card. A refused agreement shows the same "an action is already going" the pages show today; the
page can follow the run named in the answer. The documentation of `project.run` no longer says that other actions
wait.

## Alternatives

- **A queue.** Agreed runs wait their turn instead of a 409. Not chosen: an agreement given for a run that starts an
  hour later is not the agreement the owner gave (the card may no longer be true, the plan's five minutes would be
  stretched). A refusal keeps "agree, then it runs" true.
- **No lock at all for read-only executors** (`writes: false`). Possible later; not needed to free the machine from a
  project's team, and some of them use a shared device (the microphone, the speaker).
- **A lock per program** (runtime, Homebrew, the database). Finer, but each executor would have to declare what it
  touches, and a mistake would let two writes cross. The machine as one target keeps the old safety for everything
  that changes it.
- **Do nothing.** A project's team blocks the machine for up to an hour.

## Implementation and examples

- `core/runs/executors.ts` and `server/runs/registry.mjs`: the field `lock`, `project.run` with `lock: "project"`, the
  three rules.
- `server/runs/engine.mjs`: `targetsOf(info, where)`, `clash(a, b)`, the runs going with their targets (in place of
  the one `current` run), the 409 `{ run, target }`, `following` on the same targets.
- `server/exec/project-kit.mjs`: `where`.
- `tests/runs.test.ts`: the targets and the clashes; two projects' teams at once, a machine action beside them, the
  same project refused; a project's kit and its team; a run that holds the machine keeps another out; `following`.
- [runs-routes-checks](../docs/standards/runs-routes-checks.md): the field, the section "Locks", the 409, the
  `project.run` row.

## Open questions

1. A space target held alone (an executor with a `lock: "space"`), for a change that touches one space's agents but
   not the machine: none needs it yet.

## Changes during comment
