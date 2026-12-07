---
title: Conditions
type: concept
description: "One vocabulary for the state of a part, a sign-in, a proof and a release: ten states and the reasons behind them."
---

# Conditions

A part, a sign-in, a proof and a whole release all report their state with the same words. A release takes the worst state of what it holds.

<!--@include: @/.generated/charts/conditions.en.txt-->

The game shows the owner's words. The machine's state document ([alta.system/1](/reference/advanced/specs/alta-system-1)) derives health from these states, next to sync (is what runs what was installed?); `alta status` prints it, per release, per object of one release, or what is left to do:

```sh [Terminal]
alta status
alta status morning-brief
alta status --todo
alta status --json
```

<NextSteps :items="[
  { title: 'Proofs', text: 'What turns a release Ready, or Drifted.', link: '/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta status', text: 'The command and its options.', link: '/reference/cli/status', kind: 'reference' },
]" />
