---
title: Your first chart in 5 minutes
type: tutorial
description: "Create an Agent Chart, lint it, package it, read the plan its install shows, then install it on a Mac running Alta OS."
---

# Your first chart in 5 minutes

You will package a small agent. At the end you will have one folder, a clean `alta lint`, an archive with its digest, and the plan the owner sees before anything is installed. Until the last step, nothing on your machine is changed; the last one installs the agent on your Mac, if Alta OS runs there.

<Prereqs time="5 minutes">

- Node 20 or later.
- The `alta` command: [install the CLI](/start/install).
- For the last step only: the [Alta OS app](/start/alta-os), open, with its Setup done.

</Prereqs>

<Steps>

<Step title="Create the chart" id="create-the-chart">

`alta chart new` writes one folder: `chart.json`, a README, and the agent's own files under `agents/<id>/`.

```sh [Terminal]
alta chart new morning-brief --kind agent
```

<!-- example: docs-site/.generated/chart-quickstart/new.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Read chart.json" id="read-it">

<!-- example: docs-site/.generated/chart-quickstart/chart.json -->
```json [morning-brief/chart.json]
(drawn from the CLI)
```

Six things to notice:

- **`needs`** says the agent needs a mind. It does not say which: the owner's own choice (Claude, ChatGPT, a model on the machine) is reused, and the accounts to connect come with it. See [Needs](/charts/concepts/needs).
- **`agents`** says what the agent may do: read and send messages, never write files or run programs.
- **`parts`** are the changes, in order. Each one names an action from a [closed list](/reference/standards/executors), and how it is undone.
- **`"need:mind"`** is a reference to that need. It is the whole string: a chart has no templates.
- **`locality`** says what the agent needs online: `local-first`, because the mind may be on the machine, and the `message` tool may reach the network. See [Locality and online services](/charts/concepts/locality).
- **`"privacy": "personal"`** keeps the agent yours. To share it, set `"shareable"`: see [Share an agent](/charts/guides/share).

</Step>

<Step title="Lint it" id="lint-it">

`alta lint` runs the same rules as the engine. A chart that passes here is a chart the engine accepts. The warning is expected: the `source` is filled when you [publish from git](/marketplace/publish).

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint.txt -->
```text [Output]
(drawn from the CLI)
```

Now break it. In `chart.json`, change `"do": "agent.create"` to `"do": "shell.run"` and lint again:

<!-- example: docs-site/.generated/chart-quickstart/lint-broken.txt -->
```text [Output]
(drawn from the CLI)
```

A chart cannot add an action: it can only name one that ships with Alta OS (<ErrorRef id="chart.part-executor" />). Each problem prints its rule, the fix, and a link. Put the line back.

</Step>

<Step title="See what installing it does" id="template-it">

`alta template` reads the chart with the owner's values and prints what an install would do. It needs no server and writes nothing.

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/template.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Package it" id="package-it">

`alta package` lints, then writes a deterministic archive. The tree digest is what a published chart pins in `source.sha256`.

```sh [Terminal]
alta package morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/package.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Install it" id="install-it">

This step needs the [Alta OS app](/start/alta-os) open on your Mac, with its Setup done: an agent chart requires the chart `alta-os`, which the Setup installs. `alta` finds the app's server by itself.

Give `alta install` the folder, with `./` in front. It lints the folder, copies it to `~/.local/share/alta/charts/local/morning-brief/` and asks Alta OS for the plan. Without `--yes` it only prints it: the values, the sign-ins, each part with how it is undone, and the proofs.

```sh [Terminal]
alta install ./morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/install.txt -->
```text [Output]
(drawn from the CLI)
```

In an app built on Alta OS, the same plan is shown as steps. The first one is the owner's yes: a risk level computed from what the chart asks for, with each reason, then which provider each need is bound to, with "change", and what the chart needs online:

<!-- example: docs-site/.generated/chart-quickstart/consent.en.txt -->
```text [The consent step]
(drawn from the CLI)
```

With `--yes`, each part runs as planned, in order, and nothing else; then each proof is checked.

```sh [Terminal]
alta install ./morning-brief --yes
alta status morning-brief
```

`alta status morning-brief` shows the release, in sync or not and working or not. It is also on the **System** page of the Alta OS app.

To change the agent, edit its files, raise `"version"` in `chart.json` (for example to `0.1.1`), and run `alta upgrade ./morning-brief`, then the same with `--yes`: a new revision. To remove it, `alta uninstall ./morning-brief --yes` undoes each part in reverse order. The whole loop, step by step: [From Alta OS to your first installed chart](/start/developer).

</Step>

</Steps>

## What you built

- A folder anyone can install, on a Mac or on a server with no screen.
- A release on your own Mac, that you can upgrade and remove.
- An install where every change waits for a yes, and every step is proven.

<NextSteps :items="[
  { title: 'Anatomy of a chart', text: 'Every section of chart.json, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Package an agent', text: 'A real agent, with a sign-in, a schedule and a repair.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'Say what your chart needs online', text: 'Declare a service, with lint telling you what is missing.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
]" />
