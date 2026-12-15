---
title: Package a module
type: guide
description: "Create a module chart made of data only, a schedule and its message, check it and read its plan. Then see what only Alta's own modules may add: scripts."
---

# Package a module

By the end of this page, a module chart of your own passes `alta lint`, and `alta template` prints its install plan. A module adds a capability around the agents: scheduled jobs, skills, files. It has no agent of its own.

<Prereqs time="5 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.

</Prereqs>

<Steps>

<Step title="Create the module" id="new">

```sh [Terminal]
alta chart new my-module --kind module
```

The command writes `my-module/chart.json`, a README and `automations/my-module.daily.message.md`. The module is data only: one automation that sends that message to the machine's main agent every day, and one part that turns it on. The owner chooses the hour, the value `hour` (`08:00` by default).

</Step>

<Step title="Check it" id="lint">

```sh [Terminal]
alta lint my-module
```

The first line starts with `ok` and the last one reads `1 checked, 0 errors, 1 warning`. The warning is the placeholder `source`, filled when you [publish](/marketplace/publish).

</Step>

<Step title="Read its plan" id="template">

```sh [Terminal]
alta template my-module
```

The plan has one part, `schedule`, run by `automation.enable` and undone by `automation.disable`, and one proof, `automation my-module.daily`. Nothing is installed.

</Step>

</Steps>

## What a community module cannot ship

A community chart never ships a script that is run (<ErrorRef id="chart.scripts-alta" />). Everything it does goes through an executor of the [closed list](/reference/standards/executors), over its own data: skills, automations, files.

## Alta's own modules

Alta's modules ship with Alta OS, and only they may carry scripts. This is the external drive import module, which imports photos, video and audio from a mounted drive into the owner's library:

<!-- example: docs-site/.generated/charts/module-drive.json -->
```json [modules/external-drive-ingest/chart.json]
(drawn from the CLI)
```

- **`package.type: "alta-module"`** with `scripts` per system: the install script, the check script and the self-test. Install can run twice and archives instead of deleting; check is read only and offline.
- **One part** names `workflow.install`; its undo is a command the plan card shows.
- **`requires.charts`** starts with `alta-os`, the base system, then the modules it builds on.
- **`support`** lists the systems the module runs on, here macOS only, and says why in `notes`, in English and French.

<NextSteps :items="[
  { title: 'Make a connector chart', text: 'A module that connects the machine to a channel, a source or an account.', link: '/charts/guides/connector', kind: 'guide' },
  { title: 'Dependencies', text: 'Ranges, one version at a time, one owner per service.', link: '/charts/concepts/dependencies', kind: 'concept' },
  { title: 'Parts', text: 'Plan, apply, check; and undo.', link: '/charts/concepts/parts', kind: 'concept' },
]" />
