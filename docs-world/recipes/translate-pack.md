---
title: "Translate a pack"
type: guide
description: "Add French to a pack written in English, and find the texts you missed."
---

# Translate a pack

Your pack is in English and you want French players to read it in French.

## Solution

Every text of a pack is an object with one key per language. Add `fr` next to each `en`:

<!-- example: examples/quest-pack/core.fragment.json#/quests/0/title -->
```json [quests.json]
(drawn from the example)
```

To find the texts you missed, save this script as `missing-fr.mjs` (it needs nothing but Node) and run it on each file:

<!-- example: examples/recipes/missing-fr.mjs -->
```js [missing-fr.mjs]
(drawn from the example)
```

```sh [Terminal]
node missing-fr.mjs my-pack/quests.json
```

```text [Output, first lines]
quests[0].title: "My Pack: first steps"
quests[0].summary: "Replace this text: what the player learns here."
quests[0].steps[0].title: "Read what this pack is about"
quests[0].steps[1].title: "Pick a pace"
```

Each line is a text without French, and where it is. Once every text has its French, the script says so and exits with 0.

## How it works

The game speaks English and French. It shows each text in the player's language, and the English one when that language is missing, so a half-translated pack still works. `alta lint` does not report a missing translation; the script does, with the path of each text in the file. Address the player with "tu" in French, as the game does.

## Variants

- **In CI.** Add `node missing-fr.mjs <file>` after `alta lint` in your workflow: it fails the job when a text has no French. See [Check a repository in GitHub Actions](https://docs.altasystem.ai/recipes/ci-github-actions).
- **Other languages.** The game speaks English and French only for now; another key is kept in the file but never shown.
- **With an agent.** The [author MCP](/recipes/agent-writes-pack) reads and writes the same files: ask your agent to add the French and run the check.

<NextSteps :items="[
  { title: 'Create a quest pack', text: 'Your first pack, checked and played.', link: '/guides/quests/create-pack', kind: 'guide' },
  { title: 'Check a repository in GitHub Actions', text: 'alta lint on every pull request.', link: 'https://docs.altasystem.ai/recipes/ci-github-actions', kind: 'guide' },
  { title: 'Let an agent write a pack', text: 'Your agent writes, alta lint checks.', link: '/recipes/agent-writes-pack', kind: 'guide' },
]" />
