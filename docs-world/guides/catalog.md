---
title: The catalog in the game
type: guide
description: "Browse the charts of your repositories from inside the game: the Catalog window (key H), its filters, the page of a chart, and when Install is offered."
---

# The catalog in the game

The game has a **Catalog** window: the charts of the repositories added on this machine, with their network use, their publisher, their risk and their review. Press **H**, or open the Catalog tab of the big window. Nothing is downloaded from the window: pulling a chart is a command you run, and installing it is a quest you agree to step by step.

<Prereqs>

- A repository added and fetched on this machine: [Find and install a chart](https://docs.altasystem.ai/marketplace/find-and-install) shows `alta repo add` and `alta repo update`. Without one, the window says so and shows those two commands.
- To install from the window: the game started with `--allow-install` (see [what the owner allows](/guides/quests/run-actions#caps)).

</Prereqs>

<Steps>

<Step title="Open the catalog" id="open">

Press **H**. The list shows one card per chart: its network use (Local, Local first, Online), its price, its risk level, its review, and whether it is already **On this machine** or **Installed**.

</Step>

<Step title="Narrow the list" id="filter">

Type words of a name or a summary in **Search**; the list follows as you type. Then the filters:

| Filter | Keeps |
|---|---|
| **Network** | charts that are `local`, `local-first` or `cloud` (shown as Online); see [Locality](https://docs.altasystem.ai/charts/concepts/locality) |
| **Publisher** | Official, Verified or Community; see [Badges](https://docs.altasystem.ai/marketplace/badges) |
| **Fits my machine** | charts that support this machine's system |
| **Free** | free charts only |

</Step>

<Step title="Read a chart's page" id="page">

Click a card. The page says how its network use was checked (said by its author, checked from its files, or tested with the network off), what it asks for (capabilities, sign-ins, charts it needs first), each online service with its hosts and account, the risk level with its reasons, the review, its files and its versions. **Report a problem to this repository** opens the repository's report address.

Before a chart is on this machine, the risk reasons come from the catalog's list only; every reason shows once the chart is pulled.

</Step>

<Step title="Pull it, if it is not on this machine" id="pull">

A chart that is not on this machine yet shows the command that downloads it, with a **Copy** button. Run it in a terminal, then press **Check again**:

```text [In the window]
alta pull sky-notes@0.1.0 --repo community
```

`alta pull` checks the archive and the digest against the signed index, then runs the checks of `alta lint`. See [alta pull](https://docs.altasystem.ai/reference/cli/pull).

</Step>

<Step title="Install" id="install">

**Install** is enabled only when all of these hold:

- the version is reviewed (`pass`, or `review` and `warn` with a note);
- the chart is on this machine (pulled);
- its files pass the game's check and it fits this machine;
- the game was started with `--allow-install`.

Otherwise the button is greyed and its sentence says which one is missing. Install starts the chart's install quest and opens it in the journal: each change on the machine is still a step with its plan card and your yes.

</Step>

</Steps>

<NextSteps :items="[
  { title: 'Find and install a chart', text: 'The same journey from a terminal.', link: 'https://docs.altasystem.ai/marketplace/find-and-install', kind: 'guide' },
  { title: 'Badges', text: 'What Official, Verified and Community promise.', link: 'https://docs.altasystem.ai/marketplace/badges', kind: 'concept' },
  { title: 'Locality', text: 'Local, local first, online: what each one means.', link: 'https://docs.altasystem.ai/charts/concepts/locality', kind: 'concept' },
]" />
