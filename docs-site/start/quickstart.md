---
title: Quickstart
type: tutorial
description: "Install Alta OS and the alta command, create an Agent Chart, install it on a Mac and check that it works. About 30 minutes, most of it the Setup of Alta OS."
---

# Quickstart

By the end of this page, an agent you packaged yourself runs on your Mac, and `alta status` proves it.

<Prereqs time="30 minutes, most of it the Setup of Alta OS">

- A Mac with Apple silicon, macOS 13 or later.
- Node 20 or later (`node --version`).

</Prereqs>

<Steps>

<Step title="Install Alta OS" id="install-alta-os">

Download the app from the [Alta OS 0.2.0 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0), drag it to Applications and open it.

The app opens on its **Setup** page. Run the steps up to **Give the assistant its name**. Each step waits for your yes. The later steps can wait.

Keep the app open: `alta` installs charts through it. Details: [Install Alta OS](/start/alta-os).

</Step>

<Step title="Install the CLI" id="install-the-cli">

```sh [Terminal]
npm install --global @altasystem/cli
alta help
```

`alta help` lists the commands. Details: [Install the CLI](/start/install).

</Step>

<Step title="Create a chart" id="create-a-chart">

A chart is one folder that says what an agent needs. In a folder of your choice:

```sh [Terminal]
alta chart new morning-brief --kind agent
```

<!-- example: docs-site/.generated/chart-quickstart/new.txt -->
```text [Output]
(drawn from the CLI)
```

The command writes `morning-brief/`: a `chart.json`, a README, and the agent's files under `agents/morning-brief/`. What each field means: [Anatomy of a chart](/charts/concepts/anatomy).

</Step>

<Step title="Check it" id="lint-it">

`alta lint` applies the same rules as the engine. A chart that passes is a chart the engine accepts.

```sh [Terminal]
alta lint ./morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint.txt -->
```text [Output]
(drawn from the CLI)
```

The warning is expected: `source` is filled when the chart is [published](/marketplace/publish). Each problem `alta lint` reports names its rule, its fix and a link to the [errors page](/reference/errors).

</Step>

<Step title="Read the plan" id="read-the-plan">

Give `alta install` the folder, with `./` in front. Without `--yes`, it prints the plan and installs nothing.

```sh [Terminal]
alta install ./morning-brief
```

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
  agent                agent.create {"agent":"morning-brief","chart":"morning-brief"}   undo: agent.archive
proofs:
  model
  agent morning-brief

Nothing installed (only the copy above was made). Run it again with --yes to install: each part runs as planned above, nothing else.
```

The plan names the AI the agent thinks with (the one the Setup chose), the risk and its reasons, each part with its undo, and the proofs.

</Step>

<Step title="Install it" id="install-it">

```sh [Terminal]
alta install ./morning-brief --yes
```

Each part runs in order, then each proof is checked:

```text [Output]
release morning-brief 0.1.0, revision 1: recorded
  part-bind-need-mind: already there
  part-agent: Create the agent morning-brief
      openclaw agents add morning-brief --workspace ~/.openclaw/workspace-morning-brief --non-interactive --json
      done
proofs:
  ok      chart morning-brief
  ok      chart morning-brief: need mind
  ok      model
  ok      agent morning-brief
```

</Step>

<Step title="Check that it works" id="check-it">

```sh [Terminal]
alta status morning-brief
openclaw agent --agent morning-brief -m "Who are you?"
```

`alta status morning-brief` shows the release with its two states: in sync (as installed?) and health (does it work?). The second command asks the agent a question. The release is also on the **System** page of the Alta OS app, under **Installed**.

</Step>

</Steps>

## If something fails

| What `alta` says | What to do |
| --- | --- |
| It cannot reach a server | Open the Alta OS app, then run the command again. |
| `morning-brief` is not a chart the machine knows | Add `./` in front of the folder: `./morning-brief`. |
| The chart requires `alta-os` | Run the Setup of Alta OS up to **Give the assistant its name**. |
| The id is already taken | Change `"id"` in `chart.json`: a chart of Alta OS itself has that id. |

More cases: [Troubleshooting](/troubleshooting).

## Change it, then remove it

To change the agent, edit its files, raise `"version"` in `chart.json` (for example to `0.1.1`), then run [`alta upgrade`](/reference/cli/upgrade):

```sh [Terminal]
alta upgrade ./morning-brief --yes
```

[`alta rollback morning-brief`](/reference/cli/rollback) goes back to the revision before. To remove the agent, [`alta uninstall`](/reference/cli/uninstall) runs each part's undo in reverse order:

```sh [Terminal]
alta uninstall ./morning-brief --yes
```

<NextSteps :items="[
  { title: 'Package an agent', text: 'A real agent, with a sign-in, a schedule and a repair.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'How Alta works', text: 'From a folder on a disk to an agent on a machine.', link: '/start/how-it-works', kind: 'concept' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Use with an AI agent', text: 'Give a coding agent the docs and the tools.', link: '/start/agents', kind: 'guide' },
]" />
