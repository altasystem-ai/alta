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

Download the app from the [Alta OS 0.2.0 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0), drag it to Applications and open it. It opens on its **Setup** page: run its steps up to **Give the assistant its name**. They install the OpenClaw runtime, the AI your agents think with (Claude, ChatGPT, or a local model that needs no account) and the chart `alta-os` that agent charts require. Each step waits for your yes; the steps after it can wait.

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

It lints the folder, copies it to `~/.local/share/alta/charts/local/morning-brief/`, and asks the server of Alta OS for the plan. It prints the plan and installs nothing: the AI the agent will think with (the one the Setup chose), the risk and its reasons, each part with how it is undone, and the proofs. On a Mac whose Setup chose a local model, it looks like this:

```text [Output]
copied morning-brief 0.1.0 from ./morning-brief to ~/.local/share/alta/charts/local/morning-brief (alta lint: 1 warning)
morning-brief 0.1.0 (agent) on http://127.0.0.1:58498: installable
needs:
  Morning Brief will think with a model on this machine · change
risk:
  Risk: medium. The reasons are below.
  - It installs programs on this machine.
  - An agent may reach the network where it chooses (channel.send).
network:
  Works with the network off. Some extras use online services.
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"local"}   no undo
  agent                agent.create {"agent":"helper","chart":"morning-brief"}   undo: agent.archive
proofs:
  model
  agent helper

Nothing installed (only the copy above was made). Run it again with --yes to install: each part runs as planned above, nothing else.
```

Without the `./`, `morning-brief` is read as the id of a chart the Mac already knows: the command stops and says to add `./`. Read the plan, then run it:

```sh [Terminal]
alta install ./morning-brief --yes
```

Each part runs in order, then each proof is checked:

```text [Output]
release morning-brief 0.1.0, revision 1: recorded
  part-bind-need-mind: already there
  part-agent: Create the agent helper
      openclaw agents add helper --workspace ~/.openclaw/workspace-helper --non-interactive --json
      done
proofs:
  ok      chart morning-brief
  ok      chart morning-brief
  ok      model
  ok      agent helper
```

The agent now exists in OpenClaw: `openclaw agent --agent helper -m "Who are you?"` asks it something. A chart whose id is already taken by a chart of Alta OS itself is refused before anything is copied: change `"id"` in `chart.json`.

</Step>

<Step title="See it" id="see-it">

```sh [Terminal]
alta status
alta status morning-brief
```

`alta status` lists each release of the Mac. `alta status morning-brief` shows yours, object by object, with its two states: in sync (as installed?) and health (does it work?). The same release is on the **System** page of the Alta OS app, under **Installed**. It stays **Not read** until the guard reads it: the guard is installed by the Setup's step **The guard**.

</Step>

<Step title="Change it and upgrade it" id="upgrade-it">

Edit the agent, for example `morning-brief/agents/helper/SOUL.md`. Then raise `"version"` in `morning-brief/chart.json`, from `0.1.0` to `0.1.1`: a new version is what makes a new revision.

```sh [Terminal]
alta lint morning-brief
alta upgrade ./morning-brief
alta upgrade ./morning-brief --yes
```

The first `alta upgrade` copies the folder again and prints the plan of the new revision; the second runs it: the parts already there are kept, the agent whose files changed is written again (`written again (the new version changes their files): agent`). The copy before goes to `~/.local/share/archive/`. `alta status --history morning-brief` lists each revision, and `alta rollback morning-brief` goes back to the one before.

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
