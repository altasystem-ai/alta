---
title: Conditions
type: concept
description: "One vocabulary for the state of a part, a sign-in, a proof and a release: ten states and the reasons behind them."
---

# Conditions

A condition is the state of one thing on the machine, said with one of ten words. A part, a sign-in, a proof and a whole release all use the same ten, so an app, the CLI and an agent read a machine the same way. Each condition comes with a reason, from a closed list too.

<!--@include: @/.generated/charts/conditions.en.txt-->

## The condition of a release

A release takes the worst state of what it holds, in this order: `Failed`, `Drifted`, `Repairing`, `Blocked`, `NeedsInput`, `Planned`, `Running`, `Unknown`, `Ready`. One part that failed makes the release `Failed`, and a release is `Ready` only when everything it holds is.

## Reading the conditions of a machine

An app shows the owner's words. The machine's state document ([alta.system/1](/reference/advanced/specs/alta-system-1)) derives health from these states, next to sync (is what runs what was installed?). `alta status` prints it, per release, per object of one release, or what is left to do:

```sh [Terminal]
alta status
alta status morning-brief
alta status --todo
alta status --json
```

These commands read a machine where Alta OS runs: [Install a chart on a Mac](/start/first-install) shows their output on a real install.

<NextSteps :items="[
  { title: 'Proofs', text: 'What turns a release Ready, or Drifted.', link: '/charts/concepts/proofs', kind: 'concept' },
  { title: 'Repairs and standing grants', text: 'What the guard tries when a proof fails.', link: '/charts/concepts/repairs', kind: 'concept' },
  { title: 'alta status', text: 'The command and its options.', link: '/reference/cli/status', kind: 'reference' },
]" />
