---
title: Find out why a chart does not work
type: guide
description: "Go from \"it does not work\" to the cause: read the release, the object that differs and its reason, then run the step again or go back a version."
---

# Find out why a chart does not work

By the end of this page, you know which part of an installed chart is wrong, why, and which command puts it right. Everything here reads the machine; only the commands of the last step change it.

<Prereqs time="5 minutes">

- A chart installed on a machine where Alta OS runs ([Install a chart on a Mac](/start/first-install)). The examples use `morning-brief`.
- A chart that does not install at all: start with [If something fails](/start/first-install#if-something-fails).

</Prereqs>

<Steps>

<Step title="Look at the whole machine" id="machine">

```sh [Terminal]
alta status
```

The first line says when the machine was last read. Then each chart has two words, and they answer two questions:

| `SYNC`: is it as installed? | `HEALTH`: does it work? | Where to look |
|---|---|---|
| `As wanted` | `Works` | nothing to do |
| `As wanted` | `Broken` | something it depends on: a sign-in, a service, a model |
| `Not as wanted` | `Missing` | a part did not install, or was removed by hand |
| `Not checked yet` | `Unknown` | wait: the guard reads the machine every 5 minutes |

</Step>

<Step title="Find the object that differs" id="object">

```sh [Terminal]
alta status morning-brief
```

One line per object: the agent, its skills, its automations, its connections, its proofs. Read the lines whose health is not `Works`. The last column, `WHAT DIFFERS`, says what was wanted and what was seen, such as `wanted on, seen off`.

A connection that is `Broken` explains the rest: an agent whose AI is signed out has nothing wrong of its own.

</Step>

<Step title="Read what is left to do" id="todo">

```sh [Terminal]
alta status morning-brief --todo
```

Each line is one step to do again, with its reason. The words in parentheses say why the machine did not do it by itself: a person must act, or it costs money. In the app, the same list is on **System**, page **Overview**, and **Resume** opens the step.

The reasons are a closed list, in [Conditions](/charts/concepts/conditions).

</Step>

<Step title="See what the machine tried" id="repairs">

```sh [Terminal]
alta repairs log
alta repairs policy
```

The first command lists the repairs that ran and how each ended. The second says whether a safe repair runs by itself on this machine. A repair that failed several times stops, and becomes a line of `--todo`.

</Step>

<Step title="Put it right" id="fix">

| What you found | What to run |
|---|---|
| A sign-in or a connection to renew | **Resume** in the app: a secret is typed there, never in a command |
| A part that did not install, or was removed by hand | `alta upgrade morning-brief --yes`: it runs the steps again and keeps those already there |
| It worked before the last version | `alta status --history morning-brief`, then `alta rollback morning-brief --yes` |
| The chart itself is wrong | fix the folder, raise `version`, `alta lint morning-brief`, then `alta upgrade ./morning-brief --yes` |
| Repairs are paused | `alta repairs resume` |

Then run `alta status morning-brief` again.

</Step>

</Steps>

## Ask for help with the right facts {#report}

`alta status --json` prints the machine's whole state document, without any secret. It names your agents, your charts and your accounts: read it before you send it to anyone. A problem of the engine goes to an [issue](https://github.com/altasystem-ai/alta/issues/new?template=bug.yml), a problem of a chart from the store to [its author](/marketplace/report).

<NextSteps :items="[
  { title: 'Declare repairs', text: 'So that the machine puts it right by itself next time.', link: '/charts/guides/repairs', kind: 'guide' },
  { title: 'Conditions', text: 'The ten states and every reason behind them.', link: '/charts/concepts/conditions', kind: 'concept' },
  { title: 'Troubleshooting', text: 'By symptom, and by the message of alta lint.', link: '/troubleshooting', kind: 'reference' },
]" />
