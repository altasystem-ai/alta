---
title: Package a skill
type: guide
description: "Ship a skill with an agent: write its SKILL.md in the chart, give it to the agent that uses it, check it, then change it in a new version."
---

# Package a skill

By the end of this page, an agent chart carries a skill of its own, `alta lint` passes it, and you know how a new version of the skill reaches the agent. A skill is know-how in text: a `SKILL.md` the agent opens when a task calls for it.

<Prereqs time="10 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.

</Prereqs>

<Steps>

<Step title="Create the agent" id="new">

```sh [Terminal]
alta chart new note-writer --kind agent
mkdir -p note-writer/skills/meeting-notes
```

A skill the chart ships is one folder, `skills/<slug>/`, with a `SKILL.md` in it. The slug is the name the chart uses for it.

</Step>

<Step title="Write the skill" id="write">

Create `note-writer/skills/meeting-notes/SKILL.md`:

<!-- example: examples/recipes/skill/meeting-notes/SKILL.md -->
```md [skills/meeting-notes/SKILL.md]
(drawn from the example)
```

- **`name`** is the slug.
- **`description`** is what the agent reads to choose the skill: say what it does, then when to use it.
- **The body** is read only once the skill is chosen. Write steps, and what must never be done.

A skill is copied as it is. The marks an agent's own files may hold, such as `{{owner_display}}`, are not replaced in it: `alta lint` warns about one (<ErrorRef id="chart.render-skill" />).

</Step>

<Step title="Declare it" id="declare">

Add `skills` to `chart.json`:

<!-- example: docs-site/.generated/skill/chart.json#/skills -->
```json [chart.json: skills]
(drawn from the CLI)
```

`title` is the name a person reads, in English and French. Then check the chart:

```sh [Terminal]
alta lint note-writer
```

<!-- example: docs-site/.generated/skill/lint-unlisted.txt -->
```text [Output]
(drawn from the CLI)
```

The error is expected: the chart ships a skill, and no agent gets it.

</Step>

<Step title="Give it to the agent" id="give">

In the agent's entry, list the slug:

<!-- example: docs-site/.generated/skill/chart.json#/agents/0 -->
```json [chart.json: agents[0]]
(drawn from the CLI)
```

Run `alta lint note-writer` again:

<!-- example: docs-site/.generated/skill/lint.txt -->
```text [Output]
(drawn from the CLI)
```

In a team, each agent lists its own: a skill goes only to the agents that name it. No part is needed for it: the part `agent.create` that creates the agent copies its skills into its workspace, and is done only when the agent has each one.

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

The agent is written again with the new text. `alta rollback note-writer --yes` goes back to the version before.

</Step>

</Steps>

## Give a skill only when it is wanted {#when}

A skill of the chart may carry a `when`: it is given only while a [value](/charts/concepts/values) holds. A skill whose value is off is neither given nor reported as missing, and changing the value adds it or takes it away.

```json [chart.json]
"skills": [
  { "slug": "meeting-notes", "path": "skills/meeting-notes", "when": { "value": "reports", "is": [true] } }
]
```

## Point at a skill that is already published {#pinned}

A chart of kind `skill` holds no `SKILL.md`: it points at a skill of a public hub, at one version and one digest, and a part `skill.install` installs it for the machine's main agent.

```sh [Terminal]
alta chart new meeting-notes --kind skill
```

In the new `chart.json`, replace `ref`, `version` and `sha256` with those of the published skill. For a skill you write yourself, ship it with its agent, as above.

## Share a skill with other programs {#plugin}

A skill in an Agent Plugin installs in Alta and in the other programs that read that format: [Publish a plugin](/marketplace/publish-a-plugin). A chart takes the skills of a plugin with its field `plugins`: [Put a plugin in a chart](/marketplace/install-a-plugin#chart).

<NextSteps :items="[
  { title: 'Package an agent', text: 'A sign-in, a schedule, a proof and a repair.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'A skill learned from books', text: 'Reading notes turned into a skill, revision by revision.', link: '/charts/guides/learn-from-books', kind: 'guide' },
  { title: 'Skill fields', text: 'Every field of skills, and its rules.', link: '/reference/standards/chart', kind: 'reference' },
]" />
