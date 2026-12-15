---
title: Quickstart
type: tutorial
description: "Create an Agent Chart, check it, break it and fix it, read its plan and package it. About 5 minutes on macOS, Linux or Windows, with nothing but the CLI."
---

# Quickstart

By the end of this page, you have an Agent Chart that passes `alta lint`, you have read the plan of its install, and you hold its archive with its digest.

The page needs no Mac and no Alta OS. Its commands write one folder and one archive where you run them; they install nothing and start nothing.

<Prereqs time="5 minutes">

- macOS, Linux or Windows.
- Node 20 or later (`node --version`).

</Prereqs>

<Steps>

<Step title="Install the CLI" id="install-the-cli">

```sh [Terminal]
npm install --global @altasystem/cli
alta help
```

`alta help` prints the version on its first line, then the commands: the CLI is installed.

Without a global install, write `npx @altasystem/cli` in place of `alta` in every command of this page. Details: [Install the CLI](/start/install).

</Step>

<Step title="Create a chart" id="create-a-chart">

A chart is one folder that says what an agent needs. In a folder of your choice:

```sh [Terminal]
alta chart new morning-brief --kind agent
```

On its first run in a terminal, `alta` asks one question before it answers: whether to send anonymous usage counts. `n` says no, Enter says yes; [`alta telemetry`](/reference/cli/telemetry) shows and changes the answer.

<!-- example: docs-site/.generated/chart-quickstart/new.txt -->
```text [Output]
(drawn from the CLI)
```

The first line names the four files of the new folder `morning-brief/`:

| File | What it holds |
| --- | --- |
| `chart.json` | What the chart installs, what it needs and how it proves that it works. |
| `README.md` | What the owner reads first. |
| `agents/morning-brief/SOUL.md` | Who the agent is, what it does, what it never does. |
| `agents/morning-brief/AGENTS.md` | Its routine, the tools it may use, when it asks first. |

`chart.json` is the only file the engine reads as structure. Its `parts` section lists the changes an install makes, here one:

<!-- example: docs-site/.generated/chart-quickstart/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the CLI)
```

`do` names an executor: an action from a closed list, never a command. `undo` says how the part is taken back, and `proof` is the read-only check that shows the agent is there. Every field: [Anatomy of a chart](/charts/concepts/anatomy).

</Step>

<Step title="Check it" id="lint-it">

`alta lint` applies the same rules as the engine. A chart that passes is a chart the engine accepts.

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint.txt -->
```text [Output]
(drawn from the CLI)
```

The line that matters is the last one: `0 errors`. `runs on` lists the runtimes that can run the chart; the parentheses after `hermes` name what that runtime leaves out.

The warning is expected: <ErrorRef id="chart.source-placeholder" /> says that `source` still holds zeros. It is filled when the chart is [published](/marketplace/publish).

</Step>

<Step title="Break it, then fix it" id="break-it">

In `morning-brief/chart.json`, replace `"do": "agent.create"` with `"do": "shell.run"`, then check again:

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint-broken.txt -->
```text [Output]
(drawn from the CLI)
```

The last line now counts `2 errors`, and the command exits with code 1. Each problem reads the same way:

| Line | What it gives |
| --- | --- |
| `error:` or `warning:` | The field (`parts[0].do`), what is wrong, and the id of the rule in brackets. |
| `detail:` | The value found, when the rule has more to say. |
| `fix:` | What to change. |
| `docs:` | The address of the rule on the [errors page](/reference/errors). |

The first error is <ErrorRef id="chart.part-executor" />: `shell.run` is not an executor. The second, <ErrorRef id="chart.capabilities" />, follows from it: `capabilities` must list what the chart's executors need, no more and no less.

Put `"do": "agent.create"` back and run `alta lint morning-brief` again: the last line counts `0 errors`.

</Step>

<Step title="Read the plan" id="read-the-plan">

`alta template` prints what installing the chart would do. It reads the folder and installs nothing.

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/template.txt -->
```text [Output]
(drawn from the CLI)
```

The first line ends with `installable`. `on local` names the machine the plan is computed for: a reference Mac with Apple silicon, not yours. The output is the same on every computer.

| Section | What it says |
| --- | --- |
| `runtime` | The runtime the agent would run on, and what the chart asks of it. |
| `needs` | What each need is bound to. Here the mind: the AI the agent thinks with. |
| `risk` | The level and its reasons, computed from the chart, never declared by its author. |
| `network` | The online services the chart talks to, and what leaves the machine. |
| `requires` | The charts that must be installed first. |
| `sign-ins` | The accounts the owner connects. |
| `parts` | Each change in order, with its executor and its undo. |
| `proofs` | The read-only checks that show it works. |
| `repairs` | What is fixed without asking, and what is always asked. |

`parts` has two lines for one part in `chart.json`: the need `mind` adds its own part, `bind-need-mind`.

</Step>

<Step title="Package it" id="package-it">

`alta package` checks the chart again, then writes one archive.

```sh [Terminal]
alta package morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/package.txt -->
```text [Output]
(drawn from the CLI)
```

The first line gives the archive, with its full path on your machine. The archive is deterministic: the same files always give the same archive, and so the same two digests.

`tree digest` is the digest of the chart's files. It becomes `source.sha256` when the chart is published, and it is what `alta pull` checks against the index when a machine downloads the chart.

</Step>

</Steps>

## What you have

- `morning-brief/`: a chart that passes `alta lint`.
- Its plan: what an install would do, read before any machine is touched.
- `morning-brief.alta.tar`: its archive, with the digest that identifies it.

Nothing is installed yet. [Install a chart on a Mac](/start/first-install) installs this chart with Alta OS.

## If something fails

| What `alta` says | What to do |
| --- | --- |
| `not overwriting morning-brief/chart.json, …` | The folder exists already. Choose another name, or add `--force` to write the skeleton again. |
| `unknown chart kind …` | Give `--kind` one of the kinds the message lists. |
| `The path given to alta lint does not exist.` | Run the command from the folder that holds `morning-brief/`. Rule <ErrorRef id="file.found" />. |
| `morning-brief does not pass alta lint:` | `alta template` checks the chart first. Fix what `alta lint morning-brief` reports. |
| `not packaged: fix the problems first` | The same: `alta package` writes no archive for a chart with an error. |

More cases: [Troubleshooting](/troubleshooting).

<NextSteps :items="[
  { title: 'Install a chart on a Mac', text: 'Install this chart with Alta OS, check it, upgrade it, remove it.', link: '/start/first-install', kind: 'tutorial' },
  { title: 'Package an agent', text: 'A real agent, with a sign-in, a schedule and a repair.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'Publish a chart', text: 'Pin a commit, list it in a charts repository.', link: '/marketplace/publish', kind: 'guide' },
]" />
