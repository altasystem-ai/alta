---
title: From Alta OS to your first installed chart
type: tutorial
description: "The developer path, end to end: install the Alta OS app and the alta command, create a chart, install it on your Mac, see it, change it, upgrade it and remove it."
---

# From Alta OS to your first installed chart

This is the whole path on one page. You install the Alta OS app, then the `alta` command, you create an agent chart, and you install it on your own Mac. Then you see it, change it, upgrade it and remove it. Each step links to the page that tells it in detail.

<Prereqs time="30 minutes, plus the Setup of Alta OS">

- A Mac with Apple silicon, macOS 13 or later.
- Node 20 or later (`node --version`).

</Prereqs>

<Steps>

<Step title="Install Alta OS" id="install-alta-os">

Download the app from the [Alta OS 0.2.0 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0), drag it to Applications and open it. It opens on its **Setup** page: run at least its first sections, which install the OpenClaw runtime, the AI your agents think with, and the chart `alta-os` that agent charts require. Each step waits for your yes.

Keep the app open: `alta` installs through its server. See [Install Alta OS](/start/alta-os).

</Step>

<Step title="Install the CLI" id="install-the-cli">

```sh [Terminal]
npm install --global @altasystem/cli
alta help
```

See [Install the CLI](/start/install).

</Step>

<Step title="Create a chart" id="create-a-chart">

In a folder of your choice:

```sh [Terminal]
alta chart new morning-brief --kind agent
alta lint morning-brief
alta template morning-brief
```

`alta chart new` writes the folder `morning-brief/`: `chart.json`, a README, and the agent's files under `agents/helper/`. `alta lint` checks it with the engine's rules. `alta template` prints what an install would do, without a server and without writing anything. Look for its `requires:` line: it names `alta-os`, the chart the Setup installed.

What each field means: [Your first chart in 5 minutes](/charts/quickstart).

</Step>

<Step title="Install it" id="install-it">

Give `alta install` the folder, with `./` in front:

```sh [Terminal]
alta install ./morning-brief
```

It lints the folder, copies it to `~/.local/share/alta/charts/local/morning-brief/`, and asks the server of Alta OS for the plan. It prints the plan and changes nothing: the values, the sign-ins, each part with how it is undone, and the proofs. Read it, then run it:

```sh [Terminal]
alta install ./morning-brief --yes
```

Each part runs in order, then each proof is checked. A chart whose id is already taken by a chart of Alta OS itself is refused: pick another id.

</Step>

<Step title="See it" id="see-it">

```sh [Terminal]
alta status
alta status morning-brief
```

`alta status` lists each release of the Mac. `alta status morning-brief` shows yours, object by object, with its two states: in sync (as installed?) and health (does it work?). The same release is on the **System** page of the Alta OS app.

</Step>

<Step title="Change it and upgrade it" id="upgrade-it">

Edit the agent, for example `morning-brief/agents/helper/SOUL.md`. Then raise `"version"` in `morning-brief/chart.json`, from `0.1.0` to `0.1.1`: a new version is what makes a new revision.

```sh [Terminal]
alta lint morning-brief
alta upgrade ./morning-brief
alta upgrade ./morning-brief --yes
```

The first `alta upgrade` prints the plan of the new revision, the second runs it: the parts already there are kept, the agent whose files changed is written again. `alta status --history morning-brief` lists each revision, and `alta rollback morning-brief` goes back to the one before.

</Step>

<Step title="Remove it" id="remove-it">

```sh [Terminal]
alta uninstall ./morning-brief --yes
```

Each part's undo runs, in reverse order, and the release record moves to the archive. `alta status` no longer lists it.

</Step>

</Steps>

## What you did

- Installed Alta OS, the engine that installs, proves and repairs charts on your Mac.
- Took one chart through its whole life: created, checked, installed, seen, upgraded, removed. Every change waited for a yes.

<NextSteps :items="[
  { title: 'Package an agent', text: 'A real agent, with a sign-in, a schedule and a repair.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'Deploy your first chart with Alta', text: 'A team chart with MCP tools, events and flows.', link: '/charts/tour', kind: 'tutorial' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
]" />
