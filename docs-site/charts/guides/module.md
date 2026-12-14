---
title: Package a module
type: guide
description: "A module chart: a community module made of schedules and skills, and how Alta's own modules add scripts that only Alta may ship."
---

# Package a module

A module adds a workflow to Alta OS: scheduled jobs, skills, files. There are two kinds of module chart, and the difference is who may ship a script.

## A community module

`alta chart new --kind module` writes a module made of data only: a schedule and its message. Its one part turns the schedule on, after the owner's yes.

```sh [Terminal]
alta chart new my-module --kind module
alta lint my-module
alta template my-module
```

A community chart never ships a script that is run (<ErrorRef id="chart.scripts-alta" />): everything it does goes through an action of the [closed list](/reference/standards/executors).

## Alta's own modules

Alta's modules ship with Alta OS, and only they may carry scripts. This is the external drive import module, which imports photos, video and audio from a mounted drive into the owner's library:

<!-- example: docs-site/.generated/charts/module-drive.json -->
```json [modules/external-drive-ingest/chart.json]
(drawn from the CLI)
```

- **`package.type: "alta-module"`** with `scripts` per system: the install script, the check script and its arguments, the self-test. The engine runs the scripts of the owner's system, and refuses a system the chart does not list before writing anything.
- **One part** names `workflow.install`; its undo is the command the plan shows.
- **`requires.charts`** starts with `alta-os`, the base system, then the modules it builds on.
- **`support`** lists only the systems where the scripts really passed; candidates go in `notes`, in English and French.

<NextSteps :items="[
  { title: 'Dependencies', text: 'Ranges, one version at a time, one owner per service.', link: '/charts/concepts/dependencies', kind: 'concept' },
  { title: 'Parts', text: 'Plan, apply, check; and undo.', link: '/charts/concepts/parts', kind: 'concept' },
]" />
