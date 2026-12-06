---
title: Trust
type: concept
description: "Why a chart from a stranger is safe to install: closed lists, a pinned source, everything asked on the first screen, and a new version that asks for more asks again."
---

# Trust

A chart is data. It can only name what Alta OS already knows, and the owner sees all of it before anything runs.

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents/0/permissions -->
```json [chart.json: what the agent may do]
(drawn from the example)
```

## Origin and source

- `origin: "alta"` charts ship with Alta OS. `origin: "community"` charts come from any git repository, are never `verified`, and must carry a `source`: the repository, one full commit, and the tree digest `alta package` prints. Never a branch.
- The release records the chart's digest: a changed file is a different chart.

## Personal or shareable

A chart is personal until it says `"privacy": "shareable"`: it stays in a private repository and is never packaged for a public one. A shareable chart is checked for secrets, tokens, paths in a home folder, e-mail addresses and the words of the author's private list. See [Share an agent](/charts/guides/share).

## Capabilities and permissions

- **Capabilities** are what the owner's server must allow: `install`, `setup`, `ask`. A server started without one refuses the parts that need it.
- **Permissions** are what each agent may do: the tools it may use or never use, the commands it may run. They are shown before install, on the first step.

## A new version that asks for more

An upgrade that adds a capability, a tool, a command, a channel, a sign-in or a repair kind is a **widening**. It always shows the first screen again and is never applied by itself.

## What a chart can never do

- Run a command of its own, or add an action to the closed lists.
- Hold a secret, or read one back.
- Tick a repair box for the owner, or allow everything at once.
- Change the machine before the owner's yes.

The full list of rules is on [the errors page](/reference/errors); each one links to its fix.

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Every field of chart.json', text: 'origin, source, capabilities, permissions.', link: '/reference/standards/chart', kind: 'reference' },
]" />
