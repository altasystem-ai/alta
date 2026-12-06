---
title: Conditions
type: concept
description: "One vocabulary for the state of a part, a sign-in, a proof and a release: ten states and the reasons behind them."
---

# Conditions

A part, a sign-in, a proof and a whole release all report their state with the same words. A release takes the worst state of what it holds.

<!--@include: @/.generated/charts/conditions.en.txt-->

The game shows the owner's words; `alta status` shows the state of each release of the machine:

```sh [Terminal]
alta status
alta status --json
```

<NextSteps :items="[
  { title: 'Proofs', text: 'What turns a release Ready, or Drifted.', link: '/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta status', text: 'The command and its options.', link: '/reference/cli/status', kind: 'reference' },
]" />
