---
title: Package a skill
type: guide
description: "Ship a skill with an agent: write its SKILL.md in a plugin of the chart, check it, install it, then change it in a new version."
---

# Package a skill

By the end of this page, an agent chart carries a skill of its own, `alta lint` passes it, and it is clear how a new version of the skill reaches the agent. A skill is know-how in text: a `SKILL.md` the agent opens when a task calls for it.

<Prereqs time="10 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.

</Prereqs>

<Steps>

<Step title="Create the agent" id="new">

```sh [Terminal]
alta chart new note-writer --kind agent
mkdir -p note-writer/plugins/meeting-notes/skills/meeting-notes
```

A chart holds its skills in an [Agent Plugin](https://agent-plugins.org), an open format that other programs read too: a folder of `plugins/`, with a `skills/<skill>/` in it.

</Step>

<Step title="Write the skill" id="write">

Create `note-writer/plugins/meeting-notes/skills/meeting-notes/SKILL.md`:

<!-- example: examples/recipes/skill/meeting-notes/SKILL.md -->
```md [skills/meeting-notes/SKILL.md]
(drawn from the example)
```

- **`name`** is the name of its folder.
- **`description`** is what the agent reads to choose the skill: say what it does, then when to use it.
- **The body** is read only once the skill is chosen. Write steps, and what must never be done.

A skill is copied as it is. The marks of the instructions and the prompts, such as `{{owner}}`, are not replaced in it: `alta lint` warns about one (<ErrorRef id="chart.render-skill" />).

</Step>

<Step title="Describe the plugin" id="declare">

Next to `skills/`, write `note-writer/plugins/meeting-notes/plugin.json`. Three lines are enough:

<!-- example: docs-site/.generated/skill/plugin.json -->
```json [plugins/meeting-notes/plugin.json]
(drawn from the CLI)
```

</Step>

<Step title="Check it" id="give">

```sh [Terminal]
alta lint note-writer
```

<!-- example: docs-site/.generated/skill/lint.txt -->
```text [Output]
(drawn from the CLI)
```

There is nothing to write in `chart.json`: a plugin is found by being there, and its skills go to the agent. In a chart with several `agents`, each one gets every plugin, unless it lists its own: `"plugins": ["meeting-notes"]`.

</Step>

<Step title="Install it" id="install">

On a machine that runs Alta OS:

```sh [Terminal]
alta install ./note-writer --yes
alta status note-writer
```

`alta status` has a line of kind `skill`, `Meeting notes`, next to the agent's. `As wanted` says that the agent has it.

</Step>

<Step title="Change it" id="change">

Edit `SKILL.md`, raise `version` in `chart.json`, then:

```sh [Terminal]
alta upgrade ./note-writer --yes
```

The agent is written again with the new text. `alta rollback note-writer --yes` goes back to the version before, and the version left does not come back by itself.

</Step>

</Steps>

## Give a skill only when it is wanted {#when}

A plugin may carry a `when`: it is given only for that answer to a [question](/charts/concepts/values). Without that answer it is neither given nor reported as missing, and changing the answer adds it or takes it away.

```json [chart.json: plugins]
"plugins": {
  "meeting-notes": { "when": { "reports": true } }
}
```

## A chart of skills alone {#pinned}

A chart with plugins and no agent gives them to the owner's main agent. This suits a skill for an agent the owner already has:

```sh [Terminal]
alta chart new meeting-notes --kind skill
```

The skeleton holds one plugin with one skill. Write its text, then `alta lint` and `alta install` as above.

## Share a skill with other programs {#plugin}

A skill in an Agent Plugin installs in Alta and in the other programs that read that format: [Publish a plugin](/marketplace/publish-a-plugin). To use one made by someone else, copy its folder into `plugins/`, unchanged: [Put a plugin in a chart](/marketplace/install-a-plugin#chart).

<NextSteps :items="[
  { title: 'Package an agent', text: 'Its tools, a channel, questions and a schedule.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'A skill learned from books', text: 'Reading notes turned into a skill, revision by revision.', link: '/charts/guides/learn-from-books', kind: 'guide' },
  { title: 'Give an agent MCP tools', text: 'The other half of a plugin: its MCP servers.', link: '/charts/guides/mcp-servers', kind: 'guide' },
]" />
