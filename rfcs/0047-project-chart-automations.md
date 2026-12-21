# RFC 0047: A chart installed in a project declares its automations

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (`automations[]` of a project chart, `agent: "role:<role>"`), `alta.runtime/0.1` (`owner` on `automation.write` and `automation.remove`, `Owner.project`), the table of executors |
| Issue | none (left open by RFC 0045: "a chart made for a project that declares automations") |
| Authors | the maintainers |

## Problem

A chart of scope `project` (RFC 0029) is installed once per project of a space. It could install a kit in the
project's folder and nothing else: `automations` was refused (`chart.project-scope`), because an automation needs an
agent and a name in the runtime, and a project chart had neither.

Since RFC 0045 an owner can make an automation in a project: it runs in the project's folder, with its context. An
author cannot ship one. "Every Monday, say what changed in this project" is written again by hand in each project, and
changed by hand in each when its words improve.

## Proposal

### 1. A project chart may declare `automations[]`

The fields are those of any chart's automation (alta-chart-0.1 §9). Three things differ:

- **Its agent is a role of the space**: `"agent": "role:<role>"`, the role listed in `space.requires`. A project chart
  still creates no agent. The agent that holds the role when the step runs is the one that is woken; in `default`, the
  machine's main agent when it holds the role (RFC 0032).
- **A part creates it**: at least one part `{ "do": "automation.enable", "args": { "key": "<key>" } }` names it. Nothing
  else of the chart would make it, since no agent of the chart is rendered.
- **Its schedule alone starts it**: no `x-<runtime>` block.

```json
"space": { "scope": "project", "requires": ["lead"] },
"automations": [{ "key": "weekly-review", "title": { "en": "Weekly review", "fr": "Point de la semaine" },
  "agent": "role:lead", "schedule": { "cron": "30 8 * * 1", "tz": "owner" },
  "message": "automations/weekly-review.message.md", "spends": "model" }],
"parts": [{ "id": "review", "do": "automation.enable", "args": { "key": "weekly-review" }, "undo": "auto",
  "proof": [{ "type": "automation", "key": "weekly-review", "enabled": true }] }]
```

`agents`, `mcp`, `flows`, `services`, `hooks`, `space.roles` and `space.uses` stay refused.

### 2. Its name in the runtime

`<space>--<project>--<key>`, the space written even when it is `default`: `atelier--site--weekly-review`. No id holds
`--` (`chart.name-dash`), so the name is never another instance's. 64 characters at most, as any runtime name: a longer
one is refused at the consent (`NameTooLong`).

### 3. The step makes it, the removal takes it away

In a project instance, the plan gives `automation.enable` and `automation.disable` the instance (`chart`, `space`,
`project`), and the automation's name in the runtime as `key`; an author writes `key` only. There:

- `automation.enable` writes the automation, on, with the verb `automation.write`. Already there, it is written again as
  the chart has it.
- `automation.disable`, the step of the instance's removal and of a part a new version drops, removes it with
  `automation.remove`. An automation that is off for good in a project the chart left would be nobody's.

What the agent is told is the project's context and folder (RFC 0045 §3), then the chart's message; `{{project}}` and
`{{project_title}}` are filled in it. When the title or the context of the project changes, the server writes the
automation again. A new version that changes the words, the schedule or the agent of an automation runs its part again.

### 4. The runtime's side

`automation.write` and `automation.remove` take an optional `owner`, the owner label of the release, and `Owner` gains
`project?`, always with `space`:

- With `owner` and `key`: the automation is made under that key, or changed when the label it bears is of the same chart,
  space and project; the label is written with it. Any other automation answers `ChartOwned`.
- Without `owner`: as before, an automation of a chart is refused.
- `automation.remove` with `owner` on an automation that is already gone answers `{}`.

A runtime that does not answer these verbs cannot hold one: the step's plan card is blocked and says so.

### 5. Seen like the others

`GET /api/automations?space=…&project=…` lists it with its `chart` and its `project`, `mine: false`: turned on, off and
run from a page, changed by its chart. The machine's document compares it as an object of the project instance
(alta-system-1 §3).

## Rules

`chart.project-scope` no longer refuses `automations`. It refuses an automation of a project chart whose `agent` is not
`role:<role>`, whose role is not in `space.requires`, that no part `automation.enable` names, or that has an
`x-<runtime>` block. `chart.automation` keeps the rest (its key, its schedule, its message).

## Compatibility

A chart that was valid stays valid. An older reader refuses a project chart with automations (`chart.project-scope`).
An adapter that does not know `owner` on the two verbs answers `ChartOwned` or `BadInput`: nothing is written.

## Security and privacy

- The agent, its tools and its permissions are those of the agent that holds the role: a project chart gives none.
- The plan card names the project by its title, never by its path. The path is in the text the runtime is given, as for
  an owner's automation of a project.
- The label is given by the server from the release record, never by a chart: a chart cannot write over another one's
  automation.

## Alternatives considered

- **An agent per project.** A project chart would create agents, one set per project, for a job a member of the space
  already does. Agents belong to space charts (RFC 0029).
- **The agent chosen by the owner at the install.** One more question for each automation; `space.requires` already says
  who is needed, and the catalog already waits for it.
- **An executor of its own.** The step does what `automation.enable` says: the automation runs from now on.

## Unresolved questions

- The project's own kit cannot be asked to run by an automation: the agent works in the folder with its own tools.

## Implementation

`core/projects/chart.ts`, `core/charts/plan.ts`, `server/projects/automation.mjs`,
`runtimes/openclaw/lib/automations.mjs`; the example `examples/chart-module/project-review`;
`tests/project-automations.test.ts`.
