# RFC 0027: The skills an agent of a chart gets

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (`agents[].skills`), `alta.runtime/0.1` (`RenderInput.skills` with `files`). Optional |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

An adviser agent knows its field through skills: one for each domain it covers, which grow as it learns (a skill made
from reading notes on the reference books of a subject replaces the one before). A chart can ship skills
(`skills: [{ slug, path }]`), but nothing gave them to its agent: the server built the agent's `RenderInput` with its
files, tools and automations, and no skills; the OpenClaw adapter wrote the files only. An agent chart that wanted its
agent to know qigong had to paste the skill into `AGENTS.md`, or ship it as a hub skill of the main agent.

```json
"skills": [{ "slug": "qigong", "path": "skills/qigong" }],
"agents": [{ "id": "guide", "skills": ["qigong"], "files": ["SOUL.md"], "...": "..." }]
```

## Proposal

```
agents: [ { …, skills?: string[] } ]      slugs of the chart's own skills ({ slug, path }) it gets in its workspace
```

- `agent.create` gives the agent each skill its entry lists. The server adds them to the `RenderInput`
  (`skills: [{ id: <slug>, dir: <the skill's folder in the installed chart> }]`); the adapter copies each folder into
  the agent's own skills: OpenClaw `<workspace>/skills/<id>/` (where OpenClaw reads an agent's own skills), Hermes
  `<profile>/skills/<id>/` (it already copied `{ id, dir }`).
- A skill folder is text given to the agent, never run, like `SOUL.md`. Symbolic links are not copied.
- A new revision whose skills changed (a file of a listed skill, or the list) writes the agent again, like a changed
  file: the comparison of the installed revision with the new one includes the skills.
- A hub skill (`{ ref, version, sha256 }`) stays a part `skill.install`; it cannot be listed here.

## Rules

`chart.agent` (error), on `agents[i].skills[j]`: "<slug> is not a skill of this chart: list it in skills as { slug,
path: "skills/<slug>" }", or "<slug> is listed twice". No new rule id.

## Compatibility

Additive: a chart without `agents[].skills` is unchanged. An older reader refuses the unknown key (`chart.unknown-key`).

## Security and privacy

Nothing new runs: a skill is text, its folder is a folder of the chart, checked by the validator (no `..`, no link that
leaves it, size limits). It widens nothing: the agent's tools stay its `permissions`.

## How it is shown

The plan card of `agent.create` counts the skills: "Its 3 text files and 5 skills go into its own folder…" / « Ses 3
fichiers texte et 5 compétences vont dans son propre dossier… ».

## Alternatives

- Agent files under `agents/<id>/skills/<slug>/SKILL.md`: works on OpenClaw by accident of its layout, hides the skills
  from the chart's `skills` (titles, catalog) and from a flow that would grow them.
- A part `skill.install` per skill: hub references only, and installed for the main agent.

## Implementation and examples

`core/charts/chart.ts` (validator), `packages/sdk/src/chart-schema.ts` (schema), `server/runtimes/render-input.mjs`,
`server/lib/releases.mjs` (a changed skill writes the agent again), `runtimes/openclaw/exec/agent-chart.mjs`.
`modules/` now holds agent and team charts too (`modules/tests/charts-check.py`). Tests:
`tests/rfc-0027.test.ts`.
