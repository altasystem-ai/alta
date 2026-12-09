---
title: Install the CLI
type: tutorial
description: Install the alta command from the repository, in one minute.
---

# Install the CLI

`alta` creates, checks and previews your packs. It is not on npm yet: you install it from the Alta OS repository, which also holds the game that `alta dev` serves.

<Prereqs time="1 minute">

- Node 20 or later (`node --version`).
- git.

</Prereqs>

## Install

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cd alta
npm install
npm install --global ./tools/cli
```

The last line puts an `alta` command on your path. It points at this folder: keep the folder, and `git pull` in it to update `alta`.

## Check it works

```sh [Terminal]
alta help
```

You should see the list of commands: `chart`, `lint`, `package`, `install`, `status`, `repo`, `search`, `pull`… Then go to the [Quickstart](https://world.altasystem.ai/docs/quickstart).

## Without a global install

If you cannot install globally (no rights on the npm folder, a shared machine), run `alta` from the repository folder through npm. Every command of these docs works the same way, with `npm run alta --` in front:

```sh [Terminal]
npm run alta -- new quest-pack my-first-pack
npm run alta -- check my-first-pack
```

## From npm

<Callout type="soon">

`npm install --global @altasystem/cli` will work once the package is published. Until then, use the repository.

</Callout>

## Uninstall

```sh [Terminal]
npm uninstall --global @altasystem/cli
```

<NextSteps :items="[
  { title: 'Quickstart', text: 'One quest in your game in five minutes.', link: 'https://world.altasystem.ai/docs/quickstart', kind: 'tutorial' },
  { title: 'Your first chart in 5 minutes', text: 'Package an agent and read its install plan.', link: '/charts/quickstart', kind: 'tutorial' },
  { title: 'The alta command', text: 'Every command, its options and outputs.', link: '/reference/cli/', kind: 'reference' },
]" />
