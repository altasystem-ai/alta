---
title: Install the CLI
type: tutorial
description: Install the alta command from npm, in one minute.
---

# Install the CLI

`alta` creates, checks, packages and installs your charts. It is published on npm as `@altasystem/cli`.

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

You should see the list of commands: `chart`, `lint`, `package`, `install`, `status`, `repo`, `search`, `pull`… Then go to [Your first chart in 5 minutes](/charts/quickstart).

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
  { title: 'Your first chart in 5 minutes', text: 'Package an agent and read its install plan.', link: '/charts/quickstart', kind: 'tutorial' },
  { title: 'The alta command', text: 'Every command, its options and outputs.', link: '/reference/cli/', kind: 'reference' },
]" />
