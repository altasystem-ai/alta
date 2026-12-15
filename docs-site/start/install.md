---
title: Install the CLI
type: tutorial
description: "Install the alta command from npm in one minute, and check that it works."
---

# Install the CLI

By the end of this page, the `alta` command is on your path and `alta help` lists its commands. `alta` creates, checks, packages and installs charts; it is published on npm as `@altasystem/cli`.

<Prereqs time="1 minute">

- Node 20 or later (`node --version`).

</Prereqs>

## Install

```sh [Terminal]
npm install --global @altasystem/cli
```

This puts an `alta` command on your path. To update it, run the same line again.

## Check it works

```sh [Terminal]
alta help
```

It prints the version, then the commands: `chart`, `lint`, `package`, `install`, `status`, `repo`, `search`, `pull`… Then go to the [Quickstart](/start/quickstart): a first chart in 5 minutes.

## To install charts on your Mac

`alta chart new`, `alta lint`, `alta template` and `alta package` work on their own. `alta install`, `alta upgrade`, `alta status` and `alta uninstall` talk to the machine's server: on a Mac, that is the Alta OS app. Open it first, and `alta` finds it by itself. See [Install Alta OS](/start/alta-os), then [Install a chart on a Mac](/start/first-install).

## Without a global install

If you cannot install globally (no rights on the npm folder, a shared machine), run `alta` through `npx`. Every command of these docs works the same way, with `npx @altasystem/cli` in place of `alta`:

```sh [Terminal]
npx @altasystem/cli chart new morning-brief --kind agent
npx @altasystem/cli lint morning-brief
```

## From the repository

To work on `alta` itself, or for the commands that run from a copy of the Alta OS repository, install it from there. The command then points at that folder: keep it, and `git pull` in it to update `alta`.

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm install --global ./tools/cli
```

## Uninstall

```sh [Terminal]
npm uninstall --global @altasystem/cli
```

<NextSteps :items="[
  { title: 'Quickstart', text: 'A first chart in 5 minutes, on any machine.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'Install a chart on a Mac', text: 'Install Alta OS, then the chart of the Quickstart.', link: '/start/first-install', kind: 'tutorial' },
  { title: 'The alta command', text: 'Every command, its options and outputs.', link: '/reference/cli/', kind: 'reference' },
]" />
